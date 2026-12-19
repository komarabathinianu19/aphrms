import { useEffect, useState } from 'react';
import { attendanceApi, time } from './api/attendanceApi';
import { when } from './approvals';

const LEVEL = { head: 'Department Head', admin: 'Admin', superadmin: 'Super Admin' };

/** Shown instead of the Check in button while the last day has no check-out. */
export function CheckoutBox({ kind, item: missed, onSent }) {
  const early = kind === 'early';
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const request = missed.request;

  const send = async () => {
    setBusy(true);
    setError('');
    try {
      await attendanceApi.explain(kind, reason);
      setReason('');
      await onSent();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="emp-form" style={{ marginTop: 18 }}>
      <h3>{early ? 'Leaving early? Ask for permission' : `You did not check out on ${missed.date}`}</h3>
      {request?.status === 'Pending' ? (
        <p role="status">
          You sent this request at <b>{time(request.createdAt)}</b>. It is with the {LEVEL[request.level]}. {early ? 'Check out' : 'Check in'} opens after approval.
          {!early && <> Your check-in will be recorded at <b>{time(request.createdAt)}</b>, the time you sent the request.</>}
        </p>
      ) : (
        <>
          {request?.status === 'Rejected' && <p className="emp-err">{request.actionBy} rejected your request. Send a new one.</p>}
          <label>
            {early ? 'Reason for early check-out' : 'Explanation'}
            <textarea rows={3} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} />
          </label>
          {error && <p className="emp-err" role="alert">{error}</p>}
          <button className="btn" disabled={busy || reason.trim().length < 5} onClick={send}>Send for approval</button>
        </>
      )}
    </div>
  );
}

/** For Department Head, Admin and Super Admin. */
export function CheckoutApprovals({ kind, hideWhenEmpty }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  const load = () => attendanceApi.checkoutRequests(kind)
    .then(r => { setRows(r); setError(''); })
    .catch(e => setError(e.message));

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, []);

  const decide = async (id, status) => {
    try {
      await attendanceApi.decideCheckout(kind, id, status);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  if (hideWhenEmpty && !rows?.length) return null;

  return (
    <div className="emp-card">
      <h3>{kind === 'early' ? 'Early' : 'Missed'} check-out requests</h3>
      <p className="muted">
        Department Head, then Admin, then Super Admin. 30 minutes each.
        {kind === 'missed' && ' After approval, the next check-in is recorded at the time the request was sent.'}
      </p>
      {error && <p className="emp-err" role="alert">{error}</p>}
      <div className="tw">
        <table>
          <thead><tr><th>Name</th><th>Date</th><th>Sent at</th><th>Reason</th><th>Status</th><th>Handled by</th><th></th></tr></thead>
          <tbody>
            {rows?.map(r => (
              <tr key={r.id}>
                <td>{r.name}<br /><small>{r.jobRole}</small></td>
                <td>{r.date}</td>
                <td>{when(r.createdAt)}</td>
                <td>{r.reason}</td>
                <td>{r.status === 'Pending' ? `With ${LEVEL[r.level]}` : r.status}</td>
                <td>{r.actionBy || '-'}</td>
                <td>
                  {r.canDecide && (
                    <>
                      <button className="link" onClick={() => decide(r.id, 'Approved')}>Approve</button>
                      <button className="link red" onClick={() => decide(r.id, 'Rejected')}>Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows && !rows.length && <p className="muted">No requests.</p>}
    </div>
  );
}
