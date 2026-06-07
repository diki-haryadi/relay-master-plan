// Package api wires the Huma API: shared dependencies, helpers, and operation
// registration grouped by tag.
package api

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"net/http"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/relay/master-plane/bff/internal/auth"
	"github.com/relay/master-plane/bff/internal/data"
	"github.com/relay/master-plane/bff/internal/rbac"
	"github.com/relay/master-plane/bff/internal/store"
)

// Handlers carries shared dependencies for all operations.
type Handlers struct {
	Store    store.Store
	Sessions store.Sessions
	Auth     *auth.Manager
	started  time.Time
}

// New builds a Handlers value.
func New(st store.Store, sess store.Sessions, am *auth.Manager) *Handlers {
	return &Handlers{Store: st, Sessions: sess, Auth: am, started: time.Now()}
}

// Config returns a Huma config without the $schema link transformer, so JSON
// response bodies are pure DTOs matching the TS client shapes exactly.
func Config(title, version string) huma.Config {
	cfg := huma.DefaultConfig(title, version)
	cfg.CreateHooks = nil
	cfg.Transformers = nil
	return cfg
}

// Register attaches all operations to the Huma API.
func (h *Handlers) Register(api huma.API) {
	h.registerAuth(api)
	h.registerServices(api)
	h.registerGraph(api)
	h.registerObservability(api)
	h.registerTenants(api)
	h.registerIdentity(api)
	h.registerConfig(api)
	h.registerRBAC(api)
	h.registerAudit(api)
}

// --- shared helpers ---

// requireAuth returns the principal or a 401.
func requireAuth(ctx context.Context) (auth.Principal, error) {
	p, ok := auth.FromContext(ctx)
	if !ok || p.Sub == "" {
		return auth.Principal{}, huma.Error401Unauthorized("authentication required")
	}
	return p, nil
}

// effectiveRole resolves the role for permission checks, honoring the
// X-Act-As-Role persona header when it names a valid role.
func effectiveRole(ctx context.Context, p auth.Principal) string {
	if v := actAsRole(ctx); v != "" {
		if _, ok := data.RoleByID(v); ok {
			return v
		}
	}
	return p.Role
}

// guard authenticates and enforces a permission, returning the effective role.
func (h *Handlers) guard(ctx context.Context, perm string) (auth.Principal, string, error) {
	p, err := requireAuth(ctx)
	if err != nil {
		return auth.Principal{}, "", err
	}
	role := effectiveRole(ctx, p)
	if err := rbac.Require(role, perm); err != nil {
		return auth.Principal{}, "", err
	}
	return p, role, nil
}

// audit writes a mutation audit event using the active store.
func (h *Handlers) audit(ctx context.Context, p auth.Principal, role, action, target, result, sev string) {
	e := data.AuditEvent{
		ID:     fmt.Sprintf("evt_%d", time.Now().UnixNano()),
		Action: action,
		Target: target,
		Result: result,
		Sev:    sev,
		Actor:  p.Sub,
		Role:   rbac.RoleName(role),
		At:     time.Now().UnixMilli(),
		Trace:  traceID(),
		IP:     clientIP(ctx),
	}
	_ = h.Store.AppendAudit(ctx, e)
}

func traceID() string {
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	return "4bf92f" + hex.EncodeToString(b)[:10]
}

// httpError adapts a non-huma error to a 500.
func httpError(err error) error {
	if err == nil {
		return nil
	}
	return huma.NewError(http.StatusInternalServerError, err.Error())
}
