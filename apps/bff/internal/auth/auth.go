// Package auth handles JWT session issuance/verification, the httpOnly session
// cookie, and a middleware that loads the principal into the request context.
package auth

import (
	"context"
	"net/http"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/relay/master-plane/bff/internal/config"
)

// CookieName is the session cookie name.
const CookieName = "mp_session"

// ctxKey is the private context key type for the principal.
type ctxKey struct{}

// Principal is the authenticated subject loaded from the session.
type Principal struct {
	Sub  string
	Name string
	Role string
}

// Claims is the JWT payload for a session.
type Claims struct {
	Name string `json:"name"`
	Role string `json:"role"`
	jwt.RegisteredClaims
}

// Manager issues and verifies session JWTs and writes the session cookie.
type Manager struct {
	secret []byte
	cfg    config.Config
}

// NewManager builds an auth Manager from config.
func NewManager(cfg config.Config) *Manager {
	return &Manager{secret: []byte(cfg.JWTSecret), cfg: cfg}
}

// Issue creates a signed JWT for the given subject/name/role.
func (m *Manager) Issue(sub, name, role string) (string, error) {
	now := time.Now()
	claims := Claims{
		Name: name,
		Role: role,
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   sub,
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(8 * time.Hour)),
		},
	}
	tok := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return tok.SignedString(m.secret)
}

// Verify parses and validates a JWT, returning its claims.
func (m *Manager) Verify(token string) (*Claims, error) {
	claims := &Claims{}
	_, err := jwt.ParseWithClaims(token, claims, func(t *jwt.Token) (any, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, jwt.ErrSignatureInvalid
		}
		return m.secret, nil
	})
	if err != nil {
		return nil, err
	}
	return claims, nil
}

// NewCookie returns the httpOnly session cookie carrying the JWT, for use in a
// Huma output struct Set-Cookie header.
func (m *Manager) NewCookie(token string) http.Cookie {
	return http.Cookie{
		Name:     CookieName,
		Value:    token,
		Path:     "/",
		Domain:   m.cfg.CookieDomain,
		HttpOnly: true,
		Secure:   m.cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   int((8 * time.Hour).Seconds()),
	}
}

// ClearCookieValue returns an expiring session cookie.
func (m *Manager) ClearCookieValue() http.Cookie {
	return http.Cookie{
		Name:     CookieName,
		Value:    "",
		Path:     "/",
		Domain:   m.cfg.CookieDomain,
		HttpOnly: true,
		Secure:   m.cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	}
}

// Middleware loads the principal from the session cookie into the context.
// It never blocks the request; handlers enforce auth via FromContext.
func (m *Manager) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		c, err := r.Cookie(CookieName)
		if err == nil && c.Value != "" {
			if claims, err := m.Verify(c.Value); err == nil {
				p := Principal{Sub: claims.Subject, Name: claims.Name, Role: claims.Role}
				r = r.WithContext(WithPrincipal(r.Context(), p))
			}
		}
		next.ServeHTTP(w, r)
	})
}

// WithPrincipal stores a principal in the context.
func WithPrincipal(ctx context.Context, p Principal) context.Context {
	return context.WithValue(ctx, ctxKey{}, p)
}

// FromContext returns the principal and whether one is present.
func FromContext(ctx context.Context) (Principal, bool) {
	p, ok := ctx.Value(ctxKey{}).(Principal)
	return p, ok
}
