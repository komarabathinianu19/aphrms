import { useEffect, useState } from 'react';
import { leaveApi } from './api/leaveApi';
import { hm, when } from './approvals';

const inr = v => '₹' + Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const day = d => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const month = m => new Date(`${m}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const Badge = ({ s }) => <span className={'b ' + s.toLowerCase()}>{s.toLowerCase()}</span>;

// who has the request now, or who decided it
function Handler({ x }) {
  if (x.status !== 'Pending') {
    return <span><b>{x.actionBy}</b><small className="sub">{x.actionRole} · {when(x.actionAt)}</small></span>;
  }
  if (x.level === 'head') {
    return <span><b>With Department Head</b><small className="sub">Goes to Admin at {hm(x.escalateAt)}</small></span>;
  }
  if (x.level === 'superadmin') return <b>With Super Admin</b>;
  return <span><b>With Admin</b>{x.escalatedAt && <small className="sub">Head did not respond in time</small>}</span>;
}

const Dates = ({ x }) => (
  <>
    {x.dates.map(day).join(', ')}
    <small className="sub">
      {plural(x.days, 'day')}
      {x.emergency && ' · emergency'}
      {x.status !== 'Rejected' && x.unpaidDays > 0 && ` · ${x.unpaidDays} unpaid`}
    </small>
  </>
);

// refresh every 10 seconds so approvals and escalations show without reloading
function usePolled(load) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const refresh = () => load().then(d => { setData(d); setError(''); }).catch(e => setError(e.message));
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 10000);
    return () => clearInterval(timer);
  }, []);
  return [data, error, refresh];
}

// ---------- apply for leave and see my balance ----------

export function MyLeaves() {
  const [data, loadError, refresh] = usePolled(leaveApi.mine);
  const [picker, setPicker] = useState('');
  const [dates, setDates] = useState([]);
  const [reason, setReason] = useState('');
  const [emergency, setEmergency] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);

  // show the balance of the chosen months before the request is sent
  useEffect(() => {
    setPreview(null);
    setEmergency(false);
    if (!dates.length) return undefined;
    let stale = false;
    leaveApi.preview(dates)
      .then(p => { if (!stale) { setPreview(p); setError(''); } })
      .catch(e => { if (!stale) setError(e.message); });
    return () => { stale = true; };
  }, [dates]);

  const add = value => {
    setPicker(value);
    setDone('');
    if (value && value >= today() && !dates.includes(value)) {
      setDates([...dates, value].sort());
      setPicker('');
    }
  };

  const submit = async event => {
    event.preventDefault();
    setError('');
    setDone('');
    setBusy(true);
    try {
      const saved = await leaveApi.apply({ dates, reason, emergency });
      setDates([]);
      setReason('');
      setDone(saved.level === 'head'
        ? 'Request sent to your Department Head.'
        : `Request sent to the ${saved.level === 'admin' ? 'Admin' : 'Super Admin'}.`);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!data) return loadError ? <p className="emp-err" role="alert">{loadError}</p> : <p className="muted">Loading…</p>;

  const needsEmergency = preview && preview.unpaid > 0;

  return (
    <>
      {!data.gender && (
        <div className="notice">Your gender is not recorded yet, so 1 leave a month is counted. Please ask HR to update it.</div>
      )}

      <div className="g5 g3s">
        {data.months.map(m => (
          <div className="card stat" key={m.month} style={{ '--c': m.remaining ? '#39B54A' : '#b42318' }}>
            <div>
              <small>Remaining in {month(m.month)}</small>
              <h1>{m.remaining} of {m.quota}</h1>
              <small>{m.approved} approved · {m.pending} waiting</small>
            </div>
          </div>
        ))}
      </div>

      <form className="emp-card emp-form" onSubmit={submit}>
        <h3>Apply for leave</h3>
        <label>
          Leave date (pick one or more)
          <input type="date" min={today()} value={picker} onChange={e => add(e.target.value)} />
        </label>
        {dates.length > 0 && (
          <div className="bar" style={{ marginBottom: 0 }}>
            {dates.map(d => (
              <button type="button" key={d} className="btn ghost" aria-label={`Remove ${day(d)}`}
                onClick={() => { setDates(dates.filter(x => x !== d)); setError(''); }}>
                {day(d)} ×
              </button>
            ))}
          </div>
        )}
        {preview && preview.months.map(m => (
          <small className="muted" key={m.month}>
            {month(m.month)}: {m.remaining} remaining, you are asking for {m.requested}.
          </small>
        ))}
        {needsEmergency && (
          <>
            <div className="notice" style={{ margin: 0 }}>
              Your leaves are not enough. {plural(preview.unpaid, 'day')} will be unpaid, about <b>{inr(preview.salaryCut)}</b> cut from salary.
            </div>
            <label className="emp-check">
              <input type="checkbox" checked={emergency} onChange={e => setEmergency(e.target.checked)} />
              This is an emergency leave and I accept the salary cut
            </label>
          </>
        )}
        <label>
          Reason
          <textarea required minLength={3} maxLength={500} rows={3} value={reason}
            onChange={e => setReason(e.target.value)}
            style={{ border: '1px solid #c5d3df', borderRadius: 10, padding: 12, font: 'inherit' }} />
        </label>
        {error && <p className="emp-err" role="alert">{error}</p>}
        {done && <p className="lg-ok" role="status">{done}</p>}
        <button className="btn" disabled={busy || !preview || (needsEmergency && !emergency)}>
          {busy ? 'Sending…' : needsEmergency ? 'Apply emergency leave' : 'Apply leave'}
        </button>
      </form>

      <div className="emp-card">
        <h3>My leave requests</h3>
        {data.requests.length === 0 ? <p className="muted">No leave requests yet.</p> : (
          <div className="tw">
            <table>
              <thead><tr>{['Dates', 'Reason', 'Status', 'Handled by'].map(h => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {data.requests.map(x => (
                  <tr key={x.id}>
                    <td><Dates x={x} /></td>
                    <td>{x.reason}</td>
                    <td><Badge s={x.status} /></td>
                    <td><Handler x={x} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

// ---------- Department Head / Admin / Super Admin: requests from others ----------

export function LeaveApprovals({ initialTab = 'To approve' }) {
  const [rows, loadError, refresh] = usePolled(leaveApi.list);
  const [tab, setTab] = useState(initialTab);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!rows) return loadError ? <p className="emp-err" role="alert">{loadError}</p> : <p className="muted">Loading…</p>;

  // approved leaves with at least one day today or later
  const upcoming = x => x.status === 'Approved' && x.dates.some(d => d >= today());
  const nextDay = x => x.dates.filter(d => d >= today()).sort()[0];
  const TABS = {
    Upcoming: upcoming,
    'To approve': x => x.canDecide,
    Pending: x => x.status === 'Pending',
    Approved: x => x.status === 'Approved',
    Rejected: x => x.status === 'Rejected',
    All: () => true,
  };
  const shown = rows.filter(TABS[tab]);
  if (tab === 'Upcoming') shown.sort((a, b) => nextDay(a).localeCompare(nextDay(b))); // soonest first

  const act = async (x, status) => {
    setBusy(true);
    setError('');
    try {
      await leaveApi.decide(x.id, status);
    } catch (e) {
      setError(e.message);
    } finally {
      await refresh();
      setBusy(false);
    }
  };

  return (
    <>
      <div className="bar">
        {Object.keys(TABS).map(k => (
          <button key={k} className={'btn ' + (tab === k ? '' : 'ghost')} onClick={() => setTab(k)}>
            {k} <small>({rows.filter(TABS[k]).length})</small>
          </button>
        ))}
      </div>
      {error && <p className="emp-err" role="alert">{error}</p>}
      <div className="tw">
        <table>
          <thead><tr>{['Employee', 'Dates', 'Reason', 'Status', 'Handled by', ''].map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {shown.map(x => (
              <tr key={x.id}>
                <td><b>{x.name}</b><small className="sub">{x.jobRole}</small></td>
                <td><Dates x={x} /></td>
                <td>{x.reason}</td>
                <td><Badge s={x.status} /></td>
                <td><Handler x={x} /></td>
                <td className="act">
                  {x.canDecide && (
                    <>
                      <button className="link" disabled={busy} onClick={() => act(x, 'Approved')}>Approve</button>
                      <button className="link red" disabled={busy} onClick={() => act(x, 'Rejected')}>Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && <p className="muted">No requests here.</p>}
    </>
  );
}

// ---------- Team Leader: who in the department is on approved leave ----------

function TeamOnLeave() {
  const [rows, loadError] = usePolled(leaveApi.list);

  if (!rows) return loadError ? <p className="emp-err" role="alert">{loadError}</p> : <p className="muted">Loading…</p>;

  return (
    <div className="emp-card">
      <h3>Team on leave</h3>
      {rows.length === 0 ? <p className="muted">No one in your department has approved leave coming up.</p> : (
        <div className="tw">
          <table>
            <thead><tr>{['Employee', 'Dates', 'Approved by'].map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map(x => (
                <tr key={x.id}>
                  <td><b>{x.name}</b><small className="sub">{x.jobRole}</small></td>
                  <td><Dates x={x} /></td>
                  <td><Handler x={x} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function TeamLeaderLeaves() {
  const [tab, setTab] = useState('team');
  return (
    <>
      <div className="bar">
        <button className={'btn ' + (tab === 'team' ? '' : 'ghost')} onClick={() => setTab('team')}>Team on leave</button>
        <button className={'btn ' + (tab === 'mine' ? '' : 'ghost')} onClick={() => setTab('mine')}>My leaves</button>
      </div>
      {tab === 'team' ? <TeamOnLeave /> : <MyLeaves />}
    </>
  );
}

// Department Heads and Admins both approve others and take leave themselves
export function LeaveTabs({ initialTab }) {
  const [tab, setTab] = useState('team');
  return (
    <>
      <div className="bar">
        <button className={'btn ' + (tab === 'team' ? '' : 'ghost')} onClick={() => setTab('team')}>Leave approvals</button>
        <button className={'btn ' + (tab === 'mine' ? '' : 'ghost')} onClick={() => setTab('mine')}>My leaves</button>
      </div>
      {tab === 'team' ? <LeaveApprovals initialTab={initialTab} /> : <MyLeaves />}
    </>
  );
}