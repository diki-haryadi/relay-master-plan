/* ============================================================
   MASTER PLANE — Tweaks panel (floating)
   Re-implemented cleanly (the prototype's was a design-tool starter
   component). Drives theme / nav / density / font / accent live.
   ============================================================ */
import type { CSSProperties, ReactNode } from "react";
import { useState } from "react";
import { ACCENT_KEYS, accentSwatch } from "../lib/theme";
import { type AccentKey, type Tweaks, useStore } from "../lib/store";
import { Icon } from "./ui";

function Section({ label }: { label: string }) {
  return (
    <div className="eyebrow" style={{ padding: "12px 2px 6px" }}>
      {label}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="row between" style={{ padding: "6px 0" }}>
      <span className="muted" style={{ fontSize: 12.5 }}>
        {label}
      </span>
      {children}
    </div>
  );
}

function Radio<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: T[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o} type="button" className={value === o ? "on" : ""} onClick={() => onChange(o)} style={{ textTransform: "capitalize" }}>
          {o}
        </button>
      ))}
    </div>
  );
}

export function TweaksPanel() {
  const [open, setOpen] = useState(false);
  const t = useStore((s) => s.tweaks);
  const setTweak = useStore((s) => s.setTweak);

  if (!open) {
    return (
      <button
        type="button"
        className="btn"
        onClick={() => setOpen(true)}
        style={{ position: "fixed", right: 18, bottom: 18, zIndex: 50, boxShadow: "var(--shadow)" }}
      >
        <Icon name="sliders" size={15} /> Tweaks
      </button>
    );
  }

  return (
    <div
      className="card fade-up"
      style={
        {
          position: "fixed",
          right: 18,
          bottom: 18,
          zIndex: 50,
          width: 280,
          padding: "var(--pad)",
          boxShadow: "var(--shadow-lg)",
        } as CSSProperties
      }
    >
      <div className="row between" style={{ marginBottom: 4 }}>
        <span className="row" style={{ gap: 8, fontWeight: 600, fontSize: 13 }}>
          <Icon name="sliders" size={15} /> Tweaks
        </span>
        <button type="button" className="iconbtn" onClick={() => setOpen(false)} title="Close">
          <Icon name="x" size={16} />
        </button>
      </div>

      <Section label="Theme" />
      <Row label="Mode">
        <Radio value={t.theme} options={["dark", "light"] as Tweaks["theme"][]} onChange={(v) => setTweak("theme", v)} />
      </Row>
      <Row label="Accent">
        <div className="row" style={{ gap: 7 }}>
          {ACCENT_KEYS.map((k) => (
            <button
              key={k}
              type="button"
              title={k}
              onClick={() => setTweak("accent", k as AccentKey)}
              style={{
                width: 24,
                height: 24,
                borderRadius: 7,
                background: accentSwatch(k),
                border: t.accent === k ? "2px solid var(--text)" : "2px solid transparent",
                boxShadow: t.accent === k ? "0 0 0 1px var(--text)" : "none",
                cursor: "pointer",
              }}
            />
          ))}
        </div>
      </Row>

      <Section label="Layout" />
      <Row label="Navigation">
        <Radio value={t.nav} options={["sidebar", "top", "command"] as Tweaks["nav"][]} onChange={(v) => setTweak("nav", v)} />
      </Row>
      <Row label="Density">
        <Radio value={t.density} options={["comfortable", "compact"] as Tweaks["density"][]} onChange={(v) => setTweak("density", v)} />
      </Row>

      <Section label="Typography" />
      <Row label="Font">
        <Radio value={t.font} options={["grotesk", "plex", "mono"] as Tweaks["font"][]} onChange={(v) => setTweak("font", v)} />
      </Row>
    </div>
  );
}
