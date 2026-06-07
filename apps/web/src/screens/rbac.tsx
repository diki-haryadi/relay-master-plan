/* ============================================================
   MASTER PLANE — RBAC / Permissions (default-deny)
   ============================================================ */
import { useState } from "react";
import { MP } from "../lib/data";
import { useStore } from "../lib/store";
import { Icon, Badge, Panel } from "../components/ui";

export function RbacScreen() {
  const role = useStore((s) => s.role);
  const setRole = useStore((s) => s.setRole);

  const [selRole, setSelRole] = useState(role);
  const roles = MP.ROLES;
  const perms = MP.PERMS;
  const active = roles.find((r) => r.id === selRole)!;

  return (
    <div className="col" style={{ height: "100%", minHeight: 0, gap: "var(--gap)" }}>
      {/* act-as banner */}
      <div
        className="card"
        style={{
          padding: "12px var(--pad)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flex: "none",
          background: "var(--accent-soft)",
          borderColor: "var(--accent-line)",
        }}
      >
        <div className="row" style={{ gap: 10 }}>
          <Icon name="shield" size={17} style={{ color: "var(--accent)" }} />
          <div className="col">
            <span style={{ fontWeight: 600, fontSize: 13 }}>
              Viewing the console as{" "}
              <span style={{ color: "var(--accent)" }}>
                {roles.find((r) => r.id === role)!.name}
              </span>
            </span>
            <span className="faint" style={{ fontSize: 11 }}>
              Menu &amp; actions across Master Plane reflect this role. Default-deny: anything not
              granted is hidden and rejected at the BFF.
            </span>
          </div>
        </div>
        <div className="seg">
          {roles.map((r) => (
            <button
              key={r.id}
              className={role === r.id ? "on" : ""}
              onClick={() => setRole(r.id)}
              style={{ fontSize: 11 }}
            >
              {r.name}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "260px 1fr",
          gap: "var(--gap)",
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* roles list */}
        <Panel title="Roles" sub="mapped from IdP claims" icon="users">
          <div className="scroll-y" style={{ flex: 1, padding: 8 }}>
            {roles.map((r) => {
              const granted = Object.values(r.grants).filter(Boolean).length;
              const total = Object.keys(r.grants).length;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelRole(r.id)}
                  className="col"
                  style={{
                    gap: 7,
                    width: "100%",
                    textAlign: "left",
                    padding: 12,
                    borderRadius: "var(--r)",
                    marginBottom: 4,
                    border: `1px solid ${selRole === r.id ? "var(--accent-line)" : "var(--border-soft)"}`,
                    background: selRole === r.id ? "var(--accent-soft)" : "transparent",
                  }}
                >
                  <div className="row between">
                    <span className="row" style={{ gap: 8 }}>
                      <span
                        className={`dot ${r.color}`}
                        style={{
                          background: `var(--${r.color === "idle" ? "text-faint" : r.color})`,
                        }}
                      />
                      <span style={{ fontWeight: 600, fontSize: 13 }}>{r.name}</span>
                    </span>
                    <span className="badge">
                      <Icon name="users" size={10} />
                      {r.members}
                    </span>
                  </div>
                  <span className="faint" style={{ fontSize: 11, lineHeight: 1.4 }}>
                    {r.desc}
                  </span>
                  <div className="row" style={{ gap: 7, marginTop: 2 }}>
                    <div className="meter grow">
                      <i
                        style={{
                          width: `${(granted / total) * 100}%`,
                          background: "var(--accent)",
                        }}
                      />
                    </div>
                    <span className="mono faint" style={{ fontSize: 10 }}>
                      {granted}/{total}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </Panel>

        {/* permission matrix */}
        <Panel
          title={`Permissions · ${active.name}`}
          sub={active.desc}
          icon="key"
          right={
            <div className="row" style={{ gap: 6 }}>
              <Badge status="up">
                <Icon name="check" size={11} />
                granted
              </Badge>
              <span className="badge">
                <Icon name="x" size={11} />
                denied
              </span>
            </div>
          }
        >
          <div className="scroll-y" style={{ flex: 1, padding: "var(--pad)" }}>
            {perms.map((group) => (
              <div key={group.group} style={{ marginBottom: 18 }}>
                <div className="eyebrow" style={{ marginBottom: 9 }}>
                  {group.group}
                </div>
                <div className="col" style={{ gap: 6 }}>
                  {group.items.map((p) => {
                    const on = active.grants[p];
                    const pjp = p.includes("payment");
                    return (
                      <div
                        key={p}
                        className="row between"
                        style={{
                          padding: "9px 12px",
                          borderRadius: "var(--r)",
                          border: "1px solid var(--border-soft)",
                          background: on ? "var(--up-soft)" : "var(--surface-2)",
                        }}
                      >
                        <span className="row" style={{ gap: 9 }}>
                          <span style={{ color: on ? "var(--up)" : "var(--text-faint)" }}>
                            <Icon name={on ? "check" : "x"} size={15} />
                          </span>
                          <span className="mono" style={{ fontSize: 12.5 }}>
                            {p}
                          </span>
                          {pjp && (
                            <span className="badge ro">
                              <Icon name="lock" size={10} />
                              PJP
                            </span>
                          )}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            color: on ? "var(--up)" : "var(--text-faint)",
                          }}
                        >
                          {on ? "allow" : "deny"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="card-2 card" style={{ padding: 12, border: "1px solid var(--border-soft)" }}>
              <div className="faint" style={{ fontSize: 11.5, lineHeight: 1.55 }}>
                <Icon name="shield" size={12} style={{ verticalAlign: "-2px" }} />{" "}
                <b style={{ color: "var(--text-muted)" }}>config.write.payment</b> is never granted
                from Master Plane — the PJP zone is read-only by policy. Each grant change is
                itself an audited <span className="mono">rbac.grant</span> /{" "}
                <span className="mono">rbac.revoke</span> event.
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
