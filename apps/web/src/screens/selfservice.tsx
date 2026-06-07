/* ============================================================
   MASTER PLANE — End-user Self-Service Portal
   Separate, simpler surface: profile · security/MFA ·
   connected apps & consent · sessions · activity.
   ============================================================ */

import { useState } from "react";
import { MP } from "../lib/data";
import { Icon, Badge, Avatar, Mini } from "../components/ui";

function SecRow({ icon, title, detail, action, badge, muted }: {
  icon: string;
  title: string;
  detail: string;
  action: string;
  badge?: string;
  muted?: boolean;
}) {
  return (
    <div className="row between" style={{ padding: '11px 13px', borderRadius: 'var(--r)', border: '1px solid var(--border-soft)' }}>
      <span className="row" style={{ gap: 12 }}><span style={{ width: 32, height: 32, borderRadius: 8, display: 'grid', placeItems: 'center', background: muted ? 'var(--surface-3)' : 'var(--up-soft)', color: muted ? 'var(--text-faint)' : 'var(--up)' }}><Icon name={icon} size={16} /></span><div className="col"><span style={{ fontWeight: 600, fontSize: 13 }}>{title}</span><span className="faint" style={{ fontSize: 11 }}>{detail}</span></div></span>
      <span className="row" style={{ gap: 8 }}>{badge && <Badge status="up"><Icon name="check" size={11} />{badge}</Badge>}<button className="btn sm">{action}</button></span>
    </div>
  );
}

export function SelfServiceScreen() {
  const me = MP.ME;
  const [consents, setConsents] = useState(MP.CONSENTS);
  const [sessions, setSessions] = useState(MP.MY_SESSIONS);
  const revokeConsent = (c: typeof consents[number]) => setConsents(prev => prev.filter(x => x.client !== c.client));
  const endSession = (s: typeof sessions[number]) => setSessions(prev => prev.filter(x => x.dev !== s.dev));

  return (
    <div className="scroll-y" style={{ height: '100%', minHeight: 0 }}>
      <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--gap)' }}>
        {/* portal banner */}
        <div className="card" style={{ padding: '12px var(--pad)', display: 'flex', alignItems: 'center', gap: 10, background: 'var(--accent-soft)', borderColor: 'var(--accent-line)' }}>
          <Icon name="users" size={16} style={{ color: 'var(--accent)' }} />
          <span style={{ fontSize: 12.5 }}>This is the <b>end-user self-service portal</b> — a separate app from the admin console. Users manage their own account here.</span>
        </div>

        {/* profile */}
        <section className="card" style={{ padding: 'var(--pad-lg)' }}>
          <div className="row" style={{ gap: 16 }}>
            <Avatar name={me.name} size={56} />
            <div className="col grow"><span style={{ fontWeight: 600, fontSize: 19, letterSpacing: '-0.01em' }}>{me.name}</span><span className="faint mono" style={{ fontSize: 12 }}>{me.email}</span></div>
            <button className="btn"><Icon name="sliders" size={14} /> Edit profile</button>
          </div>
          <div className="hr" style={{ margin: '16px 0' }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--gap)' }}>
            <Mini label="Organization" value={me.org} />
            <Mini label="Phone" value={me.phone} />
            <Mini label="Language" value={me.locale} />
          </div>
        </section>

        {/* security */}
        <section className="card" style={{ padding: 'var(--pad-lg)' }}>
          <div className="row between" style={{ marginBottom: 14 }}><span style={{ fontWeight: 600, fontSize: 14 }} className="row"><Icon name="shield" size={16} style={{ marginRight: 8, color: 'var(--up)' }} />Security</span><Badge status="up"><Icon name="check" size={11} />strong</Badge></div>
          <div className="col" style={{ gap: 10 }}>
            <SecRow icon="lock" title="Password" detail="Changed 30 days ago" action="Change" />
            <SecRow icon="key" title="Passkey" detail="MacBook Pro · iPhone" action="Manage" badge="enrolled" />
            <SecRow icon="clock" title="Authenticator (TOTP)" detail="1 device" action="Manage" badge="enrolled" />
            <SecRow icon="bell" title="SMS backup" detail="Not configured" action="Add" muted />
          </div>
        </section>

        {/* connected apps / consent */}
        <section className="card" style={{ padding: 'var(--pad-lg)' }}>
          <div className="row between" style={{ marginBottom: 14 }}><span style={{ fontWeight: 600, fontSize: 14 }} className="row"><Icon name="share" size={16} style={{ marginRight: 8 }} />Connected apps</span><span className="faint" style={{ fontSize: 11.5 }}>{consents.length} apps have access</span></div>
          <div className="col" style={{ gap: 10 }}>
            {consents.map(c => (
              <div key={c.client} className="row between" style={{ padding: '12px 14px', borderRadius: 'var(--r)', border: '1px solid var(--border-soft)', background: 'var(--surface-2)' }}>
                <div className="col" style={{ gap: 6, minWidth: 0 }}>
                  <span className="row" style={{ gap: 8 }}><span style={{ fontWeight: 600, fontSize: 13 }}>{c.client}</span>{c.firstParty && <span className="badge accent" style={{ height: 17, fontSize: 9 }}>first-party</span>}</span>
                  <div className="row wrap" style={{ gap: 5 }}>{c.scopes.map(s => <span key={s} className="tag" style={{ padding: '1px 6px', fontSize: 10 }}>{s}</span>)}</div>
                  <span className="faint" style={{ fontSize: 10.5 }}>granted {c.granted}</span>
                </div>
                <button className="btn sm danger" disabled={c.firstParty} onClick={() => revokeConsent(c)}>Revoke</button>
              </div>
            ))}
            {!consents.length && <div className="center faint" style={{ padding: 20, fontSize: 12.5 }}>No connected apps</div>}
          </div>
        </section>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--gap)' }}>
          {/* sessions */}
          <section className="card" style={{ padding: 'var(--pad-lg)' }}>
            <div className="row between" style={{ marginBottom: 14 }}><span style={{ fontWeight: 600, fontSize: 14 }} className="row"><Icon name="globe" size={16} style={{ marginRight: 8 }} />Your sessions</span></div>
            <div className="col" style={{ gap: 9 }}>
              {sessions.map(s => (
                <div key={s.dev} className="row between" style={{ padding: '10px 12px', borderRadius: 'var(--r)', border: `1px solid ${s.current ? 'var(--accent-line)' : 'var(--border-soft)'}`, background: s.current ? 'var(--accent-soft)' : 'transparent' }}>
                  <div className="col" style={{ minWidth: 0 }}><span style={{ fontSize: 12.5, fontWeight: 600 }} className="elip">{s.dev}{s.current && <span className="badge accent" style={{ marginLeft: 6, height: 16, fontSize: 9 }}>this device</span>}</span><span className="faint mono" style={{ fontSize: 10.5 }}>{s.loc} · {s.ip}</span></div>
                  {!s.current && <button className="btn sm" onClick={() => endSession(s)}>End</button>}
                </div>
              ))}
            </div>
          </section>

          {/* activity */}
          <section className="card" style={{ padding: 'var(--pad-lg)' }}>
            <div className="row between" style={{ marginBottom: 14 }}><span style={{ fontWeight: 600, fontSize: 14 }} className="row"><Icon name="pulse" size={16} style={{ marginRight: 8 }} />Recent activity</span></div>
            <div className="col" style={{ gap: 2 }}>
              {MP.MY_ACTIVITY.map((a, i) => (
                <div key={i} className="row between" style={{ padding: '9px 4px', borderBottom: i < 4 ? '1px solid var(--border-soft)' : 'none' }}>
                  <span className="row" style={{ gap: 10 }}><span style={{ color: a.ok ? 'var(--up)' : 'var(--down)' }}><Icon name={a.ok ? 'check' : 'warn'} size={14} /></span><div className="col"><span style={{ fontSize: 12 }}>{a.evt}</span><span className="faint" style={{ fontSize: 10.5 }}>{a.detail}</span></div></span>
                  <span className="faint tnum" style={{ fontSize: 10.5 }}>{a.at < 1 ? Math.round(a.at * 60) + 'm' : a.at < 48 ? Math.round(a.at) + 'h' : Math.round(a.at / 24) + 'd'} ago</span>
                </div>
              ))}
            </div>
          </section>
        </div>
        <div style={{ height: 8 }} />
      </div>
    </div>
  );
}
