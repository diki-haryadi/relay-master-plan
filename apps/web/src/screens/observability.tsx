/* ============================================================
   MASTER PLANE — Observability (read-only: metrics / logs / traces)
   ============================================================ */
import { useState, useMemo, useRef, useEffect } from "react";
import { MP } from "../lib/data";
import { useSnapshot } from "../lib/useSnapshot";
import {
  Icon,
  Dot,
  Badge,
  Spark,
  AreaChart,
  Panel,
} from "../components/ui";

/* ---------- types ---------- */
type LogLine = { lvl: string; svc: string; msg: string; t: number; id: number };

/* ---------- helpers ---------- */
const LVL_COLOR: Record<string, string> = {
  info: "var(--info)",
  warn: "var(--degraded)",
  error: "var(--down)",
  debug: "var(--text-faint)",
};

function seedLogs(n: number): LogLine[] {
  const out: LogLine[] = [];
  let t = Date.now() - n * 1000;
  for (let i = 0; i < n; i++) {
    const tpl = MP.LOG_LINES[i % MP.LOG_LINES.length];
    t += 1000;
    out.push({ ...tpl, t, id: Math.random() });
  }
  return out;
}

/* ---------- BigChart ---------- */
function BigChart({
  title,
  unit,
  data,
  color,
  value,
}: {
  title: string;
  unit: string;
  data: number[];
  color: string;
  value: string;
}) {
  return (
    <Panel
      title={title}
      icon="pulse"
      right={
        <span className="mono tnum" style={{ fontSize: 16, fontWeight: 600, color }}>
          {value}
        </span>
      }
    >
      <div style={{ padding: "14px var(--pad) var(--pad)" }}>
        <AreaChart data={data} h={120} color={color} />
        <div className="row between faint mono" style={{ fontSize: 10, marginTop: 6 }}>
          <span>-15m</span>
          <span>now</span>
        </div>
      </div>
    </Panel>
  );
}

/* ---------- Metrics ---------- */
function Metrics({ snap }: { snap: ReturnType<typeof MP.snapshot> }) {
  const rps = useMemo(() => MP.series(11, 48, 2400, 3600, 220), []);
  const lat = useMemo(() => MP.series(12, 48, 70, 180, 26), []);
  const err = useMemo(() => MP.series(13, 48, 0.3, 2.2, 0.6), []);
  return (
    <div
      className="scroll-y"
      style={{ flex: 1, display: "flex", flexDirection: "column", gap: "var(--gap)" }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: "var(--gap)",
        }}
      >
        <BigChart
          title="Request rate"
          unit="req/s"
          data={rps}
          color="var(--accent)"
          value={MP.fmt.n(rps.at(-1)! | 0)}
        />
        <BigChart
          title="p99 latency"
          unit="ms"
          data={lat}
          color="var(--info)"
          value={Math.round(lat.at(-1)!) + "ms"}
        />
        <BigChart
          title="Error rate"
          unit="%"
          data={err}
          color="var(--degraded)"
          value={err.at(-1)!.toFixed(2) + "%"}
        />
      </div>
      <Panel
        title="Per-service · request rate"
        sub="istio_requests_total by destination"
        icon="layers"
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: 1,
            background: "var(--border)",
          }}
        >
          {snap.nodes.map((n) => {
            const s = MP.series(
              n.rps + n.id.length,
              30,
              n.rps * 0.7,
              n.rps * 1.1,
              n.rps * 0.1,
            );
            return (
              <div key={n.id} style={{ background: "var(--surface)", padding: "var(--pad)" }}>
                <div className="row between" style={{ marginBottom: 8 }}>
                  <span
                    className="row"
                    style={{ gap: 7, fontSize: 12.5, fontWeight: 600 }}
                  >
                    <Dot status={n.status} />
                    {n.name}
                  </span>
                  <span className="mono tnum faint" style={{ fontSize: 11 }}>
                    {MP.fmt.n(n.rps)}/s
                  </span>
                </div>
                <Spark
                  data={s}
                  w={240}
                  h={34}
                  color={
                    n.status === "up"
                      ? "var(--accent)"
                      : n.status === "degraded"
                        ? "var(--degraded)"
                        : "var(--down)"
                  }
                />
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

/* ---------- Logs ---------- */
function Logs() {
  const [lines, setLines] = useState<LogLine[]>(() => seedLogs(26));
  const [filter, setFilter] = useState("all");
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setLines((prev) => {
        const tpl = MP.LOG_LINES[Math.floor(Math.random() * MP.LOG_LINES.length)];
        const next = [...prev, { ...tpl, t: Date.now(), id: Math.random() }];
        return next.slice(-200);
      });
    }, 900 + Math.random() * 700);
    return () => clearInterval(t);
  }, [paused]);

  useEffect(() => {
    if (ref.current && !paused) ref.current.scrollTop = ref.current.scrollHeight;
  }, [lines, paused]);

  const shown = lines.filter((l) => filter === "all" || l.lvl === filter);

  return (
    <Panel
      title="Live log tail"
      sub='Loki · {job=~".+"} aggregated stream'
      icon="scroll"
      right={
        <div className="row" style={{ gap: 8 }}>
          <div className="seg">
            {["all", "info", "warn", "error"].map((l) => (
              <button
                key={l}
                className={filter === l ? "on" : ""}
                onClick={() => setFilter(l)}
                style={{ color: filter !== l ? LVL_COLOR[l] : undefined }}
              >
                {l}
              </button>
            ))}
          </div>
          <button className="btn sm" onClick={() => setPaused((p) => !p)}>
            <Icon name={paused ? "play" : "pause"} size={12} />
            {paused ? "Resume" : "Pause"}
          </button>
        </div>
      }
    >
      <div
        ref={ref}
        className="scroll-y mono"
        style={{ flex: 1, padding: "8px 4px", fontSize: 12, lineHeight: 1.7 }}
      >
        {shown.map((l) => (
          <div key={l.id} className="row" style={{ gap: 10, padding: "1px 12px", alignItems: "baseline" }}>
            <span className="faint tnum" style={{ flex: "none" }}>
              {MP.fmt.clock(l.t)}
            </span>
            <span
              style={{
                flex: "none",
                width: 46,
                color: LVL_COLOR[l.lvl],
                fontWeight: 600,
                textTransform: "uppercase",
                fontSize: 10,
              }}
            >
              {l.lvl}
            </span>
            <span style={{ flex: "none", width: 92, color: "var(--accent)" }}>{l.svc}</span>
            <span className="grow" style={{ color: "var(--text-muted)" }}>
              {l.msg}
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ---------- Waterfall ---------- */
function Waterfall({ total }: { total: number }) {
  return (
    <div className="scroll-y" style={{ flex: 1, padding: "var(--pad)" }}>
      {MP.SPAN_TREE.map((s, i) => (
        <div key={i} className="row" style={{ gap: 10, height: 30, alignItems: "center" }}>
          <div
            className="row nowrap"
            style={{ width: 210, flex: "none", paddingLeft: s.depth * 16, gap: 8 }}
          >
            <span
              className="faint mono"
              style={{ fontSize: 10, width: 56, flex: "none", color: "var(--accent)" }}
            >
              {s.svc}
            </span>
            <span className="elip" style={{ fontSize: 11.5 }}>
              {s.op}
            </span>
          </div>
          <div className="grow" style={{ position: "relative", height: 18 }}>
            <div
              style={{
                position: "absolute",
                left: `${(s.t0 / total) * 100}%`,
                width: `${Math.max(1.5, (s.dur / total) * 100)}%`,
                height: "100%",
                borderRadius: 4,
                background: s.status === "error" ? "var(--down)" : "var(--accent)",
                opacity: 0.85,
                display: "flex",
                alignItems: "center",
                paddingLeft: 6,
              }}
            >
              <span className="mono" style={{ fontSize: 9.5, color: "#fff", whiteSpace: "nowrap" }}>
                {s.dur}ms
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Traces ---------- */
function Traces({ snap: _snap }: { snap: ReturnType<typeof MP.snapshot> }) {
  const [sel, setSel] = useState(MP.TRACES[1]);
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "340px 1fr",
        gap: "var(--gap)",
        flex: 1,
        minHeight: 0,
      }}
    >
      <Panel title="Recent traces" sub="Tempo · sorted by duration" icon="share">
        <div className="scroll-y" style={{ flex: 1 }}>
          {MP.TRACES.map((tr) => (
            <button
              key={tr.id}
              onClick={() => setSel(tr)}
              className="col"
              style={{
                gap: 6,
                width: "100%",
                textAlign: "left",
                padding: "var(--pad)",
                borderBottom: "1px solid var(--border-soft)",
                background: sel.id === tr.id ? "var(--accent-soft)" : "transparent",
              }}
            >
              <div className="row between">
                <span className="row" style={{ gap: 7 }}>
                  <Dot status={tr.status === "ok" ? "up" : "down"} />
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>{tr.root}</span>
                </span>
                <span
                  className="mono tnum"
                  style={{
                    fontSize: 12,
                    color: tr.status === "error" ? "var(--down)" : "var(--text-muted)",
                  }}
                >
                  {MP.fmt.ms(tr.dur)}
                </span>
              </div>
              <div className="row between faint mono" style={{ fontSize: 10.5 }}>
                <span>{tr.id}</span>
                <span>
                  {tr.spans} spans · {tr.at}s ago
                </span>
              </div>
            </button>
          ))}
        </div>
      </Panel>
      <Panel
        title="Span waterfall"
        sub={`trace ${sel.id} · ${sel.root}`}
        icon="flow"
        right={
          <Badge status={sel.status === "ok" ? "up" : "down"}>
            {sel.status === "ok" ? "ok" : "error"}
          </Badge>
        }
      >
        <Waterfall
          total={MP.SPAN_TREE.reduce((m, s) => Math.max(m, s.t0 + s.dur), 0)}
        />
      </Panel>
    </div>
  );
}

/* ---------- ObservabilityScreen (exported) ---------- */
export function ObservabilityScreen() {
  const { snap } = useSnapshot();
  const [tab, setTab] = useState("metrics");
  return (
    <div className="col" style={{ height: "100%", minHeight: 0, gap: "var(--gap)" }}>
      <div className="row between" style={{ flex: "none" }}>
        <div className="seg">
          {(
            [
              ["metrics", "Metrics", "pulse"],
              ["logs", "Logs", "scroll"],
              ["traces", "Traces", "share"],
            ] as [string, string, string][]
          ).map(([k, l, ic]) => (
            <button
              key={k}
              className={tab === k ? "on" : ""}
              onClick={() => setTab(k)}
            >
              <Icon name={ic} size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              {l}
            </button>
          ))}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className="tag">
            <Icon name="lock" size={11} /> read-only
          </span>
          <span className="tag">
            {tab === "metrics" ? "Prometheus" : tab === "logs" ? "Loki" : "Tempo"}
          </span>
          <span className="tag">
            <Icon name="clock" size={11} /> last 15m
          </span>
        </div>
      </div>
      {tab === "metrics" && <Metrics snap={snap} />}
      {tab === "logs" && <Logs />}
      {tab === "traces" && <Traces snap={snap} />}
    </div>
  );
}
