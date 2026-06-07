/**
 * @relay/api-client — typed client for the Master Plane BFF.
 *
 * Two layers:
 *  - Hand-written `createMasterPlaneClient` (below): always available, typed,
 *    cookie-aware. Use it directly or wrap with TanStack Query in the app.
 *  - orval-generated react-query hooks under `@relay/api-client/generated`
 *    (run `pnpm gen:api` after `pnpm bff:openapi`).
 */
export * from "./types";
export { ApiError, getApiBase, setApiBase } from "./http";

import { customFetch } from "./http";
import type {
  AuditEvent,
  ConfigEntry,
  Me,
  RegisterServiceInput,
  Role,
  Service,
  Snapshot,
  Tenant,
} from "./types";

export function createMasterPlaneClient() {
  return {
    // auth / session
    me: () => customFetch<Me>({ url: "/api/me", method: "GET" }),
    login: () => customFetch<Me>({ url: "/api/auth/login", method: "POST" }),
    logout: () => customFetch<void>({ url: "/api/auth/logout", method: "POST" }),

    // services + graph
    services: () => customFetch<Service[]>({ url: "/api/services", method: "GET" }),
    registerService: (input: RegisterServiceInput) =>
      customFetch<Service>({ url: "/api/services", method: "POST", data: input }),
    graph: () => customFetch<Snapshot>({ url: "/api/graph", method: "GET" }),

    // tenants
    tenants: () => customFetch<Tenant[]>({ url: "/api/tenants", method: "GET" }),
    createTenant: (input: Partial<Tenant>) =>
      customFetch<Tenant>({ url: "/api/tenants", method: "POST", data: input }),
    suspendTenant: (id: string) =>
      customFetch<Tenant>({ url: `/api/tenants/${id}/suspend`, method: "POST" }),

    // config
    config: () => customFetch<ConfigEntry[]>({ url: "/api/config", method: "GET" }),
    updateConfig: (ns: string, key: string, val: string) =>
      customFetch<ConfigEntry>({
        url: `/api/config/${ns}/${key}`,
        method: "PUT",
        data: { val },
      }),

    // rbac + audit
    roles: () => customFetch<Role[]>({ url: "/api/rbac/roles", method: "GET" }),
    audit: (limit = 100) =>
      customFetch<AuditEvent[]>({ url: "/api/audit", method: "GET", params: { limit } }),
  };
}

export type MasterPlaneClient = ReturnType<typeof createMasterPlaneClient>;
