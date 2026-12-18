import { appConfirm } from './dialog';
import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8085/api').replace(/\/+$/, '');
const PERIODS = ['TODAY', 'YESTERDAY', 'THIS_WEEK', 'LAST_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_QUARTER', 'LAST_QUARTER', 'CUSTOM'];
const nice = s => s.charAt(0) + s.slice(1).toLowerCase().replaceAll('_', ' ');

async function call(path, body, method = body ? 'POST' : 'GET', blob) {
  const res = await fetch(BASE + path, {
    method,
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Request failed (${res.status})`);
  return blob ? res.blob() : res.json();
}

export default function Reports({ user }) {
  const role = String(user?.role || '').toLowerCase();
  const job = String(user?.jobRole || '').toLowerCase();
  const scopes = [['MINE', 'My work'],
    ...(['department head', 'team leader'].includes(job) ? [['DEPARTMENT', 'My department (detailed)']] : []),
    ...(['admin', 'superadmin'].includes(role) || job === 'department head' ? [['SUMMARY', 'Employee summary']] : [])];
  const linked = new URLSearchParams(useLocation().search).get('id');
  const [form, setForm] = useState({ scope: 'MINE', period: 'THIS_WEEK', from: '', to: '', departmentId: '' });
  const [box, setBox] = useState('received');
  const [items, setItems] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [share, setShare] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const run = useCallback(async fn => {
    setBusy(true); setError(''); setNotice('');
    try { await fn(); } catch (e) { setError(e.message); }
    setBusy(false);
  }, []);
  const load = useCallback(() => { setListLoading(true); return call(`/reports?box=${box}`).then(setItems).catch(e => { setItems([]); setError(e.message); }).finally(() => setListLoading(false)); }, [box]);
  useEffect(() => { load(); }, [load]);
  const show = useCallback(id => run(async () => { setShare(null); setReport(await call(`/reports/${id}`)); }), [run]);
  useEffect(() => { if (linked) show(linked); }, [linked, show]);

  const generate = () => run(async () => {
    setShare(null);
    setReport(await call('/reports', { ...form, from: form.from || null, to: form.to || null, departmentId: form.departmentId || null }));
    load();
  });
  const download = format => run(async () => {
    const url = URL.createObjectURL(await call(`/reports/${report.id}/file/${format}`, null, 'GET', true));
    Object.assign(document.createElement('a'), { href: url, download: `aurov-report-${report.id}.${format}` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const openShare = () => run(async () => setShare({ ...(await call(`/reports/${report.id}/recipients`)), to: '', note: '' }));
  const send = () => {
    const [recipientType, recipientId] = share.to.split(':');
    run(async () => {
      await call(`/reports/${report.id}/send`, { recipientType, recipientId: Number(recipientId), note: share.note });
      setShare(null); setNotice('Report sent.'); load();
    });
  };
  const act = (id, action) => run(async () => { await call(`/reports/${id}/${action}`, null, 'POST'); load(); });

  const set = k => e => setForm({ ...form, [k]: e.target.value });
  const row = { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' };

  return (
    <div style={{ display: 'grid', gap: 12, minWidth: 0 }}>
      <div style={row}>
        <select aria-label="Scope" value={form.scope} onChange={set('scope')}>{scopes.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select aria-label="Period" value={form.period} onChange={set('period')}>{PERIODS.map(p => <option key={p} value={p}>{nice(p)}</option>)}</select>
        {form.period === 'CUSTOM' && ['from', 'to'].map(k => <input key={k} type="date" aria-label={k} value={form[k]} onChange={set(k)} />)}
        {form.scope === 'SUMMARY' && ['admin', 'superadmin'].includes(role) && <input type="number" min="1" placeholder="Department ID (all)" value={form.departmentId} onChange={set('departmentId')} />}
        <button className="btn" disabled={busy} onClick={generate}>{busy ? 'Working…' : 'Generate preview'}</button>
      </div>
      {error && <p role="alert" style={{ color: '#c0392b' }}>{error}</p>}
      {notice && <p className="ok" role="status">{notice}</p>}

      {report && (
        <section style={{ minWidth: 0 }}>
          <h3>{report.snapshot.title}: {report.from} to {report.to}</h3>
          {report.note && <p><b>Note:</b> {report.note}</p>}
          <div style={row}>
            <button className="btn ghost" disabled={busy} onClick={() => download('pdf')}>Download PDF</button>
            <button className="btn ghost" disabled={busy} onClick={() => download('xlsx')}>Download Excel</button>
            {report.state === 'DRAFT' && <button className="btn" disabled={busy} onClick={openShare}>Send report</button>}
            {report.received && !report.acknowledgedAt && <button className="btn" disabled={busy}
              onClick={() => run(async () => { await call(`/reports/${report.id}/acknowledge`, null, 'POST'); setReport(await call(`/reports/${report.id}`)); load(); })}>Acknowledge</button>}
          </div>
          <small>Downloaded files leave the system. Keep them confidential.</small>
          {share && (
            <div role="dialog" aria-label="Send report" style={{ ...row, border: '1px solid #ccc', borderRadius: 8, padding: 12 }}>
              {!share.recipients.length && <span>No eligible recipient.</span>}
              <select aria-label="Recipient" value={share.to} onChange={e => setShare({ ...share, to: e.target.value })}>
                <option value="">Choose recipient</option>
                {share.recipients.map(r => <option key={`${r.type}:${r.id}`} value={`${r.type}:${r.id}`}>{r.name}</option>)}
              </select>
              {share.notes.length
                ? <select aria-label="Note" value={share.note} onChange={e => setShare({ ...share, note: e.target.value })}>{share.notes.map(n => <option key={n} value={n}>{n || 'No note'}</option>)}</select>
                : <input maxLength={500} placeholder="Message (optional)" value={share.note} onChange={e => setShare({ ...share, note: e.target.value })} />}
              <span>The recipient will see exactly the preview shown here.</span>
              <button className="btn" disabled={busy || !share.to} onClick={send}>Confirm send</button>
              <button className="btn ghost" onClick={() => setShare(null)}>Cancel</button>
            </div>
          )}
          {report.snapshot.summary.map(([k, v]) => <div key={k}><b>{k}:</b> {v}</div>)}
          {!report.snapshot.rows.length ? <p>No records for this period.</p> : (
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead><tr>{report.snapshot.columns.map(c => <th key={c}>{c}</th>)}</tr></thead>
                <tbody>{report.snapshot.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} style={{ whiteSpace: 'pre-wrap', verticalAlign: 'top' }}>{v}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <div style={row}>
        {['received', 'sent', 'drafts'].map(b => <button key={b} className={box === b ? 'btn' : 'btn ghost'} onClick={() => { setItems([]); setBox(b); }}>{nice(b.toUpperCase())}</button>)}
      </div>
      {listLoading && <p role="status">Loading reports…</p>}
      {!listLoading && !items.length && <p>No reports here.</p>}
      {items.map(r => (
        <div key={r.id} style={row}>
          <span>#{r.id} · {nice(r.scope)} · {r.from} to {r.to} · {box === 'received' ? `from ${r.senderName}` : r.recipientName || 'not sent'} · {nice(r.state)} · {(r.sentAt || r.generatedAt).slice(0, 16).replace('T', ' ')}</span>
          {r.state !== 'REVOKED' && <button className="btn ghost" onClick={() => show(r.id)}>Open</button>}
          {box === 'sent' && r.state !== 'REVOKED' && <button className="btn ghost" onClick={async () => (await appConfirm('Revoke access to this report for the recipient?')) && act(r.id, 'revoke')}>Revoke</button>}
        </div>
      ))}
    </div>
  );
}
