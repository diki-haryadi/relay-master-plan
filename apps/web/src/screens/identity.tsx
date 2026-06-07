/* ============================================================
   MASTER PLANE — Identity & Access console
   Ported from: screen-identity.jsx + identity-overview.jsx
                + identity-users.jsx + identity-auth.jsx
   Single-file, no window.* globals, no React. namespace,
   data from store + MP, shared UI from ../components/ui.
   ============================================================ */
import { useState, useEffect, useMemo, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { MP } from "../lib/data";
import { useCan, useStore } from "../lib/store";
import {
  Icon,
  Badge,
  Stat,
  Panel,
  Avatar,
  Mini,
  Toggle,
  AreaChart,
} from "../components/ui";

/* ── helpers ────────────────────────────────────────────── */
const APP_TYPE_LABEL: Record<string, string> = {
  service: "Machine (m2m)",
  spa: "SPA (public)",
  native: "Native (public)",
  web: "Web server",
  confidential: "Confidential",
};

function FieldI({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="col" style={{ gap: 7 }}>
      <span className="eyebrow">{label}</span>
      {children}
    </label>
  );
}

function DRow({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="row between" style={{ gap: 12 }}>
      <span className="faint" style={{ fontSize: 12, flex: "none" }}>{k}</span>
      <span className={`elip ${mono ? "mono" : ""}`} style={{ fontSize: 12, textAlign: "right" }}>{v}</span>
    </div>
  );
}

/* ================================================================
   EXPORTED SCREEN
   ================================================================ */
export function IdentityScreen() {
  const clients = useStore((s) => s.clients);
  const setClients = useStore((s) => s.setClients);
  const sessions = useStore((s) => s.sessions);
  const setSessions = useStore((s) => s.setSessions);
  const orgs = useStore((s) => s.orgs);
  const setOrgs = useStore((s) => s.setOrgs);
  const users = useStore((s) => s.idpUsers);
  const setUsers = useStore((s) => s.setIdpUsers);
  const pushAudit = useStore((s) => s.pushAudit);
  const can = useCan();
  const setImpersonating = useStore((s) => s.setImpersonating);
  const navigate = useNavigate();
  const go = (r: string) => navigate({ to: `/${r}` });
  const onImpersonate = (u: any) => setImpersonating({ name: u.name, email: u.email });

  const [tab, setTab] = useState("overview");
  const TABS: [string, string, string][] = [
    ["overview", "Overview", "grid"],
    ["organizations", "Organizations", "globe"],
    ["users", "Users & access", "users"],
    ["applications", "Applications", "box"],
    ["authentication", "Authentication", "key"],
    ["security", "Security & audit", "shield"],
  ];

  return (
    <div className="col" style={{ height: "100%", minHeight: 0, gap: "var(--gap)" }}>
      <div className="row between wrap" style={{ flex: "none", gap: 8 }}>
        <div className="seg" style={{ flexWrap: "wrap", height: "auto" }}>
          {TABS.map(([k, l, ic]) => (
            <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
              <Icon name={ic} size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />{l}
            </button>
          ))}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className="tag"><Icon name="globe" size={11} /> idp · auth.internal</span>
          <span className="tag"><Icon name="check" size={11} /> OIDC discovery ok</span>
        </div>
      </div>

      {tab === "overview" && <OverviewTab go={setTab} />}
      {tab === "organizations" && <OrganizationsTab orgs={orgs} setOrgs={setOrgs} users={users} pushAudit={pushAudit} can={can} />}
      {tab === "users" && <UsersTab users={users} setUsers={setUsers} orgs={orgs} pushAudit={pushAudit} can={can} onImpersonate={onImpersonate} />}
      {tab === "applications" && <ClientsTab clients={clients} setClients={setClients} pushAudit={pushAudit} can={can} />}
      {tab === "authentication" && <AuthenticationTab pushAudit={pushAudit} can={can} />}
      {tab === "security" && <SecurityTab sessions={sessions} setSessions={setSessions} pushAudit={pushAudit} can={can} go={go} />}
    </div>
  );
}

/* ================================================================
   OVERVIEW TAB  (from identity-overview.jsx)
   ================================================================ */
function OverviewTab({ go }: { go: (tab: string) => void }) {
  const s = useMemo(() => MP.idStats(), []);
  return (
    <div className="scroll-y" style={{ flex: 1, display: "flex", flexDirection: "column", gap: "var(--gap)" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: "var(--gap)" }}>
        <Stat label="Active users (30d)" value={MP.fmt.n(s.activeUsers)} color="var(--accent)" sub="across all organizations" />
        <Stat label="Logins today" value={MP.fmt.n(s.loginsToday)} status="up" spark={s.loginsSeries} color="var(--up)" />
        <Stat label="Active sessions" value={MP.fmt.n(s.activeSessions)} sub="server-side · Redis" />
        <Stat label="Failed logins (24h)" value={s.failures24h} color="var(--degraded)" spark={s.failSeries} sub="lockout after 5" />
        <div className="card" style={{ padding: "var(--pad)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div className="row between"><span className="eyebrow">MFA adoption</span><Badge status="up">{s.mfaAdoption}%</Badge></div>
          <div className="meter" style={{ marginTop: 12 }}><i style={{ width: s.mfaAdoption + "%", background: "var(--up)" }} /></div>
          <div className="faint" style={{ fontSize: 11, marginTop: 7 }}>required for admin roles</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "var(--gap)" }}>
        <Panel title="Logins per day" sub="from IdP event store · 14 days" icon="pulse"
          right={
            <span className="row" style={{ gap: 10 }}>
              <span className="row faint" style={{ gap: 6, fontSize: 11 }}><span className="dot" style={{ background: "var(--up)" }} />success</span>
              <span className="row" style={{ gap: 6, fontSize: 11 }}><span className="dot" style={{ background: "var(--degraded)" }} />failed</span>
            </span>
          }>
          <div style={{ padding: "14px var(--pad) var(--pad)" }}>
            <div style={{ position: "relative" }}>
              <AreaChart data={s.loginsSeries} h={150} color="var(--up)" />
              <div style={{ position: "absolute", inset: 0, opacity: 0.9 }}>
                <AreaChart data={s.failSeries.map((v) => v * 8)} h={150} color="var(--degraded)" />
              </div>
            </div>
            <div className="row between faint mono" style={{ fontSize: 10, marginTop: 6 }}><span>-14d</span><span>today</span></div>
          </div>
        </Panel>
        <Panel title="Login methods" sub="last 24h" icon="key">
          <div className="col" style={{ padding: "var(--pad)", gap: 14 }}>
            <Donut3 data={s.methodSplit} />
            <div className="col" style={{ gap: 8 }}>
              {s.methodSplit.map(([l, v, c]) => (
                <div key={l} className="row between">
                  <span className="row" style={{ gap: 8, fontSize: 12.5 }}><span className="dot" style={{ background: c }} />{l}</span>
                  <span className="mono tnum faint">{v}%</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Recent security signals" icon="bell" right={<button className="btn sm" onClick={() => go("security")}><Icon name="shield" size={12} /> Security & audit</button>}>
        <div className="col" style={{ padding: "var(--pad)", gap: 8 }}>
          {([
            ["warn", "23 failed logins from 1 IP", "org_nusantara · rate-limited automatically", "4m ago"],
            ["info", "New passkey enrolled", "wati@tirta.co.id", "18m ago"],
            ["warn", "Sign-in blocked · unknown device", "temp.contractor — account locked", "1h ago"],
            ["info", "Upstream SAML connector verified", "Tirta Partner IdP", "3h ago"],
          ] as [string, string, string, string][]).map((r, i) => (
            <div key={i} className="row between" style={{ padding: "9px 11px", borderRadius: "var(--r)", border: `1px solid ${r[0] === "warn" ? "var(--degraded-soft)" : "var(--border-soft)"}`, background: r[0] === "warn" ? "var(--degraded-soft)" : "var(--surface-2)" }}>
              <span className="row" style={{ gap: 10 }}>
                <Icon name={r[0] === "warn" ? "warn" : "check"} size={15} style={{ color: r[0] === "warn" ? "var(--degraded)" : "var(--up)" }} />
                <div className="col"><span style={{ fontSize: 12.5, fontWeight: 600 }}>{r[1]}</span><span className="faint" style={{ fontSize: 11 }}>{r[2]}</span></div>
              </span>
              <span className="faint tnum" style={{ fontSize: 11 }}>{r[3]}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Donut3({ data }: { data: [string, number, string][] }) {
  const total = data.reduce((a, d) => a + d[1], 0);
  let acc = 0;
  const R = 46, C = 2 * Math.PI * R;
  return (
    <div className="center">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--surface-3)" strokeWidth="13" />
        {data.map(([l, v, col]) => {
          const frac = v / total, dash = frac * C, off = acc * C;
          acc += frac;
          return (
            <circle key={l} cx="60" cy="60" r={R} fill="none" stroke={col} strokeWidth="13"
              strokeDasharray={`${dash} ${C - dash}`} strokeDashoffset={-off}
              transform="rotate(-90 60 60)" />
          );
        })}
        <text x="60" y="65" textAnchor="middle" className="mono" style={{ fontSize: 18, fontWeight: 700, fill: "var(--text)" }}>{data[0][1]}%</text>
      </svg>
    </div>
  );
}

/* ================================================================
   ORGANIZATIONS TAB  (from identity-overview.jsx)
   ================================================================ */
function OrganizationsTab({ orgs, setOrgs, users, pushAudit, can }: any) {
  const [filter, setFilter] = useState("all");
  const [sel, setSel] = useState<any>(null);
  const [modal, setModal] = useState(false);
  const rows = orgs.filter((o: any) => filter === "all" || o.type === filter);

  const toggle = (o: any) => {
    const next = o.status === "suspended" ? "active" : "suspended";
    setOrgs((prev: any[]) => prev.map((x: any) => x.id === o.id ? { ...x, status: next } : x));
    pushAudit(next === "suspended" ? "identity.org.suspend" : "identity.org.activate", o.id, "critical");
    setSel((s: any) => s && s.id === o.id ? { ...s, status: next } : s);
  };
  const create = (data: any) => {
    const o = { id: "org_" + Math.random().toString(16).slice(2, 7), name: data.name, type: data.type, status: "active", users: 0, primary: data.primary, domains: [{ d: data.primary, verified: false }], created: new Date().toISOString().slice(0, 10), fed: [], note: data.type === "internal" ? "Internal workforce org." : "External merchant tenant." };
    setOrgs((prev: any[]) => [o, ...prev]);
    pushAudit("identity.org.create", o.id, "write");
    setModal(false);
  };

  const internal = orgs.filter((o: any) => o.type === "internal").length;
  const external = orgs.filter((o: any) => o.type === "external").length;

  return (
    <div style={{ display: "grid", gridTemplateColumns: sel ? "1fr 340px" : "1fr", gap: "var(--gap)", flex: 1, minHeight: 0 }}>
      <Panel title="Organizations" sub="internal workforce vs external merchant tenants" icon="globe"
        right={
          <div className="row" style={{ gap: 8 }}>
            <span className="tag"><span className="dot" style={{ background: "var(--accent)" }} />{internal} internal</span>
            <span className="tag"><span className="dot" style={{ background: "var(--info)" }} />{external} external</span>
            <div className="seg">{[["all", "All"], ["internal", "Internal"], ["external", "External"]].map(([k, l]) => <button key={k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{l}</button>)}</div>
            <button className="btn sm primary" disabled={!can("identity.org.manage")} onClick={() => setModal(true)} title={!can("identity.org.manage") ? "Requires identity.org.manage" : ""}><Icon name="plus" size={13} /> New org</button>
          </div>
        }>
        <div className="scroll-y" style={{ flex: 1 }}>
          <table className="tbl">
            <thead><tr><th>Organization</th><th>Type</th><th>Status</th><th style={{ textAlign: "right" }}>Users</th><th>Primary domain</th><th>Verified</th><th>Federation</th><th></th></tr></thead>
            <tbody>
              {rows.map((o: any) => {
                const verified = o.domains.filter((d: any) => d.verified).length;
                return (
                  <tr key={o.id} className={sel && sel.id === o.id ? "sel" : ""} onClick={() => setSel(o)} style={{ cursor: "pointer" }}>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <span style={{ width: 28, height: 28, borderRadius: 8, flex: "none", display: "grid", placeItems: "center", background: o.type === "internal" ? "var(--accent-soft)" : "var(--info-soft)", color: o.type === "internal" ? "var(--accent)" : "var(--info)" }}><Icon name={o.type === "internal" ? "shield" : "globe"} size={15} /></span>
                        <div className="col"><span style={{ fontWeight: 600 }}>{o.name}</span><span className="faint mono" style={{ fontSize: 10.5 }}>{o.id}</span></div>
                      </div>
                    </td>
                    <td><span className={`badge ${o.type === "internal" ? "accent" : "info"}`}>{o.type}</span></td>
                    <td><Badge status={o.status === "active" ? "up" : "down"}>{o.status}</Badge></td>
                    <td className="mono tnum" style={{ textAlign: "right" }}>{MP.fmt.n(o.users)}</td>
                    <td className="mono" style={{ fontSize: 11.5 }}>{o.primary}</td>
                    <td><span className="row" style={{ gap: 5, fontSize: 11.5, color: verified === o.domains.length ? "var(--up)" : "var(--degraded)" }}><Icon name={verified === o.domains.length ? "check" : "warn"} size={13} />{verified}/{o.domains.length}</span></td>
                    <td><span className="faint" style={{ fontSize: 11 }}>{o.fed.length ? o.fed.join(", ") : "—"}</span></td>
                    <td><Icon name="chevR" size={15} className="faint" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
      {sel && <OrgDetail o={sel} users={users} onClose={() => setSel(null)} onToggle={() => toggle(sel)} can={can} />}
      {modal && <NewOrgModal orgs={orgs} onClose={() => setModal(false)} onCreate={create} />}
    </div>
  );
}

function OrgDetail({ o, users, onClose, onToggle, can }: any) {
  const members = users.filter((u: any) => u.org === o.id);
  return (
    <aside className="card fade-in" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div className="row between" style={{ padding: "var(--pad)", borderBottom: "1px solid var(--border)" }}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>Organization</span>
        <button className="iconbtn" onClick={onClose}><Icon name="x" size={16} /></button>
      </div>
      <div className="scroll-y" style={{ flex: 1, padding: "var(--pad)", display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="row" style={{ gap: 11 }}>
          <span style={{ width: 42, height: 42, borderRadius: 11, flex: "none", display: "grid", placeItems: "center", background: o.type === "internal" ? "var(--accent-soft)" : "var(--info-soft)", color: o.type === "internal" ? "var(--accent)" : "var(--info)" }}><Icon name={o.type === "internal" ? "shield" : "globe"} size={21} /></span>
          <div className="col"><span style={{ fontWeight: 600, fontSize: 15 }}>{o.name}</span><span className="faint mono" style={{ fontSize: 11 }}>{o.id}</span></div>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          <span className={`badge ${o.type === "internal" ? "accent" : "info"}`}>{o.type}</span>
          <Badge status={o.status === "active" ? "up" : "down"}>{o.status}</Badge>
        </div>
        <div className="faint" style={{ fontSize: 12, lineHeight: 1.5 }}>{o.note}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <Mini label="Members" value={MP.fmt.n(o.users)} />
          <Mini label="Created" value={o.created} />
        </div>
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Verified domains</div>
          <div className="col" style={{ gap: 6 }}>
            {o.domains.map((d: any) => (
              <div key={d.d} className="row between" style={{ padding: "7px 10px", borderRadius: "var(--r-sm)", border: "1px solid var(--border-soft)", background: "var(--surface-2)" }}>
                <span className="mono" style={{ fontSize: 11.5 }}>{d.d}</span>
                {d.verified ? <Badge status="up"><Icon name="check" size={10} />verified</Badge> : <span className="badge degraded">pending DNS</span>}
              </div>
            ))}
          </div>
        </div>
        {o.fed.length > 0 && (
          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Federation</div>
            <div className="row wrap" style={{ gap: 6 }}>{o.fed.map((f: string) => <span key={f} className="tag"><Icon name="share" size={10} />{f}</span>)}</div>
          </div>
        )}
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Members · showing {Math.min(4, members.length)} of {members.length}</div>
          <div className="col" style={{ gap: 5 }}>
            {members.slice(0, 4).map((u: any) => (
              <div key={u.id} className="row" style={{ gap: 8 }}><Avatar name={u.name} size={22} /><span style={{ fontSize: 12 }}>{u.name}</span></div>
            ))}
          </div>
        </div>
      </div>
      <div className="row" style={{ gap: 8, padding: "var(--pad)", borderTop: "1px solid var(--border)" }}>
        <button className="btn grow"><Icon name="sliders" size={13} /> Settings</button>
        <button className="btn danger grow" disabled={!can("identity.org.manage")} onClick={onToggle}>{o.status === "suspended" ? "Reactivate" : "Suspend"}</button>
      </div>
    </aside>
  );
}

function NewOrgModal({ orgs, onClose, onCreate }: any) {
  const [type, setType] = useState("external");
  const [name, setName] = useState("");
  const [primary, setPrimary] = useState("");
  const ready = name.trim() && primary.trim();
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgb(0 0 0 / 0.5)", backdropFilter: "blur(2px)", display: "grid", placeItems: "center", zIndex: 50 }}>
      <div onClick={(e) => e.stopPropagation()} className="card fade-up" style={{ width: 480, maxWidth: "92vw", boxShadow: "var(--shadow-lg)" }}>
        <div className="row between" style={{ padding: "var(--pad)", borderBottom: "1px solid var(--border)" }}>
          <div className="row" style={{ gap: 10 }}><Icon name="globe" size={18} style={{ color: "var(--accent)" }} /><span style={{ fontWeight: 600 }}>New organization</span></div>
          <button className="iconbtn" onClick={onClose}><Icon name="x" size={16} /></button>
        </div>
        <div className="col" style={{ padding: "var(--pad-lg)", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {([["internal", "Internal", "shield", "Workforce / staff"], ["external", "External", "globe", "Merchant / tenant"]] as [string, string, string, string][]).map(([k, l, ic, d]) => (
              <button key={k} onClick={() => setType(k)} className="col" style={{ gap: 5, textAlign: "left", padding: 12, borderRadius: "var(--r)", border: `1px solid ${type === k ? "var(--accent-line)" : "var(--border)"}`, background: type === k ? "var(--accent-soft)" : "var(--surface-2)" }}>
                <span className="row" style={{ gap: 8 }}><Icon name={ic} size={15} style={{ color: type === k ? "var(--accent)" : "var(--text-muted)" }} /><span style={{ fontWeight: 600, fontSize: 13 }}>{l}</span>{type === k && <Icon name="check" size={13} style={{ color: "var(--accent)", marginLeft: "auto" }} />}</span>
                <span className="faint" style={{ fontSize: 10.5 }}>{d}</span>
              </button>
            ))}
          </div>
          <FieldI label="Organization name"><input className="input" autoFocus placeholder={type === "internal" ? "e.g. Field Ops" : "e.g. Sentosa Mart"} value={name} onChange={(e) => setName(e.target.value)} /></FieldI>
          <FieldI label="Primary domain">
            <input className="input mono" placeholder="merchant.co.id" value={primary} onChange={(e) => setPrimary(e.target.value)} />
            <span className="faint" style={{ fontSize: 10.5 }}>You'll verify ownership via a DNS TXT record after creation.</span>
          </FieldI>
        </div>
        <div className="row between" style={{ padding: "var(--pad)", borderTop: "1px solid var(--border)" }}>
          <span className="faint" style={{ fontSize: 11 }}><Icon name="scroll" size={11} style={{ verticalAlign: "-1px" }} /> Audited</span>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn" onClick={onClose}>Cancel</button>
            <button className="btn primary" disabled={!ready} onClick={() => onCreate({ name: name.trim(), type, primary: primary.trim() })}>Create organization</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   USERS TAB  (from identity-users.jsx)
   ================================================================ */
function UsersTab({ users, setUsers, orgs, pushAudit, can, onImpersonate }: any) {
  const [sub, setSub] = useState("users");
  return (
    <div className="col" style={{ flex: 1, minHeight: 0, gap: "var(--gap)" }}>
      <div className="seg" style={{ flex: "none", alignSelf: "flex-start" }}>
        {([["users", "Users", "users"], ["groups", "Groups & roles", "shield"], ["scopes", "Scopes", "key"]] as [string, string, string][]).map(([k, l, ic]) => (
          <button key={k} className={sub === k ? "on" : ""} onClick={() => setSub(k)}>
            <Icon name={ic} size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} />{l}
          </button>
        ))}
      </div>
      {sub === "users" && <UsersList users={users} setUsers={setUsers} orgs={orgs} pushAudit={pushAudit} can={can} onImpersonate={onImpersonate} />}
      {sub === "groups" && <GroupsRoles />}
      {sub === "scopes" && <ScopesList />}
    </div>
  );
}

function UsersList({ users, setUsers, orgs, pushAudit, can, onImpersonate }: any) {
  const [q, setQ] = useState("");
  const [orgF, setOrgF] = useState("all");
  const [sel, setSel] = useState<any>(null);
  const orgName = (id: string) => (orgs.find((o: any) => o.id === id) || {}).name || id;

  const rows = users.filter((u: any) =>
    (orgF === "all" || u.org === orgF) &&
    (q === "" || (u.name + u.email).toLowerCase().includes(q.toLowerCase()))
  );

  const act = (u: any, action: string, sev?: string) => { pushAudit(action, `${u.email}`, sev || "write"); };
  const toggleLock = (u: any) => {
    const next = u.status === "locked" ? "active" : "locked";
    setUsers((prev: any[]) => prev.map((x: any) => x.id === u.id ? { ...x, status: next } : x));
    act(u, next === "locked" ? "identity.user.lock" : "identity.user.unlock", "critical");
    setSel((s: any) => s && s.id === u.id ? { ...s, status: next } : s);
  };
  const resetMfa = (u: any) => {
    setUsers((prev: any[]) => prev.map((x: any) => x.id === u.id ? { ...x, mfa: [] } : x));
    act(u, "identity.user.reset_mfa", "critical");
    setSel((s: any) => s && s.id === u.id ? { ...s, mfa: [] } : s);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: sel ? "1fr 340px" : "1fr", gap: "var(--gap)", flex: 1, minHeight: 0 }}>
      <Panel title="Users" sub="identities issued by the IdP" icon="users"
        right={
          <div className="row" style={{ gap: 8 }}>
            <select className="input" value={orgF} onChange={(e) => setOrgF(e.target.value)} style={{ width: 170, height: 30 }}>
              <option value="all">All organizations</option>
              {orgs.map((o: any) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
            <div style={{ position: "relative", width: 170 }}>
              <Icon name="search" size={14} style={{ position: "absolute", left: 9, top: 8, color: "var(--text-faint)" }} />
              <input className="input" placeholder="name or email…" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 30, height: 30 }} />
            </div>
          </div>
        }>
        <div className="scroll-y" style={{ flex: 1 }}>
          <table className="tbl">
            <thead><tr><th>User</th><th>Organization</th><th>Groups</th><th>MFA</th><th>Last login</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((u: any) => (
                <tr key={u.id} className={sel && sel.id === u.id ? "sel" : ""} onClick={() => setSel(u)} style={{ cursor: "pointer" }}>
                  <td>
                    <div className="row" style={{ gap: 10 }}>
                      {u.kind === "service"
                        ? <span style={{ width: 26, height: 26, borderRadius: 7, display: "grid", placeItems: "center", background: "var(--surface-3)", color: "var(--text-muted)", flex: "none" }}><Icon name="cpu" size={14} /></span>
                        : <Avatar name={u.name} />}
                      <div className="col" style={{ minWidth: 0 }}>
                        <span style={{ fontWeight: 600 }} className="elip">{u.name}{u.you && <span className="badge accent" style={{ marginLeft: 6, height: 16, padding: "0 5px", fontSize: 9 }}>you</span>}</span>
                        <span className="faint mono elip" style={{ fontSize: 10.5 }}>{u.email}</span>
                      </div>
                    </div>
                  </td>
                  <td><span style={{ fontSize: 12 }}>{orgName(u.org)}</span></td>
                  <td>
                    <div className="row" style={{ gap: 3 }}>
                      {u.groups.length
                        ? u.groups.map((g: string) => <span key={g} className="tag" style={{ padding: "1px 6px", fontSize: 10 }}>{g}</span>)
                        : <span className="faint" style={{ fontSize: 11 }}>—</span>}
                    </div>
                  </td>
                  <td>
                    {u.mfa.length
                      ? <div className="row" style={{ gap: 4 }}>{u.mfa.map((m: string) => <span key={m} title={m} style={{ color: "var(--up)" }}><Icon name={m === "passkey" ? "key" : m === "totp" ? "clock" : "bell"} size={14} /></span>)}</div>
                      : <span className="badge degraded">none</span>}
                  </td>
                  <td className="faint tnum" style={{ fontSize: 11.5 }}>{u.lastLogin < 1 ? Math.round(u.lastLogin * 60) + "m" : u.lastLogin < 48 ? Math.round(u.lastLogin) + "h" : Math.round(u.lastLogin / 24) + "d"} ago</td>
                  <td>{u.status === "active" ? <Badge status="up"><Icon name="check" size={11} />active</Badge> : <span className="badge down"><Icon name="lock" size={11} />locked</span>}</td>
                  <td><Icon name="chevR" size={15} className="faint" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {sel && (
        <UserDetail
          u={sel}
          orgName={orgName(sel.org)}
          onClose={() => setSel(null)}
          onToggleLock={() => toggleLock(sel)}
          onResetMfa={() => resetMfa(sel)}
          onResetPw={() => act(sel, "identity.user.reset_password", "write")}
          onImpersonate={() => { onImpersonate && onImpersonate(sel); act(sel, "identity.user.impersonate", "critical"); }}
          can={can}
        />
      )}
    </div>
  );
}

function UserDetail({ u, orgName, onClose, onToggleLock, onResetMfa, onResetPw, onImpersonate, can }: any) {
  return (
    <aside className="card fade-in" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div className="row between" style={{ padding: "var(--pad)", borderBottom: "1px solid var(--border)" }}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>User detail</span>
        <button className="iconbtn" onClick={onClose}><Icon name="x" size={16} /></button>
      </div>
      <div className="scroll-y" style={{ flex: 1, padding: "var(--pad)", display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="row" style={{ gap: 11 }}>
          {u.kind === "service"
            ? <span style={{ width: 44, height: 44, borderRadius: 11, display: "grid", placeItems: "center", background: "var(--surface-3)", color: "var(--text-muted)" }}><Icon name="cpu" size={22} /></span>
            : <Avatar name={u.name} size={44} />}
          <div className="col" style={{ minWidth: 0 }}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>{u.name}</span>
            <span className="faint mono elip" style={{ fontSize: 11 }}>{u.email}</span>
          </div>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          {u.status === "active" ? <Badge status="up"><Icon name="check" size={11} />active</Badge> : <span className="badge down"><Icon name="lock" size={11} />locked</span>}
          <span className="tag">{u.kind}</span>
          <span className="tag">{orgName}</span>
        </div>
        <DRow k="User ID" v={u.id} mono />
        <DRow k="Created" v={u.created} />
        <DRow k="Last login" v={(u.lastLogin < 48 ? Math.round(u.lastLogin) + "h" : Math.round(u.lastLogin / 24) + "d") + " ago"} />
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>MFA methods</div>
          {u.mfa.length
            ? <div className="row wrap" style={{ gap: 6 }}>{u.mfa.map((m: string) => <span key={m} className="tag" style={{ color: "var(--up)" }}><Icon name={m === "passkey" ? "key" : m === "totp" ? "clock" : "bell"} size={11} />{m}</span>)}</div>
            : <span className="badge degraded">not enrolled</span>}
        </div>
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Groups</div>
          {u.groups.length
            ? <div className="row wrap" style={{ gap: 6 }}>{u.groups.map((g: string) => <span key={g} className="tag">{g}</span>)}</div>
            : <span className="faint" style={{ fontSize: 12 }}>No groups assigned</span>}
        </div>
        <div className="card-2 card" style={{ padding: 11, border: "1px solid var(--border-soft)" }}>
          <div className="faint" style={{ fontSize: 11, lineHeight: 1.55 }}>
            <Icon name="shield" size={11} style={{ verticalAlign: "-1px" }} /> The IdP issues <b style={{ color: "var(--text-muted)" }}>who</b> a user is and their scopes. What they may do per domain stays in each domain's RBAC.
          </div>
        </div>
      </div>
      <div className="col" style={{ gap: 8, padding: "var(--pad)", borderTop: "1px solid var(--border)" }}>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn sm grow" disabled={!can("identity.user.manage")} onClick={onResetPw}><Icon name="refresh" size={12} /> Reset password</button>
          <button className="btn sm grow" disabled={!can("identity.user.manage")} onClick={onResetMfa}><Icon name="key" size={12} /> Reset MFA</button>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn sm grow" disabled={u.you || !can("identity.user.impersonate")} onClick={onImpersonate} title={!can("identity.user.impersonate") ? "Requires identity.user.impersonate" : ""}><Icon name="users" size={12} /> Impersonate</button>
          <button className="btn sm danger grow" disabled={u.you || !can("identity.user.manage")} onClick={onToggleLock}><Icon name="lock" size={12} />{u.status === "locked" ? "Unlock" : "Lock"}</button>
        </div>
      </div>
    </aside>
  );
}

/* ---------- Groups & Roles ---------- */
function GroupsRoles() {
  const groups = MP.IDP_GROUPS;
  return (
    <Panel title="Groups & roles" sub="claims mapped into issued tokens" icon="shield">
      <div className="scroll-y" style={{ flex: 1, padding: "var(--pad)", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "var(--gap)", alignContent: "start" }}>
        {groups.map((g) => (
          <div key={g.id} className="card card-2" style={{ padding: "var(--pad)", border: "1px solid var(--border-soft)" }}>
            <div className="row between" style={{ marginBottom: 8 }}>
              <span className="row" style={{ gap: 8 }}>
                <span className={`badge ${g.org === "internal" ? "accent" : "info"}`}>{g.org}</span>
                <span style={{ fontWeight: 600, fontSize: 13.5 }}>{g.name}</span>
              </span>
              <span className="badge"><Icon name="users" size={10} />{g.members}</span>
            </div>
            <div className="faint" style={{ fontSize: 11.5, lineHeight: 1.45, marginBottom: 10 }}>{g.desc}</div>
            <div className="eyebrow" style={{ marginBottom: 6 }}>Scopes</div>
            <div className="row wrap" style={{ gap: 5 }}>{g.scopes.map((s) => <span key={s} className="tag" style={{ padding: "1px 7px", fontSize: 10 }}>{s}</span>)}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ---------- Scopes ---------- */
const SCOPE_KIND_C: Record<string, string> = { standard: "idle", sensitive: "down", tenant: "info" };

function ScopesList() {
  return (
    <Panel title="Scopes" sub="what a token may request — consented at sign-in" icon="key">
      <div className="scroll-y" style={{ flex: 1 }}>
        <table className="tbl">
          <thead><tr><th>Scope</th><th>Description</th><th>Class</th></tr></thead>
          <tbody>
            {MP.SCOPES.map((s) => (
              <tr key={s.id}>
                <td className="mono" style={{ fontSize: 12, color: "var(--accent)" }}>{s.id}</td>
                <td><span style={{ fontSize: 12.5 }}>{s.desc}</span></td>
                <td><span className={`badge ${SCOPE_KIND_C[s.kind] === "idle" ? "" : SCOPE_KIND_C[s.kind]}`}>{s.kind}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* ================================================================
   CLIENTS (APPLICATIONS) TAB  (from screen-identity.jsx)
   ================================================================ */
function ClientsTab({ clients, setClients, pushAudit, can }: any) {
  const [realm, setRealm] = useState("all");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<any>(null);
  const [modal, setModal] = useState(false);

  const rows = clients.filter((c: any) =>
    (realm === "all" || c.realm === realm) &&
    (q === "" || (c.name + c.id + c.scopes.join(" ")).toLowerCase().includes(q.toLowerCase()))
  );

  const toggleStatus = (c: any) => {
    const next = c.status === "active" ? "disabled" : "active";
    setClients((prev: any[]) => prev.map((x: any) => x.id === c.id ? { ...x, status: next } : x));
    pushAudit(next === "disabled" ? "identity.client.disable" : "identity.client.enable", c.id, "critical");
    setSel((s: any) => s && s.id === c.id ? { ...s, status: next } : s);
  };
  const rotate = (c: any) => pushAudit("identity.client.rotate_secret", c.id, "write");
  const create = (data: any) => {
    setClients((prev: any[]) => [{ ...data, lastUsed: 0, status: "active" }, ...prev]);
    pushAudit("identity.client.register", `${data.id} · ${data.realm}`, "write");
    setModal(false);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: sel ? "1fr 340px" : "1fr", gap: "var(--gap)", flex: 1, minHeight: 0 }}>
      <Panel title="OAuth2 / OIDC clients" sub="every service & app that authenticates against the IdP" icon="key"
        right={
          <div className="row" style={{ gap: 8 }}>
            <div className="seg">{[["all", "All"], ["internal", "Internal"], ["external", "External"]].map(([k, l]) => <button key={k} className={realm === k ? "on" : ""} onClick={() => setRealm(k)}>{l}</button>)}</div>
            <div style={{ position: "relative", width: 160 }}>
              <Icon name="search" size={14} style={{ position: "absolute", left: 9, top: 8, color: "var(--text-faint)" }} />
              <input className="input" placeholder="client, scope…" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 30, height: 30 }} />
            </div>
            <button className="btn sm primary" disabled={!can("identity.client.register")} onClick={() => setModal(true)} title={!can("identity.client.register") ? "Requires identity.client.register" : ""}><Icon name="plus" size={13} /> Register client</button>
          </div>
        }>
        <div className="scroll-y" style={{ flex: 1 }}>
          <table className="tbl">
            <thead><tr><th>Client</th><th>Realm</th><th>Type</th><th>Grant / auth</th><th>Scopes</th><th>Last token</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((c: any) => (
                <tr key={c.id} className={sel && sel.id === c.id ? "sel" : ""} onClick={() => setSel(c)} style={{ cursor: "pointer" }}>
                  <td>
                    <div className="row" style={{ gap: 10 }}>
                      <span style={{ width: 28, height: 28, borderRadius: 8, flex: "none", display: "grid", placeItems: "center", background: c.realm === "internal" ? "var(--accent-soft)" : "var(--info-soft)", color: c.realm === "internal" ? "var(--accent)" : "var(--info)" }}><Icon name={c.realm === "internal" ? "box" : "globe"} size={15} /></span>
                      <div className="col" style={{ minWidth: 0 }}>
                        <span style={{ fontWeight: 600 }} className="elip">{c.name}{c.this && <span className="badge accent" style={{ marginLeft: 6, height: 16, padding: "0 5px", fontSize: 9 }}>this app</span>}</span>
                        <span className="faint mono" style={{ fontSize: 10.5 }}>{c.id}</span>
                      </div>
                    </div>
                  </td>
                  <td>{c.pjp ? <span className="badge ro"><Icon name="lock" size={10} />PJP</span> : <span className={`badge ${c.realm === "internal" ? "accent" : "info"}`}>{c.realm}</span>}</td>
                  <td><span className="faint" style={{ fontSize: 11.5 }}>{APP_TYPE_LABEL[c.appType] || c.appType}</span></td>
                  <td>
                    <div className="col">
                      <span className="mono" style={{ fontSize: 11 }}>{c.grant === "authorization_code" ? "auth_code" : c.grant === "client_credentials" ? "client_creds" : c.grant}</span>
                      <span className="row" style={{ gap: 4, fontSize: 10, color: c.mtls ? "var(--up)" : "var(--text-faint)" }}>{c.mtls && <Icon name="lock" size={9} />}{c.auth}</span>
                    </div>
                  </td>
                  <td>
                    <div className="row" style={{ gap: 3 }}>
                      {c.scopes.slice(0, 2).map((s: string) => <span key={s} className="tag" style={{ padding: "1px 6px", fontSize: 10 }}>{s}</span>)}
                      {c.scopes.length > 2 && <span className="faint" style={{ fontSize: 11 }}>+{c.scopes.length - 2}</span>}
                    </div>
                  </td>
                  <td className="mono tnum faint" style={{ fontSize: 11 }}>{c.lastUsed < 1 ? Math.round(c.lastUsed * 60) + "m" : Math.round(c.lastUsed) + "h"} ago</td>
                  <td>{c.status === "active" ? <Badge status="up"><Icon name="check" size={11} />active</Badge> : <span className="badge"><Icon name="x" size={11} />disabled</span>}</td>
                  <td><Icon name="chevR" size={15} className="faint" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {sel && <ClientDetail c={sel} onClose={() => setSel(null)} onToggle={() => toggleStatus(sel)} onRotate={() => rotate(sel)} can={can} />}
      {modal && <RegisterClientModal clients={clients} onClose={() => setModal(false)} onCreate={create} />}
    </div>
  );
}

function ClientDetail({ c, onClose, onToggle, onRotate, can }: any) {
  return (
    <aside className="card fade-in" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div className="row between" style={{ padding: "var(--pad)", borderBottom: "1px solid var(--border)" }}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>Client detail</span>
        <button className="iconbtn" onClick={onClose}><Icon name="x" size={16} /></button>
      </div>
      <div className="scroll-y" style={{ flex: 1, padding: "var(--pad)", display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="row" style={{ gap: 11 }}>
          <span style={{ width: 40, height: 40, borderRadius: 10, flex: "none", display: "grid", placeItems: "center", background: c.realm === "internal" ? "var(--accent-soft)" : "var(--info-soft)", color: c.realm === "internal" ? "var(--accent)" : "var(--info)" }}><Icon name={c.realm === "internal" ? "box" : "globe"} size={20} /></span>
          <div className="col"><span style={{ fontWeight: 600, fontSize: 15 }}>{c.name}</span><span className="faint mono" style={{ fontSize: 11 }}>{c.id}</span></div>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          <span className={`badge ${c.realm === "internal" ? "accent" : "info"}`}>{c.realm}</span>
          <span className="tag">{APP_TYPE_LABEL[c.appType] || c.appType}</span>
          {c.mtls && <Badge status="up"><Icon name="lock" size={11} />mTLS</Badge>}
          {c.pjp && <span className="badge ro"><Icon name="lock" size={11} />PJP read-only</span>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <Mini label="Grant" value={c.grant === "authorization_code" ? "auth_code" : c.grant === "client_credentials" ? "client_creds" : c.grant} />
          <Mini label="Token TTL" value={c.ttl + "s"} />
        </div>
        <DRow k="Auth method" v={c.auth} />
        <DRow k="Audience" v={c.audience} mono />
        <DRow k="Owner team" v={c.owner} />
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Scopes · {c.scopes.length}</div>
          <div className="row wrap" style={{ gap: 6 }}>{c.scopes.map((s: string) => <span key={s} className="tag">{s}</span>)}</div>
        </div>
        {c.redirect && (
          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Redirect URIs</div>
            <div className="col" style={{ gap: 5 }}>{c.redirect.map((r: string) => <span key={r} className="mono" style={{ fontSize: 11, color: "var(--text-muted)", wordBreak: "break-all" }}>{r}</span>)}</div>
          </div>
        )}
        <div className="card-2 card" style={{ padding: 11, border: "1px solid var(--border-soft)" }}>
          <div className="faint" style={{ fontSize: 11, lineHeight: 1.55 }}><Icon name="lock" size={11} style={{ verticalAlign: "-1px" }} /> Client secrets live in the IdP, never in Master Plane. {c.pjp ? "PJP clients are read-only here." : "Rotation & disable are audited."}</div>
        </div>
      </div>
      <div className="row" style={{ gap: 8, padding: "var(--pad)", borderTop: "1px solid var(--border)" }}>
        <button className="btn grow" disabled={c.pjp || c.auth.indexOf("PKCE (public)") === 0 || !can("identity.client.register")} onClick={onRotate}><Icon name="refresh" size={13} /> Rotate secret</button>
        <button className="btn danger grow" disabled={c.pjp || c.this || !can("identity.client.register")} onClick={onToggle}>{c.status === "active" ? "Disable" : "Enable"}</button>
      </div>
    </aside>
  );
}

function RegisterClientModal({ clients, onClose, onCreate }: any) {
  const [realm, setRealm] = useState("internal");
  const [name, setName] = useState("");
  const [idEdited, setIdEdited] = useState(false);
  const [id, setId] = useState("");
  const [appType, setAppType] = useState("service");
  const [audience, setAudience] = useState("mesh");
  const [redirect, setRedirect] = useState("");
  const [scopes, setScopes] = useState(["openid"]);
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const existing = clients.map((c: any) => c.id);
  const dupe = existing.includes(id);

  const isExternal = realm === "external";
  useEffect(() => { setAppType(isExternal ? "spa" : "service"); }, [realm]);
  const grant = appType === "service" ? "client_credentials" : "authorization_code";
  const auth = isExternal
    ? (appType === "web" ? "client_secret + PKCE" : appType === "service" ? "client_secret + IP allowlist" : "PKCE (public)")
    : "mTLS";
  const allScopes = ["openid", "profile", "email", "admin", "orders", "payment.charge", "idp.introspect", "reports"];
  const toggleScope = (s: string) => setScopes((p) => p.includes(s) ? p.filter((x) => x !== s) : [...p, s]);
  const needRedirect = isExternal && appType !== "service";
  const ready = name.trim() && id && !dupe && (!needRedirect || redirect.trim());

  const submit = () => onCreate({
    id, name: name.trim(), realm, appType, grant, auth, audience,
    scopes, mtls: !isExternal, ttl: isExternal ? 900 : 600,
    owner: "platform",
    redirect: needRedirect ? redirect.split(",").map((s) => s.trim()).filter(Boolean) : undefined,
  });

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgb(0 0 0 / 0.5)", backdropFilter: "blur(2px)", display: "grid", placeItems: "center", zIndex: 50 }}>
      <div onClick={(e) => e.stopPropagation()} className="card fade-up" style={{ width: 580, maxWidth: "94vw", maxHeight: "90vh", boxShadow: "var(--shadow-lg)", display: "flex", flexDirection: "column" }}>
        <div className="row between" style={{ padding: "var(--pad)", borderBottom: "1px solid var(--border)", flex: "none" }}>
          <div className="row" style={{ gap: 10 }}>
            <Icon name="key" size={18} style={{ color: "var(--accent)" }} />
            <div className="col"><span style={{ fontWeight: 600 }}>Register OAuth2 client</span><span className="faint" style={{ fontSize: 11 }}>provisioned in the IdP via admin API</span></div>
          </div>
          <button className="iconbtn" onClick={onClose}><Icon name="x" size={16} /></button>
        </div>
        <div className="scroll-y" style={{ padding: "var(--pad-lg)", display: "flex", flexDirection: "column", gap: 16, flex: 1, minHeight: 0 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {([["internal", "Internal service", "box", "Machine-to-machine · client_credentials + mTLS"], ["external", "External app", "globe", "User-facing · authorization_code + PKCE"]] as [string, string, string, string][]).map(([k, l, ic, d]) => (
              <button key={k} onClick={() => setRealm(k)} className="col" style={{ gap: 6, textAlign: "left", padding: 12, borderRadius: "var(--r)", border: `1px solid ${realm === k ? "var(--accent-line)" : "var(--border)"}`, background: realm === k ? "var(--accent-soft)" : "var(--surface-2)" }}>
                <span className="row" style={{ gap: 8 }}><Icon name={ic} size={16} style={{ color: realm === k ? "var(--accent)" : "var(--text-muted)" }} /><span style={{ fontWeight: 600, fontSize: 13 }}>{l}</span>{realm === k && <Icon name="check" size={14} style={{ color: "var(--accent)", marginLeft: "auto" }} />}</span>
                <span className="faint" style={{ fontSize: 10.5, lineHeight: 1.4 }}>{d}</span>
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <FieldI label="Client name">
              <input className="input" autoFocus placeholder={isExternal ? "e.g. Storefront" : "e.g. Inventory svc"} value={name}
                onChange={(e) => { setName(e.target.value); if (!idEdited) setId(slug(e.target.value)); }} />
            </FieldI>
            <FieldI label="client_id">
              <input className="input mono" placeholder={isExternal ? "storefront" : "svc-inventory"} value={id}
                onChange={(e) => { setIdEdited(true); setId(slug(e.target.value)); }}
                style={dupe ? { borderColor: "var(--down)" } : undefined} />
              {dupe && <span style={{ fontSize: 10.5, color: "var(--down)" }}>client_id already exists</span>}
            </FieldI>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <FieldI label="Application type">
              <select className="input" value={appType} onChange={(e) => setAppType(e.target.value)}>
                {(isExternal
                  ? [["spa", "SPA (public)"], ["native", "Native (public)"], ["web", "Web server"], ["service", "Service (m2m)"]]
                  : [["service", "Machine (m2m)"]]
                ).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </FieldI>
            <FieldI label="Audience">
              <input className="input mono" placeholder="ecommerce" value={audience} onChange={(e) => setAudience(e.target.value)} />
            </FieldI>
          </div>

          <div className="card-2 card" style={{ padding: 12, border: "1px solid var(--border-soft)" }}>
            <div className="eyebrow" style={{ marginBottom: 9 }}>Resolved flow</div>
            <div className="row wrap" style={{ gap: 6 }}>
              <span className="tag"><Icon name="zap" size={11} />{grant}</span>
              <span className="tag" style={{ color: isExternal ? undefined : "var(--up)" }}>{!isExternal && <Icon name="lock" size={11} />}{auth}</span>
              {isExternal && appType !== "service" && <span className="badge accent">PKCE S256 required</span>}
              {!isExternal && <span className="badge up"><Icon name="lock" size={11} />mTLS required</span>}
            </div>
          </div>

          {needRedirect && (
            <FieldI label="Redirect URIs (comma-separated)">
              <input className="input mono" placeholder="https://app.example.com/cb" value={redirect} onChange={(e) => setRedirect(e.target.value)} />
            </FieldI>
          )}

          <FieldI label="Scopes">
            <div className="row wrap" style={{ gap: 6 }}>
              {allScopes.map((s) => (
                <button key={s} onClick={() => toggleScope(s)} className="tag" style={{ cursor: "pointer", padding: "5px 10px", borderColor: scopes.includes(s) ? "var(--accent)" : undefined, color: scopes.includes(s) ? "var(--accent)" : undefined, background: scopes.includes(s) ? "var(--accent-soft)" : undefined }}>
                  {scopes.includes(s) && <Icon name="check" size={11} />} {s}
                </button>
              ))}
            </div>
          </FieldI>
        </div>
        <div className="row between" style={{ padding: "var(--pad)", borderTop: "1px solid var(--border)", flex: "none" }}>
          <span className="faint" style={{ fontSize: 11 }}><Icon name="scroll" size={11} style={{ verticalAlign: "-1px" }} /> Registration is audited</span>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn" onClick={onClose}>Cancel</button>
            <button className="btn primary" disabled={!ready} onClick={submit}><Icon name="plus" size={13} /> Register client</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================
   AUTHENTICATION TAB  (from identity-auth.jsx)
   ================================================================ */
function AuthenticationTab({ pushAudit, can }: any) {
  const [methods, setMethods] = useState(MP.AUTH_METHODS);
  const [mfa, setMfa] = useState(MP.MFA_METHODS);
  const w = can("identity.policy.write");

  const toggleMethod = (id: string) => {
    setMethods((prev) => prev.map((m) => m.id === id ? { ...m, on: !m.on } : m));
    pushAudit("identity.auth.method", id, "write");
  };
  const cycleMfa = (id: string) => {
    if (!w) return;
    const order = ["off", "fallback", "allowed", "preferred"];
    setMfa((prev) => prev.map((m) => m.id === id ? { ...m, policy: order[(order.indexOf(m.policy) + 1) % order.length], on: m.policy === "preferred" ? false : true } : m));
    pushAudit("identity.mfa.policy", id, "write");
  };

  return (
    <div className="scroll-y" style={{ flex: 1, display: "flex", flexDirection: "column", gap: "var(--gap)" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--gap)" }}>
        <Panel title="Login methods" sub="how users authenticate" icon="key">
          <div className="col" style={{ padding: "var(--pad)", gap: 8 }}>
            {methods.map((m) => (
              <div key={m.id} className="row between" style={{ padding: "11px 12px", borderRadius: "var(--r)", border: "1px solid var(--border-soft)", background: m.on ? "var(--surface-2)" : "transparent" }}>
                <span className="row" style={{ gap: 11 }}>
                  <span style={{ width: 30, height: 30, borderRadius: 8, display: "grid", placeItems: "center", background: m.on ? "var(--accent-soft)" : "var(--surface-3)", color: m.on ? "var(--accent)" : "var(--text-faint)" }}>
                    <Icon name={m.id === "passkey" ? "key" : m.id === "social" ? "globe" : m.id === "magic" ? "zap" : "lock"} size={15} />
                  </span>
                  <div className="col"><span style={{ fontWeight: 600, fontSize: 13 }}>{m.name}</span><span className="faint" style={{ fontSize: 11 }}>{m.desc}</span></div>
                </span>
                <Toggle on={m.on} onChange={() => w && toggleMethod(m.id)} />
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Multi-factor & passkeys" sub="click a policy to cycle · required for admin roles" icon="shield">
          <div className="col" style={{ padding: "var(--pad)", gap: 8 }}>
            {mfa.map((m) => (
              <div key={m.id} className="row between" style={{ padding: "11px 12px", borderRadius: "var(--r)", border: "1px solid var(--border-soft)" }}>
                <span className="row" style={{ gap: 11 }}>
                  <span style={{ width: 30, height: 30, borderRadius: 8, display: "grid", placeItems: "center", background: m.on ? "var(--up-soft)" : "var(--surface-3)", color: m.on ? "var(--up)" : "var(--text-faint)" }}>
                    <Icon name={m.id === "webauthn" ? "key" : m.id === "totp" ? "clock" : "bell"} size={15} />
                  </span>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{m.name}</span>
                </span>
                <button className="btn sm" disabled={!w} onClick={() => cycleMfa(m.id)} style={{ minWidth: 92, justifyContent: "space-between" }}>
                  <span style={{ textTransform: "capitalize", color: m.policy === "off" ? "var(--text-faint)" : m.policy === "preferred" ? "var(--up)" : "var(--text)" }}>{m.policy}</span>
                  <Icon name="chevD" size={12} />
                </button>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Password policy" sub="aligned to NIST 800-63B" icon="lock">
        <div style={{ padding: "var(--pad)", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
          {MP.PASSWORD_POLICY.map((p) => (
            <div key={p.k} className="row between" style={{ padding: "9px 12px", borderRadius: "var(--r)", border: "1px solid var(--border-soft)", background: "var(--surface-2)" }}>
              <span className="faint" style={{ fontSize: 11.5 }}>{p.k}</span>
              <span className="mono" style={{ fontSize: 11.5, fontWeight: 600 }}>{p.v}</span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Identity federation" sub="social login · upstream SAML/OIDC · LDAP/AD connectors" icon="share"
        right={<button className="btn sm" disabled={!w}><Icon name="plus" size={12} /> Add provider</button>}>
        <div className="scroll-y">
          <table className="tbl">
            <thead><tr><th>Provider</th><th>Protocol</th><th>Kind</th><th>Applies to</th><th style={{ textAlign: "right" }}>Linked users</th><th>Status</th></tr></thead>
            <tbody>
              {MP.FEDERATION.map((f) => (
                <tr key={f.id}>
                  <td>
                    <div className="row" style={{ gap: 10 }}>
                      <span style={{ width: 26, height: 26, borderRadius: 7, flex: "none", display: "grid", placeItems: "center", background: "var(--surface-3)", color: "var(--text-muted)", fontWeight: 700, fontSize: 11 }} className="mono">{f.name.slice(0, 2).toUpperCase()}</span>
                      <span style={{ fontWeight: 600 }}>{f.name}</span>
                    </div>
                  </td>
                  <td><span className="tag" style={{ padding: "1px 7px" }}>{f.proto}</span></td>
                  <td><span className="faint" style={{ fontSize: 11.5, textTransform: "capitalize" }}>{f.kind}</span></td>
                  <td><span className="faint" style={{ fontSize: 11.5 }}>{f.orgs === "all" ? "All orgs" : f.orgs}</span></td>
                  <td className="mono tnum faint" style={{ textAlign: "right" }}>{MP.fmt.n(f.users)}</td>
                  <td>{f.status === "active" ? <Badge status="up"><Icon name="check" size={11} />active</Badge> : f.status === "pending" ? <Badge status="degraded">pending</Badge> : <span className="badge">disabled</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Branding & templates" sub="per-organization login screen, email & SMS — first-class per tenant" icon="layers">
        <div style={{ padding: "var(--pad)", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "var(--gap)" }}>
          {MP.BRANDING.map((b) => (
            <div key={b.org} className="card card-2" style={{ padding: "var(--pad)", border: "1px solid var(--border-soft)" }}>
              <div className="row" style={{ gap: 10, marginBottom: 12 }}>
                <span style={{ width: 38, height: 38, borderRadius: 9, flex: "none", display: "grid", placeItems: "center", background: b.color, color: "#fff", fontWeight: 700, fontSize: 13 }} className="mono">{b.logo}</span>
                <div className="col" style={{ minWidth: 0 }}>
                  <span style={{ fontWeight: 600, fontSize: 12.5 }} className="elip">{b.org}</span>
                  <span className="faint mono elip" style={{ fontSize: 10.5 }}>{b.email}</span>
                </div>
              </div>
              <div className="row between">
                <span className="row faint" style={{ gap: 6, fontSize: 11 }}><span style={{ width: 12, height: 12, borderRadius: 4, background: b.color }} />{b.color}</span>
                {b.custom ? <Badge status="up">custom</Badge> : <span className="badge">default</span>}
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/* ================================================================
   SECURITY & AUDIT TAB  (from screen-identity.jsx)
   ================================================================ */
function SecurityTab({ sessions, setSessions, pushAudit, can, go }: any) {
  const [sub, setSub] = useState("sessions");
  return (
    <div className="col" style={{ flex: 1, minHeight: 0, gap: "var(--gap)" }}>
      <div className="seg" style={{ flex: "none", alignSelf: "flex-start" }}>
        {([["sessions", "Sessions", "users"], ["keys", "Signing keys", "lock"], ["policy", "Auth policy", "key"], ["sec", "Security policy", "shield"], ["audit", "Audit", "scroll"]] as [string, string, string][]).map(([k, l, ic]) => (
          <button key={k} className={sub === k ? "on" : ""} onClick={() => k === "audit" && go ? go("audit") : setSub(k)}>
            <Icon name={ic} size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} />{l}
          </button>
        ))}
      </div>
      {sub === "sessions" && <SessionsTab sessions={sessions} setSessions={setSessions} pushAudit={pushAudit} can={can} />}
      {sub === "keys" && <KeysTab pushAudit={pushAudit} can={can} />}
      {sub === "policy" && <PolicyTab pushAudit={pushAudit} can={can} />}
      {sub === "sec" && <SecPolicyTab pushAudit={pushAudit} can={can} />}
    </div>
  );
}

/* ---------- Sessions ---------- */
function SessionsTab({ sessions, setSessions, pushAudit, can }: any) {
  const revoke = (s: any) => {
    setSessions((prev: any[]) => prev.filter((x: any) => x.id !== s.id));
    pushAudit("identity.session.revoke", `${s.sub} · ${s.id}`, "critical");
  };
  return (
    <Panel title="Active sessions" sub="server-side in Redis · browser holds only an httpOnly cookie" icon="users"
      right={<span className="tag"><Icon name="lock" size={11} /> no tokens in browser</span>}>
      <div className="scroll-y" style={{ flex: 1 }}>
        <table className="tbl">
          <thead><tr><th>Subject</th><th>Role</th><th>Via client</th><th>Source IP</th><th>Started</th><th>Expires in</th><th>MFA</th><th></th></tr></thead>
          <tbody>
            {sessions.map((s: any) => (
              <tr key={s.id}>
                <td>
                  <div className="row" style={{ gap: 9 }}>
                    {s.machine
                      ? <span style={{ width: 24, height: 24, borderRadius: 7, display: "grid", placeItems: "center", background: "var(--surface-3)", color: "var(--text-muted)" }}><Icon name="cpu" size={13} /></span>
                      : <Avatar name={s.sub} size={24} />}
                    <div className="col">
                      <span style={{ fontSize: 12.5, fontWeight: 600 }}>{s.sub}{s.this && <span className="badge accent" style={{ marginLeft: 6, height: 16, padding: "0 5px", fontSize: 9 }}>you</span>}</span>
                      <span className="faint mono" style={{ fontSize: 10 }}>{s.id}</span>
                    </div>
                  </div>
                </td>
                <td><span style={{ fontSize: 12 }}>{s.role}</span></td>
                <td><span className="mono faint" style={{ fontSize: 11 }}>{s.client}</span></td>
                <td><span className="mono faint" style={{ fontSize: 11 }}>{s.ip}</span></td>
                <td><span className="faint tnum" style={{ fontSize: 11.5 }}>{s.started}m ago</span></td>
                <td><span className="mono tnum" style={{ fontSize: 11.5, color: s.expires < 10 ? "var(--degraded)" : "var(--text-muted)" }}>{s.expires}m</span></td>
                <td>{s.mfa ? <Badge status="up"><Icon name="check" size={11} />mfa</Badge> : <span className="badge">none</span>}</td>
                <td style={{ textAlign: "right" }}><button className="btn sm danger" disabled={s.this || !can("identity.session.revoke")} onClick={() => revoke(s)}>Revoke</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* ---------- Signing Keys ---------- */
function KeysTab({ pushAudit, can }: any) {
  const [rotated, setRotated] = useState(false);
  const keys = MP.KEYS;
  const rotate = () => { setRotated(true); pushAudit("identity.keys.rotate", "jwks · promote mp-2026-08", "critical"); };
  const stColor: Record<string, string> = { active: "up", next: "info", retired: "idle" };
  const stLabel: Record<string, string> = { active: "Active", next: "Standby", retired: "Retired" };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "var(--gap)", flex: 1, minHeight: 0 }}>
      <Panel title="JWKS signing keys" sub="tokens are verified against the published JWKS" icon="lock"
        right={<button className="btn sm" disabled={!can("identity.policy.write") || rotated} onClick={rotate}><Icon name="refresh" size={12} />{rotated ? "Rotation queued" : "Rotate keys"}</button>}>
        <div className="scroll-y" style={{ flex: 1 }}>
          <table className="tbl">
            <thead><tr><th>Key ID</th><th>Algorithm</th><th>Use</th><th>Created</th><th>Expires</th><th>Status</th></tr></thead>
            <tbody>
              {keys.map((k) => {
                const st = rotated && k.status === "next" ? "active" : rotated && k.status === "active" ? "retired" : k.status;
                return (
                  <tr key={k.kid}>
                    <td className="mono" style={{ fontSize: 12 }}>{k.kid}</td>
                    <td><span className="tag" style={{ padding: "1px 7px" }}>{k.alg}</span></td>
                    <td className="faint mono" style={{ fontSize: 11 }}>{k.use}</td>
                    <td className="faint tnum" style={{ fontSize: 11.5 }}>{k.created}</td>
                    <td className="faint tnum" style={{ fontSize: 11.5 }}>{k.expires}</td>
                    <td><Badge status={stColor[st] === "idle" ? "" : stColor[st]}>{stLabel[st]}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="Rotation" icon="refresh">
        <div className="col" style={{ padding: "var(--pad)", gap: 14 }}>
          <div className="col" style={{ gap: 9 }}>
            {["Publish standby key to JWKS", "Promote standby → active signer", "Keep retired key for verify window", "Drop retired key after token TTL"].map((s, i) => (
              <div key={i} className="row" style={{ gap: 10 }}>
                <span className="mono" style={{ width: 18, height: 18, borderRadius: 99, flex: "none", display: "grid", placeItems: "center", fontSize: 10, background: "var(--accent-soft)", color: "var(--accent)" }}>{i + 1}</span>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{s}</span>
              </div>
            ))}
          </div>
          <div className="card-2 card" style={{ padding: 11, border: "1px solid var(--border-soft)" }}>
            <div className="faint" style={{ fontSize: 11, lineHeight: 1.55 }}><Icon name="shield" size={11} style={{ verticalAlign: "-1px" }} /> Overlapping keys mean zero-downtime rotation — in-flight tokens still verify against the retired key.</div>
          </div>
        </div>
      </Panel>
    </div>
  );
}

/* ---------- Auth Policy ---------- */
function PolicyTab({ pushAudit, can }: any) {
  const [policy, setPolicy] = useState(MP.POLICY);
  const [edit, setEdit] = useState<any>(null);
  const save = () => {
    setPolicy((prev) => prev.map((p) => p.key === edit.row.key ? { ...p, val: edit.value } : p));
    pushAudit("identity.policy.update", edit.row.key, "critical");
    setEdit(null);
  };
  const scopeColor: Record<string, string> = { global: "accent", internal: "up", external: "info", mcp: "idle" };
  return (
    <Panel title="Authentication & authorization policy" sub="enforced by the IdP for all clients" icon="shield">
      <div className="scroll-y" style={{ flex: 1 }}>
        <table className="tbl">
          <thead><tr><th>Policy</th><th>Value</th><th>Applies to</th><th>Note</th><th></th></tr></thead>
          <tbody>
            {policy.map((p) => (
              <tr key={p.key}>
                <td className="mono" style={{ fontSize: 12 }}>{p.key}</td>
                <td><span className="mono" style={{ fontSize: 12, color: "var(--accent)" }}>{p.val}</span></td>
                <td><span className={`badge ${scopeColor[p.scope] === "idle" ? "" : scopeColor[p.scope]}`}>{p.scope}</span></td>
                <td><span className="faint" style={{ fontSize: 11.5 }}>{p.note}</span></td>
                <td style={{ textAlign: "right" }}>{p.locked ? <span className="badge ro"><Icon name="lock" size={10} />locked</span> : <button className="btn sm" disabled={!can("identity.policy.write")} onClick={() => setEdit({ row: p, value: p.val })}>Edit</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {edit && (
        <div onClick={() => setEdit(null)} style={{ position: "fixed", inset: 0, background: "rgb(0 0 0 / 0.5)", backdropFilter: "blur(2px)", display: "grid", placeItems: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="card fade-up" style={{ width: 420, maxWidth: "92vw", boxShadow: "var(--shadow-lg)" }}>
            <div className="row between" style={{ padding: "var(--pad)", borderBottom: "1px solid var(--border)" }}>
              <span style={{ fontWeight: 600 }}>Edit policy</span>
              <button className="iconbtn" onClick={() => setEdit(null)}><Icon name="x" size={16} /></button>
            </div>
            <div className="col" style={{ padding: "var(--pad-lg)", gap: 14 }}>
              <div className="mono faint" style={{ fontSize: 12 }}>{edit.row.key}</div>
              <FieldI label="New value"><input className="input mono" autoFocus value={edit.value} onChange={(e) => setEdit({ ...edit, value: e.target.value })} /></FieldI>
            </div>
            <div className="row between" style={{ padding: "var(--pad)", borderTop: "1px solid var(--border)" }}>
              <span className="faint" style={{ fontSize: 11 }}><Icon name="scroll" size={11} style={{ verticalAlign: "-1px" }} /> Audited as critical</span>
              <div className="row" style={{ gap: 8 }}>
                <button className="btn" onClick={() => setEdit(null)}>Cancel</button>
                <button className="btn primary" onClick={save}>Apply</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}

/* ---------- Security Policy ---------- */
function SecPolicyTab({ pushAudit, can }: any) {
  const [pol, setPol] = useState(MP.SEC_POLICY);
  const [edit, setEdit] = useState<any>(null);
  const save = () => {
    setPol((prev) => prev.map((p) => p.key === edit.row.key ? { ...p, val: edit.value } : p));
    pushAudit("identity.security.update", edit.row.key, "critical");
    setEdit(null);
  };
  return (
    <Panel title="Security policy" sub="lockout · rate limit · allowed origins" icon="shield">
      <div className="scroll-y" style={{ flex: 1 }}>
        <table className="tbl">
          <thead><tr><th>Policy</th><th>Value</th><th>Note</th><th></th></tr></thead>
          <tbody>
            {pol.map((p) => (
              <tr key={p.key}>
                <td className="mono" style={{ fontSize: 12 }}>{p.key}</td>
                <td><span className="mono" style={{ fontSize: 12, color: "var(--accent)" }}>{p.val}</span></td>
                <td><span className="faint" style={{ fontSize: 11.5 }}>{p.note}</span></td>
                <td style={{ textAlign: "right" }}>{p.locked ? <span className="badge ro"><Icon name="lock" size={10} />locked</span> : <button className="btn sm" disabled={!can("identity.policy.write")} onClick={() => setEdit({ row: p, value: p.val })}>Edit</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {edit && (
        <div onClick={() => setEdit(null)} style={{ position: "fixed", inset: 0, background: "rgb(0 0 0 / 0.5)", backdropFilter: "blur(2px)", display: "grid", placeItems: "center", zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} className="card fade-up" style={{ width: 420, maxWidth: "92vw", boxShadow: "var(--shadow-lg)" }}>
            <div className="row between" style={{ padding: "var(--pad)", borderBottom: "1px solid var(--border)" }}>
              <span style={{ fontWeight: 600 }}>Edit security policy</span>
              <button className="iconbtn" onClick={() => setEdit(null)}><Icon name="x" size={16} /></button>
            </div>
            <div className="col" style={{ padding: "var(--pad-lg)", gap: 14 }}>
              <div className="mono faint" style={{ fontSize: 12 }}>{edit.row.key}</div>
              <FieldI label="New value"><input className="input mono" autoFocus value={edit.value} onChange={(e) => setEdit({ ...edit, value: e.target.value })} /></FieldI>
            </div>
            <div className="row between" style={{ padding: "var(--pad)", borderTop: "1px solid var(--border)" }}>
              <span className="faint" style={{ fontSize: 11 }}><Icon name="scroll" size={11} style={{ verticalAlign: "-1px" }} /> Audited as critical</span>
              <div className="row" style={{ gap: 8 }}>
                <button className="btn" onClick={() => setEdit(null)}>Cancel</button>
                <button className="btn primary" onClick={save}>Apply</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
