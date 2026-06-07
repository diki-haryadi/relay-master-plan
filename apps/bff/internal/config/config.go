// Package config loads BFF configuration from the environment.
package config

import (
	"os"
	"strings"
)

// Config holds all runtime configuration for the BFF.
type Config struct {
	Port         string
	DatabaseURL  string
	RedisURL     string
	JWTSecret    string
	CORSOrigins  []string
	CookieDomain string
	CookieSecure bool
}

// Load reads configuration from environment variables, applying sane defaults
// so the server runs locally with zero external services.
func Load() Config {
	c := Config{
		Port:         getenv("PORT", "8080"),
		DatabaseURL:  os.Getenv("DATABASE_URL"),
		RedisURL:     os.Getenv("REDIS_URL"),
		JWTSecret:    getenv("JWT_SECRET", "dev-insecure-master-plane-secret-change-me"),
		CookieDomain: os.Getenv("COOKIE_DOMAIN"),
		CookieSecure: strings.EqualFold(os.Getenv("COOKIE_SECURE"), "true"),
	}

	origins := getenv("CORS_ORIGINS", "http://localhost:5173")
	for _, o := range strings.Split(origins, ",") {
		if o = strings.TrimSpace(o); o != "" {
			c.CORSOrigins = append(c.CORSOrigins, o)
		}
	}
	return c
}

func getenv(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}
