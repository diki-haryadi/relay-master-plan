# =============================================================================
# Stage 1 — builder
# Build context: repo root (set via `context: ..` in docker-compose.yml)
# =============================================================================
FROM node:20-alpine AS builder

# Enable corepack so pnpm is available without a separate install step
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

WORKDIR /repo

# Copy the full monorepo so pnpm workspaces can resolve internal packages
COPY . .

# Install all workspace dependencies (skip lockfile strict check for portability)
RUN pnpm install --frozen-lockfile=false

# Build only the web app; Turborepo will build its workspace deps first
RUN pnpm --filter @relay/web build

# =============================================================================
# Stage 2 — runtime (nginx)
# =============================================================================
FROM nginx:1.27-alpine AS runtime

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy the Vite/TanStack build output
COPY --from=builder /repo/apps/web/dist /usr/share/nginx/html

# SPA + reverse-proxy config (bff service is reachable as "bff" on Docker network)
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost/healthz || exit 1
