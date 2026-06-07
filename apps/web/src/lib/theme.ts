/* ============================================================
   MASTER PLANE — Mantine theme + token application
   Mantine is layered over the prototype's CSS tokens. We keep
   Mantine's surfaces transparent so the token CSS drives the look,
   and mirror theme/density/font/accent onto <html> data-attributes.
   ============================================================ */
import { createTheme } from "@mantine/core";
import type { AccentKey, Tweaks } from "./store";

export const theme = createTheme({
  fontFamily: "var(--font-ui)",
  fontFamilyMonospace: "var(--font-mono)",
  defaultRadius: "md",
  primaryColor: "indigo",
  headings: { fontFamily: "var(--font-ui)" },
});

// accent presets (kept clear of health hues) — oklch like the prototype
const ACCENTS: Record<AccentKey, { l: number; c: number; h: number }> = {
  indigo: { l: 0.62, c: 0.19, h: 270 },
  azure: { l: 0.62, c: 0.15, h: 242 },
  violet: { l: 0.6, c: 0.2, h: 298 },
  magenta: { l: 0.62, c: 0.2, h: 332 },
};
export const ACCENT_KEYS = Object.keys(ACCENTS) as AccentKey[];
export const accentSwatch = (k: AccentKey) => {
  const a = ACCENTS[k];
  return `oklch(${a.l} ${a.c} ${a.h})`;
};

export function applyAccent(key: AccentKey) {
  const a = ACCENTS[key] || ACCENTS.indigo;
  const s = document.documentElement.style;
  s.setProperty("--accent", `oklch(${a.l} ${a.c} ${a.h})`);
  s.setProperty("--accent-soft", `oklch(${a.l} ${a.c} ${a.h} / 0.15)`);
  s.setProperty("--accent-line", `oklch(${a.l} ${a.c} ${a.h} / 0.45)`);
  s.setProperty("--accent-fg", "#fff");
}

// reflect all tweaks onto <html> — token CSS keys off these attributes
export function applyTweaks(t: Tweaks) {
  const el = document.documentElement;
  el.setAttribute("data-theme", t.theme);
  el.setAttribute("data-density", t.density);
  el.setAttribute("data-font", t.font === "mono" ? "mono" : t.font === "plex" ? "plex" : "");
  el.setAttribute("data-mantine-color-scheme", t.theme);
  applyAccent(t.accent);
}
