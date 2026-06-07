// Package rbac implements default-deny role-based access checks driven by
// data.ROLES grants.
package rbac

import (
	"net/http"

	"github.com/danielgtaylor/huma/v2"
	"github.com/relay/master-plane/bff/internal/data"
)

// Can reports whether the role grants the permission. Unknown roles or perms
// are denied (default-deny).
func Can(role, perm string) bool {
	r, ok := data.RoleByID(role)
	if !ok {
		return false
	}
	return r.Grants[perm] == 1
}

// RoleName returns the human display name for a role id, or the id itself.
func RoleName(role string) string {
	if r, ok := data.RoleByID(role); ok {
		return r.Name
	}
	return role
}

// Permissions returns the sorted list of granted permission ids for a role.
func Permissions(role string) []string {
	r, ok := data.RoleByID(role)
	if !ok {
		return []string{}
	}
	out := make([]string, 0, len(r.Grants))
	// Iterate PERMS to keep a stable, grouped order.
	for _, g := range data.PERMS {
		for _, p := range g.Items {
			if r.Grants[p] == 1 {
				out = append(out, p)
			}
		}
	}
	return out
}

// Require returns a huma 403 error if the role lacks the permission, else nil.
func Require(role, perm string) error {
	if Can(role, perm) {
		return nil
	}
	return huma.NewError(http.StatusForbidden,
		"forbidden: role '"+RoleName(role)+"' is missing required permission '"+perm+"'")
}
