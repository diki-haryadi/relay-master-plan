# Master Plane BFF

Go + [Huma v2](https://github.com/danielgtaylor/huma) backend-for-frontend for the
Master Plane control plane. OpenAPI-first, cookie-session auth, default-deny RBAC,
audited mutations. JSON shapes mirror `packages/api-client/src/types.ts` so the
existing TypeScript client works unchanged.

Module: `github.com/relay/master-plane/bff`

## Run locally (zero infrastructure)

```bash
cd apps/bff
go run ./cmd/server      # listens on :8080 (PORT env to override)
```

With no `DATABASE_URL` / `REDIS_URL`, the server uses the **in-memory** store
(seeded audit + tenants) and an in-memory session map. The selected backends are
logged at startup.

```bash
# demo login -> sets httpOnly mp_session cookie
curl -X POST localhost:8080/api/auth/login -c /tmp/c.txt
curl -b /tmp/c.txt localhost:8080/api/me
curl -b /tmp/c.txt localhost:8080/api/graph
```

## OpenAPI

```bash
go run ./cmd/openapi > openapi.yaml    # prints OpenAPI 3.1 YAML, no network
```

Each operation has an `operationId` and a tag (Auth, Services, Graph,
Observability, Tenants, Identity, Config, RBAC, Audit) so orval generates clean
tag-split hooks.

## Backend selection

| Concern  | Default (unset)            | Configured                                    |
|----------|----------------------------|-----------------------------------------------|
| Store    | `memstore` (in-memory)     | `pgstore` when `DATABASE_URL` set — pgx v5    |
| Sessions | in-memory map              | Redis when `REDIS_URL` set — go-redis v9      |

`pgstore` applies the embedded `db/migrations` on startup (golang-migrate, pgx5
driver) and seeds tenants on first run. If a configured backend fails to init,
the server logs the error and falls back to in-memory so it always boots.

## Environment

See `.env.example`. Keys: `PORT`, `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`,
`CORS_ORIGINS` (default `http://localhost:5173`), `COOKIE_DOMAIN`, `COOKIE_SECURE`.

## Endpoints

| Method | Path                              | Op            | Perm             |
|--------|-----------------------------------|---------------|------------------|
| POST   | /api/auth/login                   | login         | —                |
| POST   | /api/auth/logout                  | logout        | —                |
| GET    | /api/me                           | getMe         | (session)        |
| GET    | /api/services                     | listServices  | service.read     |
| POST   | /api/services                     | registerService | service.register |
| GET    | /api/graph                        | getGraph      | service.read     |
| GET    | /api/observability/logs           | listLogs      | service.read     |
| GET    | /api/observability/traces         | listTraces    | service.read     |
| GET    | /api/tenants                      | listTenants   | tenant.read      |
| POST   | /api/tenants                      | createTenant  | tenant.create    |
| POST   | /api/tenants/{id}/suspend         | suspendTenant | tenant.suspend   |
| GET    | /api/identity/clients             | listClients   | identity.read    |
| GET    | /api/identity/orgs                | listOrgs      | identity.read    |
| GET    | /api/identity/users               | listUsers     | identity.read    |
| GET    | /api/identity/sessions            | listSessions  | identity.read    |
| GET    | /api/config                       | listConfig    | config.read      |
| PUT    | /api/config/{ns}/{key}            | updateConfig  | config.write     |
| GET    | /api/rbac/roles                   | listRoles     | rbac.read        |
| GET    | /api/rbac/perms                   | listPerms     | rbac.read        |
| GET    | /api/audit?limit=100              | listAudit     | audit.read       |
| GET    | /healthz                          | —             | —                |
| GET    | /metrics                          | —             | — (Prometheus)   |

## RBAC, persona & audit

- **Default-deny**: every read/mutation with a permission returns `403` with a
  clear message if the effective role lacks the grant. Grants come from
  `data.ROLES`.
- **Persona switch**: send `X-Act-As-Role: <roleId>` to override the effective
  role for permission checks and the audit actor role (validated against ROLES;
  still default-deny). Powers the UI's "view console as" switch.
- **Auditing**: every mutation writes an `AuditEvent` (actor, role, action,
  target, trace id, ip, unix-millis `at`, result) to the store.
- `config.write` on a locked entry or the `payment` (PJP) namespace is denied
  with `403 PJP read-only` and an audited `denied` event.

## Auth

HS256 JWT (`golang-jwt/jwt/v5`) delivered as an httpOnly cookie `mp_session`
(`SameSite=Lax`, `Secure` from config). No tokens in the browser body.

## sqlc / migrations regen

`pgstore.go` hand-writes the pgx methods (so the build never depends on the sqlc
binary). The sqlc config and queries are committed for regeneration:

```bash
sqlc generate           # uses sqlc.yaml -> internal/db
migrate -path db/migrations -database "$DATABASE_URL" up
```

## Docker

```bash
docker build -t master-plane-bff .   # multi-stage: golang:1.23 -> distroless
docker run -p 8080:8080 master-plane-bff
```
