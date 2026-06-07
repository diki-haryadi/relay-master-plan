-- name: ListTenants :many
SELECT id, name, plan, status, users, domains, region, created
FROM tenants
ORDER BY created DESC;

-- name: CreateTenant :one
INSERT INTO tenants (id, name, plan, status, users, domains, region, created)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
RETURNING id, name, plan, status, users, domains, region, created;

-- name: SetTenantStatus :one
UPDATE tenants SET status = $2 WHERE id = $1
RETURNING id, name, plan, status, users, domains, region, created;
