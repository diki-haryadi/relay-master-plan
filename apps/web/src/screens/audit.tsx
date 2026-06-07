/* ============================================================
   MASTER PLANE — Audit Log (append-only, immutable)
   ============================================================ */
import { useState, useMemo } from "react";
import { MP } from "../lib/data";
import { useStore } from "../lib/store";
import { Icon, Avatar, Badge, Stat, Panel } from "../components/ui";

const SEV_C: Record<string, string> = { critical: "down", write: "degraded", read: "idle" };
const ACTION_ICON: Record<string, string> = {
  config: "sliders",
  tenant: "users",
  service: "box",
  rbac: "shield",
  auth: "key",
  identity: "key",
  export: "ext",
};

function Row({ k, v, mono, link }: { k: string; v: string; mono?: boolean; link?: boolean }) {
  return (
    <div className="row between" style={{ gap: 12 }}>
      <span className="faint" style={{ fontSize: 12, flex: "none" }}>{k}</span>
      <span className={`elip ${mono ? "mono" : ""}`} style={{ fontSize: 12, textAlign: "right", color: link ? "var(--accent)" : "var(--text)" }}>{v}</span>
    </div>
  );
}

function AuditDetail({ e, onClose }: { e: ReturnType<typeof MP.buildAudit>[number]; onClose: () => void }) {
  return (
    <aside className="card fade-in" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div className="row between" style={{ padding: "var(--pad)", borderBottom: "1px solid var(--border)" }}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>Event detail</span>
        <button className="iconbtn" onClick={onClose}><Icon name="x" size={16} /></button>
      </div>
      <div className="scroll-y" style={{ flex: 1, padding: "var(--pad)", display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="row" style={{ gap: 9 }}>
          <span style={{ width: 36, height: 36, borderRadius: 9, background: `var(--${SEV_C[e.sev]}-soft)`, display: "grid", placeItems: "center", color: SEV_C[e.sev] === "idle" ? "var(--text-faint)" : `var(--${SEV_C[e.sev]})` }}>
            <Icon name={ACTION_ICON[e.action.split(".")[0]] || "dot3"} size={18} />
          </span>
          <div className="col">
            <span className="mono" style={{ fontWeight: 600, fontSize: 14 }}>{e.action}</span>
            <span className="faint" style={{ fontSize: 11 }}>{MP.fmt.date(e.at)}</span>
          </div>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          {e.result === "denied" ? <Badge status="down">denied · default-deny</Badge> : <Badge status="up">success</Badge>}
          <Badge status={SEV_C[e.sev] === "idle" ? "" : SEV_C[e.sev]}>{e.sev}</Badge>
        </div>
        <Row k="Actor" v={e.actor} mono /><Row k="Role" v={e.role} /><Row k="Target" v={e.target} mono />
        <Row k="Trace ID" v={e.trace} mono link /><Row k="Source IP" v={e.ip} mono /><Row k="Event ID" v={e.id} mono />
        <div className="card-2 card" style={{ padding: 11, border: "1px solid var(--border-soft)" }}>
          <div className="faint" style={{ fontSize: 11, lineHeight: 1.55 }}><Icon name="lock" size={11} style={{ verticalAlign: "-1px" }} /> Entries are append-only and hash-chained. This record cannot be edited or deleted — only superseded by a new event.</div>
        </div>
      </div>
      <div className="row" style={{ gap: 8, padding: "var(--pad)", borderTop: "1px solid var(--border)" }}>
        <button className="btn grow"><Icon name="share" size={13} /> Open trace</button>
        <button className="btn grow"><Icon name="ext" size={13} /> Export</button>
      </div>
    </aside>
  );
}

export function AuditScreen() {
  const log = useStore((s) => s.log);
  const [q, setQ] = useState("");
  const [sev, setSev] = useState("all");
  const [result, setResult] = useState("all");
  const [sel, setSel] = useState<ReturnType<typeof MP.buildAudit>[number] | null>(null);

  const rows = useMemo(() => log.filter(e =>
    (sev === "all" || e.sev === sev) &&
    (result === "all" || e.result === result) &&
    (q === "" || (e.action + e.target + e.actor + e.trace).toLowerCase().includes(q.toLowerCase()))
  ), [log, q, sev, result]);

  const stats = useMemo(() => ({
    today: log.filter(e => Date.now() - e.at < 86400000).length,
    denied: log.filter(e => e.result === "denied").length,
    critical: log.filter(e => e.sev === "critical").length,
  }), [log]);

  return (
    <div className="col" style={{ height: "100%", minHeight: 0, gap: "var(--gap)" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "var(--gap)", flex: "none" }}>
        <Stat label="Events (24h)" value={MP.fmt.n(stats.today)} color="var(--accent)" sub="append-only ledger" />
        <Stat label="Denied (default-deny)" value={stats.denied} color="var(--down)" sub="RBAC rejections" />
        <Stat label="Critical actions" value={stats.critical} color="var(--degraded)" sub="suspend / disable / PJP" />
        <div className="card" style={{ padding: "var(--pad)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div className="row between"><span className="eyebrow">Integrity</span><Badge status="up" icon="check">verified</Badge></div>
          <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>sha256 chained · 2555d retention</div>
          <button className="btn sm" style={{ marginTop: 8 }}><Icon name="ext" size={12} /> Export evidence</button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: sel ? "1fr 340px" : "1fr", gap: "var(--gap)", flex: 1, minHeight: 0 }}>
        <Panel title="Audit ledger" sub={`${rows.length} events · immutable`} icon="scroll"
          right={
            <div className="row" style={{ gap: 8 }}>
              <div className="seg">{["all", "critical", "write", "read"].map(s => <button key={s} className={sev === s ? "on" : ""} onClick={() => setSev(s)}>{s}</button>)}</div>
              <div className="seg">{["all", "success", "denied"].map(s => <button key={s} className={result === s ? "on" : ""} onClick={() => setResult(s)} style={{ color: result !== s && s === "denied" ? "var(--down)" : undefined }}>{s}</button>)}</div>
              <div style={{ position: "relative", width: 170 }}><Icon name="search" size={14} style={{ position: "absolute", left: 9, top: 8, color: "var(--text-faint)" }} /><input className="input" placeholder="actor, target, trace…" value={q} onChange={e => setQ(e.target.value)} style={{ paddingLeft: 30, height: 30 }} /></div>
            </div>
          }>
          <div className="scroll-y" style={{ flex: 1 }}>
            <table className="tbl">
              <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th><th>Result</th><th>Trace</th></tr></thead>
              <tbody>
                {rows.map(e => (
                  <tr key={e.id} className={sel && sel.id === e.id ? "sel" : ""} onClick={() => setSel(e)} style={{ cursor: "pointer" }}>
                    <td className="mono faint tnum" style={{ fontSize: 11 }}>{MP.fmt.date(e.at)}</td>
                    <td><div className="row" style={{ gap: 8 }}><Avatar name={e.actor} size={22} /><div className="col"><span style={{ fontSize: 12.5 }}>{e.actor}</span><span className="faint" style={{ fontSize: 10 }}>{e.role}</span></div></div></td>
                    <td><span className="row" style={{ gap: 7 }}><span style={{ color: `var(--${SEV_C[e.sev]})` === "var(--idle)" ? "var(--text-faint)" : `var(--${SEV_C[e.sev]})` }}><Icon name={ACTION_ICON[e.action.split(".")[0]] || "dot3"} size={14} /></span><span className="mono" style={{ fontSize: 11.5 }}>{e.action}</span></span></td>
                    <td className="mono elip" style={{ fontSize: 11.5, maxWidth: 220, color: "var(--text-muted)" }}>{e.target}</td>
                    <td>{e.result === "denied" ? <Badge status="down"><Icon name="x" size={11} />denied</Badge> : <Badge status="up"><Icon name="check" size={11} />ok</Badge>}</td>
                    <td className="mono faint" style={{ fontSize: 10.5 }}>{e.trace.slice(0, 8)}…</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {sel && <AuditDetail e={sel} onClose={() => setSel(null)} />}
      </div>
    </div>
  );
}
