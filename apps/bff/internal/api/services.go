package api

import (
	"context"
	"net/http"
	"sync"

	"github.com/danielgtaylor/huma/v2"
	"github.com/relay/master-plane/bff/internal/data"
)

// extraServices holds runtime-registered services (process-local, mirrors the
// web store's extraServices). Guarded for concurrent access.
var (
	extraMu  sync.RWMutex
	extraSvc []data.Service
)

func snapshotExtra() []data.Service {
	extraMu.RLock()
	defer extraMu.RUnlock()
	out := make([]data.Service, len(extraSvc))
	copy(out, extraSvc)
	return out
}

// ServicesOutput is the service registry list.
type ServicesOutput struct {
	Body []data.Service
}

// RegisterServiceInput mirrors the TS RegisterServiceInput.
type RegisterServiceInput struct {
	Body struct {
		ID     string `json:"id" doc:"Service id" example:"reporting"`
		Name   string `json:"name" doc:"Display name"`
		URL    string `json:"url" doc:"Admin URL"`
		Kind   string `json:"kind" doc:"platform|domain|pjp" example:"domain"`
		Team   string `json:"team,omitempty"`
		Region string `json:"region,omitempty"`
		Inst   int    `json:"inst,omitempty"`
	}
}

// ServiceOutput is a single service.
type ServiceOutput struct {
	Body data.Service
}

func (h *Handlers) registerServices(api huma.API) {
	huma.Register(api, huma.Operation{
		OperationID: "listServices",
		Method:      http.MethodGet,
		Path:        "/api/services",
		Summary:     "List the service registry",
		Tags:        []string{"Services"},
	}, func(ctx context.Context, _ *struct{}) (*ServicesOutput, error) {
		if _, _, err := h.guard(ctx, "service.read"); err != nil {
			return nil, err
		}
		all := append(append([]data.Service{}, data.SERVICES...), snapshotExtra()...)
		return &ServicesOutput{Body: all}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID:   "registerService",
		Method:        http.MethodPost,
		Path:          "/api/services",
		Summary:       "Register a new service in the registry",
		Tags:          []string{"Services"},
		DefaultStatus: http.StatusCreated,
	}, func(ctx context.Context, in *RegisterServiceInput) (*ServiceOutput, error) {
		p, role, err := h.guard(ctx, "service.register")
		if err != nil {
			return nil, err
		}
		kind := in.Body.Kind
		if kind == "" {
			kind = "domain"
		}
		svc := data.Service{
			ID:     in.Body.ID,
			Name:   in.Body.Name,
			Domain: in.Body.ID,
			Kind:   kind,
			URL:    in.Body.URL,
			Tier:   2,
			Inst:   in.Body.Inst,
			Region: in.Body.Region,
			Ver:    "1.0.0",
			Team:   in.Body.Team,
		}
		extraMu.Lock()
		extraSvc = append(extraSvc, svc)
		extraMu.Unlock()

		h.audit(ctx, p, role, "service.register", svc.ID+" → "+svc.URL, "success", "write")
		return &ServiceOutput{Body: svc}, nil
	})
}
