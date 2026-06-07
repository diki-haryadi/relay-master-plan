/* ============================================================
   MASTER PLANE — Service Registry & Health Dashboard
   Ported from screen-dashboard.jsx
   ============================================================ */
import { useState, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { MP } from "../lib/data";
import { useCan, useStore } from "../lib/store";
import { useSnapshot } from "../lib/useSnapshot";
import {
  Icon,
  Dot,
  Badge,
  Stat,
  Panel,
  Toggle,
  Spinner,
  STATUS_LABEL,
} from "../components/ui";

export function DashboardScreen() {
  const { snap, lastAt, intervalSec } = useSnapshot();
  const can = useCan();
  const registerService = useStore((s) => s.registerService);
  const navigate = useNavigate();
  const go = (r: string) => navigate({ to: `/${r}` });

  const [q, setQ] = useState("");
  const [zone, setZone] = useState("all");
  const [sortBy, setSortBy] = useState("tier");
  const [reg, setReg] = useState(false);

  if (!snap) return null;

  const totals = useMemo(() => {
    const rps = snap.nodes.reduce((a, n) => a + n.rps, 0);
    const up = snap.nodes.filter((n) => n.status === "up").length;
    const p99 = Math.round(snap.nodes.reduce((a, n) => a + n.p99, 0) / snap.nodes.length);
    const wErr = snap.nodes.reduce((a, n) => a + n.err * n.rps, 0) / rps;
    return { rps, up, total: snap.nodes.length, p99, err: wErr.toFixed(2), inst: snap.nodes.reduce((a, n) => a + n.inst, 0) };
  }, [snap]);

  const rows = useMemo(() => {
    let r = snap.nodes.filter((n) =>
      zone === "all" ||
      (zone === "domain" ? n.kind === "domain" : zone === "platform" ? n.kind === "platform" : n.kind === "pjp")
    );
    if (q) r = r.filter((n) => (n.name + n.id + n.team).toLowerCase().includes(q.toLowerCase()));
    const s: Record<string, (a: any, b: any) => number> = {
      tier: (a, b) => a.tier - b.tier || b.rps - a.rps,
      rps: (a, b) => b.rps - a.rps,
      err: (a, b) => b.err - a.err,
      p99: (a, b) => b.p99 - a.p99,
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return [...r].sort(s[sortBy]);
  }, [snap, q, zone, sortBy]);

  const cluRps = useMemo(
    () => MP.series(1, 40, totals.rps * 0.8, totals.rps * 1.05, totals.rps * 0.08),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [Math.floor(totals.rps / 200)]
  );
  const cluP99 = useMemo(() => MP.series(2, 40, 60, 140, 20), []);

  return (
    <div className="col" style={{ height: "100%", minHeight: 0, gap: "var(--gap)" }}>
      {/* KPI ROW */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "var(--gap)", flex: "none" }}>
        <Stat
          label="Services online"
          value={`${totals.up}/${totals.total}`}
          status={totals.up === totals.total ? "up" : "degraded"}
          sub={`${totals.inst} instances across 3 nodes`}
        />
        <Stat label="Cluster throughput" value={MP.fmt.n(totals.rps)} unit="req/s" spark={cluRps} color="var(--accent)" />
        <Stat label="p99 latency" value={totals.p99} unit="ms" spark={cluP99} color="var(--info)" />
        <Stat label="Error budget" value={(100 - Number(totals.err) * 4).toFixed(1)} unit="%" sub="30-day SLO burn" color="var(--up)" />
        <ZonesCard snap={snap} />
      </div>

      {/* REGISTRY TABLE + RAIL */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: "var(--gap)", flex: 1, minHeight: 0 }}>
        <Panel
          title="Service Registry"
          sub={`live · refreshed every ${intervalSec}s from /health probes`}
          icon="grid"
          right={
            <div className="row" style={{ gap: 8 }}>
              <button
                className="btn sm primary"
                disabled={!can || !can("service.register")}
                onClick={() => setReg(true)}
                title={can && !can("service.register") ? "Requires service.register" : ""}
              >
                <Icon name="plus" size={13} /> Register service
              </button>
              <div className="seg">
                {[["all", "All"], ["domain", "Domains"], ["platform", "Platform"], ["pjp", "PJP"]].map(([k, l]) => (
                  <button key={k} className={zone === k ? "on" : ""} onClick={() => setZone(k)}>
                    {l}
                  </button>
                ))}
              </div>
              <div style={{ position: "relative", width: 180 }}>
                <Icon name="search" size={14} style={{ position: "absolute", left: 9, top: 8, color: "var(--text-faint)" }} />
                <input
                  className="input"
                  placeholder="Filter services…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  style={{ paddingLeft: 30, height: 30 }}
                />
              </div>
            </div>
          }
        >
          <div className="scroll-y" style={{ flex: 1 }}>
            <table className="tbl">
              <thead>
                <tr>
                  <Th label="Service" k="name" sortBy={sortBy} set={setSortBy} />
                  <th>Zone</th>
                  <Th label="Req/s" k="rps" sortBy={sortBy} set={setSortBy} align="right" />
                  <Th label="Err" k="err" sortBy={sortBy} set={setSortBy} align="right" />
                  <Th label="p99" k="p99" sortBy={sortBy} set={setSortBy} align="right" />
                  <th style={{ textAlign: "right" }}>Inst</th>
                  <th>Version</th>
                  <th>Region</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((n) => (
                  <tr key={n.id} onClick={() => go("graph")} style={{ cursor: "pointer" }}>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <Dot status={n.status} pulse={n.status !== "up"} />
                        <div className="col" style={{ minWidth: 0 }}>
                          <span style={{ fontWeight: 600 }}>{n.name}</span>
                          <span className="faint mono" style={{ fontSize: 10.5 }}>{n.team}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      {n.kind === "pjp" ? (
                        <span className="badge ro">
                          <Icon name="lock" size={10} />PJP
                        </span>
                      ) : (
                        <span className="tag">{n.domain}</span>
                      )}
                    </td>
                    <td className="mono tnum" style={{ textAlign: "right" }}>{MP.fmt.n(n.rps)}</td>
                    <td
                      className="mono tnum"
                      style={{
                        textAlign: "right",
                        color: n.err > 4 ? "var(--down)" : n.err > 1.5 ? "var(--degraded)" : "var(--text-muted)",
                      }}
                    >
                      {n.err}%
                    </td>
                    <td
                      className="mono tnum"
                      style={{ textAlign: "right", color: n.p99 > 500 ? "var(--degraded)" : "var(--text-muted)" }}
                    >
                      {MP.fmt.ms(n.p99)}
                    </td>
                    <td className="mono tnum faint" style={{ textAlign: "right" }}>{n.inst}</td>
                    <td><span className="mono faint" style={{ fontSize: 11 }}>{n.ver}</span></td>
                    <td><span className="faint" style={{ fontSize: 11.5 }}>{n.region}</span></td>
                    <td><Icon name="chevR" size={15} className="faint" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="col" style={{ gap: "var(--gap)", minHeight: 0 }}>
          <FleetDonut snap={snap} />
          <IncidentRail snap={snap} go={go} />
        </div>
      </div>

      {reg && (
        <AddServiceModal
          snap={snap}
          onClose={() => setReg(false)}
          onCreate={(svc) => {
            registerService(svc);
            setReg(false);
            go("graph");
          }}
        />
      )}
    </div>
  );
}

function Th({ label, k, sortBy, set, align }: { label: string; k: string; sortBy: string; set: (k: string) => void; align?: string }) {
  return (
    <th onClick={() => set(k)} style={{ cursor: "pointer", textAlign: (align || "left") as any, userSelect: "none" }}>
      <span className="row" style={{ gap: 3, display: "inline-flex", color: sortBy === k ? "var(--text)" : undefined }}>
        {align === "right" && sortBy === k && <Icon name="chevD" size={11} />}
        {label}
        {align !== "right" && sortBy === k && <Icon name="chevD" size={11} />}
      </span>
    </th>
  );
}

function ZonesCard({ snap }: { snap: any }) {
  const pjp = snap.byId.payment;
  return (
    <div className="card" style={{ padding: "var(--pad)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div className="row between">
        <span className="eyebrow">PJP zone</span>
        <span className="badge ro">
          <Icon name="lock" size={11} />read-only
        </span>
      </div>
      <div>
        <div className="row" style={{ gap: 8, marginTop: 8 }}>
          <Dot status={pjp.status} />
          <span style={{ fontWeight: 600, fontSize: 14 }}>Payment Gateway</span>
        </div>
        <div className="faint" style={{ fontSize: 11, marginTop: 4 }}>Regulated · monitored, never mutated from MCP</div>
      </div>
      <div className="row between mono tnum" style={{ fontSize: 11, marginTop: 10 }}>
        <span className="faint">{MP.fmt.n(pjp.rps)} req/s</span>
        <span className="faint">{pjp.p99}ms p99</span>
      </div>
    </div>
  );
}

function FleetDonut({ snap }: { snap: any }) {
  const c = useMemo(() => {
    const o: Record<string, number> = { up: 0, degraded: 0, down: 0 };
    snap.nodes.forEach((n: any) => o[n.status]++);
    return o;
  }, [snap]);
  const total = snap.nodes.length;
  const segs: [string, number, string][] = ([
    ["up", c.up, "var(--up)"],
    ["degraded", c.degraded, "var(--degraded)"],
    ["down", c.down, "var(--down)"],
  ] as [string, number, string][]).filter((s) => s[1] > 0);
  let acc = 0;
  const R = 52;
  const C = 2 * Math.PI * R;
  return (
    <Panel title="Fleet health" icon="shield">
      <div className="center" style={{ padding: "6px 0 14px", position: "relative" }}>
        <svg width="140" height="140" viewBox="0 0 140 140">
          <circle cx="70" cy="70" r={R} fill="none" stroke="var(--surface-3)" strokeWidth="14" />
          {segs.map(([k, v, col]) => {
            const frac = v / total;
            const dash = frac * C;
            const off = acc * C;
            acc += frac;
            return (
              <circle
                key={k}
                cx="70"
                cy="70"
                r={R}
                fill="none"
                stroke={col}
                strokeWidth="14"
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={-off}
                transform="rotate(-90 70 70)"
                strokeLinecap="butt"
                style={{ transition: "stroke-dasharray 0.5s" }}
              />
            );
          })}
          <text x="70" y="66" textAnchor="middle" className="mono" style={{ fontSize: 26, fontWeight: 700, fill: "var(--text)" }}>
            {Math.round((c.up / total) * 100)}%
          </text>
          <text x="70" y="84" textAnchor="middle" style={{ fontSize: 10, fill: "var(--text-faint)", fontFamily: "var(--font-ui)" }}>
            healthy
          </text>
        </svg>
      </div>
      <div className="col" style={{ gap: 7, padding: "0 var(--pad) var(--pad)" }}>
        {([["up", "Healthy", c.up], ["degraded", "Degraded", c.degraded], ["down", "Down", c.down]] as [string, string, number][]).map(
          ([k, l, v]) => (
            <div key={k} className="row between">
              <span className="row" style={{ gap: 8, fontSize: 12.5 }}>
                <Dot status={k} /> {l}
              </span>
              <span className="mono tnum faint">{v}</span>
            </div>
          )
        )}
      </div>
    </Panel>
  );
}

function IncidentRail({ snap, go }: { snap: any; go: (r: string) => void }) {
  const issues = snap.nodes.filter((n: any) => n.status !== "up");
  return (
    <Panel title="Active signals" icon="bell" className="grow">
      <div className="scroll-y" style={{ flex: 1, padding: "var(--pad)" }}>
        {issues.length === 0 ? (
          <div className="center col" style={{ height: "100%", gap: 8, color: "var(--text-faint)" }}>
            <Icon name="check" size={26} />
            <span style={{ fontSize: 12.5 }}>All services nominal</span>
          </div>
        ) : (
          <div className="col" style={{ gap: 9 }}>
            {issues.map((n: any) => (
              <button
                key={n.id}
                onClick={() => go("graph")}
                className="col"
                style={{
                  gap: 6,
                  padding: 11,
                  borderRadius: "var(--r)",
                  border: `1px solid ${n.status === "down" ? "var(--down-soft)" : "var(--degraded-soft)"}`,
                  background: n.status === "down" ? "var(--down-soft)" : "var(--degraded-soft)",
                  textAlign: "left",
                  width: "100%",
                }}
              >
                <div className="row between">
                  <span className="row" style={{ gap: 7, fontWeight: 600, fontSize: 13 }}>
                    <Icon name="warn" size={14} style={{ color: n.status === "down" ? "var(--down)" : "var(--degraded)" }} />
                    {n.name}
                  </span>
                  <Badge status={n.status}>{STATUS_LABEL[n.status]}</Badge>
                </div>
                <span className="faint" style={{ fontSize: 11.5 }}>
                  p99 {MP.fmt.ms(n.p99)} · err {n.err}% — upstream payment latency
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}

function AddServiceModal({ snap, onClose, onCreate }: { snap: any; onClose: () => void; onCreate: (svc: any) => void }) {
  const [name, setName] = useState("");
  const [idEdited, setIdEdited] = useState(false);
  const [id, setId] = useState("");
  const [kind, setKind] = useState("domain");
  const [url, setUrl] = useState("");
  const [region, setRegion] = useState("pve-a");
  const [team, setTeam] = useState("");
  const [inst, setInst] = useState<number | string>(2);
  const [exposed, setExposed] = useState(true);
  const [deps, setDeps] = useState(["idp"]);
  const [phase, setPhase] = useState("form"); // form | probing | ok

  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const setNameAndId = (v: string) => {
    setName(v);
    if (!idEdited) setId(slug(v));
  };
  const existing: string[] = snap.nodes.map((n: any) => n.id);
  const dupe = existing.includes(id);
  const ready = name.trim() && id && url.trim() && !dupe;
  const toggleDep = (d: string) => setDeps((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));

  const probe = () => {
    setPhase("probing");
    setTimeout(() => setPhase("ok"), 1200);
  };
  const submit = () =>
    onCreate({
      id,
      name: name.trim(),
      domain: id,
      kind,
      url: url.trim(),
      tier: kind === "platform" ? 0 : kind === "pjp" ? 1 : 2,
      inst: Number(inst) || 1,
      region,
      ver: "1.0.0",
      team: team.trim() || "unassigned",
      ro: kind === "pjp",
      base: { rps: 60 + Math.round(Math.random() * 240), err: 0.3, p99: 90 + Math.round(Math.random() * 80) },
      edges: [...(exposed ? [["gateway", id]] : []), ...deps.map((d) => [id, d])],
    });

  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgb(0 0 0 / 0.5)", backdropFilter: "blur(2px)", display: "grid", placeItems: "center", zIndex: 50 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card fade-up"
        style={{ width: 560, maxWidth: "94vw", maxHeight: "90vh", boxShadow: "var(--shadow-lg)", display: "flex", flexDirection: "column" }}
      >
        <div className="row between" style={{ padding: "var(--pad)", borderBottom: "1px solid var(--border)", flex: "none" }}>
          <div className="row" style={{ gap: 10 }}>
            <Icon name="box" size={18} style={{ color: "var(--accent)" }} />
            <div className="col">
              <span style={{ fontWeight: 600 }}>Register service</span>
              <span className="faint" style={{ fontSize: 11 }}>add a domain or platform service to the registry</span>
            </div>
          </div>
          <button className="iconbtn" onClick={onClose}>
            <Icon name="x" size={16} />
          </button>
        </div>

        <div className="scroll-y" style={{ padding: "var(--pad-lg)", display: "flex", flexDirection: "column", gap: 16, flex: 1, minHeight: 0 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <FieldD label="Display name">
              <input className="input" autoFocus placeholder="e.g. Inventory" value={name} onChange={(e) => setNameAndId(e.target.value)} />
            </FieldD>
            <FieldD label="Service ID">
              <input
                className="input mono"
                placeholder="inventory"
                value={id}
                onChange={(e) => { setIdEdited(true); setId(slug(e.target.value)); }}
                style={dupe ? { borderColor: "var(--down)" } : undefined}
              />
              {dupe && <span style={{ fontSize: 10.5, color: "var(--down)" }}>ID already in registry</span>}
            </FieldD>
          </div>
          <FieldD label="Admin API base URL">
            <div style={{ position: "relative" }}>
              <Icon name="globe" size={14} style={{ position: "absolute", left: 10, top: 11, color: "var(--text-faint)" }} />
              <input
                className="input mono"
                placeholder="inventory.internal/admin"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                style={{ paddingLeft: 32 }}
              />
            </div>
          </FieldD>

          <FieldD label="Zone">
            <div className="seg" style={{ width: "100%" }}>
              {[["domain", "Business domain"], ["platform", "Platform"], ["pjp", "PJP · regulated"]].map(([k, l]) => (
                <button key={k} className={kind === k ? "on" : ""} onClick={() => setKind(k)} style={{ flex: 1, fontSize: 11 }}>
                  {l}
                </button>
              ))}
            </div>
          </FieldD>
          {kind === "pjp" && (
            <div className="card-2 card" style={{ padding: 10, border: "1px solid var(--degraded-soft)" }}>
              <span className="faint" style={{ fontSize: 11, lineHeight: 1.5 }}>
                <Icon name="lock" size={11} style={{ verticalAlign: "-1px", color: "var(--degraded)" }} /> PJP services are monitored{" "}
                <b style={{ color: "var(--text-muted)" }}>read-only</b> — Master Plane will never mutate this zone.
              </span>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <FieldD label="Region">
              <select className="input" value={region} onChange={(e) => setRegion(e.target.value)}>
                {["pve-a", "pve-b", "pve-pjp"].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </FieldD>
            <FieldD label="Team">
              <input className="input" placeholder="platform" value={team} onChange={(e) => setTeam(e.target.value)} />
            </FieldD>
            <FieldD label="Instances">
              <input className="input mono" type="number" min="1" max="20" value={inst} onChange={(e) => setInst(e.target.value)} />
            </FieldD>
          </div>

          <FieldD label="Dependencies (this service calls)">
            <div className="row wrap" style={{ gap: 6 }}>
              {existing.map((d) => (
                <button
                  key={d}
                  onClick={() => toggleDep(d)}
                  className="tag"
                  style={{
                    cursor: "pointer",
                    padding: "5px 10px",
                    borderColor: deps.includes(d) ? "var(--accent)" : undefined,
                    color: deps.includes(d) ? "var(--accent)" : undefined,
                    background: deps.includes(d) ? "var(--accent-soft)" : undefined,
                  }}
                >
                  {deps.includes(d) && <Icon name="check" size={11} />} {d}
                </button>
              ))}
            </div>
          </FieldD>
          <div
            className="row between"
            style={{ padding: "10px 12px", borderRadius: "var(--r)", border: "1px solid var(--border-soft)", background: "var(--surface-2)" }}
          >
            <span className="row" style={{ gap: 9 }}>
              <Icon name="share" size={15} className="faint" />
              <div className="col">
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>Expose through API gateway</span>
                <span className="faint" style={{ fontSize: 10.5 }}>route external traffic via gw.internal</span>
              </div>
            </span>
            <Toggle on={exposed} onChange={setExposed} />
          </div>
          <div
            className="row between"
            style={{ padding: "10px 12px", borderRadius: "var(--r)", border: "1px solid var(--border-soft)" }}
          >
            <span className="row" style={{ gap: 9 }}>
              <Icon name="shield" size={15} style={{ color: "var(--up)" }} />
              <span style={{ fontSize: 12.5 }}>mTLS to internal mesh</span>
            </span>
            <span className="badge up">
              <Icon name="lock" size={11} /> required
            </span>
          </div>
        </div>

        <div className="row between" style={{ padding: "var(--pad)", borderTop: "1px solid var(--border)", flex: "none" }}>
          <span className="row" style={{ gap: 8, minWidth: 0 }}>
            {phase === "form" && (
              <span className="faint" style={{ fontSize: 11 }}>
                <Icon name="scroll" size={11} style={{ verticalAlign: "-1px" }} /> Registration is audited
              </span>
            )}
            {phase === "probing" && (
              <span className="row" style={{ gap: 7, fontSize: 12 }}>
                <Spinner /> probing {url || "endpoint"}/health…
              </span>
            )}
            {phase === "ok" && (
              <span className="row" style={{ gap: 7, fontSize: 12, color: "var(--up)" }}>
                <Icon name="check" size={14} /> health check passed · 200 OK
              </span>
            )}
          </span>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn" onClick={onClose}>Cancel</button>
            {phase !== "ok" ? (
              <button className="btn primary" disabled={!ready || phase === "probing"} onClick={probe}>
                <Icon name="pulse" size={13} /> Run health check
              </button>
            ) : (
              <button className="btn primary" onClick={submit}>
                <Icon name="plus" size={13} /> Register service
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FieldD({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="col" style={{ gap: 7 }}>
      <span className="eyebrow">{label}</span>
      {children}
    </label>
  );
}
