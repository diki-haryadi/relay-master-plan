/* ============================================================
   MASTER PLANE — shared components + icons
   Ported from the prototype's components.jsx (+ Spinner from login).
   These are styled by the token CSS, so they stay verbatim-faithful.
   ============================================================ */
import type { CSSProperties, ReactNode } from "react";
import { useMemo } from "react";
import type { Status } from "../lib/data";

/* ---------- ICONS (24px stroke grid) ---------- */
export const ICON: Record<string, string> = {
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  pulse: "M3 12h4l2 6 4-14 2 8h6",
  share: "M6 12a3 3 0 100-6 3 3 0 000 6zM18 9a3 3 0 100-6 3 3 0 000 6zM18 21a3 3 0 100-6 3 3 0 000 6zM8.6 10.7l6.8-3.9M8.6 13.3l6.8 3.9",
  layers: "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5",
  users: "M16 20v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 20v-1a4 4 0 00-3-3.8M16 4.2a3.5 3.5 0 010 6.6",
  shield: "M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z",
  scroll: "M5 4h11l3 3v13H5zM15 4v4h4M8 11h8M8 15h8M8 7h4",
  sliders: "M4 6h10M18 6h2M4 12h2M10 12h10M4 18h7M15 18h5M14 4v4M6 10v4M11 16v4",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-3.5-3.5",
  bell: "M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0",
  sun: "M12 4V2M12 22v-2M5 5L3.5 3.5M20.5 20.5L19 19M4 12H2M22 12h-2M5 19l-1.5 1.5M20.5 3.5L19 5M12 8a4 4 0 100 8 4 4 0 000-8z",
  moon: "M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z",
  logout: "M16 17l5-5-5-5M21 12H9M12 19H5a2 2 0 01-2-2V7a2 2 0 012-2h7",
  chevR: "M9 6l6 6-6 6",
  chevD: "M6 9l6 6 6-6",
  check: "M5 12l5 5 9-11",
  x: "M6 6l12 12M18 6L6 18",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 018 0v3",
  dot3: "M5 12h.01M12 12h.01M19 12h.01",
  ext: "M14 4h6v6M20 4l-9 9M19 13v6a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1h6",
  refresh: "M3 12a9 9 0 0115.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 01-15.5 6.3L3 16M3 21v-5h5",
  filter: "M3 5h18l-7 8v6l-4 2v-8z",
  play: "M7 5l11 7-11 7z",
  pause: "M8 5h3v14H8zM13 5h3v14h-3z",
  plus: "M12 5v14M5 12h14",
  cpu: "M6 6h12v12H6zM9 9h6v6H9M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3",
  box: "M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8",
  zap: "M13 2L4 14h7l-1 8 9-12h-7z",
  command: "M9 6a3 3 0 10-3 3h12a3 3 0 10-3-3v12a3 3 0 103-3H6a3 3 0 10-3 3",
  globe: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.5 2.5 15.5 0 18M12 3c-2.5 2.5-2.5 15.5 0 18",
  clock: "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z",
  key: "M15 7a4 4 0 11-4 4l-7 7v3h3l1-1h2v-2h2l1-1",
  warn: "M12 3l9 16H3zM12 10v4M12 17h.01",
  flow: "M4 6h6v4H4zM14 14h6v4h-6zM10 8h6v8M7 10v2",
};

export function Icon({
  name,
  size = 18,
  className = "",
  style,
}: {
  name: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ flex: "none", ...style }}
      aria-hidden="true"
    >
      <path d={ICON[name] || ICON.dot3} />
    </svg>
  );
}

/* ---------- brand mark ---------- */
export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="var(--accent)" />
      <path d="M8 22V11l8 5 8-5v11" stroke="var(--accent-fg)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="16" cy="16" r="1.8" fill="var(--accent-fg)" />
    </svg>
  );
}

/* ---------- status dot ---------- */
export function Dot({ status, pulse }: { status?: Status | string; pulse?: boolean }) {
  const map: Record<string, string> = { up: "up", degraded: "degraded", down: "down" };
  return <span className={`dot ${map[status as string] || "idle"} ${pulse ? "pulse" : ""}`} />;
}

export const STATUS_LABEL: Record<string, string> = {
  up: "Healthy",
  degraded: "Degraded",
  down: "Down",
  idle: "Idle",
};

export function Badge({
  status,
  children,
  className = "",
  icon,
}: {
  status?: string;
  children?: ReactNode;
  className?: string;
  icon?: string;
}) {
  return (
    <span className={`badge ${status || ""} ${className}`}>
      {icon && <Icon name={icon} size={12} />}
      {children}
    </span>
  );
}

/* ---------- sparkline (fluid: fills its container width) ---------- */
export function Spark({
  data,
  w = 100,
  h = 28,
  color = "var(--accent)",
  fill = true,
  strokeW = 1.6,
}: {
  data: number[];
  w?: number;
  h?: number;
  color?: string;
  fill?: boolean;
  strokeW?: number;
}) {
  const { d, area } = useMemo(() => {
    if (!data || !data.length) return { d: "", area: "" };
    const min = Math.min(...data);
    const max = Math.max(...data);
    const rng = max - min || 1;
    const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / rng) * (h - 6)]);
    const dd = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    return { d: dd, area: `${dd} L${w} ${h} L0 ${h} Z` };
  }, [data, w, h]);
  const gid = useMemo(() => `sg${Math.random().toString(36).slice(2, 7)}`, []);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" height={h} style={{ display: "block", width: "100%", overflow: "visible" }} aria-hidden="true">
      {fill && (
        <>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.22" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${gid})`} />
        </>
      )}
      <path d={d} fill="none" stroke={color} strokeWidth={strokeW} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ---------- area chart with axis ---------- */
export function AreaChart({
  data,
  h = 150,
  color = "var(--accent)",
}: {
  data: number[];
  h?: number;
  color?: string;
  unit?: string;
  fmt?: (v: number) => number | string;
}) {
  const w = 600;
  const { line, area } = useMemo(() => {
    const max = Math.max(...data) * 1.1;
    const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 8 - (v / max) * (h - 24)]);
    const ln = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    return { line: ln, area: `${ln} L${w} ${h} L0 ${h} Z` };
  }, [data, h]);
  const gid = useMemo(() => `ac${Math.random().toString(36).slice(2, 7)}`, []);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: "100%", height: h, display: "block" }} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.3" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((p) => (
        <line key={p} x1="0" x2={w} y1={h * p} y2={h * p} stroke="var(--border-soft)" strokeWidth="1" />
      ))}
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ---------- stat / KPI ---------- */
export function Stat({
  label,
  value,
  unit,
  spark,
  color,
  sub,
  status,
}: {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  spark?: number[];
  color?: string;
  sub?: ReactNode;
  status?: Status | string;
}) {
  return (
    <div className="card" style={{ padding: "var(--pad)" }}>
      <div className="row between" style={{ marginBottom: 10 }}>
        <span className="eyebrow">{label}</span>
        {status && <Dot status={status} pulse />}
      </div>
      <div className="row" style={{ alignItems: "baseline", gap: 5 }}>
        <span className="mono tnum" style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.02em" }}>
          {value}
        </span>
        {unit && (
          <span className="faint mono" style={{ fontSize: 12 }}>
            {unit}
          </span>
        )}
      </div>
      {sub && (
        <div className="faint" style={{ fontSize: 11.5, marginTop: 3 }}>
          {sub}
        </div>
      )}
      {spark && (
        <div style={{ marginTop: 10 }}>
          <Spark data={spark} w={220} h={30} color={color || "var(--accent)"} />
        </div>
      )}
    </div>
  );
}

/* ---------- generic panel ---------- */
export function Panel({
  title,
  sub,
  right,
  children,
  className = "",
  icon,
}: {
  title?: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
  pad?: boolean;
  className?: string;
  icon?: string;
}) {
  return (
    <section className={`card ${className}`} style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
      {title && (
        <header className="row between" style={{ padding: "12px var(--pad)", borderBottom: "1px solid var(--border)", flex: "none" }}>
          <div className="row" style={{ gap: 9, minWidth: 0 }}>
            {icon && (
              <span className="faint">
                <Icon name={icon} size={15} />
              </span>
            )}
            <div className="col" style={{ minWidth: 0 }}>
              <span style={{ fontWeight: 600, fontSize: 13 }}>{title}</span>
              {sub && (
                <span className="faint elip" style={{ fontSize: 11 }}>
                  {sub}
                </span>
              )}
            </div>
          </div>
          {right}
        </header>
      )}
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>{children}</div>
    </section>
  );
}

/* ---------- avatar ---------- */
export function Avatar({ name, size = 26 }: { name: string; size?: number }) {
  const init = name
    .split(/[.\s]/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  const hue = useMemo(() => [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360, [name]);
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: 99,
        flex: "none",
        display: "grid",
        placeItems: "center",
        fontSize: size * 0.36,
        fontWeight: 700,
        color: "#fff",
        background: `oklch(0.6 0.14 ${hue})`,
      }}
    >
      {init}
    </span>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      style={{
        width: 36,
        height: 21,
        borderRadius: 99,
        border: "1px solid var(--border)",
        position: "relative",
        background: on ? "var(--accent)" : "var(--surface-3)",
        transition: "0.18s",
        flex: "none",
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 2,
          left: on ? 17 : 2,
          width: 15,
          height: 15,
          borderRadius: 99,
          background: "#fff",
          transition: "0.18s var(--ease)",
          boxShadow: "0 1px 2px rgb(0 0 0 / .3)",
        }}
      />
    </button>
  );
}

/* ---------- mini stat tile ---------- */
export function Mini({ label, value, color }: { label: ReactNode; value: ReactNode; color?: string }) {
  return (
    <div className="card-2 card" style={{ padding: "9px 11px", border: "1px solid var(--border-soft)" }}>
      <div className="eyebrow" style={{ marginBottom: 4 }}>
        {label}
      </div>
      <div className="mono tnum" style={{ fontSize: 16, fontWeight: 600, color: color || "var(--text)" }}>
        {value}
      </div>
    </div>
  );
}

/* ---------- spinner (from login) ---------- */
export function Spinner() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" style={{ animation: "spin 0.8s linear infinite" }} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
      <path d="M21 12a9 9 0 00-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
