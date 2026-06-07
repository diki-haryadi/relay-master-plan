// Command server runs the Master Plane BFF HTTP server. It selects in-memory or
// Postgres/Redis backends based on DATABASE_URL / REDIS_URL and runs with zero
// external infra by default.
package main

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/danielgtaylor/huma/v2/adapters/humachi"
	"github.com/go-chi/chi/v5"
	"github.com/prometheus/client_golang/prometheus/promhttp"

	"github.com/relay/master-plane/bff/internal/api"
	"github.com/relay/master-plane/bff/internal/auth"
	"github.com/relay/master-plane/bff/internal/config"
	"github.com/relay/master-plane/bff/internal/store"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	slog.SetDefault(logger)

	cfg := config.Load()
	ctx := context.Background()

	st, closeStore := selectStore(ctx, cfg, logger)
	defer closeStore()
	sess, closeSess := selectSessions(ctx, cfg, logger)
	defer closeSess()

	am := auth.NewManager(cfg)

	router := chi.NewMux()
	router.Use(corsMiddleware(cfg.CORSOrigins))
	router.Use(am.Middleware)
	router.Use(api.WithReqInfo)

	humaCfg := api.Config("Master Plane BFF", "1.0.0")
	humaAPI := humachi.New(router, humaCfg)
	api.New(st, sess, am).Register(humaAPI)

	// Non-Huma routes: health + metrics (no auth).
	router.Get("/healthz", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
	})
	router.Handle("/metrics", promhttp.Handler())

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           router,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       120 * time.Second,
	}

	go func() {
		logger.Info("bff listening", "addr", srv.Addr,
			"store", st.Backend(), "sessions", sess.Backend())
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Error("server error", "err", err)
			os.Exit(1)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop

	logger.Info("shutting down")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		logger.Error("graceful shutdown failed", "err", err)
	}
}

// selectStore picks the Postgres store when DATABASE_URL is set, else in-memory.
func selectStore(ctx context.Context, cfg config.Config, logger *slog.Logger) (store.Store, func()) {
	if cfg.DatabaseURL != "" {
		pg, err := store.NewPgStore(ctx, cfg.DatabaseURL)
		if err != nil {
			logger.Error("postgres store init failed; falling back to memory", "err", err)
		} else {
			logger.Info("store backend selected", "backend", "postgres")
			return pg, pg.Close
		}
	}
	logger.Info("store backend selected", "backend", "memory")
	return store.NewMemStore(), func() {}
}

// selectSessions picks Redis sessions when REDIS_URL is set, else in-memory.
func selectSessions(ctx context.Context, cfg config.Config, logger *slog.Logger) (store.Sessions, func()) {
	if cfg.RedisURL != "" {
		rs, err := store.NewRedisSessions(ctx, cfg.RedisURL)
		if err != nil {
			logger.Error("redis sessions init failed; falling back to memory", "err", err)
		} else {
			logger.Info("sessions backend selected", "backend", "redis")
			return rs, func() { _ = rs.Close() }
		}
	}
	logger.Info("sessions backend selected", "backend", "memory")
	return store.NewMemSessions(), func() {}
}

// corsMiddleware allows configured origins with credentials (cookies).
func corsMiddleware(origins []string) func(http.Handler) http.Handler {
	allowed := make(map[string]bool, len(origins))
	for _, o := range origins {
		allowed[o] = true
	}
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			origin := r.Header.Get("Origin")
			if origin != "" && allowed[origin] {
				w.Header().Set("Access-Control-Allow-Origin", origin)
				w.Header().Set("Access-Control-Allow-Credentials", "true")
				w.Header().Set("Vary", "Origin")
				w.Header().Set("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS")
				w.Header().Set("Access-Control-Allow-Headers", "Content-Type,X-Act-As-Role")
			}
			if r.Method == http.MethodOptions {
				w.WriteHeader(http.StatusNoContent)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
