/* ============================================================
   MASTER PLANE — mock data + telemetry simulation
   Ported from the prototype's data.jsx. Exposed as the `MP` object
   so ported screens can call MP.* exactly like the original window.MP.*
   ============================================================ */

// ---------- shared types ----------
export type Status = "up" | "degraded" | "down" | "idle";
export type ServiceKind = "platform" | "domain" | "pjp";

export interface Service {
  id: string;
  name: string;
  domain: string;
  kind: ServiceKind;
  url: string;
  tier: number;
  status: Status;
  inst: number;
  region: string;
  ver: string;
  team: string;
  ro?: boolean;
  base?: { rps: number; err: number; p99: number };
  pos?: { x: number; y: number };
  edges?: [string, string][];
  forceStatus?: Status;
}

export interface SnapNode extends Service {
  pos: { x: number; y: number };
  rps: number;
  err: number;
  p99: number;
  cpu: number;
  mem: number;
}
export interface SnapEdge {
  from: string;
  to: string;
  rps: number;
  err: number;
  p99: number;
  status: Status;
}
export interface Snapshot {
  nodes: SnapNode[];
  edges: SnapEdge[];
  byId: Record<string, SnapNode>;
  at: number;
}
export interface AuditEvent {
  id: string;
  action: string;
  target: string;
  result: string;
  sev: string;
  actor: string;
  role: string;
  at: number;
  trace: string;
  ip: string;
}

// seeded prng for stable-ish but lively values
function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// ---- SERVICES / DOMAINS ----
// zone: business domain or platform plane. pjp = regulated payment, read-only.
const SERVICES: Service[] = [
  { id: "idp", name: "Identity Provider", domain: "identity", kind: "platform", url: "auth.internal", tier: 0, status: "up", inst: 3, region: "pve-a", ver: "4.2.1", team: "platform" },
  { id: "ecommerce", name: "E-Commerce", domain: "ecommerce", kind: "domain", url: "ecommerce.internal/admin", tier: 1, status: "up", inst: 6, region: "pve-a", ver: "12.8.0", team: "commerce" },
  { id: "ticketing", name: "Ticketing", domain: "ticketing", kind: "domain", url: "ticketing.internal/admin", tier: 1, status: "degraded", inst: 4, region: "pve-b", ver: "3.4.2", team: "events" },
  { id: "pos", name: "Point of Sale", domain: "pos", kind: "domain", url: "pos.internal/admin", tier: 1, status: "up", inst: 5, region: "pve-a", ver: "7.1.5", team: "retail" },
  { id: "keuangan", name: "Keuangan", domain: "keuangan", kind: "domain", url: "keuangan.internal/admin", tier: 1, status: "up", inst: 3, region: "pve-b", ver: "9.0.3", team: "finance" },
  { id: "akuntansi", name: "Akuntansi", domain: "akuntansi", kind: "domain", url: "akuntansi.internal/admin", tier: 2, status: "up", inst: 2, region: "pve-b", ver: "5.6.0", team: "finance" },
  { id: "payment", name: "Payment Gateway", domain: "payment", kind: "pjp", url: "payment.internal/admin", tier: 1, status: "up", inst: 4, region: "pve-pjp", ver: "2.2.0", team: "payments", ro: true },
  { id: "ops", name: "Ops Console", domain: "ops", kind: "domain", url: "ops.internal/admin", tier: 2, status: "up", inst: 2, region: "pve-a", ver: "1.9.4", team: "platform" },
  { id: "gateway", name: "API Gateway", domain: "edge", kind: "platform", url: "gw.internal", tier: 0, status: "up", inst: 4, region: "pve-a", ver: "1.31.0", team: "platform" },
  { id: "redis", name: "Session Store", domain: "platform", kind: "platform", url: "redis.internal", tier: 0, status: "up", inst: 3, region: "pve-a", ver: "7.2", team: "platform" },
];

// per-service live baselines (rps, error %, p99 ms)
const BASE: Record<string, { rps: number; err: number; p99: number }> = {
  idp: { rps: 420, err: 0.2, p99: 64 },
  ecommerce: { rps: 1280, err: 0.6, p99: 180 },
  ticketing: { rps: 540, err: 4.8, p99: 720 },
  pos: { rps: 760, err: 0.3, p99: 95 },
  keuangan: { rps: 210, err: 0.4, p99: 140 },
  akuntansi: { rps: 70, err: 0.1, p99: 110 },
  payment: { rps: 480, err: 0.5, p99: 160 },
  ops: { rps: 40, err: 0.2, p99: 80 },
  gateway: { rps: 3300, err: 0.7, p99: 48 },
  redis: { rps: 5200, err: 0.0, p99: 3 },
};

// ---- TOPOLOGY (edges = caller -> callee) ----
const EDGES: [string, string][] = [
  ["gateway", "idp"], ["gateway", "ecommerce"], ["gateway", "ticketing"], ["gateway", "pos"],
  ["gateway", "keuangan"], ["gateway", "ops"], ["gateway", "payment"],
  ["ecommerce", "idp"], ["ecommerce", "payment"], ["ecommerce", "keuangan"], ["ecommerce", "redis"],
  ["ticketing", "idp"], ["ticketing", "payment"], ["ticketing", "redis"],
  ["pos", "idp"], ["pos", "payment"], ["pos", "keuangan"],
  ["keuangan", "akuntansi"], ["keuangan", "idp"],
  ["payment", "idp"], ["ops", "idp"], ["ops", "redis"],
  ["idp", "redis"],
];

// fixed-ish layout positions (normalized 0..1) for the graph
const POS: Record<string, { x: number; y: number }> = {
  gateway: { x: 0.1, y: 0.5 },
  idp: { x: 0.5, y: 0.5 },
  redis: { x: 0.84, y: 0.78 },
  ecommerce: { x: 0.4, y: 0.16 },
  ticketing: { x: 0.66, y: 0.2 },
  pos: { x: 0.4, y: 0.84 },
  keuangan: { x: 0.7, y: 0.8 },
  akuntansi: { x: 0.9, y: 0.92 },
  payment: { x: 0.86, y: 0.36 },
  ops: { x: 0.66, y: 0.62 },
};

function healthOf(err: number, p99: number, base: { p99: number }): Status {
  if (err > 8 || p99 > base.p99 * 4) return "down";
  if (err > 2.5 || p99 > base.p99 * 2.2) return "degraded";
  return "up";
}

// produce a live snapshot of the whole topology with jittered RED metrics.
function snapshot(tick: number, extra?: Service[]): Snapshot {
  extra = extra || [];
  const r = rng(Math.floor(tick) + 7);
  const all = SERVICES.concat(extra);
  const baseOf = (s: Service) => BASE[s.id] || s.base || { rps: 140, err: 0.4, p99: 120 };
  const nodes: SnapNode[] = all.map((s) => {
    const b = baseOf(s);
    const wobble = 0.85 + r() * 0.3;
    let err = b.err * (0.6 + r() * 0.9);
    let p99 = b.p99 * (0.85 + r() * 0.4);
    if (s.id === "ticketing" && Math.floor(tick / 6) % 3 === 0) {
      err = 6 + r() * 5;
      p99 = b.p99 * (2 + r() * 2);
    }
    const status = s.forceStatus || healthOf(err, p99, b);
    return {
      ...s,
      status,
      pos: POS[s.id] || s.pos || { x: 0.5, y: 0.5 },
      rps: Math.round(b.rps * wobble),
      err: +err.toFixed(2),
      p99: Math.round(p99),
      cpu: Math.round(28 + r() * 48),
      mem: Math.round(40 + r() * 40),
    };
  });
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const allEdges = EDGES.concat(extra.flatMap((s) => s.edges || []));
  const edges: SnapEdge[] = allEdges
    .map(([a, b]) => {
      const src = byId[a];
      const dst = byId[b];
      if (!src || !dst) return null;
      const rps = Math.round(Math.min(src.rps, dst.rps) * (0.18 + r() * 0.35));
      const err = +(dst.err * (0.7 + r() * 0.6)).toFixed(2);
      return { from: a, to: b, rps, err, p99: dst.p99, status: dst.status };
    })
    .filter(Boolean) as SnapEdge[];
  return { nodes, edges, byId, at: Date.now() };
}

// open layout slots for runtime-registered services (normalized coords)
const FREE_SLOTS = [
  { x: 0.2, y: 0.3 }, { x: 0.3, y: 0.96 }, { x: 0.55, y: 0.96 },
  { x: 0.94, y: 0.52 }, { x: 0.5, y: 0.06 }, { x: 0.12, y: 0.74 },
  { x: 0.8, y: 0.96 }, { x: 0.06, y: 0.46 },
];

// timeseries for charts (n points)
function series(seed: number, n: number, lo: number, hi: number, vol: number): number[] {
  const r = rng(seed);
  let v = lo + r() * (hi - lo);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    v += (r() - 0.5) * vol;
    v = Math.max(lo, Math.min(hi, v));
    out.push(v);
  }
  return out;
}

// ---- TENANTS ----
const PLANS = ["Enterprise", "Growth", "Standard", "Trial"];
const TENANTS = [
  { id: "tn_8f2a91", name: "Nusantara Retail Group", plan: "Enterprise", status: "active", users: 1840, domains: ["ecommerce", "pos", "keuangan", "akuntansi", "payment"], region: "pve-a", created: "2023-02-14" },
  { id: "tn_3c77de", name: "Garuda Events", plan: "Growth", status: "active", users: 312, domains: ["ticketing", "payment", "keuangan"], region: "pve-b", created: "2023-08-01" },
  { id: "tn_a01b45", name: "Kopi Kita Franchise", plan: "Standard", status: "active", users: 96, domains: ["pos", "keuangan"], region: "pve-a", created: "2024-01-22" },
  { id: "tn_5d9c20", name: "Sentosa Mart", plan: "Growth", status: "active", users: 540, domains: ["ecommerce", "pos", "payment"], region: "pve-a", created: "2023-11-09" },
  { id: "tn_c4e188", name: "Bahari Logistics", plan: "Standard", status: "suspended", users: 71, domains: ["ops", "keuangan"], region: "pve-b", created: "2024-03-30" },
  { id: "tn_71fa3b", name: "Mega Tiket", plan: "Enterprise", status: "active", users: 980, domains: ["ticketing", "payment"], region: "pve-b", created: "2022-12-05" },
  { id: "tn_92be07", name: "Warung Digital", plan: "Trial", status: "active", users: 12, domains: ["pos"], region: "pve-a", created: "2024-05-18" },
  { id: "tn_e3d4f9", name: "Pasar Online ID", plan: "Growth", status: "active", users: 405, domains: ["ecommerce", "payment", "akuntansi"], region: "pve-a", created: "2023-06-27" },
  { id: "tn_0a6c54", name: "Tirta Finance", plan: "Enterprise", status: "active", users: 1320, domains: ["keuangan", "akuntansi", "payment"], region: "pve-b", created: "2022-09-12" },
  { id: "tn_bb19e2", name: "Langit Biru Travel", plan: "Trial", status: "pending", users: 4, domains: ["ticketing"], region: "pve-b", created: "2024-06-01" },
];

// ---- AUDIT ----
const ACTORS = [
  { name: "dimas.prakoso", role: "Platform Admin" },
  { name: "sari.wulandari", role: "Tenant Manager" },
  { name: "fauzan.h", role: "SRE" },
  { name: "mcp-system", role: "System" },
  { name: "rina.melati", role: "Compliance" },
];
const AUDIT_TPL = [
  { action: "config.update", target: "ecommerce/rate_limit.rps", result: "success", sev: "write" },
  { action: "tenant.suspend", target: "tn_c4e188", result: "success", sev: "critical" },
  { action: "service.disable", target: "akuntansi:replica-2", result: "success", sev: "critical" },
  { action: "rbac.grant", target: "role:tenant-manager → sari.wulandari", result: "success", sev: "write" },
  { action: "config.update", target: "idp/token_ttl", result: "success", sev: "write" },
  { action: "tenant.create", target: "tn_bb19e2", result: "success", sev: "write" },
  { action: "config.read", target: "payment/*", result: "denied", sev: "read" },
  { action: "auth.login", target: "master-plane", result: "success", sev: "read" },
  { action: "service.restart", target: "ticketing:pve-b", result: "success", sev: "write" },
  { action: "config.update", target: "gateway/cors.allowlist", result: "success", sev: "write" },
  { action: "rbac.revoke", target: "role:sre → temp.contractor", result: "success", sev: "write" },
  { action: "tenant.update", target: "tn_5d9c20/plan → Growth", result: "success", sev: "write" },
  { action: "config.update", target: "payment/*", result: "denied", sev: "critical" },
  { action: "export.audit", target: "audit/2026-05", result: "success", sev: "read" },
];
function buildAudit(n: number): AuditEvent[] {
  const r = rng(99);
  const out: AuditEvent[] = [];
  let t = Date.now();
  for (let i = 0; i < n; i++) {
    const tpl = AUDIT_TPL[Math.floor(r() * AUDIT_TPL.length)];
    const actor = ACTORS[Math.floor(r() * ACTORS.length)];
    t -= Math.floor(40000 + r() * 900000);
    out.push({
      id: `evt_${1000000 + i}`,
      ...tpl,
      actor: actor.name,
      role: actor.role,
      at: t,
      trace: `4bf92f${Math.floor(r() * 1e10).toString(16).padStart(10, "0").slice(0, 10)}`,
      ip: `10.42.${Math.floor(r() * 6)}.${Math.floor(r() * 254)}`,
    });
  }
  return out;
}

// ---- CONFIG ----
const CONFIG = [
  { ns: "gateway", key: "cors.allowlist", val: '["https://*.internal"]', type: "json", env: "prod", editable: true, by: "dimas.prakoso", at: "2026-05-28" },
  { ns: "gateway", key: "rate_limit.rps", val: "2000", type: "int", env: "prod", editable: true, by: "fauzan.h", at: "2026-05-30" },
  { ns: "idp", key: "token_ttl", val: "3600", type: "int", env: "prod", editable: true, by: "dimas.prakoso", at: "2026-05-31" },
  { ns: "idp", key: "pkce.required", val: "true", type: "bool", env: "prod", editable: true, by: "mcp-system", at: "2026-04-02" },
  { ns: "idp", key: "session.cookie", val: "httpOnly; Secure; SameSite=Lax", type: "string", env: "prod", editable: false, by: "mcp-system", at: "2026-04-02" },
  { ns: "ecommerce", key: "rate_limit.rps", val: "1500", type: "int", env: "prod", editable: true, by: "sari.wulandari", at: "2026-05-29" },
  { ns: "ecommerce", key: "feature.checkout_v2", val: "true", type: "bool", env: "prod", editable: true, by: "dimas.prakoso", at: "2026-05-12" },
  { ns: "ticketing", key: "queue.max_depth", val: "10000", type: "int", env: "prod", editable: true, by: "fauzan.h", at: "2026-05-21" },
  { ns: "payment", key: "pjp.mode", val: "read-only", type: "enum", env: "prod", editable: false, by: "compliance", at: "2026-01-01", locked: true },
  { ns: "payment", key: "settlement.window", val: "T+1", type: "enum", env: "prod", editable: false, by: "compliance", at: "2026-01-01", locked: true },
  { ns: "keuangan", key: "ledger.lock_hour", val: "23", type: "int", env: "prod", editable: true, by: "dimas.prakoso", at: "2026-05-04" },
  { ns: "mcp", key: "audit.retention_days", val: "2555", type: "int", env: "prod", editable: false, by: "compliance", at: "2026-01-01", locked: true },
];

// ---- RBAC ----
const PERMS = [
  { group: "Services", items: ["service.read", "service.register", "service.restart", "service.disable"] },
  { group: "Tenants", items: ["tenant.read", "tenant.create", "tenant.suspend"] },
  { group: "Identity", items: ["identity.read", "identity.org.manage", "identity.user.manage", "identity.user.impersonate", "identity.client.register", "identity.session.revoke", "identity.policy.write"] },
  { group: "Config", items: ["config.read", "config.write", "config.write.payment"] },
  { group: "Audit", items: ["audit.read", "audit.export"] },
  { group: "RBAC", items: ["rbac.read", "rbac.grant"] },
];
const ROLES = [
  { id: "platform-admin", name: "Platform Admin", members: 3, color: "accent", desc: "Full management-plane control across all non-PJP domains.", grants: { "service.read": 1, "service.register": 1, "service.restart": 1, "service.disable": 1, "tenant.read": 1, "tenant.create": 1, "tenant.suspend": 1, "identity.read": 1, "identity.org.manage": 1, "identity.user.manage": 1, "identity.user.impersonate": 1, "identity.client.register": 1, "identity.session.revoke": 1, "identity.policy.write": 1, "config.read": 1, "config.write": 1, "config.write.payment": 0, "audit.read": 1, "audit.export": 1, "rbac.read": 1, "rbac.grant": 1 } },
  { id: "sre", name: "SRE", members: 5, color: "info", desc: "Operate & remediate services; no tenant or RBAC mutation.", grants: { "service.read": 1, "service.register": 1, "service.restart": 1, "service.disable": 1, "tenant.read": 1, "tenant.create": 0, "tenant.suspend": 0, "identity.read": 1, "identity.org.manage": 0, "identity.user.manage": 0, "identity.user.impersonate": 0, "identity.client.register": 0, "identity.session.revoke": 1, "identity.policy.write": 0, "config.read": 1, "config.write": 1, "config.write.payment": 0, "audit.read": 1, "audit.export": 0, "rbac.read": 1, "rbac.grant": 0 } },
  { id: "tenant-manager", name: "Tenant Manager", members: 4, color: "up", desc: "Manage tenant lifecycle; read-only on infra.", grants: { "service.read": 1, "service.register": 0, "service.restart": 0, "service.disable": 0, "tenant.read": 1, "tenant.create": 1, "tenant.suspend": 1, "identity.read": 1, "identity.org.manage": 0, "identity.user.manage": 1, "identity.user.impersonate": 0, "identity.client.register": 0, "identity.session.revoke": 0, "identity.policy.write": 0, "config.read": 1, "config.write": 0, "config.write.payment": 0, "audit.read": 1, "audit.export": 0, "rbac.read": 0, "rbac.grant": 0 } },
  { id: "compliance", name: "Compliance", members: 2, color: "degraded", desc: "Read audit & PJP zone; export evidence. No mutation.", grants: { "service.read": 1, "service.register": 0, "service.restart": 0, "service.disable": 0, "tenant.read": 1, "tenant.create": 0, "tenant.suspend": 0, "identity.read": 1, "identity.client.register": 0, "identity.session.revoke": 0, "identity.policy.write": 0, "config.read": 1, "config.write": 0, "config.write.payment": 0, "audit.read": 1, "audit.export": 1, "rbac.read": 1, "rbac.grant": 0 } },
  { id: "viewer", name: "Read-Only", members: 11, color: "idle", desc: "Observe everything; change nothing. Default-deny on all writes.", grants: { "service.read": 1, "service.register": 0, "service.restart": 0, "service.disable": 0, "tenant.read": 1, "tenant.create": 0, "tenant.suspend": 0, "identity.read": 1, "identity.client.register": 0, "identity.session.revoke": 0, "identity.policy.write": 0, "config.read": 1, "config.write": 0, "config.write.payment": 0, "audit.read": 1, "audit.export": 0, "rbac.read": 1, "rbac.grant": 0 } },
];

// ---- LOGS (Loki tail) ----
const LOG_LINES = [
  { lvl: "info", svc: "gateway", msg: "GET /admin/health 200 4ms" },
  { lvl: "info", svc: "ecommerce", msg: "order.created tenant=tn_8f2a91 amount=249000 IDR" },
  { lvl: "warn", svc: "ticketing", msg: "upstream payment latency high p99=712ms" },
  { lvl: "info", svc: "idp", msg: 'token issued sub=dimas.prakoso scope="openid profile admin"' },
  { lvl: "error", svc: "ticketing", msg: "circuit half-open: payment.settle retry 2/3" },
  { lvl: "info", svc: "pos", msg: "shift.close terminal=POS-114 total=1.84M IDR" },
  { lvl: "info", svc: "payment", msg: "settle.batch window=T+1 count=412 (read-only mirror)" },
  { lvl: "debug", svc: "redis", msg: "session.set ttl=3600 key=sess:7f3a…" },
  { lvl: "warn", svc: "keuangan", msg: "ledger lock approaching 23:00 WIB" },
  { lvl: "info", svc: "mcp-bff", msg: "audit.append actor=sari.wulandari action=tenant.suspend" },
];

// ---- TRACES ----
const TRACES = [
  { id: "d91a4f2c8e", root: "gateway POST /checkout", dur: 642, spans: 14, status: "ok", svc: "ecommerce", at: 12 },
  { id: "7b3e0a915d", root: "gateway POST /ticket/reserve", dur: 1840, spans: 19, status: "error", svc: "ticketing", at: 38 },
  { id: "a4c7e21b09", root: "gateway POST /pos/sale", dur: 204, spans: 8, status: "ok", svc: "pos", at: 51 },
  { id: "2f8d6c4a73", root: "gateway GET /account/ledger", dur: 312, spans: 11, status: "ok", svc: "keuangan", at: 73 },
  { id: "e0b91d5f6a", root: "gateway POST /checkout", dur: 588, spans: 13, status: "ok", svc: "ecommerce", at: 95 },
];
const SPAN_TREE = [
  { svc: "gateway", op: "POST /ticket/reserve", t0: 0, dur: 1840, depth: 0, status: "error" },
  { svc: "ticketing", op: "reserve.handle", t0: 18, dur: 1798, depth: 1, status: "error" },
  { svc: "idp", op: "token.introspect", t0: 26, dur: 41, depth: 2, status: "ok" },
  { svc: "redis", op: "seat.lock", t0: 78, dur: 6, depth: 2, status: "ok" },
  { svc: "ticketing", op: "inventory.check", t0: 96, dur: 120, depth: 2, status: "ok" },
  { svc: "payment", op: "settle.authorize", t0: 230, dur: 1560, depth: 2, status: "error" },
  { svc: "payment", op: "pjp.upstream.call", t0: 260, dur: 1490, depth: 3, status: "error" },
  { svc: "ticketing", op: "compensate.release", t0: 1800, dur: 32, depth: 1, status: "ok" },
];

// ============================================================
//  IDENTITY & ACCESS — MCP as the management plane OVER the IdP
// ============================================================
const CLIENTS = [
  { id: "master-control-plane", name: "Master Plane", realm: "internal", appType: "confidential", grant: "authorization_code", auth: "client_secret + PKCE", scopes: ["openid", "profile", "admin"], audience: "mcp", mtls: true, ttl: 3600, status: "active", owner: "platform", lastUsed: 0.4, this: true },
  { id: "svc-gateway", name: "API Gateway", realm: "internal", appType: "service", grant: "client_credentials", auth: "mTLS", scopes: ["gw.route", "idp.introspect"], audience: "mesh", mtls: true, ttl: 600, status: "active", owner: "platform", lastUsed: 0.1 },
  { id: "svc-ecommerce", name: "E-Commerce svc", realm: "internal", appType: "service", grant: "client_credentials", auth: "mTLS", scopes: ["payment.charge", "keuangan.post", "idp.introspect"], audience: "mesh", mtls: true, ttl: 600, status: "active", owner: "commerce", lastUsed: 0.2 },
  { id: "svc-ticketing", name: "Ticketing svc", realm: "internal", appType: "service", grant: "client_credentials", auth: "mTLS", scopes: ["payment.charge", "idp.introspect"], audience: "mesh", mtls: true, ttl: 600, status: "active", owner: "events", lastUsed: 0.6 },
  { id: "svc-pos", name: "POS svc", realm: "internal", appType: "service", grant: "client_credentials", auth: "mTLS", scopes: ["payment.charge", "keuangan.post"], audience: "mesh", mtls: true, ttl: 600, status: "active", owner: "retail", lastUsed: 1.2 },
  { id: "svc-keuangan", name: "Keuangan svc", realm: "internal", appType: "service", grant: "client_credentials", auth: "mTLS", scopes: ["akuntansi.post"], audience: "mesh", mtls: true, ttl: 600, status: "active", owner: "finance", lastUsed: 3 },
  { id: "svc-payment", name: "Payment svc", realm: "internal", appType: "service", grant: "client_credentials", auth: "mTLS", scopes: ["idp.introspect"], audience: "pjp", mtls: true, ttl: 300, status: "active", owner: "payments", lastUsed: 0.3, pjp: true, ro: true },
  { id: "web-storefront", name: "Storefront (web)", realm: "external", appType: "spa", grant: "authorization_code", auth: "PKCE (public)", scopes: ["openid", "profile", "orders"], audience: "ecommerce", mtls: false, ttl: 900, status: "active", owner: "commerce", redirect: ["https://shop.example.com/cb"], lastUsed: 0.05 },
  { id: "mobile-pos", name: "POS Mobile", realm: "external", appType: "native", grant: "authorization_code", auth: "PKCE (public)", scopes: ["openid", "pos.sale"], audience: "pos", mtls: false, ttl: 900, status: "active", owner: "retail", redirect: ["posapp://auth/cb"], lastUsed: 0.2 },
  { id: "partner-portal", name: "Partner Portal", realm: "external", appType: "web", grant: "authorization_code", auth: "client_secret + PKCE", scopes: ["openid", "profile", "reports"], audience: "ops", mtls: false, ttl: 1800, status: "active", owner: "platform", redirect: ["https://partners.example.com/oauth"], lastUsed: 2 },
  { id: "b2b-ingest", name: "B2B Ingest API", realm: "external", appType: "service", grant: "client_credentials", auth: "client_secret + IP allowlist", scopes: ["ecommerce.import"], audience: "ecommerce", mtls: false, ttl: 600, status: "disabled", owner: "commerce", lastUsed: 168 },
  { id: "tiket-widget", name: "Ticket Widget", realm: "external", appType: "spa", grant: "authorization_code", auth: "PKCE (public)", scopes: ["openid", "ticket.reserve"], audience: "ticketing", mtls: false, ttl: 900, status: "active", owner: "events", redirect: ["https://*.partner.id/widget"], lastUsed: 0.8 },
];

const SESSIONS = [
  { id: "sess_7f3a2c", sub: "dimas.prakoso", role: "Platform Admin", client: "master-control-plane", ip: "10.42.0.7", started: 41, expires: 19, mfa: true, this: true },
  { id: "sess_b91e04", sub: "fauzan.h", role: "SRE", client: "master-control-plane", ip: "10.42.1.3", started: 128, expires: 52, mfa: true },
  { id: "sess_2a7d18", sub: "sari.wulandari", role: "Tenant Manager", client: "master-control-plane", ip: "10.42.0.22", started: 64, expires: 36, mfa: true },
  { id: "sess_c0f5e9", sub: "rina.melati", role: "Compliance", client: "partner-portal", ip: "203.0.113.9", started: 12, expires: 48, mfa: false },
  { id: "sess_5d8b71", sub: "ops.bot", role: "SRE", client: "svc-gateway", ip: "10.42.2.1", started: 6, expires: 4, mfa: false, machine: true },
];

const KEYS = [
  { kid: "mp-2026-05", alg: "RS256", use: "sig", status: "active", created: "2026-05-01", expires: "2026-08-01" },
  { kid: "mp-2026-08", alg: "RS256", use: "sig", status: "next", created: "2026-05-28", expires: "2026-11-01" },
  { kid: "mp-2026-02", alg: "RS256", use: "sig", status: "retired", created: "2026-02-01", expires: "2026-05-01" },
];

const POLICY = [
  { key: "pkce.required", val: "true", kind: "bool", scope: "external", locked: true, note: "All public clients must use PKCE S256." },
  { key: "allowed_grants", val: "auth_code, client_credentials, refresh_token", kind: "list", scope: "global", locked: true, note: "Implicit & password grants disabled." },
  { key: "access_token.ttl", val: "3600s", kind: "dur", scope: "global", locked: false, note: "Short-lived access tokens." },
  { key: "refresh_token.ttl", val: "30d", kind: "dur", scope: "external", locked: false, note: "Rotating refresh tokens." },
  { key: "mtls.internal", val: "required", kind: "enum", scope: "internal", locked: true, note: "Mutual TLS for all machine clients." },
  { key: "mfa.admin_roles", val: "required", kind: "enum", scope: "internal", locked: false, note: "MFA enforced for Platform Admin & SRE." },
  { key: "session.cookie", val: "httpOnly; Secure; SameSite=Lax", kind: "string", scope: "mcp", locked: true, note: "No tokens in the browser." },
  { key: "token.audience_bound", val: "true", kind: "bool", scope: "global", locked: true, note: "Tokens scoped to a single audience." },
];

// ---- ORGANIZATIONS ----
const ORGS = [
  { id: "org_workforce", name: "Platform Workforce", type: "internal", status: "active", users: 64, primary: "platform.internal", domains: [{ d: "platform.internal", verified: true }, { d: "masterplane.id", verified: true }], created: "2022-08-01", fed: ["Microsoft AD"], note: "Internal staff — SRE, admins, compliance." },
  { id: "org_nusantara", name: "Nusantara Retail Group", type: "external", status: "active", users: 1840, primary: "nusantara.co.id", domains: [{ d: "nusantara.co.id", verified: true }, { d: "shop.nusantara.co.id", verified: true }], created: "2023-02-14", fed: [], note: "Merchant tenant · e-commerce + POS." },
  { id: "org_garuda", name: "Garuda Events", type: "external", status: "active", users: 312, primary: "garudaevents.id", domains: [{ d: "garudaevents.id", verified: true }], created: "2023-08-01", fed: ["Google"], note: "Merchant tenant · ticketing." },
  { id: "org_tirta", name: "Tirta Finance", type: "external", status: "active", users: 1320, primary: "tirta.co.id", domains: [{ d: "tirta.co.id", verified: true }, { d: "pay.tirta.co.id", verified: false }], created: "2022-09-12", fed: ["Partner SAML"], note: "Merchant tenant · finance + payment." },
  { id: "org_kopikita", name: "Kopi Kita Franchise", type: "external", status: "active", users: 96, primary: "kopikita.id", domains: [{ d: "kopikita.id", verified: true }], created: "2024-01-22", fed: [], note: "Merchant tenant · POS franchise." },
  { id: "org_bahari", name: "Bahari Logistics", type: "external", status: "suspended", users: 71, primary: "bahari.co.id", domains: [{ d: "bahari.co.id", verified: false }], created: "2024-03-30", fed: [], note: "Suspended — billing hold." },
];

const IDP_USERS = [
  { id: "usr_dimas", name: "Dimas Prakoso", email: "dimas.prakoso@platform.internal", org: "org_workforce", kind: "member", status: "active", mfa: ["passkey", "totp"], groups: ["workforce-admins"], lastLogin: 0.3, created: "2022-08-04", you: true },
  { id: "usr_fauzan", name: "Fauzan Hidayat", email: "fauzan.h@platform.internal", org: "org_workforce", kind: "member", status: "active", mfa: ["totp"], groups: ["sre"], lastLogin: 2, created: "2022-09-15" },
  { id: "usr_sari", name: "Sari Wulandari", email: "sari.w@platform.internal", org: "org_workforce", kind: "member", status: "active", mfa: ["passkey"], groups: ["support"], lastLogin: 1.2, created: "2023-01-20" },
  { id: "usr_rina", name: "Rina Melati", email: "rina.m@platform.internal", org: "org_workforce", kind: "member", status: "active", mfa: ["totp", "sms"], groups: ["auditors"], lastLogin: 5, created: "2023-03-02" },
  { id: "usr_temp", name: "Temp Contractor", email: "t.contractor@platform.internal", org: "org_workforce", kind: "member", status: "locked", mfa: [], groups: [], lastLogin: 720, created: "2026-04-01" },
  { id: "usr_andi", name: "Andi Saputra", email: "andi@nusantara.co.id", org: "org_nusantara", kind: "member", status: "active", mfa: ["totp"], groups: ["merchant-admins"], lastLogin: 0.8, created: "2023-02-18" },
  { id: "usr_maya", name: "Maya Lestari", email: "maya@nusantara.co.id", org: "org_nusantara", kind: "member", status: "active", mfa: [], groups: ["merchant-staff"], lastLogin: 3, created: "2023-05-09" },
  { id: "usr_budi", name: "Budi Santoso", email: "budi@garudaevents.id", org: "org_garuda", kind: "member", status: "active", mfa: ["passkey"], groups: ["merchant-admins"], lastLogin: 1.5, created: "2023-08-03" },
  { id: "usr_tirta1", name: "Wati Kusuma", email: "wati@tirta.co.id", org: "org_tirta", kind: "member", status: "active", mfa: ["totp", "passkey"], groups: ["merchant-admins"], lastLogin: 0.5, created: "2022-09-14" },
  { id: "usr_ingest", name: "ingest-bot", email: "svc+ingest@nusantara.co.id", org: "org_nusantara", kind: "service", status: "active", mfa: [], groups: [], lastLogin: 0.1, created: "2023-06-01" },
];

const IDP_GROUPS = [
  { id: "workforce-admins", name: "Workforce Admins", org: "internal", members: 3, scopes: ["openid", "profile", "admin"], desc: "Internal platform administrators." },
  { id: "sre", name: "SRE", org: "internal", members: 5, scopes: ["openid", "profile", "ops.read", "ops.write"], desc: "Site reliability engineers." },
  { id: "support", name: "Support", org: "internal", members: 4, scopes: ["openid", "profile", "support.impersonate"], desc: "Customer support — can impersonate with consent." },
  { id: "auditors", name: "Auditors", org: "internal", members: 2, scopes: ["openid", "audit.read"], desc: "Compliance & audit." },
  { id: "merchant-admins", name: "Merchant Admins", org: "external", members: 38, scopes: ["openid", "profile", "merchant.manage"], desc: "Tenant admins (per external org)." },
  { id: "merchant-staff", name: "Merchant Staff", org: "external", members: 412, scopes: ["openid", "profile"], desc: "Tenant end-users." },
];

const SCOPES = [
  { id: "openid", desc: "OIDC sign-in", kind: "standard" },
  { id: "profile", desc: "Name, locale, picture", kind: "standard" },
  { id: "email", desc: "Email address", kind: "standard" },
  { id: "admin", desc: "Master Plane admin surface", kind: "sensitive" },
  { id: "merchant.manage", desc: "Manage own tenant settings", kind: "tenant" },
  { id: "payment.charge", desc: "Initiate charges (PJP-gated)", kind: "sensitive" },
  { id: "support.impersonate", desc: "Act on behalf of a user", kind: "sensitive" },
  { id: "audit.read", desc: "Read audit ledger", kind: "tenant" },
];

const AUTH_METHODS = [
  { id: "password", name: "Password", on: true, desc: "Username + password with breach check", locked: false },
  { id: "passkey", name: "Passkey / FIDO2", on: true, desc: "Passwordless WebAuthn — preferred", locked: false },
  { id: "magic", name: "Magic link", on: false, desc: "Email one-time link", locked: false },
  { id: "social", name: "Social login", on: true, desc: "Google, Apple", locked: false },
];
const MFA_METHODS = [
  { id: "webauthn", name: "WebAuthn / Passkey", on: true, policy: "preferred" },
  { id: "totp", name: "Authenticator (TOTP)", on: true, policy: "allowed" },
  { id: "sms", name: "SMS OTP", on: true, policy: "fallback" },
  { id: "email", name: "Email OTP", on: false, policy: "off" },
];
const PASSWORD_POLICY = [
  { k: "Minimum length", v: "12 characters" },
  { k: "Complexity", v: "Upper + lower + number" },
  { k: "Breach check", v: "HaveIBeenPwned k-anon" },
  { k: "Rotation", v: "Not forced (NIST)" },
  { k: "Reuse history", v: "Last 5 blocked" },
  { k: "Lockout", v: "5 attempts · 15m" },
];
const FEDERATION = [
  { id: "google", name: "Google", proto: "OIDC", kind: "social", status: "active", orgs: "all", users: 1240 },
  { id: "apple", name: "Apple", proto: "OIDC", kind: "social", status: "disabled", orgs: "all", users: 0 },
  { id: "msad", name: "Microsoft AD", proto: "LDAP", kind: "connector", status: "active", orgs: "org_workforce", users: 64 },
  { id: "partner-saml", name: "Tirta Partner IdP", proto: "SAML 2.0", kind: "upstream", status: "active", orgs: "org_tirta", users: 1320 },
  { id: "okta", name: "Okta (staging)", proto: "OIDC", kind: "upstream", status: "pending", orgs: "org_garuda", users: 0 },
];
const BRANDING = [
  { org: "Platform Workforce", logo: "MP", color: "#5B5BF5", email: "no-reply@platform.internal", custom: true },
  { org: "Nusantara Retail Group", logo: "NR", color: "#1F8A5B", email: "auth@nusantara.co.id", custom: true },
  { org: "Garuda Events", logo: "GE", color: "#D97757", email: "login@garudaevents.id", custom: true },
  { org: "Tirta Finance", logo: "TF", color: "#2A6FDB", email: "id@tirta.co.id", custom: false },
];

const SEC_POLICY = [
  { key: "lockout.threshold", val: "5 attempts", kind: "int", note: "Failed logins before lock", locked: false },
  { key: "lockout.window", val: "15 min", kind: "dur", note: "Auto-unlock window", locked: false },
  { key: "ratelimit.token", val: "60 / min / ip", kind: "rate", note: "Token endpoint throttle", locked: false },
  { key: "cors.allowed_origins", val: "https://*.internal, https://*.example.com", kind: "list", note: "Allowed web origins", locked: false },
  { key: "session.absolute_ttl", val: "8h", kind: "dur", note: "Hard session cap", locked: true },
  { key: "pjp.audit_immutable", val: "true", kind: "bool", note: "PJP append-only audit", locked: true },
];

function idStats() {
  return {
    activeUsers: 3680,
    loginsToday: 12840,
    activeSessions: 1294,
    failures24h: 213,
    mfaAdoption: 78,
    loginsSeries: series(51, 14, 9000, 14000, 1400),
    failSeries: series(52, 14, 80, 320, 70),
    methodSplit: [["Passkey", 46, "var(--accent)"], ["Password", 38, "var(--info)"], ["Social", 16, "var(--up)"]] as [string, number, string][],
  };
}

const ME = { name: "Dimas Prakoso", email: "dimas.prakoso@platform.internal", phone: "+62 812 •••• 4471", org: "Platform Workforce", locale: "id-ID", mfa: ["passkey", "totp"] };
const CONSENTS = [
  { client: "Master Plane", scopes: ["openid", "profile", "admin"], granted: "2026-05-01", firstParty: true },
  { client: "Partner Portal", scopes: ["openid", "profile", "reports"], granted: "2026-04-18", firstParty: false },
  { client: "Storefront (web)", scopes: ["openid", "profile", "orders"], granted: "2026-03-22", firstParty: false },
];
const MY_SESSIONS = [
  { dev: "MacBook Pro · Chrome", loc: "Jakarta, ID", ip: "10.42.0.7", started: 41, current: true },
  { dev: "iPhone 15 · Safari", loc: "Jakarta, ID", ip: "103.20.•••.4", started: 360, current: false },
  { dev: "Windows · Edge", loc: "Bandung, ID", ip: "180.250.•••.9", started: 2880, current: false },
];
const MY_ACTIVITY = [
  { evt: "Signed in", detail: "Passkey · MacBook Pro", at: 0.3, ok: true },
  { evt: "MFA challenge passed", detail: "WebAuthn", at: 0.3, ok: true },
  { evt: "Consent granted", detail: "Partner Portal · reports", at: 336, ok: true },
  { evt: "Password changed", detail: "self-service", at: 720, ok: true },
  { evt: "Sign-in blocked", detail: "unknown device · Surabaya", at: 745, ok: false },
];

const fmt = {
  n: (v: number) => v.toLocaleString("en-US"),
  ms: (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(2)}s` : `${Math.round(v)}ms`),
  ago: (t: number) => {
    const s = Math.floor((Date.now() - t) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  },
  clock: (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour12: false }),
  date: (t: number) => new Date(t).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" }),
};

export const MP = {
  SERVICES, BASE, EDGES, POS, snapshot, series, healthOf, FREE_SLOTS,
  TENANTS, PLANS, buildAudit, CONFIG, PERMS, ROLES, LOG_LINES, TRACES, SPAN_TREE, ACTORS,
  CLIENTS, SESSIONS, KEYS, POLICY,
  ORGS, IDP_USERS, IDP_GROUPS, SCOPES, AUTH_METHODS, MFA_METHODS, PASSWORD_POLICY,
  FEDERATION, BRANDING, SEC_POLICY, idStats, ME, CONSENTS, MY_SESSIONS, MY_ACTIVITY,
  fmt,
};

export type MPType = typeof MP;
