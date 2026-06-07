package data

// M is a loosely-typed JSON object. The identity & observability screens consume
// these arrays without strict typing, so we preserve the exact field shapes from
// data.ts using ordered map literals serialized as JSON objects.
type M = map[string]any

// CLIENTS — OAuth2 / OIDC clients registered with the IdP.
var CLIENTS = []M{
	{"id": "master-control-plane", "name": "Master Plane", "realm": "internal", "appType": "confidential", "grant": "authorization_code", "auth": "client_secret + PKCE", "scopes": []string{"openid", "profile", "admin"}, "audience": "mcp", "mtls": true, "ttl": 3600, "status": "active", "owner": "platform", "lastUsed": 0.4, "this": true},
	{"id": "svc-gateway", "name": "API Gateway", "realm": "internal", "appType": "service", "grant": "client_credentials", "auth": "mTLS", "scopes": []string{"gw.route", "idp.introspect"}, "audience": "mesh", "mtls": true, "ttl": 600, "status": "active", "owner": "platform", "lastUsed": 0.1},
	{"id": "svc-ecommerce", "name": "E-Commerce svc", "realm": "internal", "appType": "service", "grant": "client_credentials", "auth": "mTLS", "scopes": []string{"payment.charge", "keuangan.post", "idp.introspect"}, "audience": "mesh", "mtls": true, "ttl": 600, "status": "active", "owner": "commerce", "lastUsed": 0.2},
	{"id": "svc-ticketing", "name": "Ticketing svc", "realm": "internal", "appType": "service", "grant": "client_credentials", "auth": "mTLS", "scopes": []string{"payment.charge", "idp.introspect"}, "audience": "mesh", "mtls": true, "ttl": 600, "status": "active", "owner": "events", "lastUsed": 0.6},
	{"id": "svc-pos", "name": "POS svc", "realm": "internal", "appType": "service", "grant": "client_credentials", "auth": "mTLS", "scopes": []string{"payment.charge", "keuangan.post"}, "audience": "mesh", "mtls": true, "ttl": 600, "status": "active", "owner": "retail", "lastUsed": 1.2},
	{"id": "svc-keuangan", "name": "Keuangan svc", "realm": "internal", "appType": "service", "grant": "client_credentials", "auth": "mTLS", "scopes": []string{"akuntansi.post"}, "audience": "mesh", "mtls": true, "ttl": 600, "status": "active", "owner": "finance", "lastUsed": 3},
	{"id": "svc-payment", "name": "Payment svc", "realm": "internal", "appType": "service", "grant": "client_credentials", "auth": "mTLS", "scopes": []string{"idp.introspect"}, "audience": "pjp", "mtls": true, "ttl": 300, "status": "active", "owner": "payments", "lastUsed": 0.3, "pjp": true, "ro": true},
	{"id": "web-storefront", "name": "Storefront (web)", "realm": "external", "appType": "spa", "grant": "authorization_code", "auth": "PKCE (public)", "scopes": []string{"openid", "profile", "orders"}, "audience": "ecommerce", "mtls": false, "ttl": 900, "status": "active", "owner": "commerce", "redirect": []string{"https://shop.example.com/cb"}, "lastUsed": 0.05},
	{"id": "mobile-pos", "name": "POS Mobile", "realm": "external", "appType": "native", "grant": "authorization_code", "auth": "PKCE (public)", "scopes": []string{"openid", "pos.sale"}, "audience": "pos", "mtls": false, "ttl": 900, "status": "active", "owner": "retail", "redirect": []string{"posapp://auth/cb"}, "lastUsed": 0.2},
	{"id": "partner-portal", "name": "Partner Portal", "realm": "external", "appType": "web", "grant": "authorization_code", "auth": "client_secret + PKCE", "scopes": []string{"openid", "profile", "reports"}, "audience": "ops", "mtls": false, "ttl": 1800, "status": "active", "owner": "platform", "redirect": []string{"https://partners.example.com/oauth"}, "lastUsed": 2},
	{"id": "b2b-ingest", "name": "B2B Ingest API", "realm": "external", "appType": "service", "grant": "client_credentials", "auth": "client_secret + IP allowlist", "scopes": []string{"ecommerce.import"}, "audience": "ecommerce", "mtls": false, "ttl": 600, "status": "disabled", "owner": "commerce", "lastUsed": 168},
	{"id": "tiket-widget", "name": "Ticket Widget", "realm": "external", "appType": "spa", "grant": "authorization_code", "auth": "PKCE (public)", "scopes": []string{"openid", "ticket.reserve"}, "audience": "ticketing", "mtls": false, "ttl": 900, "status": "active", "owner": "events", "redirect": []string{"https://*.partner.id/widget"}, "lastUsed": 0.8},
}

// SESSIONS — active IdP sessions.
var SESSIONS = []M{
	{"id": "sess_7f3a2c", "sub": "dimas.prakoso", "role": "Platform Admin", "client": "master-control-plane", "ip": "10.42.0.7", "started": 41, "expires": 19, "mfa": true, "this": true},
	{"id": "sess_b91e04", "sub": "fauzan.h", "role": "SRE", "client": "master-control-plane", "ip": "10.42.1.3", "started": 128, "expires": 52, "mfa": true},
	{"id": "sess_2a7d18", "sub": "sari.wulandari", "role": "Tenant Manager", "client": "master-control-plane", "ip": "10.42.0.22", "started": 64, "expires": 36, "mfa": true},
	{"id": "sess_c0f5e9", "sub": "rina.melati", "role": "Compliance", "client": "partner-portal", "ip": "203.0.113.9", "started": 12, "expires": 48, "mfa": false},
	{"id": "sess_5d8b71", "sub": "ops.bot", "role": "SRE", "client": "svc-gateway", "ip": "10.42.2.1", "started": 6, "expires": 4, "mfa": false, "machine": true},
}

// ORGS — organizations (internal workforce + external merchant tenants).
var ORGS = []M{
	{"id": "org_workforce", "name": "Platform Workforce", "type": "internal", "status": "active", "users": 64, "primary": "platform.internal", "domains": []M{{"d": "platform.internal", "verified": true}, {"d": "masterplane.id", "verified": true}}, "created": "2022-08-01", "fed": []string{"Microsoft AD"}, "note": "Internal staff — SRE, admins, compliance."},
	{"id": "org_nusantara", "name": "Nusantara Retail Group", "type": "external", "status": "active", "users": 1840, "primary": "nusantara.co.id", "domains": []M{{"d": "nusantara.co.id", "verified": true}, {"d": "shop.nusantara.co.id", "verified": true}}, "created": "2023-02-14", "fed": []string{}, "note": "Merchant tenant · e-commerce + POS."},
	{"id": "org_garuda", "name": "Garuda Events", "type": "external", "status": "active", "users": 312, "primary": "garudaevents.id", "domains": []M{{"d": "garudaevents.id", "verified": true}}, "created": "2023-08-01", "fed": []string{"Google"}, "note": "Merchant tenant · ticketing."},
	{"id": "org_tirta", "name": "Tirta Finance", "type": "external", "status": "active", "users": 1320, "primary": "tirta.co.id", "domains": []M{{"d": "tirta.co.id", "verified": true}, {"d": "pay.tirta.co.id", "verified": false}}, "created": "2022-09-12", "fed": []string{"Partner SAML"}, "note": "Merchant tenant · finance + payment."},
	{"id": "org_kopikita", "name": "Kopi Kita Franchise", "type": "external", "status": "active", "users": 96, "primary": "kopikita.id", "domains": []M{{"d": "kopikita.id", "verified": true}}, "created": "2024-01-22", "fed": []string{}, "note": "Merchant tenant · POS franchise."},
	{"id": "org_bahari", "name": "Bahari Logistics", "type": "external", "status": "suspended", "users": 71, "primary": "bahari.co.id", "domains": []M{{"d": "bahari.co.id", "verified": false}}, "created": "2024-03-30", "fed": []string{}, "note": "Suspended — billing hold."},
}

// IDP_USERS — directory users.
var IDP_USERS = []M{
	{"id": "usr_dimas", "name": "Dimas Prakoso", "email": "dimas.prakoso@platform.internal", "org": "org_workforce", "kind": "member", "status": "active", "mfa": []string{"passkey", "totp"}, "groups": []string{"workforce-admins"}, "lastLogin": 0.3, "created": "2022-08-04", "you": true},
	{"id": "usr_fauzan", "name": "Fauzan Hidayat", "email": "fauzan.h@platform.internal", "org": "org_workforce", "kind": "member", "status": "active", "mfa": []string{"totp"}, "groups": []string{"sre"}, "lastLogin": 2, "created": "2022-09-15"},
	{"id": "usr_sari", "name": "Sari Wulandari", "email": "sari.w@platform.internal", "org": "org_workforce", "kind": "member", "status": "active", "mfa": []string{"passkey"}, "groups": []string{"support"}, "lastLogin": 1.2, "created": "2023-01-20"},
	{"id": "usr_rina", "name": "Rina Melati", "email": "rina.m@platform.internal", "org": "org_workforce", "kind": "member", "status": "active", "mfa": []string{"totp", "sms"}, "groups": []string{"auditors"}, "lastLogin": 5, "created": "2023-03-02"},
	{"id": "usr_temp", "name": "Temp Contractor", "email": "t.contractor@platform.internal", "org": "org_workforce", "kind": "member", "status": "locked", "mfa": []string{}, "groups": []string{}, "lastLogin": 720, "created": "2026-04-01"},
	{"id": "usr_andi", "name": "Andi Saputra", "email": "andi@nusantara.co.id", "org": "org_nusantara", "kind": "member", "status": "active", "mfa": []string{"totp"}, "groups": []string{"merchant-admins"}, "lastLogin": 0.8, "created": "2023-02-18"},
	{"id": "usr_maya", "name": "Maya Lestari", "email": "maya@nusantara.co.id", "org": "org_nusantara", "kind": "member", "status": "active", "mfa": []string{}, "groups": []string{"merchant-staff"}, "lastLogin": 3, "created": "2023-05-09"},
	{"id": "usr_budi", "name": "Budi Santoso", "email": "budi@garudaevents.id", "org": "org_garuda", "kind": "member", "status": "active", "mfa": []string{"passkey"}, "groups": []string{"merchant-admins"}, "lastLogin": 1.5, "created": "2023-08-03"},
	{"id": "usr_tirta1", "name": "Wati Kusuma", "email": "wati@tirta.co.id", "org": "org_tirta", "kind": "member", "status": "active", "mfa": []string{"totp", "passkey"}, "groups": []string{"merchant-admins"}, "lastLogin": 0.5, "created": "2022-09-14"},
	{"id": "usr_ingest", "name": "ingest-bot", "email": "svc+ingest@nusantara.co.id", "org": "org_nusantara", "kind": "service", "status": "active", "mfa": []string{}, "groups": []string{}, "lastLogin": 0.1, "created": "2023-06-01"},
}

// LOG_LINES — Loki-style log tail templates.
var LOG_LINES = []M{
	{"lvl": "info", "svc": "gateway", "msg": "GET /admin/health 200 4ms"},
	{"lvl": "info", "svc": "ecommerce", "msg": "order.created tenant=tn_8f2a91 amount=249000 IDR"},
	{"lvl": "warn", "svc": "ticketing", "msg": "upstream payment latency high p99=712ms"},
	{"lvl": "info", "svc": "idp", "msg": `token issued sub=dimas.prakoso scope="openid profile admin"`},
	{"lvl": "error", "svc": "ticketing", "msg": "circuit half-open: payment.settle retry 2/3"},
	{"lvl": "info", "svc": "pos", "msg": "shift.close terminal=POS-114 total=1.84M IDR"},
	{"lvl": "info", "svc": "payment", "msg": "settle.batch window=T+1 count=412 (read-only mirror)"},
	{"lvl": "debug", "svc": "redis", "msg": "session.set ttl=3600 key=sess:7f3a…"},
	{"lvl": "warn", "svc": "keuangan", "msg": "ledger lock approaching 23:00 WIB"},
	{"lvl": "info", "svc": "mcp-bff", "msg": "audit.append actor=sari.wulandari action=tenant.suspend"},
}

// TRACES — recent distributed traces.
var TRACES = []M{
	{"id": "d91a4f2c8e", "root": "gateway POST /checkout", "dur": 642, "spans": 14, "status": "ok", "svc": "ecommerce", "at": 12},
	{"id": "7b3e0a915d", "root": "gateway POST /ticket/reserve", "dur": 1840, "spans": 19, "status": "error", "svc": "ticketing", "at": 38},
	{"id": "a4c7e21b09", "root": "gateway POST /pos/sale", "dur": 204, "spans": 8, "status": "ok", "svc": "pos", "at": 51},
	{"id": "2f8d6c4a73", "root": "gateway GET /account/ledger", "dur": 312, "spans": 11, "status": "ok", "svc": "keuangan", "at": 73},
	{"id": "e0b91d5f6a", "root": "gateway POST /checkout", "dur": 588, "spans": 13, "status": "ok", "svc": "ecommerce", "at": 95},
}
