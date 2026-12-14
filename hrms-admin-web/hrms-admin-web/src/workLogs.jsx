import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8085/api').replace(/\/+$/, '');
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const daysAgo = n => new Date(Date.parse(today()) - n * 864e5).toISOString().slice(0, 10);
const SHEET = /^https:\/\/docs\.google\.com\/spreadsheets\/d\//;
const FIELDS = [['description', 'Description'], ['completedWork', 'Completed work'], ['pendingWork', 'Pending work'], ['blockers', 'Blockers'], ['nextSteps', 'Next steps']];
const blank = () => ({ workDate: today(), title: '', description: '', completedWork: '', pendingWork: '', blockers: '', nextSteps: '', status: 'IN_PROGRESS', taskId: '' });
const kb = n => `${Math.ceil(n / 1024)} KB`;

async function call(path, options = {}, blob) {
  const res = await fetch(BASE + path, { ...options, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Request failed (${res.status})`);
  return blob ? res.blob() : res.json();
}

export default function WorkLogs({ user }) {
  const manager = ['department head', 'team leader'].includes(String(user?.jobRole || '').toLowerCase());
  const linked = new URLSearchParams(useLocation().search).get('id');
  const [tab, setTab] = useState(linked && manager ? 'team' : 'mine');
  const [range, setRange] = useState({ from: daysAgo(30), to: today() });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [data, setData] = useState({ logs: [] });
  const [form, setForm] = useState(blank);
  const [files, setFiles] = useState([]);
  const [links, setLinks] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [myTasks, setMyTasks] = useState([]);
  const key = useRef(crypto.randomUUID?.() || String(Date.now() + Math.random()));

  const load = useCallback(() => {
    setError('');
    call(`/work-logs/${tab}?from=${range.from}&to=${range.to}`)
      .then(r => setData(tab === 'mine' ? { logs: r } : r))
      .catch(e => { setData({ logs: [] }); setError(e.message); });
  }, [tab, range]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    call('/tasks/mine').then(r => setMyTasks(Array.isArray(r) ? r.filter(t => t.status !== 'COMPLETED') : [])).catch(() => setMyTasks([]));
  }, []);

  const submit = async () => {
    setError(''); setNotice('');
    if (!form.title.trim() || !form.description.trim()) return setError('Title and description are required.');
    if (links.some(l => !l.title.trim() || !SHEET.test(l.url.trim()))) return setError('Each link needs a title and a https://docs.google.com/spreadsheets/d/ address.');
    if (files.length > 5 || files.some(f => f.size > 10485760)) return setError('Attach up to 5 files of 10 MB each.');
    const body = new FormData();
    body.append('log', new Blob([JSON.stringify({ ...form, taskId: form.taskId || null, links, requestKey: key.current })], { type: 'application/json' }));
    files.forEach(f => body.append('files', f));
    setBusy(true);
    try {
      await call('/work-logs', { method: 'POST', body });
      key.current = crypto.randomUUID?.() || String(Date.now() + Math.random());
      setForm(blank()); setFiles([]); setLinks([]); setNotice('Work update submitted.'); load();
    } catch (e) { setError(e.message); }
    setBusy(false);
  };

  const download = async (log, f) => {
    try {
      const url = URL.createObjectURL(await call(`/work-logs/${log.id}/files/${f.id}`, {}, true));
      Object.assign(document.createElement('a'), { href: url, download: f.fileName }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setError(e.message); }
  };

  const set = k => e => setForm({ ...form, [k]: e.target.value });
  const setLink = (i, k, v) => setLinks(links.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  const shown = data.logs.filter(l => (!status || l.status === status)
    && `${l.ownerName} ${l.title} ${l.description}`.toLowerCase().includes(search.toLowerCase()));
  const stack = { display: 'grid', gap: 8, marginBottom: 16, minWidth: 0 };
  const row = { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' };

  return (
    <div style={stack}>
      {manager && (
        <div style={row}>
          {[['mine', 'My work updates'], ['team', 'Department updates']].map(([k, label]) => (
            <button key={k} className={tab === k ? 'btn' : 'btn ghost'} onClick={() => { setData({ logs: [] }); setTab(k); }}>{label}</button>
          ))}
        </div>
      )}
      {error && <p role="alert" style={{ color: '#c0392b' }}>{error}</p>}
      {notice && <p className="ok" role="status">{notice}</p>}

      {tab === 'mine' && (
        <div style={stack}>
          <strong>New work update</strong>
          <label>Work date <input type="date" max={today()} value={form.workDate} onChange={set('workDate')} /></label>
          <input placeholder="Title" maxLength={200} value={form.title} onChange={set('title')} />
          {FIELDS.map(([k, label]) => <textarea key={k} rows={2} maxLength={5000} placeholder={label} value={form[k]} onChange={set(k)} />)}
          <div style={row}>
            <select value={form.status} onChange={set('status')}>
              <option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option><option value="BLOCKED">Blocked</option>
            </select>
            <select aria-label="Related task" value={form.taskId} onChange={set('taskId')}>
              <option value="">No related task</option>
              {myTasks.map(t => <option key={t.id} value={t.id}>#{t.id} {t.title}</option>)}
            </select>
          </div>
          <label>Evidence (PDF, Excel, images)
            <input type="file" multiple accept=".pdf,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
              onChange={e => { setFiles([...files, ...e.target.files]); e.target.value = ''; }} />
          </label>
          {files.map((f, i) => (
            <div key={i} style={row}>
              <span>{f.name} ({kb(f.size)})</span>
              {f.type.startsWith('image/') && <img alt="" height="40" src={URL.createObjectURL(f)} onLoad={e => URL.revokeObjectURL(e.target.src)} />}
              <button className="btn ghost" onClick={() => setFiles(files.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
          {links.map((l, i) => (
            <div key={i} style={row}>
              <input placeholder="Link title" value={l.title} onChange={e => setLink(i, 'title', e.target.value)} />
              <input placeholder="Google Sheets URL" value={l.url} onChange={e => setLink(i, 'url', e.target.value)} />
              <button className="btn ghost" onClick={() => setLinks(links.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
          {links.length > 0 && <small>Give your managers access to each sheet yourself in Google Sheets.</small>}
          <div style={row}>
            <button className="btn ghost" disabled={links.length >= 10} onClick={() => setLinks([...links, { title: '', url: '' }])}>Add Google Sheet</button>
            <button className="btn" disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit update'}</button>
          </div>
        </div>
      )}

      <div style={row}>
        <input type="date" aria-label="From" value={range.from} onChange={e => e.target.value && setRange({ ...range, from: e.target.value })} />
        <input type="date" aria-label="To" value={range.to} onChange={e => e.target.value && setRange({ ...range, to: e.target.value })} />
        <select value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All statuses</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option><option value="BLOCKED">Blocked</option>
        </select>
        <input placeholder={tab === 'team' ? 'Search employee or text' : 'Search'} value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      {tab === 'team' && data.notSubmitted && (
        <p>On {range.to}: {data.submitted} submitted, {data.notSubmitted.length} not submitted{data.notSubmitted.length ? ` (${data.notSubmitted.join(', ')})` : ''}{data.notRequired ? `, ${data.notRequired} not required (non-working day)` : ''}.</p>
      )}
      {!shown.length && !error && <p>No work updates found.</p>}
      {shown.map(l => (
        <details key={l.id} open={String(l.id) === linked}>
          <summary>{l.workDate} · {tab === 'team' ? `${l.ownerName} · ` : ''}{l.title} · {l.status.replace('_', ' ')}</summary>
          {FIELDS.map(([k, label]) => l[k] && <p key={k} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}><b>{label}:</b> {l[k]}</p>)}
          {l.taskId && <p><b>Task:</b> #{l.taskId}</p>}
          {l.links.map((s, i) => <p key={i}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></p>)}
          {l.files.map(f => <button key={f.id} className="btn ghost" onClick={() => download(l, f)}>{f.fileName} ({kb(f.fileSize)})</button>)}
        </details>
      ))}
    </div>
  );
}
