package api

import (
	"context"
	"net/http"

	"github.com/danielgtaylor/huma/v2"
	"github.com/relay/master-plane/bff/internal/data"
)

// ListOutput is a generic loosely-typed list body.
type ListOutput struct {
	Body []data.M
}

func (h *Handlers) registerIdentity(api huma.API) {
	reg := func(opID, path, summary string, body []data.M) {
		huma.Register(api, huma.Operation{
			OperationID: opID,
			Method:      http.MethodGet,
			Path:        path,
			Summary:     summary,
			Tags:        []string{"Identity"},
		}, func(ctx context.Context, _ *struct{}) (*ListOutput, error) {
			if _, _, err := h.guard(ctx, "identity.read"); err != nil {
				return nil, err
			}
			return &ListOutput{Body: body}, nil
		})
	}
	reg("listClients", "/api/identity/clients", "List OAuth2/OIDC clients", data.CLIENTS)
	reg("listOrgs", "/api/identity/orgs", "List organizations", data.ORGS)
	reg("listUsers", "/api/identity/users", "List directory users", data.IDP_USERS)
	reg("listSessions", "/api/identity/sessions", "List active IdP sessions", data.SESSIONS)
}
