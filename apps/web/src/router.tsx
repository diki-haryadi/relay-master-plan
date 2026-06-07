/* ============================================================
   MASTER PLANE — route tree (TanStack Router, code-based)
   Root = RootLayout (auth gate + shell). One route per screen.
   ============================================================ */
import { createRootRoute, createRoute, createRouter, redirect } from "@tanstack/react-router";
import { RootLayout } from "./components/shell";
import { AuditScreen } from "./screens/audit";
import { ConfigScreen } from "./screens/config";
import { DashboardScreen } from "./screens/dashboard";
import { GraphScreen } from "./screens/graph";
import { IdentityScreen } from "./screens/identity";
import { ObservabilityScreen } from "./screens/observability";
import { RbacScreen } from "./screens/rbac";
import { SelfServiceScreen } from "./screens/selfservice";
import { TenantsScreen } from "./screens/tenants";

const rootRoute = createRootRoute({ component: RootLayout });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/graph" as string });
  },
});

// biome-ignore lint/suspicious/noExplicitAny: screen components return ReactNode (some may early-return null)
const screen = (path: string, component: any) =>
  createRoute({ getParentRoute: () => rootRoute, path, component });

const routeTree = rootRoute.addChildren([
  indexRoute,
  screen("/dashboard", DashboardScreen),
  screen("/graph", GraphScreen),
  screen("/observability", ObservabilityScreen),
  screen("/tenants", TenantsScreen),
  screen("/identity", IdentityScreen),
  screen("/config", ConfigScreen),
  screen("/rbac", RbacScreen),
  screen("/audit", AuditScreen),
  screen("/selfservice", SelfServiceScreen),
]);

export const router = createRouter({ routeTree, defaultPreload: "intent" });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
