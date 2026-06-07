# Relay — Master Plane (Control Plane Console)

High-fidelity implementation of the **Master Plane** design (`Master Plane.html`, exported
from Claude Design as the `microservice-masterplane` bundle), rebuilt on the Relay frontend
tech stack from `tech-stack-template.md`.

Master Plane is a **management plane** over a multi-domain platform: observe service health,
explore a live service graph, manage tenants, run a full IdP/identity console, steer
centralized config, enforce RBAC (default-deny), and read an append-only audit ledger. It
never touches domain data — everything is read via admin/observability APIs (here, mocked).

## Stack

Realized from `tech-stack-template.md` (frontend):

| Concern | Choice |
|---|---|
| Router / meta-framework | **TanStack Router** (the routing core of TanStack Start) on **Vite** |
| UI library | **Mantine v8** (`MantineProvider`, modals, notifications) |
| Design tokens | the prototype's token CSS, kept verbatim (`src/styles/tokens.css`) for pixel fidelity |
| Server state | **TanStack Query** (the live snapshot engine is one shared, fanned-out query) |
| Client state | **Zustand** (tweaks persisted to `localStorage`, RBAC persona, runtime collections) |
| Animation | **Motion** (available); the graph uses a `requestAnimationFrame` particle loop |
| Icons | the prototype's stroke-grid SVG set (`@tabler/icons-react` also installed) |
| Validation / forms | **Zod**, `@mantine/form` (available for form-heavy flows) |
| Tables | **TanStack Table** (installed) |
| Tooling | **TypeScript**, **Biome**, **Vitest** |

### Notable decision

The template lists **TanStack Start** as the meta-framework. For a fully client-rendered
control-plane console with mock telemetry, this app is built on **TanStack Router + Vite** —
the same routing core Start is built on — so it runs out of the box on Node 18 without SSR
setup. To upgrade to full TanStack Start SSR later, wrap this route tree with
`@tanstack/react-start` and add the server entry; no screen code changes are needed.

The prototype's excellent **token-driven CSS** (`--accent`, `--surface`, density/theme/font
data-attributes, `.card`/`.btn`/`.badge`/`.tbl` primitives) is preserved verbatim and Mantine
is layered over it. This matches the "recreate the visual output" guidance from the design
bundle while keeping the mandated stack.

## Run

```bash
pnpm install
pnpm dev        # http://localhost:5173  → click "Continue with SSO"
pnpm build      # tsc --noEmit + vite build
pnpm preview    # serve the production build
pnpm typecheck  # tsc --noEmit
pnpm lint       # biome check
```

## Using it

- **Continue with SSO** → lands on the **Realtime Service Graph** (the hero): live topology,
  nodes coloured by health, edges weighted by traffic with animated packets, a snapshot clock
  + interval countdown, and a node inspector (RED metrics, sparkline, CPU/mem, dependencies).
- Left **nav** for the screens; **⌘K** command palette; **persona switcher** (bottom-left) to
  watch RBAC default-deny hide menus/disable actions per role; **Tweaks** (bottom-right) for
  nav layout / theme / accent / density / font — all persisted.
- **Health** → register a service (gated + audited; new node appears in the graph).
- **Identity** → full IdP console: overview, organizations (internal vs external), users
  (impersonate/lock/reset), applications (internal mTLS / external PKCE), authentication
  (MFA/passkey/federation/branding), security (sessions/JWKS/policy).
- **Tenants**, **Config** (PJP keys locked), **Access** (RBAC matrix), **Audit** (append-only),
  **Self-service** (separate end-user portal).

> This is a faithful UI implementation with simulated telemetry — there is no backend. State
> is per-session (resets on reload). Wiring to a real Go BFF (OIDC + mTLS + admin APIs, per the
> design brief) is the next step.

## Structure

```
src/
├── main.tsx                # providers: Mantine + TanStack Query + Router
├── router.tsx              # code-based route tree (one route per screen)
├── styles/tokens.css       # design tokens + primitives (verbatim from the prototype)
├── lib/
│   ├── data.ts             # typed mock data + telemetry snapshot engine (MP.*)
│   ├── store.ts            # Zustand: tweaks, auth, RBAC persona, runtime data, actions
│   ├── useSnapshot.ts      # one shared live snapshot (TanStack Query) + interval clock
│   └── theme.ts            # Mantine theme + accent/theme/density/font application
├── components/
│   ├── ui.tsx              # Icon, Logo, Dot, Badge, Spark, AreaChart, Stat, Panel, Avatar…
│   ├── shell.tsx           # sidebar/top-nav/topbar, persona picker, ⌘K palette, auth gate
│   ├── tweaks.tsx          # floating Tweaks panel
│   └── nav.ts              # nav model + screen titles
└── screens/
    ├── login.tsx  graph.tsx  dashboard.tsx  observability.tsx
    ├── tenants.tsx  identity.tsx  config.tsx  rbac.tsx  audit.tsx  selfservice.tsx
```
