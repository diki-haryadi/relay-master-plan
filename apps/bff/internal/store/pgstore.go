package store

import (
	"context"
	"errors"
	"fmt"

	"github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/pgx/v5"
	"github.com/golang-migrate/migrate/v4/source/iofs"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	dbpkg "github.com/relay/master-plane/bff/db"
	"github.com/relay/master-plane/bff/internal/data"
)

// PgStore is a pgx-backed Store. It seeds tenants on first run.
type PgStore struct {
	pool *pgxpool.Pool
}

// NewPgStore connects, applies embedded migrations, and seeds tenants.
func NewPgStore(ctx context.Context, dsn string) (*PgStore, error) {
	if err := applyMigrations(dsn); err != nil {
		return nil, fmt.Errorf("migrate: %w", err)
	}
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		return nil, fmt.Errorf("pgxpool: %w", err)
	}
	s := &PgStore{pool: pool}
	if err := s.seedTenants(ctx); err != nil {
		pool.Close()
		return nil, err
	}
	return s, nil
}

// Close releases the connection pool.
func (s *PgStore) Close() { s.pool.Close() }

// Backend implements Store.
func (s *PgStore) Backend() string { return "postgres" }

func applyMigrations(dsn string) error {
	src, err := iofs.New(dbpkg.MigrationsFS, "migrations")
	if err != nil {
		return err
	}
	m, err := migrate.NewWithSourceInstance("iofs", src, "pgx5://"+trimScheme(dsn))
	if err != nil {
		return err
	}
	defer m.Close()
	if err := m.Up(); err != nil && !errors.Is(err, migrate.ErrNoChange) {
		return err
	}
	return nil
}

// trimScheme normalizes a postgres:// or postgresql:// DSN for the pgx5 driver.
func trimScheme(dsn string) string {
	for _, p := range []string{"postgresql://", "postgres://", "pgx5://"} {
		if len(dsn) >= len(p) && dsn[:len(p)] == p {
			return dsn[len(p):]
		}
	}
	return dsn
}

func (s *PgStore) seedTenants(ctx context.Context) error {
	var n int
	if err := s.pool.QueryRow(ctx, `SELECT COUNT(*) FROM tenants`).Scan(&n); err != nil {
		return err
	}
	if n > 0 {
		return nil
	}
	for _, t := range data.TENANTS {
		if _, err := s.CreateTenant(ctx, t); err != nil {
			return err
		}
	}
	return nil
}

// AppendAudit implements Store.
func (s *PgStore) AppendAudit(ctx context.Context, e data.AuditEvent) error {
	_, err := s.pool.Exec(ctx,
		`INSERT INTO audit_log (id, action, target, result, sev, actor, role, at_ms, trace, ip)
		 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
		e.ID, e.Action, e.Target, e.Result, e.Sev, e.Actor, e.Role, e.At, e.Trace, e.IP)
	return err
}

// ListAudit implements Store.
func (s *PgStore) ListAudit(ctx context.Context, limit int) ([]data.AuditEvent, error) {
	if limit <= 0 {
		limit = 100
	}
	rows, err := s.pool.Query(ctx,
		`SELECT id, action, target, result, sev, actor, role, at_ms, trace, ip
		 FROM audit_log ORDER BY at_ms DESC LIMIT $1`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []data.AuditEvent{}
	for rows.Next() {
		var e data.AuditEvent
		if err := rows.Scan(&e.ID, &e.Action, &e.Target, &e.Result, &e.Sev, &e.Actor, &e.Role, &e.At, &e.Trace, &e.IP); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}

// ListTenants implements Store.
func (s *PgStore) ListTenants(ctx context.Context) ([]data.Tenant, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT id, name, plan, status, users, domains, region, created FROM tenants ORDER BY created DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []data.Tenant{}
	for rows.Next() {
		var t data.Tenant
		if err := rows.Scan(&t.ID, &t.Name, &t.Plan, &t.Status, &t.Users, &t.Domains, &t.Region, &t.Created); err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

// CreateTenant implements Store.
func (s *PgStore) CreateTenant(ctx context.Context, t data.Tenant) (data.Tenant, error) {
	if t.Domains == nil {
		t.Domains = []string{}
	}
	_, err := s.pool.Exec(ctx,
		`INSERT INTO tenants (id, name, plan, status, users, domains, region, created)
		 VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
		t.ID, t.Name, t.Plan, t.Status, t.Users, t.Domains, t.Region, t.Created)
	return t, err
}

// SetTenantStatus implements Store.
func (s *PgStore) SetTenantStatus(ctx context.Context, id, status string) (data.Tenant, error) {
	var t data.Tenant
	err := s.pool.QueryRow(ctx,
		`UPDATE tenants SET status=$2 WHERE id=$1
		 RETURNING id, name, plan, status, users, domains, region, created`, id, status).
		Scan(&t.ID, &t.Name, &t.Plan, &t.Status, &t.Users, &t.Domains, &t.Region, &t.Created)
	if errors.Is(err, pgx.ErrNoRows) {
		return data.Tenant{}, fmt.Errorf("tenant %q not found", id)
	}
	return t, err
}
