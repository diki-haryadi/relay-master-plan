// Package store defines the persistence interface for audit + tenants, plus
// session storage, each with an in-memory and a Postgres/Redis backend.
package store

import (
	"context"

	"github.com/relay/master-plane/bff/internal/data"
)

// Store persists audit events and tenants.
type Store interface {
	// Backend returns the human name of the active backend ("memory" / "postgres").
	Backend() string

	// AppendAudit records an audit event.
	AppendAudit(ctx context.Context, e data.AuditEvent) error
	// ListAudit returns the newest-first audit events, capped at limit.
	ListAudit(ctx context.Context, limit int) ([]data.AuditEvent, error)

	// ListTenants returns all tenants.
	ListTenants(ctx context.Context) ([]data.Tenant, error)
	// CreateTenant inserts a tenant.
	CreateTenant(ctx context.Context, t data.Tenant) (data.Tenant, error)
	// SetTenantStatus updates a tenant's status, returning the updated row.
	SetTenantStatus(ctx context.Context, id, status string) (data.Tenant, error)
}

// Sessions stores opaque server-side session records keyed by id.
type Sessions interface {
	// Backend returns the human name of the active backend ("memory" / "redis").
	Backend() string
	// Put stores a session value.
	Put(ctx context.Context, id, value string) error
	// Get retrieves a session value and whether it exists.
	Get(ctx context.Context, id string) (string, bool, error)
	// Delete removes a session.
	Delete(ctx context.Context, id string) error
}
