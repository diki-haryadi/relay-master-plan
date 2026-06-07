package api

import (
	"context"
	"net/http"

	"github.com/danielgtaylor/huma/v2"
	"github.com/relay/master-plane/bff/internal/data"
)

// AuditOutput is the newest-first audit list.
type AuditOutput struct {
	Body []data.AuditEvent
}

// AuditInput carries the limit query param.
type AuditInput struct {
	Limit int `query:"limit" default:"100" doc:"Max events to return"`
}

func (h *Handlers) registerAudit(api huma.API) {
	huma.Register(api, huma.Operation{
		OperationID: "listAudit",
		Method:      http.MethodGet,
		Path:        "/api/audit",
		Summary:     "List audit events (newest first)",
		Tags:        []string{"Audit"},
	}, func(ctx context.Context, in *AuditInput) (*AuditOutput, error) {
		if _, _, err := h.guard(ctx, "audit.read"); err != nil {
			return nil, err
		}
		limit := in.Limit
		if limit <= 0 {
			limit = 100
		}
		events, err := h.Store.ListAudit(ctx, limit)
		if err != nil {
			return nil, httpError(err)
		}
		return &AuditOutput{Body: events}, nil
	})
}
