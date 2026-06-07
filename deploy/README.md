# Deploy — Master Plane Infrastructure

Local Docker Compose stack for the `relay-master-plan` monorepo.

## Prerequisites

- Docker Desktop ≥ 25 (or Docker Engine + Compose plugin v2)
- No conflicting services on ports 3900, 3902, 3903, 8080, 8088

## Quick start

```bash
# 1. Copy and edit environment variables
cp deploy/.env.example deploy/.env
#    Fill in POSTGRES_PASSWORD, JWT_SECRET, GARAGE_RPC_SECRET (see comments in file)

# 2. Start all services (builds web + bff from source)
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build

# 3. Tail logs
docker compose -f deploy/docker-compose.yml logs -f
```

## URLs

| Service      | URL                              | Notes                                 |
|--------------|----------------------------------|---------------------------------------|
| Web (SPA)    | http://localhost:8088            | Nginx — serves React app              |
| BFF (API)    | http://localhost:8080            | Go/Huma REST API                      |
| BFF health   | http://localhost:8080/healthz    | Liveness probe                        |
| BFF metrics  | http://localhost:8080/metrics    | Prometheus exposition                 |
| Garage S3    | http://localhost:3900            | S3-compatible API                     |
| Garage web   | http://localhost:3902            | Static website endpoint               |
| Garage admin | http://localhost:3903            | Admin API (layout, keys, buckets)     |

The web container reverse-proxies `/api/`, `/healthz`, and `/metrics` to the bff
service, so `http://localhost:8088/api/` also works from a browser.

## Stop / clean up

```bash
# Stop, keep volumes
docker compose -f deploy/docker-compose.yml --env-file deploy/.env down

# Stop and remove all volumes (wipes database + object storage)
docker compose -f deploy/docker-compose.yml --env-file deploy/.env down -v
```

## Observability overlay (Prometheus + Grafana + Loki)

```bash
docker compose \
  -f deploy/docker-compose.yml \
  -f deploy/docker-compose.obs.yml \
  --env-file deploy/.env \
  --profile obs \
  up -d
```

| Service    | URL                   |
|------------|-----------------------|
| Prometheus | http://localhost:9090 |
| Grafana    | http://localhost:3000 |
| Loki       | http://localhost:3100 |

Default Grafana login: `admin` / value of `GRAFANA_ADMIN_PASSWORD` in `.env` (default `admin`).

## Garage (object storage) first-time setup

After the garage container is healthy, initialise the single-node layout:

```bash
NODE_ID=$(docker exec relay-master-plane-garage-1 garage node id 2>/dev/null | head -1)
docker exec relay-master-plane-garage-1 garage layout assign -z dc1 -c 1G "$NODE_ID"
docker exec relay-master-plane-garage-1 garage layout apply --version 1
```

Then create a bucket and access key via the admin API or `garage` CLI.

## Staging / Coolify mapping

Each service maps directly to a Coolify application or resource:

| Compose service | Coolify resource type           |
|-----------------|---------------------------------|
| `postgres`      | Database (managed or Docker)    |
| `redis`         | Redis (managed or Docker)       |
| `garage`        | Docker compose service          |
| `bff`           | Application (Docker image)      |
| `web`           | Application (Docker image)      |

For Coolify deployments, push built images to GHCR or the homelab registry:

```bash
# Tag and push bff
docker build -f apps/bff/Dockerfile -t 192.168.0.101:5000/relay/master-plane-bff:latest ..
docker push 192.168.0.101:5000/relay/master-plane-bff:latest

# Tag and push web
docker build -f apps/web/Dockerfile -t 192.168.0.101:5000/relay/master-plane-web:latest ..
docker push 192.168.0.101:5000/relay/master-plane-web:latest
```

Or use GitHub Actions to push to GHCR (`ghcr.io/relay-digitals/master-plane-bff`,
`ghcr.io/relay-digitals/master-plane-web`) and point Coolify at those images.

> Note: `192.168.0.101:5000` is the homelab Docker registry. Ensure it is
> reachable from your build machine and from the Coolify VPS.

## Environment variables reference

See [`deploy/.env.example`](.env.example) for all required variables and
generation instructions for secrets.
