/* ============================================================
   MASTER PLANE — Realtime Service Graph (hero)
   Live RED-metric topology. Read-only. Fan-out from one snapshot.
   Ported from graph.jsx
   ============================================================ */
import { useEffect, useMemo, useRef, useState } from "react";
import { MP, type SnapEdge, type SnapNode, type Snapshot, type Status } from "../lib/data";
import { useStore } from "../lib/store";
import { useSnapshot } from "../lib/useSnapshot";
import { Badge, Dot, Icon, Mini, Spark, STATUS_LABEL } from "../components/ui";

const VBW = 1000;
const VBH = 600;
const MX = 90;
const MY = 64;

type XY = { x: number; y: number };
type Geom = { from: string; to: string; g: { a: XY; b: XY; c: XY } };

function toXY(p: XY): XY {
  return { x: MX + p.x * (VBW - MX * 2), y: MY + p.y * (VBH - MY * 2) };
}
function edgeGeom(a: XY, b: XY) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * len * 0.08;
  const cy = my + (dx / len) * len * 0.08;
  return { a, b, c: { x: cx, y: cy } };
}
function bez(g: { a: XY; b: XY; c: XY }, t: number): XY {
  const u = 1 - t;
  return {
    x: u * u * g.a.x + 2 * u * t * g.c.x + t * t * g.b.x,
    y: u * u * g.a.y + 2 * u * t * g.c.y + t * t * g.b.y,
  };
}
const statusColor = (s: Status | string) =>
  s === "down" ? "var(--down)" : s === "degraded" ? "var(--degraded)" : "var(--up)";

type Particle = { ei: number; t: number; on: boolean; speed: number; color: string };

export function GraphScreen() {
  const { snap, intervalSec, lastAt, countdown } = useSnapshot();
  const paused = useStore((s) => s.paused);
  const togglePause = useStore((s) => s.togglePause);
  return <GraphView snap={snap} intervalSec={intervalSec} lastAt={lastAt} countdown={countdown} paused={paused} onTogglePause={togglePause} />;
}

function GraphView({
  snap,
  intervalSec,
  lastAt,
  countdown,
  paused,
  onTogglePause,
}: {
  snap: Snapshot;
  intervalSec: number;
  lastAt: number;
  countdown: number;
  paused: boolean;
  onTogglePause: () => void;
}) {
  const [sel, setSel] = useState("idp");
  const [hov, setHov] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const elsRef = useRef<(SVGCircleElement | null)[]>([]);
  const rafRef = useRef(0);

  const posMap = useMemo(() => {
    const m: Record<string, XY> = {};
    snap?.nodes.forEach((n) => {
      m[n.id] = toXY(n.pos);
    });
    return m;
  }, [snap]);
  const geoms = useMemo<Geom[]>(
    () => (snap ? snap.edges.map((e) => ({ from: e.from, to: e.to, g: edgeGeom(posMap[e.from], posMap[e.to]) })) : []),
    [snap, posMap],
  );
  const geomsRef = useRef(geoms);
  geomsRef.current = geoms;
  const [poolN, setPoolN] = useState(0);

  // (re)build particle pool whenever the edge count changes
  useEffect(() => {
    const pool: Particle[] = [];
    for (let i = 0; i < geoms.length; i++)
      for (let k = 0; k < 3; k++) pool.push({ ei: i, t: Math.random(), on: true, speed: 0.0018, color: "var(--accent)" });
    particlesRef.current = pool;
    setPoolN(pool.length);
  }, [geoms.length]);

  // update particle speed/color from snapshot edges
  useEffect(() => {
    if (!snap) return;
    const byKey: Record<string, SnapEdge> = {};
    snap.edges.forEach((e) => {
      byKey[`${e.from}>${e.to}`] = e;
    });
    particlesRef.current.forEach((p) => {
      const ge = geoms[p.ei];
      const ed = ge && byKey[`${ge.from}>${ge.to}`];
      if (!ed) {
        p.on = false;
        return;
      }
      const intensity = Math.min(1, ed.rps / 220);
      p.on = true;
      p.speed = 0.0012 + intensity * 0.0045;
      p.color = ed.err > 4 ? "var(--down)" : ed.err > 1.5 ? "var(--degraded)" : "var(--accent)";
    });
  }, [snap, geoms]);

  // animation loop
  useEffect(() => {
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(40, now - last);
      last = now;
      const els = elsRef.current;
      const ps = particlesRef.current;
      const gs = geomsRef.current;
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        const el = els[i];
        if (!el || !gs[p.ei]) {
          if (el) el.style.opacity = "0";
          continue;
        }
        if (!p.on || paused) {
          el.style.opacity = "0";
          continue;
        }
        p.t += p.speed * dt;
        if (p.t > 1) p.t -= 1;
        const pt = bez(gs[p.ei].g, p.t);
        el.setAttribute("cx", pt.x.toFixed(1));
        el.setAttribute("cy", pt.y.toFixed(1));
        el.style.opacity = "1";
        if (p.color) el.setAttribute("fill", p.color);
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [paused]);

  const byId = snap?.byId;
  const selNode = byId?.[sel];
  const neighbors = useMemo(() => {
    if (!hov && !sel) return null;
    const focus = hov || sel;
    const set = new Set<string>([focus]);
    snap?.edges.forEach(({ from, to }) => {
      if (from === focus) set.add(to);
      if (to === focus) set.add(from);
    });
    return { focus, set };
  }, [hov, sel, snap]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { up: 0, degraded: 0, down: 0 };
    snap?.nodes.forEach((n) => {
      c[n.status]++;
    });
    return c;
  }, [snap]);

  if (!snap) return null;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 304px", gap: "var(--gap)", height: "100%", minHeight: 0 }}>
      {/* GRAPH CANVAS */}
      <div className="card grid-bg" style={{ position: "relative", overflow: "hidden", minHeight: 0 }}>
        {/* top overlay bar */}
        <div className="row between" style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "12px 14px", zIndex: 4, pointerEvents: "none" }}>
          <div className="row" style={{ gap: 8, pointerEvents: "auto" }}>
            <Badge status="up" icon="check">
              {counts.up} healthy
            </Badge>
            {counts.degraded > 0 && (
              <Badge status="degraded" icon="warn">
                {counts.degraded} degraded
              </Badge>
            )}
            {counts.down > 0 && <Badge status="down">{counts.down} down</Badge>}
          </div>
          <div className="row" style={{ gap: 8, pointerEvents: "auto" }}>
            <span className="tag">
              <Icon name="refresh" size={12} /> every {intervalSec}s
            </span>
            <button
              type="button"
              className="iconbtn"
              onClick={onTogglePause}
              title={paused ? "Resume" : "Pause"}
              style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}
            >
              <Icon name={paused ? "play" : "pause"} size={14} />
            </button>
          </div>
        </div>

        {/* refresh sweep line */}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, zIndex: 4, background: "var(--border)" }}>
          <div style={{ height: "100%", width: `${(1 - countdown / intervalSec) * 100}%`, background: "var(--accent)", transition: "width 1s linear", opacity: 0.7 }} />
        </div>

        <svg ref={svgRef} viewBox={`0 0 ${VBW} ${VBH}`} style={{ width: "100%", height: "100%", display: "block" }} aria-label="Service topology">
          {/* edges */}
          {geoms.map((e, i) => {
            const ed = snap.edges.find((x) => x.from === e.from && x.to === e.to) || ({} as Partial<SnapEdge>);
            const dim = neighbors && !(neighbors.set.has(e.from) && neighbors.set.has(e.to));
            const active = neighbors && neighbors.set.has(e.from) && neighbors.set.has(e.to) && (e.from === neighbors.focus || e.to === neighbors.focus);
            const col = (ed.err ?? 0) > 4 ? "var(--down)" : (ed.err ?? 0) > 1.5 ? "var(--degraded)" : "var(--border-strong)";
            const wdt = 0.8 + Math.min(3.2, (ed.rps || 0) / 70);
            return (
              <path
                key={i}
                d={`M${e.g.a.x} ${e.g.a.y} Q${e.g.c.x} ${e.g.c.y} ${e.g.b.x} ${e.g.b.y}`}
                fill="none"
                stroke={active ? "var(--accent)" : col}
                strokeWidth={active ? wdt + 0.6 : wdt}
                strokeOpacity={dim ? 0.12 : active ? 0.9 : 0.42}
                style={{ transition: "stroke-opacity 0.3s" }}
              />
            );
          })}
          {/* particles */}
          {Array.from({ length: poolN }).map((_, i) => (
            <circle
              key={i}
              r="2.4"
              fill="var(--accent)"
              opacity="0"
              ref={(el) => {
                elsRef.current[i] = el;
              }}
              style={{ transition: "opacity 0.3s" }}
            />
          ))}
          {/* nodes */}
          {snap.nodes.map((n) => {
            const pos = posMap[n.id] || { x: 0, y: 0 };
            const dim = neighbors && !neighbors.set.has(n.id);
            const isSel = sel === n.id;
            const r = n.kind === "platform" ? 21 : n.kind === "pjp" ? 19 : 18;
            const col = statusColor(n.status);
            return (
              <g
                key={n.id}
                transform={`translate(${pos.x} ${pos.y})`}
                style={{ cursor: "pointer", transition: "opacity 0.3s", opacity: dim ? 0.32 : 1 }}
                onMouseEnter={() => setHov(n.id)}
                onMouseLeave={() => setHov(null)}
                onClick={() => setSel(n.id)}
              >
                {(isSel || hov === n.id) && <circle r={r + 8} fill="none" stroke={col} strokeWidth="1.5" strokeOpacity="0.5" />}
                {n.status !== "up" && (
                  <circle r={r} fill="none" stroke={col} strokeWidth="2">
                    <animate attributeName="r" values={`${r};${r + 7};${r}`} dur="1.8s" repeatCount="indefinite" />
                    <animate attributeName="stroke-opacity" values="0.7;0;0.7" dur="1.8s" repeatCount="indefinite" />
                  </circle>
                )}
                <circle r={r} fill="var(--surface)" stroke={col} strokeWidth={isSel ? 2.5 : 1.8} />
                <circle r={r - 5} fill={col} fillOpacity={n.status === "up" ? 0.16 : 0.26} />
                {n.kind === "pjp" && <circle r={r + 4} fill="none" stroke={col} strokeWidth="1" strokeDasharray="3 3" />}
                <text textAnchor="middle" dy="-1" style={{ fontSize: 10, fontWeight: 700, fill: "var(--text)", fontFamily: "var(--font-ui)" }}>
                  {n.id.slice(0, 3).toUpperCase()}
                </text>
                <text textAnchor="middle" dy="9" style={{ fontSize: 6.5, fill: col, fontFamily: "var(--font-mono)", fontWeight: 600 }}>
                  {n.err}%
                </text>
                <text textAnchor="middle" y={r + 13} style={{ fontSize: 9.5, fill: dim ? "var(--text-faint)" : "var(--text-muted)", fontFamily: "var(--font-ui)", fontWeight: 600 }}>
                  {n.name}
                </text>
              </g>
            );
          })}
        </svg>

        {/* snapshot clock */}
        <div className="row" style={{ position: "absolute", bottom: 12, left: 14, gap: 8, zIndex: 4 }}>
          <span className="tag">
            <Icon name="clock" size={12} /> snapshot {MP.fmt.clock(lastAt)}
          </span>
          <span className="faint" style={{ fontSize: 11 }}>
            next refresh in {countdown}s · interval-based, not sub-second
          </span>
        </div>
      </div>

      {/* INSPECTOR */}
      {selNode && <NodeInspector n={selNode} snap={snap} onPick={setSel} />}
    </div>
  );
}

function NodeInspector({ n, snap, onPick }: { n: SnapNode; snap: Snapshot; onPick: (id: string) => void }) {
  const inbound = snap.edges.filter((e) => e.to === n.id);
  const outbound = snap.edges.filter((e) => e.from === n.id);
  const col = statusColor(n.status);
  const spk = useMemo(
    () => MP.series(n.id.length * 13 + (n.rps % 50), 28, n.p99 * 0.6, n.p99 * 1.4, n.p99 * 0.25),
    [n.id, n.p99, n.rps],
  );
  return (
    <aside className="card" style={{ display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
      <div style={{ padding: "var(--pad)", borderBottom: "1px solid var(--border)" }}>
        <div className="row between">
          <div className="row" style={{ gap: 10 }}>
            <span
              style={{ width: 38, height: 38, borderRadius: 10, background: col, opacity: 0.95, display: "grid", placeItems: "center", color: "#fff", fontWeight: 700, fontSize: 12 }}
              className="mono"
            >
              {n.id.slice(0, 3).toUpperCase()}
            </span>
            <div className="col">
              <span style={{ fontWeight: 600, fontSize: 15 }}>{n.name}</span>
              <span className="faint mono" style={{ fontSize: 11 }}>
                {n.url}
              </span>
            </div>
          </div>
        </div>
        <div className="row wrap" style={{ gap: 6, marginTop: 12 }}>
          <Badge status={n.status} icon={n.status === "up" ? "check" : "warn"}>
            {STATUS_LABEL[n.status]}
          </Badge>
          <span className="tag">{n.kind === "pjp" ? "PJP · read-only" : n.kind}</span>
          {n.ro && (
            <span className="badge ro">
              <Icon name="lock" size={11} /> read-only
            </span>
          )}
        </div>
      </div>
      <div className="scroll-y" style={{ flex: 1, padding: "var(--pad)", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <Mini label="Requests/s" value={MP.fmt.n(n.rps)} />
          <Mini label="Error rate" value={`${n.err}%`} color={col} />
          <Mini label="p99" value={MP.fmt.ms(n.p99)} />
          <Mini label="Instances" value={n.inst} />
        </div>
        <div>
          <div className="row between" style={{ marginBottom: 6 }}>
            <span className="eyebrow">p99 latency</span>
            <span className="faint mono" style={{ fontSize: 10 }}>
              28 pts
            </span>
          </div>
          <Spark data={spk} w={256} h={40} color={col} />
        </div>
        <Resources cpu={n.cpu} mem={n.mem} />
        <Conn title="Inbound" dir="in" list={inbound} byId={snap.byId} onPick={onPick} />
        <Conn title="Outbound" dir="out" list={outbound} byId={snap.byId} onPick={onPick} />
      </div>
      <div className="row" style={{ gap: 8, padding: "var(--pad)", borderTop: "1px solid var(--border)" }}>
        <button type="button" className="btn sm grow">
          <Icon name="pulse" size={13} /> Metrics
        </button>
        <button type="button" className="btn sm grow">
          <Icon name="ext" size={13} /> Traces
        </button>
      </div>
    </aside>
  );
}

function Resources({ cpu, mem }: { cpu: number; mem: number }) {
  return (
    <div className="col" style={{ gap: 9 }}>
      {([["CPU", cpu], ["Memory", mem]] as [string, number][]).map(([k, v]) => (
        <div key={k}>
          <div className="row between" style={{ marginBottom: 4 }}>
            <span className="faint" style={{ fontSize: 11 }}>
              {k}
            </span>
            <span className="mono tnum faint" style={{ fontSize: 11 }}>
              {v}%
            </span>
          </div>
          <div className="meter">
            <i style={{ width: `${v}%`, background: v > 80 ? "var(--down)" : v > 60 ? "var(--degraded)" : "var(--accent)" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Conn({
  title,
  dir,
  list,
  byId,
  onPick,
}: {
  title: string;
  dir: "in" | "out";
  list: SnapEdge[];
  byId: Record<string, SnapNode>;
  onPick: (id: string) => void;
}) {
  if (!list.length) return null;
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 7 }}>
        {title} · {list.length}
      </div>
      <div className="col" style={{ gap: 4 }}>
        {list.map((e, i) => {
          const other = byId[dir === "in" ? e.from : e.to];
          return (
            <button
              key={i}
              type="button"
              onClick={() => onPick(other.id)}
              className="row between"
              style={{ padding: "6px 9px", borderRadius: "var(--r-sm)", border: "1px solid var(--border-soft)", background: "var(--surface-2)", width: "100%" }}
            >
              <span className="row" style={{ gap: 7 }}>
                <Dot status={other.status} />
                <span style={{ fontSize: 12 }}>{other.name}</span>
              </span>
              <span className="mono faint tnum" style={{ fontSize: 10.5 }}>
                {MP.fmt.n(e.rps)}/s · {e.err}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
