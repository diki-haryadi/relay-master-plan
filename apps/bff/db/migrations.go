// Package db embeds the SQL migrations so they can be applied at startup
// without shipping the .sql files alongside the binary.
package db

import "embed"

// MigrationsFS holds the embedded golang-migrate migration files.
//
//go:embed migrations/*.sql
var MigrationsFS embed.FS
