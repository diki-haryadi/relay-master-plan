/* ============================================================
   MASTER PLANE — Login (OIDC / Auth Code + PKCE)
   Ported from screen-login.jsx
   ============================================================ */
import { useMemo, useState } from "react";
import { MP } from "../lib/data";
import { useStore } from "../lib/store";
import { Badge, Icon, Logo, Spinner } from "../components/ui";

export function LoginScreen() {
  const login = useStore((s) => s.login);
  const [busy, setBusy] = useState(false);
  const go = () => {
    setBusy(true);
    setTimeout(login, 1100);
  };

  return (
    <div style={{ height: "100vh", display: "grid", gridTemplateColumns: "1.1fr 1fr", background: "var(--bg)" }}>
      {/* brand panel */}
      <div
        className="grid-bg"
        style={{ position: "relative", overflow: "hidden", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 48 }}
      >
        <div className="row" style={{ gap: 11 }}>
          <Logo size={32} />
          <div className="col">
            <span style={{ fontWeight: 700, fontSize: 16, letterSpacing: "-0.01em" }}>Master Plane</span>
            <span className="faint mono" style={{ fontSize: 11 }}>
              control plane · v1.0
            </span>
          </div>
        </div>

        <div style={{ maxWidth: 460 }}>
          <div className="eyebrow" style={{ marginBottom: 16, color: "var(--accent)" }}>
            Management Plane
          </div>
          <h1 style={{ fontSize: 42, lineHeight: 1.05, letterSpacing: "-0.03em", fontWeight: 600, marginBottom: 18 }}>
            One console for every service in the platform.
          </h1>
          <p className="muted" style={{ fontSize: 15, lineHeight: 1.55, maxWidth: 400 }}>
            Observe health, manage tenants, audit every action and steer centralized config — across all business domains, without ever touching their data.
          </p>
          <div className="row wrap" style={{ gap: 8, marginTop: 26 }}>
            {["OIDC · Auth Code + PKCE", "mTLS to internal services", "BFF · tokens server-side", "Append-only audit"].map((t) => (
              <span key={t} className="tag" style={{ padding: "5px 10px" }}>
                <Icon name="shield" size={12} /> {t}
              </span>
            ))}
          </div>
        </div>

        <FloatingNodes />
      </div>

      {/* form panel */}
      <div className="center" style={{ padding: 40 }}>
        <div style={{ width: "100%", maxWidth: 360 }} className="fade-up">
          <h2 style={{ fontSize: 23, letterSpacing: "-0.02em", marginBottom: 6 }}>Sign in</h2>
          <p className="muted" style={{ fontSize: 13.5, marginBottom: 26 }}>
            Authenticate through your organization Identity Provider.
          </p>

          <button type="button" className="btn primary" onClick={go} disabled={busy} style={{ width: "100%", height: 46, fontSize: 14 }}>
            {busy ? (
              <>
                <Spinner /> Redirecting to IdP…
              </>
            ) : (
              <>
                <Icon name="key" size={16} /> Continue with SSO
              </>
            )}
          </button>

          <div className="row" style={{ gap: 12, margin: "20px 0" }}>
            <div className="hr grow" />
            <span className="faint" style={{ fontSize: 11 }}>
              OIDC discovery
            </span>
            <div className="hr grow" />
          </div>

          <div className="card" style={{ padding: 14, background: "var(--surface-2)" }}>
            <div className="row between" style={{ marginBottom: 8 }}>
              <span className="eyebrow">Issuer</span>
              <Badge status="up" icon="check">
                reachable
              </Badge>
            </div>
            <div className="mono" style={{ fontSize: 12, color: "var(--text-muted)" }}>
              auth.internal.example.com
            </div>
            <div className="hr" style={{ margin: "10px 0" }} />
            <div className="col" style={{ gap: 7 }}>
              {[
                ["client_id", "master-control-plane"],
                ["scope", "openid profile email admin"],
                ["response_type", "code (PKCE S256)"],
              ].map(([k, v]) => (
                <div key={k} className="row between">
                  <span className="faint mono" style={{ fontSize: 11 }}>
                    {k}
                  </span>
                  <span className="mono" style={{ fontSize: 11 }}>
                    {v}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="faint" style={{ fontSize: 11, marginTop: 18, lineHeight: 1.5 }}>
            <Icon name="lock" size={11} style={{ verticalAlign: "-1px" }} /> Session is stored server-side in Redis. The browser only ever holds an{" "}
            <span className="mono">httpOnly</span> cookie — no tokens.
          </p>
        </div>
      </div>
    </div>
  );
}

function FloatingNodes() {
  const dots = useMemo(() => Object.entries(MP.POS).map(([id, p], i) => ({ id, ...p, d: i * 0.4 })), []);
  return (
    <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.5, pointerEvents: "none" }} preserveAspectRatio="xMidYMid slice" viewBox="0 0 100 100" aria-hidden="true">
      {MP.EDGES.slice(0, 14).map(([a, b], i) => {
        const pa = MP.POS[a];
        const pb = MP.POS[b];
        return <line key={i} x1={pa.x * 100} y1={pa.y * 100} x2={pb.x * 100} y2={pb.y * 100} stroke="var(--accent-line)" strokeWidth="0.15" />;
      })}
      {dots.map((d) => (
        <circle key={d.id} cx={d.x * 100} cy={d.y * 100} r="0.7" fill="var(--accent)">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="3s" begin={`${d.d}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </svg>
  );
}
