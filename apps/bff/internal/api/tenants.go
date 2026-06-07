package api

import (
	"context"
	"fmt"
	"net/http"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/relay/master-plane/bff/internal/data"
)

// TenantsOutput is the tenant list.
type TenantsOutput struct {
	Body []data.Tenant
}

// TenantOutput is a single tenant.
type TenantOutput struct {
	Body data.Tenant
}

// CreateTenantInput accepts a partial tenant.
type CreateTenantInput struct {
	Body struct {
		ID      string   `json:"id,omitempty"`
		Name    string   `json:"name" doc:"Tenant display name"`
		Plan    string   `json:"plan,omitempty" example:"Growth"`
		Status  string   `json:"status,omitempty"`
		Users   int      `json:"users,omitempty"`
		Domains []string `json:"domains,omitempty"`
		Region  string   `json:"region,omitempty"`
		Created string   `json:"created,omitempty"`
	}
}

// SuspendTenantInput carries the tenant id path param.
type SuspendTenantInput struct {
	ID string `path:"id" doc:"Tenant id"`
}

func (h *Handlers) registerTenants(api huma.API) {
	huma.Register(api, huma.Operation{
		OperationID: "listTenants",
		Method:      http.MethodGet,
		Path:        "/api/tenants",
		Summary:     "List tenants",
		Tags:        []string{"Tenants"},
	}, func(ctx context.Context, _ *struct{}) (*TenantsOutput, error) {
		if _, _, err := h.guard(ctx, "tenant.read"); err != nil {
			return nil, err
		}
		ts, err := h.Store.ListTenants(ctx)
		if err != nil {
			return nil, httpError(err)
		}
		return &TenantsOutput{Body: ts}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID:   "createTenant",
		Method:        http.MethodPost,
		Path:          "/api/tenants",
		Summary:       "Create a tenant",
		Tags:          []string{"Tenants"},
		DefaultStatus: http.StatusCreated,
	}, func(ctx context.Context, in *CreateTenantInput) (*TenantOutput, error) {
		p, role, err := h.guard(ctx, "tenant.create")
		if err != nil {
			return nil, err
		}
		t := data.Tenant{
			ID:      in.Body.ID,
			Name:    in.Body.Name,
			Plan:    in.Body.Plan,
			Status:  in.Body.Status,
			Users:   in.Body.Users,
			Domains: in.Body.Domains,
			Region:  in.Body.Region,
			Created: in.Body.Created,
		}
		if t.ID == "" {
			t.ID = fmt.Sprintf("tn_%x", time.Now().UnixNano())[:9]
		}
		if t.Plan == "" {
			t.Plan = "Trial"
		}
		if t.Status == "" {
			t.Status = "pending"
		}
		if t.Region == "" {
			t.Region = "pve-a"
		}
		if t.Created == "" {
			t.Created = time.Now().Format("2006-01-02")
		}
		if t.Domains == nil {
			t.Domains = []string{}
		}
		created, err := h.Store.CreateTenant(ctx, t)
		if err != nil {
			return nil, httpError(err)
		}
		h.audit(ctx, p, role, "tenant.create", created.ID, "success", "write")
		return &TenantOutput{Body: created}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "suspendTenant",
		Method:      http.MethodPost,
		Path:        "/api/tenants/{id}/suspend",
		Summary:     "Suspend a tenant",
		Tags:        []string{"Tenants"},
	}, func(ctx context.Context, in *SuspendTenantInput) (*TenantOutput, error) {
		p, role, err := h.guard(ctx, "tenant.suspend")
		if err != nil {
			return nil, err
		}
		t, err := h.Store.SetTenantStatus(ctx, in.ID, "suspended")
		if err != nil {
			h.audit(ctx, p, role, "tenant.suspend", in.ID, "denied", "critical")
			return nil, huma.Error404NotFound(err.Error())
		}
		h.audit(ctx, p, role, "tenant.suspend", in.ID, "success", "critical")
		return &TenantOutput{Body: t}, nil
	})
}
