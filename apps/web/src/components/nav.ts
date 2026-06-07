/* nav model + screen titles — shared by shell + command palette */
export interface NavItem {
  id: string;
  label: string;
  icon: string;
  perm?: string;
  group: "Operate" | "Govern" | "Account";
  badge?: string;
}

export const NAV: NavItem[] = [
  { id: "dashboard", label: "Health", icon: "grid", perm: "service.read", group: "Operate" },
  { id: "graph", label: "Service graph", icon: "share", perm: "service.read", group: "Operate", badge: "live" },
  { id: "observability", label: "Observability", icon: "pulse", perm: "service.read", group: "Operate" },
  { id: "tenants", label: "Tenants", icon: "users", perm: "tenant.read", group: "Govern" },
  { id: "identity", label: "Identity", icon: "key", perm: "identity.read", group: "Govern" },
  { id: "config", label: "Config", icon: "sliders", perm: "config.read", group: "Govern" },
  { id: "rbac", label: "Access", icon: "shield", perm: "rbac.read", group: "Govern" },
  { id: "audit", label: "Audit", icon: "scroll", perm: "audit.read", group: "Govern" },
  { id: "selfservice", label: "Self-service", icon: "users", group: "Account" },
];

export const TITLES: Record<string, [string, string]> = {
  dashboard: ["Service Health", "Registry & live status across every plane"],
  graph: ["Realtime Service Graph", "Live topology · RED metrics · read-only"],
  observability: ["Observability", "Metrics, logs & traces"],
  tenants: ["Tenant Management", "Lifecycle via IdP admin API"],
  identity: ["Identity & Access", "IdP console · orgs, users, apps, auth & security"],
  config: ["Centralized Config", "Versioned & audited"],
  rbac: ["Access Control", "Roles, permissions & default-deny"],
  audit: ["Audit Ledger", "Append-only record of every action"],
  selfservice: ["Self-Service Portal", "End-user account — separate from the admin console"],
};
