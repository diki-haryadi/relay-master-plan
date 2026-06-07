/* ============================================================
   MASTER PLANE — Centralized Config (viewer + gated editor)
   Ported from screen-config.jsx
   ============================================================ */
import { useMemo, useState } from "react";
import { MP } from "../lib/data";
import { useCan, useStore } from "../lib/store";
import { Icon, Panel } from "../components/ui";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="col" style={{ gap: 7 }}><span className="eyebrow">{label}</span>{children}</label>;
}

export function ConfigScreen() {
  const config = useStore((s) => s.config);
  const setConfig = useStore((s) => s.setConfig);
  const pushAudit = useStore((s) => s.pushAudit);
  const can = useCan();

  const [ns, setNs] = useState('all');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<{ row: (typeof MP.CONFIG)[number]; value: string } | null>(null);

  const namespaces = useMemo(() => ['all', ...new Set(config.map(c => c.ns))], [config]);
  const rows = config.filter(c => (ns === 'all' || c.ns === ns) && (q === '' || (c.key + c.val).toLowerCase().includes(q.toLowerCase())));

  const save = () => {
    if (!edit) return;
    setConfig(config.map(c => (c.ns === edit.row.ns && c.key === edit.row.key) ? { ...c, val: edit.value, by: 'dimas.prakoso', at: new Date().toISOString().slice(0, 10) } : c));
    pushAudit('config.update', `${edit.row.ns}/${edit.row.key}`, 'write');
    setEdit(null);
  };

  return (
    <div className="col" style={{ height: '100%', minHeight: 0, gap: 'var(--gap)' }}>
      <Panel title="Centralized configuration" sub="single source of truth · changes are versioned & audited" icon="sliders"
        right={
          <div className="row" style={{ gap: 8 }}>
            <span className="tag"><Icon name="globe" size={11} /> prod</span>
            <div style={{ position: 'relative', width: 190 }}><Icon name="search" size={14} style={{ position: 'absolute', left: 9, top: 8, color: 'var(--text-faint)' }} /><input className="input" placeholder="Search keys…" value={q} onChange={e => setQ(e.target.value)} style={{ paddingLeft: 30, height: 30 }} /></div>
          </div>
        }>
        <div className="row" style={{ flex: 1, minHeight: 0 }}>
          {/* namespace rail */}
          <div className="col" style={{ width: 168, borderRight: '1px solid var(--border)', padding: 8, gap: 2, flex: 'none' }}>
            <span className="eyebrow" style={{ padding: '6px 9px' }}>Namespaces</span>
            {namespaces.map(n => (
              <button key={n} onClick={() => setNs(n)} className="row between" style={{ padding: '7px 10px', borderRadius: 'var(--r-sm)', background: ns === n ? 'var(--accent-soft)' : 'transparent', color: ns === n ? 'var(--accent)' : 'var(--text-muted)', fontSize: 12.5, fontWeight: ns === n ? 600 : 500, width: '100%' }}>
                <span className="mono">{n}</span>
                {n !== 'all' && config.find(c => c.ns === n && c.locked) && <Icon name="lock" size={11} />}
              </button>
            ))}
          </div>
          {/* table */}
          <div className="scroll-y grow">
            <table className="tbl">
              <thead><tr><th>Key</th><th>Value</th><th>Type</th><th>Last changed</th><th></th></tr></thead>
              <tbody>
                {rows.map((c) => {
                  const locked = c.locked || !c.editable;
                  return (
                    <tr key={c.ns + c.key}>
                      <td><span className="mono" style={{ fontSize: 12 }}><span className="faint">{c.ns}/</span>{c.key}</span></td>
                      <td><span className="mono" style={{ fontSize: 12, color: 'var(--accent)' }}>{c.val}</span></td>
                      <td><span className="tag" style={{ padding: '1px 6px', fontSize: 10 }}>{c.type}</span></td>
                      <td><span className="faint" style={{ fontSize: 11 }}>{c.by} · {c.at}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        {c.locked ? <span className="badge ro"><Icon name="lock" size={10} />{c.ns === 'payment' ? 'PJP' : 'locked'}</span>
                          : !c.editable ? <span className="faint" style={{ fontSize: 11 }}>system</span>
                          : <button className="btn sm" disabled={!can('config.write')} onClick={() => setEdit({ row: c, value: c.val })}>Edit</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Panel>

      {edit && (
        <div onClick={() => setEdit(null)} style={{ position: 'fixed', inset: 0, background: 'rgb(0 0 0 / 0.5)', backdropFilter: 'blur(2px)', display: 'grid', placeItems: 'center', zIndex: 50 }}>
          <div onClick={e => e.stopPropagation()} className="card fade-up" style={{ width: 440, maxWidth: '92vw', boxShadow: 'var(--shadow-lg)' }}>
            <div className="row between" style={{ padding: 'var(--pad)', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontWeight: 600 }}>Edit configuration</span><button className="iconbtn" onClick={() => setEdit(null)}><Icon name="x" size={16} /></button>
            </div>
            <div className="col" style={{ padding: 'var(--pad-lg)', gap: 14 }}>
              <div className="mono faint" style={{ fontSize: 12 }}>{edit.row.ns}/{edit.row.key}</div>
              <Field label={`New value · ${edit.row.type}`}><input className="input mono" autoFocus value={edit.value} onChange={e => setEdit({ ...edit, value: e.target.value })} /></Field>
              <div className="card-2 card" style={{ padding: 11, border: '1px solid var(--border-soft)' }}>
                <div className="row between" style={{ fontSize: 12 }}><span className="faint">Previous</span><span className="mono" style={{ textDecoration: 'line-through', color: 'var(--text-faint)' }}>{edit.row.val}</span></div>
                <div className="row between" style={{ fontSize: 12, marginTop: 5 }}><span className="faint">New</span><span className="mono" style={{ color: 'var(--up)' }}>{edit.value}</span></div>
              </div>
            </div>
            <div className="row between" style={{ padding: 'var(--pad)', borderTop: '1px solid var(--border)' }}>
              <span className="faint" style={{ fontSize: 11 }}><Icon name="scroll" size={11} style={{ verticalAlign: '-1px' }} /> Recorded with your actor + trace_id</span>
              <div className="row" style={{ gap: 8 }}><button className="btn" onClick={() => setEdit(null)}>Cancel</button><button className="btn primary" onClick={save}>Apply change</button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
