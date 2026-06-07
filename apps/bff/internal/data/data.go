// Package data ports the Master Plane mock data + domain model from
// apps/web/src/lib/data.ts into Go. Field names/JSON casing match
// packages/api-client/src/types.ts so the same TS client works unchanged.
package data

// Status of a node/edge in the service graph.
type Status = string

// ServiceKind classifies a service: platform, domain, or pjp (regulated).
type ServiceKind = string

// Service is a registry entry. JSON shape mirrors the TS Service interface.
type Service struct {
	ID     string      `json:"id"`
	Name   string      `json:"name"`
	Domain string      `json:"domain"`
	Kind   ServiceKind `json:"kind"`
	URL    string      `json:"url"`
	Tier   int         `json:"tier"`
	Inst   int         `json:"inst"`
	Region string      `json:"region"`
	Ver    string      `json:"ver"`
	Team   string      `json:"team"`
	RO     bool        `json:"ro,omitempty"`
}

// Baseline holds per-service RED metric baselines (rps, error %, p99 ms).
type Baseline struct {
	RPS float64
	Err float64
	P99 float64
}

// Tenant mirrors the TS Tenant interface.
type Tenant struct {
	ID      string   `json:"id"`
	Name    string   `json:"name"`
	Plan    string   `json:"plan"`
	Status  string   `json:"status"`
	Users   int      `json:"users"`
	Domains []string `json:"domains"`
	Region  string   `json:"region"`
	Created string   `json:"created"`
}

// AuditEvent mirrors the TS AuditEvent interface. `at` is unix-millis.
type AuditEvent struct {
	ID     string `json:"id"`
	Action string `json:"action"`
	Target string `json:"target"`
	Result string `json:"result"`
	Sev    string `json:"sev"`
	Actor  string `json:"actor"`
	Role   string `json:"role"`
	At     int64  `json:"at"`
	Trace  string `json:"trace"`
	IP     string `json:"ip"`
}

// Role mirrors the TS Role interface. grants is perm->0/1.
type Role struct {
	ID      string         `json:"id"`
	Name    string         `json:"name"`
	Members int            `json:"members"`
	Color   string         `json:"color"`
	Desc    string         `json:"desc"`
	Grants  map[string]int `json:"grants"`
}

// ConfigEntry mirrors the TS ConfigEntry interface.
type ConfigEntry struct {
	NS       string `json:"ns"`
	Key      string `json:"key"`
	Val      string `json:"val"`
	Type     string `json:"type"`
	Env      string `json:"env"`
	Editable bool   `json:"editable"`
	By       string `json:"by"`
	At       string `json:"at"`
	Locked   bool   `json:"locked,omitempty"`
}

// PermGroup groups permission identifiers for the RBAC matrix UI.
type PermGroup struct {
	Group string   `json:"group"`
	Items []string `json:"items"`
}

// Pos is a normalized 0..1 graph layout coordinate.
type Pos struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
}

// ---- SERVICES ----
var SERVICES = []Service{
	{ID: "idp", Name: "Identity Provider", Domain: "identity", Kind: "platform", URL: "auth.internal", Tier: 0, Inst: 3, Region: "pve-a", Ver: "4.2.1", Team: "platform"},
	{ID: "ecommerce", Name: "E-Commerce", Domain: "ecommerce", Kind: "domain", URL: "ecommerce.internal/admin", Tier: 1, Inst: 6, Region: "pve-a", Ver: "12.8.0", Team: "commerce"},
	{ID: "ticketing", Name: "Ticketing", Domain: "ticketing", Kind: "domain", URL: "ticketing.internal/admin", Tier: 1, Inst: 4, Region: "pve-b", Ver: "3.4.2", Team: "events"},
	{ID: "pos", Name: "Point of Sale", Domain: "pos", Kind: "domain", URL: "pos.internal/admin", Tier: 1, Inst: 5, Region: "pve-a", Ver: "7.1.5", Team: "retail"},
	{ID: "keuangan", Name: "Keuangan", Domain: "keuangan", Kind: "domain", URL: "keuangan.internal/admin", Tier: 1, Inst: 3, Region: "pve-b", Ver: "9.0.3", Team: "finance"},
	{ID: "akuntansi", Name: "Akuntansi", Domain: "akuntansi", Kind: "domain", URL: "akuntansi.internal/admin", Tier: 2, Inst: 2, Region: "pve-b", Ver: "5.6.0", Team: "finance"},
	{ID: "payment", Name: "Payment Gateway", Domain: "payment", Kind: "pjp", URL: "payment.internal/admin", Tier: 1, Inst: 4, Region: "pve-pjp", Ver: "2.2.0", Team: "payments", RO: true},
	{ID: "ops", Name: "Ops Console", Domain: "ops", Kind: "domain", URL: "ops.internal/admin", Tier: 2, Inst: 2, Region: "pve-a", Ver: "1.9.4", Team: "platform"},
	{ID: "gateway", Name: "API Gateway", Domain: "edge", Kind: "platform", URL: "gw.internal", Tier: 0, Inst: 4, Region: "pve-a", Ver: "1.31.0", Team: "platform"},
	{ID: "redis", Name: "Session Store", Domain: "platform", Kind: "platform", URL: "redis.internal", Tier: 0, Inst: 3, Region: "pve-a", Ver: "7.2", Team: "platform"},
}

// BASE per-service live baselines.
var BASE = map[string]Baseline{
	"idp":       {RPS: 420, Err: 0.2, P99: 64},
	"ecommerce": {RPS: 1280, Err: 0.6, P99: 180},
	"ticketing": {RPS: 540, Err: 4.8, P99: 720},
	"pos":       {RPS: 760, Err: 0.3, P99: 95},
	"keuangan":  {RPS: 210, Err: 0.4, P99: 140},
	"akuntansi": {RPS: 70, Err: 0.1, P99: 110},
	"payment":   {RPS: 480, Err: 0.5, P99: 160},
	"ops":       {RPS: 40, Err: 0.2, P99: 80},
	"gateway":   {RPS: 3300, Err: 0.7, P99: 48},
	"redis":     {RPS: 5200, Err: 0.0, P99: 3},
}

// EDGES are caller->callee topology pairs.
var EDGES = [][2]string{
	{"gateway", "idp"}, {"gateway", "ecommerce"}, {"gateway", "ticketing"}, {"gateway", "pos"},
	{"gateway", "keuangan"}, {"gateway", "ops"}, {"gateway", "payment"},
	{"ecommerce", "idp"}, {"ecommerce", "payment"}, {"ecommerce", "keuangan"}, {"ecommerce", "redis"},
	{"ticketing", "idp"}, {"ticketing", "payment"}, {"ticketing", "redis"},
	{"pos", "idp"}, {"pos", "payment"}, {"pos", "keuangan"},
	{"keuangan", "akuntansi"}, {"keuangan", "idp"},
	{"payment", "idp"}, {"ops", "idp"}, {"ops", "redis"},
	{"idp", "redis"},
}

// POS fixed graph layout positions (normalized 0..1).
var POS = map[string]Pos{
	"gateway":   {X: 0.1, Y: 0.5},
	"idp":       {X: 0.5, Y: 0.5},
	"redis":     {X: 0.84, Y: 0.78},
	"ecommerce": {X: 0.4, Y: 0.16},
	"ticketing": {X: 0.66, Y: 0.2},
	"pos":       {X: 0.4, Y: 0.84},
	"keuangan":  {X: 0.7, Y: 0.8},
	"akuntansi": {X: 0.9, Y: 0.92},
	"payment":   {X: 0.86, Y: 0.36},
	"ops":       {X: 0.66, Y: 0.62},
}

// ---- TENANTS ----
var TENANTS = []Tenant{
	{ID: "tn_8f2a91", Name: "Nusantara Retail Group", Plan: "Enterprise", Status: "active", Users: 1840, Domains: []string{"ecommerce", "pos", "keuangan", "akuntansi", "payment"}, Region: "pve-a", Created: "2023-02-14"},
	{ID: "tn_3c77de", Name: "Garuda Events", Plan: "Growth", Status: "active", Users: 312, Domains: []string{"ticketing", "payment", "keuangan"}, Region: "pve-b", Created: "2023-08-01"},
	{ID: "tn_a01b45", Name: "Kopi Kita Franchise", Plan: "Standard", Status: "active", Users: 96, Domains: []string{"pos", "keuangan"}, Region: "pve-a", Created: "2024-01-22"},
	{ID: "tn_5d9c20", Name: "Sentosa Mart", Plan: "Growth", Status: "active", Users: 540, Domains: []string{"ecommerce", "pos", "payment"}, Region: "pve-a", Created: "2023-11-09"},
	{ID: "tn_c4e188", Name: "Bahari Logistics", Plan: "Standard", Status: "suspended", Users: 71, Domains: []string{"ops", "keuangan"}, Region: "pve-b", Created: "2024-03-30"},
	{ID: "tn_71fa3b", Name: "Mega Tiket", Plan: "Enterprise", Status: "active", Users: 980, Domains: []string{"ticketing", "payment"}, Region: "pve-b", Created: "2022-12-05"},
	{ID: "tn_92be07", Name: "Warung Digital", Plan: "Trial", Status: "active", Users: 12, Domains: []string{"pos"}, Region: "pve-a", Created: "2024-05-18"},
	{ID: "tn_e3d4f9", Name: "Pasar Online ID", Plan: "Growth", Status: "active", Users: 405, Domains: []string{"ecommerce", "payment", "akuntansi"}, Region: "pve-a", Created: "2023-06-27"},
	{ID: "tn_0a6c54", Name: "Tirta Finance", Plan: "Enterprise", Status: "active", Users: 1320, Domains: []string{"keuangan", "akuntansi", "payment"}, Region: "pve-b", Created: "2022-09-12"},
	{ID: "tn_bb19e2", Name: "Langit Biru Travel", Plan: "Trial", Status: "pending", Users: 4, Domains: []string{"ticketing"}, Region: "pve-b", Created: "2024-06-01"},
}

// PLANS available tenant plans.
var PLANS = []string{"Enterprise", "Growth", "Standard", "Trial"}

// ---- AUDIT seed ----

// Actor is a seeded audit actor.
type Actor struct {
	Name string
	Role string
}

// ACTORS seed actors for synthetic audit events.
var ACTORS = []Actor{
	{Name: "dimas.prakoso", Role: "Platform Admin"},
	{Name: "sari.wulandari", Role: "Tenant Manager"},
	{Name: "fauzan.h", Role: "SRE"},
	{Name: "mcp-system", Role: "System"},
	{Name: "rina.melati", Role: "Compliance"},
}

// AuditTemplate is a seed action/target/result/sev tuple.
type AuditTemplate struct {
	Action string
	Target string
	Result string
	Sev    string
}

// AUDIT_TPL seed templates for synthetic audit events.
var AUDIT_TPL = []AuditTemplate{
	{"config.update", "ecommerce/rate_limit.rps", "success", "write"},
	{"tenant.suspend", "tn_c4e188", "success", "critical"},
	{"service.disable", "akuntansi:replica-2", "success", "critical"},
	{"rbac.grant", "role:tenant-manager → sari.wulandari", "success", "write"},
	{"config.update", "idp/token_ttl", "success", "write"},
	{"tenant.create", "tn_bb19e2", "success", "write"},
	{"config.read", "payment/*", "denied", "read"},
	{"auth.login", "master-plane", "success", "read"},
	{"service.restart", "ticketing:pve-b", "success", "write"},
	{"config.update", "gateway/cors.allowlist", "success", "write"},
	{"rbac.revoke", "role:sre → temp.contractor", "success", "write"},
	{"tenant.update", "tn_5d9c20/plan → Growth", "success", "write"},
	{"config.update", "payment/*", "denied", "critical"},
	{"export.audit", "audit/2026-05", "success", "read"},
}

// ---- CONFIG ----
var CONFIG = []ConfigEntry{
	{NS: "gateway", Key: "cors.allowlist", Val: `["https://*.internal"]`, Type: "json", Env: "prod", Editable: true, By: "dimas.prakoso", At: "2026-05-28"},
	{NS: "gateway", Key: "rate_limit.rps", Val: "2000", Type: "int", Env: "prod", Editable: true, By: "fauzan.h", At: "2026-05-30"},
	{NS: "idp", Key: "token_ttl", Val: "3600", Type: "int", Env: "prod", Editable: true, By: "dimas.prakoso", At: "2026-05-31"},
	{NS: "idp", Key: "pkce.required", Val: "true", Type: "bool", Env: "prod", Editable: true, By: "mcp-system", At: "2026-04-02"},
	{NS: "idp", Key: "session.cookie", Val: "httpOnly; Secure; SameSite=Lax", Type: "string", Env: "prod", Editable: false, By: "mcp-system", At: "2026-04-02"},
	{NS: "ecommerce", Key: "rate_limit.rps", Val: "1500", Type: "int", Env: "prod", Editable: true, By: "sari.wulandari", At: "2026-05-29"},
	{NS: "ecommerce", Key: "feature.checkout_v2", Val: "true", Type: "bool", Env: "prod", Editable: true, By: "dimas.prakoso", At: "2026-05-12"},
	{NS: "ticketing", Key: "queue.max_depth", Val: "10000", Type: "int", Env: "prod", Editable: true, By: "fauzan.h", At: "2026-05-21"},
	{NS: "payment", Key: "pjp.mode", Val: "read-only", Type: "enum", Env: "prod", Editable: false, By: "compliance", At: "2026-01-01", Locked: true},
	{NS: "payment", Key: "settlement.window", Val: "T+1", Type: "enum", Env: "prod", Editable: false, By: "compliance", At: "2026-01-01", Locked: true},
	{NS: "keuangan", Key: "ledger.lock_hour", Val: "23", Type: "int", Env: "prod", Editable: true, By: "dimas.prakoso", At: "2026-05-04"},
	{NS: "mcp", Key: "audit.retention_days", Val: "2555", Type: "int", Env: "prod", Editable: false, By: "compliance", At: "2026-01-01", Locked: true},
}

// ---- RBAC ----
var PERMS = []PermGroup{
	{Group: "Services", Items: []string{"service.read", "service.register", "service.restart", "service.disable"}},
	{Group: "Tenants", Items: []string{"tenant.read", "tenant.create", "tenant.suspend"}},
	{Group: "Identity", Items: []string{"identity.read", "identity.org.manage", "identity.user.manage", "identity.user.impersonate", "identity.client.register", "identity.session.revoke", "identity.policy.write"}},
	{Group: "Config", Items: []string{"config.read", "config.write", "config.write.payment"}},
	{Group: "Audit", Items: []string{"audit.read", "audit.export"}},
	{Group: "RBAC", Items: []string{"rbac.read", "rbac.grant"}},
}

// ROLES with their permission grants (perm->0/1).
var ROLES = []Role{
	{ID: "platform-admin", Name: "Platform Admin", Members: 3, Color: "accent", Desc: "Full management-plane control across all non-PJP domains.", Grants: map[string]int{"service.read": 1, "service.register": 1, "service.restart": 1, "service.disable": 1, "tenant.read": 1, "tenant.create": 1, "tenant.suspend": 1, "identity.read": 1, "identity.org.manage": 1, "identity.user.manage": 1, "identity.user.impersonate": 1, "identity.client.register": 1, "identity.session.revoke": 1, "identity.policy.write": 1, "config.read": 1, "config.write": 1, "config.write.payment": 0, "audit.read": 1, "audit.export": 1, "rbac.read": 1, "rbac.grant": 1}},
	{ID: "sre", Name: "SRE", Members: 5, Color: "info", Desc: "Operate & remediate services; no tenant or RBAC mutation.", Grants: map[string]int{"service.read": 1, "service.register": 1, "service.restart": 1, "service.disable": 1, "tenant.read": 1, "tenant.create": 0, "tenant.suspend": 0, "identity.read": 1, "identity.org.manage": 0, "identity.user.manage": 0, "identity.user.impersonate": 0, "identity.client.register": 0, "identity.session.revoke": 1, "identity.policy.write": 0, "config.read": 1, "config.write": 1, "config.write.payment": 0, "audit.read": 1, "audit.export": 0, "rbac.read": 1, "rbac.grant": 0}},
	{ID: "tenant-manager", Name: "Tenant Manager", Members: 4, Color: "up", Desc: "Manage tenant lifecycle; read-only on infra.", Grants: map[string]int{"service.read": 1, "service.register": 0, "service.restart": 0, "service.disable": 0, "tenant.read": 1, "tenant.create": 1, "tenant.suspend": 1, "identity.read": 1, "identity.org.manage": 0, "identity.user.manage": 1, "identity.user.impersonate": 0, "identity.client.register": 0, "identity.session.revoke": 0, "identity.policy.write": 0, "config.read": 1, "config.write": 0, "config.write.payment": 0, "audit.read": 1, "audit.export": 0, "rbac.read": 0, "rbac.grant": 0}},
	{ID: "compliance", Name: "Compliance", Members: 2, Color: "degraded", Desc: "Read audit & PJP zone; export evidence. No mutation.", Grants: map[string]int{"service.read": 1, "service.register": 0, "service.restart": 0, "service.disable": 0, "tenant.read": 1, "tenant.create": 0, "tenant.suspend": 0, "identity.read": 1, "identity.client.register": 0, "identity.session.revoke": 0, "identity.policy.write": 0, "config.read": 1, "config.write": 0, "config.write.payment": 0, "audit.read": 1, "audit.export": 1, "rbac.read": 1, "rbac.grant": 0}},
	{ID: "viewer", Name: "Read-Only", Members: 11, Color: "idle", Desc: "Observe everything; change nothing. Default-deny on all writes.", Grants: map[string]int{"service.read": 1, "service.register": 0, "service.restart": 0, "service.disable": 0, "tenant.read": 1, "tenant.create": 0, "tenant.suspend": 0, "identity.read": 1, "identity.client.register": 0, "identity.session.revoke": 0, "identity.policy.write": 0, "config.read": 1, "config.write": 0, "config.write.payment": 0, "audit.read": 1, "audit.export": 0, "rbac.read": 1, "rbac.grant": 0}},
}

// RoleByID returns the Role with the given id, and whether it exists.
func RoleByID(id string) (Role, bool) {
	for _, r := range ROLES {
		if r.ID == id {
			return r, true
		}
	}
	return Role{}, false
}

// ConfigByKey returns the ConfigEntry index for ns/key, or -1.
func ConfigIndex(ns, key string) int {
	for i, c := range CONFIG {
		if c.NS == ns && c.Key == key {
			return i
		}
	}
	return -1
}
