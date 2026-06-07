# Relay — Master Plane (monorepo)

Control-plane platform: a polished **web console** (the Master Plane design) backed by a
**Go + Huma BFF**, wired together as a **Turborepo + pnpm** monorepo on the Relay tech stack
(`tech-stack-template.md`), with Docker-based infrastructure.

```
relay-master-plan/
├── apps/
│   ├── web/                 # @relay/web  — TanStack Router/Start + Mantine v8 + Zustand + TanStack Query
│   └── bff/                 # Go 1.23 + Huma (OpenAPI-first) BFF — JWT/cookie auth, default-deny RBAC, audit
├── packages/
│   └── api-client/          # @relay/api-client — hand client + orval-generated TS client from the BFF spec
├── deploy/                  # docker-compose (postgres17, redis7, garage, bff, web) + observability profile
├── .github/workflows/ci.yml # web (lint/typecheck/build) · bff (build/vet/test) · GHCR images on main
├── turbo.json  pnpm-workspace.yaml  tsconfig.base.json  biome.json
```

## Architecture

- **BFF pattern.** The browser talks only to the BFF. Auth is OIDC-style login → **JWT in an
  httpOnly cookie**; sessions live server-side (Redis). No tokens in JS / localStorage.
- **Default-deny RBAC** enforced in the BFF on every mutation (and perm-gated reads); the
  `X-Act-As-Role` header powers the console's "view as role" switch. Every mutation is **audited**.
- **OpenAPI-first.** Huma emits the OpenAPI 3.1 spec → **orval** generates the typed TS client →
  the web app consumes it. One contract, two ends.
- **Runs with zero infra for dev.** The BFF auto-selects in-memory store + sessions when
  `DATABASE_URL` / `REDIS_URL` are unset, and Postgres + Redis under docker-compose.

## Prerequisites

- Node ≥ 18 + pnpm 9 · Go 1.23 · (Docker only needed for the full compose stack)

## Quick start — local dev (no Docker)

```bash
pnpm install

# terminal 1 — BFF (in-memory store, :8080)
pnpm bff:dev

# terminal 2 — web (vite :5173, proxies /api → :8080)
pnpm --filter @relay/web dev
# open http://localhost:5173 → "Continue with SSO"
```

The web app still runs fully standalone on its own simulated data (Zustand) — the BFF + generated
client are the path to live data; see "Wiring web to the BFF" below.

## Quick start — full stack (Docker)

```bash
cp deploy/.env.example deploy/.env          # set JWT_SECRET, POSTGRES_PASSWORD, …
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build
# web  http://localhost:8088   ·   bff http://localhost:8080   ·   /metrics, /healthz
# observability (optional):
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.obs.yml --env-file deploy/.env --profile obs up -d
```

Images can be pushed to the homelab registry built earlier (`../registry-relay`):
`192.168.0.101:5000/relay/master-plane-bff`, `…-web`.

## Codegen (OpenAPI → TS client)

```bash
pnpm bff:openapi     # apps/bff/openapi.yaml  (from the live Huma spec)
pnpm gen:api         # packages/api-client/src/generated/**  (orval, fetch client, cookie-aware)
```

> Note: orval 7 needs Node 20+ (`Array.toSorted`). On Node 18 the `gen` script preloads
> `packages/api-client/scripts/orval-polyfill.cjs` automatically.

## Common tasks

```bash
pnpm build        # turbo: build all (web)
pnpm typecheck    # turbo: typecheck all
pnpm lint         # biome
pnpm test         # turbo: tests
cd apps/bff && go build ./... && go vet ./...
```

## Wiring web to the BFF (live data)

The web screens currently read from a Zustand mock store so the UI runs without a backend. To
go live, swap a screen's data source to the typed client — e.g.:

```ts
import { createMasterPlaneClient } from "@relay/api-client";
// or generated react-query-free fetchers:
import { getMe, listTenants, listAudit } from "@relay/api-client/generated";

const api = createMasterPlaneClient();
const me = await api.me();              // GET /api/me (cookie auth)
const tenants = await api.tenants();    // GET /api/tenants
```

Both client layers send `credentials: "include"`, so the BFF's httpOnly session cookie flows
automatically (same-origin in dev via the vite proxy, via nginx in the container).

## Endpoints (BFF)

`POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/me` · `GET/POST /api/services` ·
`GET /api/graph` · `GET /api/observability/{logs,traces}` · `GET/POST /api/tenants` ·
`POST /api/tenants/{id}/suspend` · `GET /api/identity/{clients,orgs,users,sessions}` ·
`GET /api/config` · `PUT /api/config/{ns}/{key}` · `GET /api/rbac/{roles,perms}` ·
`GET /api/audit` · `GET /healthz` · `GET /metrics`. Full spec: `apps/bff/openapi.yaml`.

## Deploy targets

Local → Docker Compose (`deploy/`). Staging/prod → Coolify over VPS (each service deployable) or
Kubernetes; images via GHCR (CI) or the homelab registry. Secrets: `.env` (dev) → SOPS/Doppler (prod).

See `apps/web/README.md`, `apps/bff/README.md`, and `deploy/README.md` for per-package detail.
