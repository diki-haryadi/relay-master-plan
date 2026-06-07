package api

import (
	"context"
	"net"
	"net/http"
	"strings"
)

type reqInfoKey struct{}

// reqInfo carries request-scoped values needed by handlers (persona header, IP).
type reqInfo struct {
	actAsRole string
	ip        string
}

// WithReqInfo is an http middleware that extracts the X-Act-As-Role header and
// client IP into the request context for handlers to consume.
func WithReqInfo(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		info := reqInfo{
			actAsRole: strings.TrimSpace(r.Header.Get("X-Act-As-Role")),
			ip:        extractIP(r),
		}
		ctx := context.WithValue(r.Context(), reqInfoKey{}, info)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func reqInfoFrom(ctx context.Context) reqInfo {
	if v, ok := ctx.Value(reqInfoKey{}).(reqInfo); ok {
		return v
	}
	return reqInfo{}
}

func actAsRole(ctx context.Context) string { return reqInfoFrom(ctx).actAsRole }

func clientIP(ctx context.Context) string {
	if ip := reqInfoFrom(ctx).ip; ip != "" {
		return ip
	}
	return "0.0.0.0"
}

func extractIP(r *http.Request) string {
	if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
		return strings.TrimSpace(strings.Split(xff, ",")[0])
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}
