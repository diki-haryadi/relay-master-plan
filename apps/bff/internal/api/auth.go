package api

import (
	"context"
	"net/http"

	"github.com/danielgtaylor/huma/v2"
	"github.com/relay/master-plane/bff/internal/auth"
	"github.com/relay/master-plane/bff/internal/data"
	"github.com/relay/master-plane/bff/internal/rbac"
)

// Me mirrors the TS Me interface.
type Me struct {
	Sub         string   `json:"sub"`
	Name        string   `json:"name"`
	Email       string   `json:"email"`
	Role        string   `json:"role"`
	RoleName    string   `json:"roleName"`
	Permissions []string `json:"permissions"`
}

const (
	demoSub   = "dimas.prakoso"
	demoName  = "Dimas Prakoso"
	demoEmail = "dimas.prakoso@platform.internal"
)

// LoginInput is the optional login body. A pointer body makes it optional so
// the client can POST /api/auth/login with no payload.
type LoginInput struct {
	Body *struct {
		Role string `json:"role,omitempty" doc:"Demo role to assume" example:"platform-admin"`
	}
}

// MeOutput wraps a Me body plus an optional Set-Cookie header.
type MeOutput struct {
	SetCookie []http.Cookie `header:"Set-Cookie"`
	Body      Me
}

func meFor(role string) Me {
	if _, ok := data.RoleByID(role); !ok {
		role = "platform-admin"
	}
	return Me{
		Sub:         demoSub,
		Name:        demoName,
		Email:       demoEmail,
		Role:        role,
		RoleName:    rbac.RoleName(role),
		Permissions: rbac.Permissions(role),
	}
}

func (h *Handlers) registerAuth(api huma.API) {
	huma.Register(api, huma.Operation{
		OperationID: "login",
		Method:      http.MethodPost,
		Path:        "/api/auth/login",
		Summary:     "Log in the demo user and issue a session cookie",
		Tags:        []string{"Auth"},
	}, func(ctx context.Context, in *LoginInput) (*MeOutput, error) {
		role := "platform-admin"
		if in.Body != nil && in.Body.Role != "" {
			role = in.Body.Role
		}
		if _, ok := data.RoleByID(role); !ok {
			role = "platform-admin"
		}
		token, err := h.Auth.Issue(demoSub, demoName, role)
		if err != nil {
			return nil, httpError(err)
		}
		_ = h.Sessions.Put(ctx, demoSub, token)

		c := h.Auth.NewCookie(token)
		out := &MeOutput{SetCookie: []http.Cookie{c}, Body: meFor(role)}

		p := auth.Principal{Sub: demoSub, Name: demoName, Role: role}
		h.audit(ctx, p, role, "auth.login", "master-plane", "success", "read")
		return out, nil
	})

	huma.Register(api, huma.Operation{
		OperationID:   "logout",
		Method:        http.MethodPost,
		Path:          "/api/auth/logout",
		Summary:       "Clear the session cookie",
		Tags:          []string{"Auth"},
		DefaultStatus: http.StatusNoContent,
	}, func(ctx context.Context, _ *struct{}) (*LogoutOutput, error) {
		if p, ok := auth.FromContext(ctx); ok {
			_ = h.Sessions.Delete(ctx, p.Sub)
		}
		return &LogoutOutput{SetCookie: []http.Cookie{h.Auth.ClearCookieValue()}}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "getMe",
		Method:      http.MethodGet,
		Path:        "/api/me",
		Summary:     "Return the current session principal",
		Tags:        []string{"Auth"},
	}, func(ctx context.Context, _ *struct{}) (*MeBodyOutput, error) {
		p, err := requireAuth(ctx)
		if err != nil {
			return nil, err
		}
		role := effectiveRole(ctx, p)
		return &MeBodyOutput{Body: meFor(role)}, nil
	})
}

// MeBodyOutput is a Me response without cookies.
type MeBodyOutput struct {
	Body Me
}

// LogoutOutput carries the cleared cookie.
type LogoutOutput struct {
	SetCookie []http.Cookie `header:"Set-Cookie"`
}
