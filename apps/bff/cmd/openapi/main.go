// Command openapi builds the Huma API in-memory (no network, no DB) and prints
// the OpenAPI 3.1 document as YAML to stdout.
package main

import (
	"fmt"
	"os"

	"github.com/danielgtaylor/huma/v2/adapters/humachi"
	"github.com/go-chi/chi/v5"

	"github.com/relay/master-plane/bff/internal/api"
	"github.com/relay/master-plane/bff/internal/auth"
	"github.com/relay/master-plane/bff/internal/config"
	"github.com/relay/master-plane/bff/internal/store"
)

func main() {
	cfg := config.Load()
	router := chi.NewMux()
	humaCfg := api.Config("Master Plane BFF", "1.0.0")
	humaAPI := humachi.New(router, humaCfg)

	h := api.New(store.NewMemStore(), store.NewMemSessions(), auth.NewManager(cfg))
	h.Register(humaAPI)

	doc, err := humaAPI.OpenAPI().YAML()
	if err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
	_, _ = os.Stdout.Write(doc)
}
