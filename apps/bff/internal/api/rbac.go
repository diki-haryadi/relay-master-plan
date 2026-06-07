package api

import (
	"context"
	"net/http"

	"github.com/danielgtaylor/huma/v2"
	"github.com/relay/master-plane/bff/internal/data"
)

// RolesOutput is the role list.
type RolesOutput struct {
	Body []data.Role
}

// PermsOutput is the grouped permission catalog.
type PermsOutput struct {
	Body []data.PermGroup
}

func (h *Handlers) registerRBAC(api huma.API) {
	huma.Register(api, huma.Operation{
		OperationID: "listRoles",
		Method:      http.MethodGet,
		Path:        "/api/rbac/roles",
		Summary:     "List roles and their grants",
		Tags:        []string{"RBAC"},
	}, func(ctx context.Context, _ *struct{}) (*RolesOutput, error) {
		if _, _, err := h.guard(ctx, "rbac.read"); err != nil {
			return nil, err
		}
		return &RolesOutput{Body: data.ROLES}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "listPerms",
		Method:      http.MethodGet,
		Path:        "/api/rbac/perms",
		Summary:     "List the permission catalog",
		Tags:        []string{"RBAC"},
	}, func(ctx context.Context, _ *struct{}) (*PermsOutput, error) {
		if _, _, err := h.guard(ctx, "rbac.read"); err != nil {
			return nil, err
		}
		return &PermsOutput{Body: data.PERMS}, nil
	})
}
