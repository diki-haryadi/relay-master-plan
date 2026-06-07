/* ============================================================
   MASTER PLANE — Tenant Management (via IdP admin API)
   ============================================================ */
import { useState, useMemo } from "react";
import { MP } from "../lib/data";
import { useCan, useStore } from "../lib/store";
import {
  Icon,
  Badge,
  Stat,
  Panel,
  Avatar,
  Mini,
} from "../components/ui";

export function TenantsScreen() {
  const tenants = useStore((s) => s.tenants);
  const setTenants = useStore((s) => s.setTenants);
  const pushAudit = useStore((s) => s.pushAudit);
  const can = useCan();

  const [q, setQ] = useState('');
  const [sel, setSel] = useState<(typeof tenants)[number] | null>(null);
  const [modal, setModal] = useState(false);

  const rows = tenants.filter(t => (t.name + t.id + t.plan).toLowerCase().includes(q.toLowerCase()));
  const stats = useMemo(() => ({
    active: tenants.filter(t => t.status === 'active').length,
    users: tenants.reduce((a, t) => a + t.users, 0),
    suspended: tenants.filter(t => t.status === 'suspended').length,
  }), [tenants]);

  const toggleSuspend = (t: (typeof tenants)[number]) => {
    const next = t.status === 'suspended' ? 'active' : 'suspended';
    setTenants(tenants.map(x => x.id === t.id ? { ...x, status: next } : x));
    pushAudit(next === 'suspended' ? 'tenant.suspend' : 'tenant.activate', t.id, 'critical');
    setSel(s => s && s.id === t.id ? { ...s, status: next } : s);
  };
  const create = (data: { name: string; plan: string; region: string; domains: string[] }) => {
    const t = { id: 'tn_' + Math.random().toString(16).slice(2, 8), name: data.name, plan: data.plan, status: 'pending', users: 0, domains: data.domains, region: data.region, created: new Date().toISOString().slice(0, 10) };
    setTenants([t, ...tenants]); pushAudit('tenant.create', t.id, 'write'); setModal(false);
  };

  return (
    <div className="col" style={{ height: '100%', minHeight: 0, gap: 'var(--gap)' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr)) auto', gap: 'var(--gap)', flex: 'none', alignItems: 'stretch' }}>
        <Stat label="Active tenants" value={stats.active} status="up" sub={`${tenants.length} total provisioned`} />
        <Stat label="End users" value={MP.fmt.n(stats.users)} color="var(--accent)" sub="across all domains" />
        <Stat label="Suspended" value={stats.suspended} color="var(--degraded)" sub="billing or compliance hold" />
        <div className="card center" style={{ padding: 'var(--pad)', width: 220 }}>
          <button className="btn primary" disabled={!can('tenant.create')} onClick={() => setModal(true)} style={{ width: '100%' }}>
            <Icon name="plus" size={15} /> New tenant
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: sel ? '1fr 320px' : '1fr', gap: 'var(--gap)', flex: 1, minHeight: 0 }}>
        <Panel title="Tenants" sub="provisioned through IdP admin API" icon="users"
          right={<div style={{ position: 'relative', width: 200 }}><Icon name="search" size={14} style={{ position: 'absolute', left: 9, top: 8, color: 'var(--text-faint)' }} /><input className="input" placeholder="Search tenants…" value={q} onChange={e => setQ(e.target.value)} style={{ paddingLeft: 30, height: 30 }} /></div>}>
          <div className="scroll-y" style={{ flex: 1 }}>
            <table className="tbl">
              <thead><tr><th>Tenant</th><th>Plan</th><th>Status</th><th>Domains</th><th style={{ textAlign: 'right' }}>Users</th><th>Region</th><th></th></tr></thead>
              <tbody>
                {rows.map(t => (
                  <tr key={t.id} className={sel && sel.id === t.id ? 'sel' : ''} onClick={() => setSel(t)} style={{ cursor: 'pointer' }}>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <Avatar name={t.name} />
                        <div className="col"><span style={{ fontWeight: 600 }}>{t.name}</span><span className="faint mono" style={{ fontSize: 10.5 }}>{t.id}</span></div>
                      </div>
                    </td>
                    <td><PlanBadge plan={t.plan} /></td>
                    <td><Badge status={t.status === 'active' ? 'up' : t.status === 'suspended' ? 'down' : 'degraded'}>{t.status}</Badge></td>
                    <td><div className="row" style={{ gap: 3 }}>{t.domains.slice(0, 4).map(d => <span key={d} className="tag" style={{ padding: '1px 6px', fontSize: 10 }}>{d}</span>)}{t.domains.length > 4 && <span className="faint" style={{ fontSize: 11 }}>+{t.domains.length - 4}</span>}</div></td>
                    <td className="mono tnum" style={{ textAlign: 'right' }}>{MP.fmt.n(t.users)}</td>
                    <td className="faint" style={{ fontSize: 11.5 }}>{t.region}</td>
                    <td><Icon name="chevR" size={15} className="faint" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {sel && <TenantDetail t={sel} onClose={() => setSel(null)} onSuspend={() => toggleSuspend(sel)} can={can} />}
      </div>

      {modal && <NewTenantModal onClose={() => setModal(false)} onCreate={create} />}
    </div>
  );
}

const PLAN_C: Record<string, string> = { Enterprise: 'accent', Growth: 'info', Standard: 'up', Trial: 'idle' };
function PlanBadge({ plan }: { plan: string }) { return <span className={`badge ${PLAN_C[plan]}`}>{plan}</span>; }

function TenantDetail({ t, onClose, onSuspend, can }: { t: { id: string; name: string; plan: string; status: string; users: number; domains: string[]; region: string; created: string }; onClose: () => void; onSuspend: () => void; can: (p: string) => boolean }) {
  return (
    <aside className="card fade-in" style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div className="row between" style={{ padding: 'var(--pad)', borderBottom: '1px solid var(--border)' }}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>Tenant detail</span>
        <button className="iconbtn" onClick={onClose}><Icon name="x" size={16} /></button>
      </div>
      <div className="scroll-y" style={{ flex: 1, padding: 'var(--pad)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="row" style={{ gap: 12 }}>
          <Avatar name={t.name} size={44} />
          <div className="col"><span style={{ fontWeight: 600, fontSize: 16 }}>{t.name}</span><span className="faint mono" style={{ fontSize: 11 }}>{t.id}</span></div>
        </div>
        <div className="row wrap" style={{ gap: 6 }}><PlanBadge plan={t.plan} /><Badge status={t.status === 'active' ? 'up' : t.status === 'suspended' ? 'down' : 'degraded'}>{t.status}</Badge><span className="tag">{t.region}</span></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Mini label="End users" value={MP.fmt.n(t.users)} />
          <Mini label="Provisioned" value={t.created} />
        </div>
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Enabled domains · {t.domains.length}</div>
          <div className="row wrap" style={{ gap: 6 }}>{t.domains.map(d => <span key={d} className="tag">{d === 'payment' ? <><Icon name="lock" size={10} />{d}</> : d}</span>)}</div>
        </div>
        <div className="card-2 card" style={{ padding: 11, border: '1px solid var(--border-soft)' }}>
          <div className="faint" style={{ fontSize: 11, lineHeight: 1.5 }}><Icon name="shield" size={11} style={{ verticalAlign: '-1px' }} /> tenant_id is bound from the IdP token claim. Data is never mixed across tenants.</div>
        </div>
      </div>
      <div className="row" style={{ gap: 8, padding: 'var(--pad)', borderTop: '1px solid var(--border)' }}>
        <button className="btn grow"><Icon name="ext" size={13} /> Open in IdP</button>
        <button className="btn danger grow" disabled={!can('tenant.suspend')} onClick={onSuspend}>{t.status === 'suspended' ? 'Reactivate' : 'Suspend'}</button>
      </div>
    </aside>
  );
}

function NewTenantModal({ onClose, onCreate }: { onClose: () => void; onCreate: (d: { name: string; plan: string; region: string; domains: string[] }) => void }) {
  const [name, setName] = useState('');
  const [plan, setPlan] = useState('Standard');
  const [region, setRegion] = useState('pve-a');
  const [domains, setDomains] = useState(['pos']);
  const allDomains = ['ecommerce', 'ticketing', 'pos', 'keuangan', 'akuntansi', 'payment', 'ops'];
  const toggle = (d: string) => setDomains(p => p.includes(d) ? p.filter(x => x !== d) : [...p, d]);
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgb(0 0 0 / 0.5)', backdropFilter: 'blur(2px)', display: 'grid', placeItems: 'center', zIndex: 50 }}>
      <div onClick={e => e.stopPropagation()} className="card fade-up" style={{ width: 480, maxWidth: '92vw', boxShadow: 'var(--shadow-lg)' }}>
        <div className="row between" style={{ padding: 'var(--pad)', borderBottom: '1px solid var(--border)' }}>
          <span style={{ fontWeight: 600 }}>Provision new tenant</span>
          <button className="iconbtn" onClick={onClose}><Icon name="x" size={16} /></button>
        </div>
        <div className="col" style={{ padding: 'var(--pad-lg)', gap: 16 }}>
          <Field label="Organization name"><input className="input" autoFocus placeholder="e.g. Nusantara Retail" value={name} onChange={e => setName(e.target.value)} /></Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Plan"><div className="seg" style={{ width: '100%' }}>{MP.PLANS.map(p => <button key={p} className={plan === p ? 'on' : ''} onClick={() => setPlan(p)} style={{ flex: 1, fontSize: 10.5 }}>{p}</button>)}</div></Field>
            <Field label="Region"><div className="seg" style={{ width: '100%' }}>{['pve-a', 'pve-b'].map(r => <button key={r} className={region === r ? 'on' : ''} onClick={() => setRegion(r)} style={{ flex: 1 }}>{r}</button>)}</div></Field>
          </div>
          <Field label="Enabled domains">
            <div className="row wrap" style={{ gap: 6 }}>
              {allDomains.map(d => (
                <button key={d} onClick={() => toggle(d)} className="tag" style={{ cursor: 'pointer', padding: '5px 10px', borderColor: domains.includes(d) ? 'var(--accent)' : undefined, color: domains.includes(d) ? 'var(--accent)' : undefined, background: domains.includes(d) ? 'var(--accent-soft)' : undefined }}>
                  {domains.includes(d) && <Icon name="check" size={11} />} {d}
                </button>
              ))}
            </div>
          </Field>
        </div>
        <div className="row between" style={{ padding: 'var(--pad)', borderTop: '1px solid var(--border)' }}>
          <span className="faint" style={{ fontSize: 11 }}><Icon name="scroll" size={11} style={{ verticalAlign: '-1px' }} /> This action will be audited</span>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn" onClick={onClose}>Cancel</button>
            <button className="btn primary" disabled={!name.trim() || !domains.length} onClick={() => onCreate({ name: name.trim(), plan, region, domains })}>Provision tenant</button>
          </div>
        </div>
      </div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="col" style={{ gap: 7 }}><span className="eyebrow">{label}</span>{children}</label>;
}
