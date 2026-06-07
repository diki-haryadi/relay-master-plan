package store

import (
	"context"
	"fmt"
	"math"
	"sort"
	"sync"
	"time"

	"github.com/relay/master-plane/bff/internal/data"
)

// MemStore is an in-memory Store seeded with synthetic audit + tenant data.
type MemStore struct {
	mu      sync.RWMutex
	audit   []data.AuditEvent
	tenants []data.Tenant
}

// NewMemStore builds and seeds an in-memory store.
func NewMemStore() *MemStore {
	m := &MemStore{
		audit:   buildAudit(60),
		tenants: append([]data.Tenant{}, data.TENANTS...),
	}
	return m
}

// Backend implements Store.
func (m *MemStore) Backend() string { return "memory" }

// buildAudit ports buildAudit(n) from data.ts using the same seeded PRNG.
func buildAudit(n int) []data.AuditEvent {
	rng := func(seed int) func() float64 {
		s := seed % 2147483647
		if s <= 0 {
			s += 2147483646
		}
		return func() float64 {
			s = (s * 16807) % 2147483647
			return float64(s) / 2147483647
		}
	}
	r := rng(99)
	out := make([]data.AuditEvent, 0, n)
	t := time.Now().UnixMilli()
	for i := 0; i < n; i++ {
		tpl := data.AUDIT_TPL[int(r()*float64(len(data.AUDIT_TPL)))]
		actor := data.ACTORS[int(r()*float64(len(data.ACTORS)))]
		t -= int64(math.Floor(40000 + r()*900000))
		trace := fmt.Sprintf("4bf92f%010x", int64(r()*1e10))
		if len(trace) > 16 {
			trace = trace[:16]
		}
		out = append(out, data.AuditEvent{
			ID:     fmt.Sprintf("evt_%d", 1000000+i),
			Action: tpl.Action,
			Target: tpl.Target,
			Result: tpl.Result,
			Sev:    tpl.Sev,
			Actor:  actor.Name,
			Role:   actor.Role,
			At:     t,
			Trace:  trace,
			IP:     fmt.Sprintf("10.42.%d.%d", int(r()*6), int(r()*254)),
		})
	}
	return out
}

// AppendAudit implements Store.
func (m *MemStore) AppendAudit(_ context.Context, e data.AuditEvent) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.audit = append([]data.AuditEvent{e}, m.audit...)
	return nil
}

// ListAudit implements Store (newest-first, capped).
func (m *MemStore) ListAudit(_ context.Context, limit int) ([]data.AuditEvent, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()
	out := make([]data.AuditEvent, len(m.audit))
	copy(out, m.audit)
	sort.SliceStable(out, func(i, j int) bool { return out[i].At > out[j].At })
	if limit > 0 && len(out) > limit {
		out = out[:limit]
	}
	return out, nil
}

// ListTenants implements Store.
func (m *MemStore) ListTenants(_ context.Context) ([]data.Tenant, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()
	out := make([]data.Tenant, len(m.tenants))
	copy(out, m.tenants)
	return out, nil
}

// CreateTenant implements Store.
func (m *MemStore) CreateTenant(_ context.Context, t data.Tenant) (data.Tenant, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.tenants = append(m.tenants, t)
	return t, nil
}

// SetTenantStatus implements Store.
func (m *MemStore) SetTenantStatus(_ context.Context, id, status string) (data.Tenant, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for i := range m.tenants {
		if m.tenants[i].ID == id {
			m.tenants[i].Status = status
			return m.tenants[i], nil
		}
	}
	return data.Tenant{}, fmt.Errorf("tenant %q not found", id)
}

// MemSessions is an in-memory session store.
type MemSessions struct {
	mu sync.RWMutex
	m  map[string]string
}

// NewMemSessions builds an empty in-memory session store.
func NewMemSessions() *MemSessions { return &MemSessions{m: map[string]string{}} }

// Backend implements Sessions.
func (s *MemSessions) Backend() string { return "memory" }

// Put implements Sessions.
func (s *MemSessions) Put(_ context.Context, id, value string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.m[id] = value
	return nil
}

// Get implements Sessions.
func (s *MemSessions) Get(_ context.Context, id string) (string, bool, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	v, ok := s.m[id]
	return v, ok, nil
}

// Delete implements Sessions.
func (s *MemSessions) Delete(_ context.Context, id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.m, id)
	return nil
}
