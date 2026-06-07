/* ============================================================
   MASTER PLANE — App shell: sidebar / top-nav / topbar,
   persona picker, command palette, impersonation banner.
   Ported from app.jsx; routing via TanStack Router, state via Zustand.
   ============================================================ */
import { Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import { MP } from "../lib/data";
import { useCan, useStore } from "../lib/store";
import { applyTweaks } from "../lib/theme";
import { useSnapshot } from "../lib/useSnapshot";
import { LoginScreen } from "../screens/login";
import { type NavItem, NAV, TITLES } from "./nav";
import { TweaksPanel } from "./tweaks";
import { Avatar, Icon, Logo } from "./ui";

function navBtn(active: boolean): CSSProperties {
  return {
    padding: "8px 11px",
    borderRadius: "var(--r)",
    color: active ? "var(--text)" : "var(--text-muted)",
    background: active ? "var(--accent-soft)" : "transparent",
    width: "100%",
    textAlign: "left",
    transition: "0.12s",
    position: "relative",
  };
}

export function RootLayout() {
  const authed = useStore((s) => s.authed);
  const t = useStore((s) => s.tweaks);

  // reflect theme/density/font/accent onto <html>
  useEffect(() => {
    applyTweaks(t);
  }, [t]);

  if (!authed) {
    return (
      <>
        <LoginScreen />
        <TweaksPanel />
      </>
    );
  }
  return <AppShell />;
}

function AppShell() {
  const t = useStore((s) => s.tweaks);
  const role = useStore((s) => s.role);
  const setRole = useStore((s) => s.setRole);
  const impersonating = useStore((s) => s.impersonating);
  const setImpersonating = useStore((s) => s.setImpersonating);
  const logout = useStore((s) => s.logout);
  const setTweak = useStore((s) => s.setTweak);
  const can = useCan();
  const [cmd, setCmd] = useState(false);
  const navigate = useNavigate();
  const { snap } = useSnapshot();

  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const routeId = pathname.replace(/^\//, "") || "graph";

  const navItems = NAV.filter((n) => !n.perm || can(n.perm));

  // if current route is not permitted for the role, bounce to first allowed
  useEffect(() => {
    if (!navItems.find((n) => n.id === routeId)) {
      navigate({ to: `/${navItems[0]?.id || "dashboard"}` });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  // ⌘K
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmd((c) => !c);
      }
      if (e.key === "Escape") setCmd(false);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const go = (r: string) => {
    navigate({ to: `/${r}` });
    setCmd(false);
  };
  const [title, sub] = TITLES[routeId] || ["", ""];

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: t.nav === "sidebar" ? "row" : "column",
        overflow: "hidden",
      }}
    >
      {t.nav === "sidebar" ? (
        <Sidebar navItems={navItems} routeId={routeId} go={go} role={role} setRole={setRole} setCmd={setCmd} snap={snap} />
      ) : (
        <TopNav navItems={navItems} routeId={routeId} go={go} role={role} setRole={setRole} setCmd={setCmd} mode={t.nav} />
      )}

      <div className="col" style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
        <Topbar title={title} sub={sub} t={t} setTweak={setTweak} onLogout={logout} />
        {impersonating && (
          <div
            className="row between"
            style={{ flex: "none", padding: "8px var(--pad-lg)", background: "var(--degraded-soft)", borderBottom: "1px solid var(--degraded)" }}
          >
            <span className="row" style={{ gap: 9, fontSize: 12.5 }}>
              <Icon name="users" size={15} style={{ color: "var(--degraded)" }} />
              <span>
                Impersonating <b>{impersonating.name}</b> · <span className="mono faint">{impersonating.email}</span> — this session is audited.
              </span>
            </span>
            <button type="button" className="btn sm" onClick={() => setImpersonating(null)}>
              <Icon name="x" size={12} /> Stop impersonating
            </button>
          </div>
        )}
        <main className="scroll-y" style={{ flex: 1, minHeight: 0, padding: "var(--pad-lg)" }}>
          <div key={routeId} className="fade-up" style={{ height: "100%" }}>
            <Outlet />
          </div>
        </main>
      </div>

      {cmd && <CommandPalette navItems={navItems} go={go} onClose={() => setCmd(false)} t={t} setTweak={setTweak} />}
      <TweaksPanel />
    </div>
  );
}

/* ---- SIDEBAR ---- */
function Sidebar({
  navItems,
  routeId,
  go,
  role,
  setRole,
  setCmd,
  snap,
}: {
  navItems: NavItem[];
  routeId: string;
  go: (r: string) => void;
  role: string;
  setRole: (r: string) => void;
  setCmd: (b: boolean) => void;
  snap: ReturnType<typeof useSnapshot>["snap"];
}) {
  const groups: NavItem["group"][] = ["Operate", "Govern", "Account"];
  const down = snap ? snap.nodes.filter((n) => n.status !== "up").length : 0;
  return (
    <aside className="col" style={{ width: 240, flex: "none", borderRight: "1px solid var(--border)", background: "var(--surface)", minHeight: 0 }}>
      <div className="row between" style={{ padding: "16px var(--pad)", flex: "none" }}>
        <div className="row" style={{ gap: 10 }}>
          <Logo size={28} />
          <div className="col">
            <span className="nowrap" style={{ fontWeight: 700, fontSize: 14, letterSpacing: "-0.01em", lineHeight: 1.15 }}>
              Master Plane
            </span>
            <span className="faint mono nowrap" style={{ fontSize: 10, lineHeight: 1.2 }}>
              control plane
            </span>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setCmd(true)}
        className="row between"
        style={{ margin: "0 12px 8px", padding: "8px 11px", borderRadius: "var(--r)", border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text-faint)" }}
      >
        <span className="row" style={{ gap: 8 }}>
          <Icon name="search" size={14} />
          <span style={{ fontSize: 12.5 }}>Search…</span>
        </span>
        <span className="row" style={{ gap: 2 }}>
          <span className="kbd">⌘</span>
          <span className="kbd">K</span>
        </span>
      </button>
      <nav className="col scroll-y" style={{ flex: 1, padding: "6px 12px", gap: 2 }}>
        {groups.map((g) => {
          const items = navItems.filter((n) => n.group === g);
          if (!items.length) return null;
          return (
            <div key={g} style={{ marginTop: 10 }}>
              <div className="eyebrow" style={{ padding: "4px 10px 8px" }}>
                {g}
              </div>
              {items.map((n) => (
                <button key={n.id} type="button" onClick={() => go(n.id)} className="row between" style={navBtn(routeId === n.id)}>
                  <span className="row" style={{ gap: 10 }}>
                    <Icon name={n.icon} size={17} />
                    <span className="nowrap" style={{ fontSize: 13, fontWeight: routeId === n.id ? 600 : 500 }}>
                      {n.label}
                    </span>
                  </span>
                  {n.badge && <span className="dot up pulse" />}
                  {n.id === "dashboard" && down > 0 && (
                    <span className="badge down" style={{ height: 18, padding: "0 6px", fontSize: 10 }}>
                      {down}
                    </span>
                  )}
                </button>
              ))}
            </div>
          );
        })}
      </nav>
      <div style={{ padding: 12, borderTop: "1px solid var(--border)", flex: "none" }}>
        <PersonaPicker role={role} setRole={setRole} compact />
      </div>
    </aside>
  );
}

/* ---- TOP NAV (top / command modes) ---- */
function TopNav({
  navItems,
  routeId,
  go,
  role,
  setRole,
  setCmd,
  mode,
}: {
  navItems: NavItem[];
  routeId: string;
  go: (r: string) => void;
  role: string;
  setRole: (r: string) => void;
  setCmd: (b: boolean) => void;
  mode: string;
}) {
  return (
    <header className="row between" style={{ height: 56, flex: "none", borderBottom: "1px solid var(--border)", background: "var(--surface)", padding: "0 var(--pad-lg)", gap: 18 }}>
      <div className="row" style={{ gap: 14 }}>
        <div className="row" style={{ gap: 9 }}>
          <Logo size={26} />
          <span style={{ fontWeight: 700, fontSize: 14 }}>Master Plane</span>
        </div>
        {mode === "top" && (
          <nav className="row" style={{ gap: 2, marginLeft: 8 }}>
            {navItems.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => go(n.id)}
                className="row"
                style={{ gap: 7, padding: "7px 12px", borderRadius: "var(--r)", color: routeId === n.id ? "var(--text)" : "var(--text-muted)", background: routeId === n.id ? "var(--accent-soft)" : "transparent", fontSize: 13, fontWeight: routeId === n.id ? 600 : 500 }}
              >
                <Icon name={n.icon} size={16} />
                {n.label}
                {n.badge && <span className="dot up pulse" />}
              </button>
            ))}
          </nav>
        )}
      </div>
      <div className="row" style={{ gap: 10 }}>
        <button
          type="button"
          onClick={() => setCmd(true)}
          className="row between"
          style={{ width: mode === "command" ? 320 : 200, padding: "7px 11px", borderRadius: "var(--r)", border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text-faint)" }}
        >
          <span className="row" style={{ gap: 8 }}>
            <Icon name={mode === "command" ? "command" : "search"} size={14} />
            <span style={{ fontSize: 12.5 }}>{mode === "command" ? "Jump to anything…" : "Search…"}</span>
          </span>
          <span className="row" style={{ gap: 2 }}>
            <span className="kbd">⌘</span>
            <span className="kbd">K</span>
          </span>
        </button>
        <PersonaPicker role={role} setRole={setRole} />
      </div>
    </header>
  );
}

/* ---- TOPBAR (content header) ---- */
function Topbar({
  title,
  sub,
  t,
  setTweak,
  onLogout,
}: {
  title: string;
  sub: string;
  t: ReturnType<typeof useStore.getState>["tweaks"];
  setTweak: ReturnType<typeof useStore.getState>["setTweak"];
  onLogout: () => void;
}) {
  return (
    <header className="row between" style={{ height: 60, flex: "none", borderBottom: "1px solid var(--border)", padding: "0 var(--pad-lg)", background: "var(--bg)" }}>
      <div className="col">
        <h1 style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.01em" }}>{title}</h1>
        <span className="faint" style={{ fontSize: 11.5 }}>
          {sub}
        </span>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <span className="tag" style={{ padding: "5px 9px" }}>
          <span className="dot up pulse" /> all systems · mTLS
        </span>
        <button type="button" className="iconbtn" onClick={() => setTweak("theme", t.theme === "dark" ? "light" : "dark")} title="Theme">
          <Icon name={t.theme === "dark" ? "sun" : "moon"} size={17} />
        </button>
        <button type="button" className="iconbtn" title="Alerts">
          <Icon name="bell" size={17} />
        </button>
        <div style={{ width: 1, height: 24, background: "var(--border)", margin: "0 2px" }} />
        <button type="button" className="iconbtn" onClick={onLogout} title="Sign out">
          <Icon name="logout" size={17} />
        </button>
      </div>
    </header>
  );
}

/* ---- PERSONA (act-as) PICKER ---- */
function PersonaPicker({ role, setRole, compact }: { role: string; setRole: (r: string) => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const r = MP.ROLES.find((x) => x.id === role) ?? MP.ROLES[0];
  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="row between"
        style={{ gap: 9, padding: compact ? "7px 9px" : "6px 9px", borderRadius: "var(--r)", border: "1px solid var(--border)", background: "var(--surface-2)", width: compact ? "100%" : "auto" }}
      >
        <span className="row" style={{ gap: 8, minWidth: 0 }}>
          <Avatar name="Dimas Prakoso" size={24} />
          <span className="col" style={{ minWidth: 0, alignItems: "flex-start" }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }} className="elip">
              Dimas Prakoso
            </span>
            <span className="faint" style={{ fontSize: 10 }}>
              {r.name}
            </span>
          </span>
        </span>
        <Icon name="chevD" size={13} className="faint" />
      </button>
      {open && (
        <>
          <button type="button" aria-label="close" onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 30, background: "transparent", border: "none" }} />
          <div
            className="card fade-up"
            style={{ position: "absolute", bottom: compact ? "110%" : "auto", top: compact ? "auto" : "110%", right: 0, left: compact ? 0 : "auto", width: 232, zIndex: 31, boxShadow: "var(--shadow-lg)", padding: 6 }}
          >
            <div className="eyebrow" style={{ padding: "8px 10px 6px" }}>
              View console as · demo
            </div>
            {MP.ROLES.map((x) => (
              <button
                key={x.id}
                type="button"
                onClick={() => {
                  setRole(x.id);
                  setOpen(false);
                }}
                className="row between"
                style={{ padding: "8px 10px", borderRadius: "var(--r-sm)", width: "100%", background: role === x.id ? "var(--accent-soft)" : "transparent" }}
              >
                <span className="row" style={{ gap: 8 }}>
                  <span className="dot" style={{ background: `var(--${x.color === "idle" ? "text-faint" : x.color})` }} />
                  <span style={{ fontSize: 12.5 }}>{x.name}</span>
                </span>
                {role === x.id && <Icon name="check" size={14} style={{ color: "var(--accent)" }} />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ---- COMMAND PALETTE ---- */
function CommandPalette({
  navItems,
  go,
  onClose,
  t,
  setTweak,
}: {
  navItems: NavItem[];
  go: (r: string) => void;
  onClose: () => void;
  t: ReturnType<typeof useStore.getState>["tweaks"];
  setTweak: ReturnType<typeof useStore.getState>["setTweak"];
}) {
  const [q, setQ] = useState("");
  const actions = [
    ...navItems.map((n) => ({ type: "Navigate", label: n.label, icon: n.icon, run: () => go(n.id) })),
    { type: "Action", label: "Toggle theme", icon: t.theme === "dark" ? "sun" : "moon", run: () => setTweak("theme", t.theme === "dark" ? "light" : "dark") },
    { type: "Action", label: "Compact density", icon: "sliders", run: () => setTweak("density", "compact") },
  ];
  const filtered = actions.filter((a) => a.label.toLowerCase().includes(q.toLowerCase()));
  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgb(0 0 0 / 0.5)", backdropFilter: "blur(3px)", display: "grid", placeItems: "start center", paddingTop: "14vh", zIndex: 60 }}
    >
      <div onClick={(e) => e.stopPropagation()} className="card fade-up" style={{ width: 560, maxWidth: "92vw", boxShadow: "var(--shadow-lg)", overflow: "hidden" }}>
        <div className="row" style={{ gap: 11, padding: "14px var(--pad)", borderBottom: "1px solid var(--border)" }}>
          <Icon name="search" size={18} className="faint" />
          <input
            autoFocus
            className="grow"
            placeholder="Jump to a screen or run a command…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ background: "none", border: "none", outline: "none", color: "var(--text)", fontSize: 15 }}
          />
          <span className="kbd">esc</span>
        </div>
        <div className="scroll-y" style={{ maxHeight: 380, padding: 8 }}>
          {filtered.map((a, i) => (
            <button
              key={i}
              type="button"
              onClick={a.run}
              className="row between"
              style={{ padding: "10px 12px", borderRadius: "var(--r)", width: "100%" }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = "var(--surface-2)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = "transparent";
              }}
            >
              <span className="row" style={{ gap: 11 }}>
                <Icon name={a.icon} size={16} className="faint" />
                <span style={{ fontSize: 13.5 }}>{a.label}</span>
              </span>
              <span className="faint" style={{ fontSize: 11 }}>
                {a.type}
              </span>
            </button>
          ))}
          {!filtered.length && (
            <div className="center faint" style={{ padding: 30, fontSize: 13 }}>
              No matches
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
