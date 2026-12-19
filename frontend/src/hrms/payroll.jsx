import { appConfirm } from './dialog';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { payrollApi, thisMonth, monthName } from './api/payrollApi';
import { payslipPdf } from './payslipPdf';
import Earnings from './earnings';

// ---------- small helpers ----------

const inr = v => '₹' + Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const rs = v => 'Rs. ' + Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const days = v => (Number(v) ? `${Number(v)} day${Number(v) === 1 ? '' : 's'}` : '-');
const count = v => v == null ? '—' : v;
const earned = r => r.earnedSalary ?? r.net;
const dayLabel = d => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const lateLine = d => `${dayLabel(d.date)} · ${d.checkIn} (${d.minutesLate} min after 10:15)${d.halfDay ? ' · half day' : ''}`;
const isSuperAdmin = user => String(user?.role || '').toLowerCase() === 'superadmin';

const toCsv = (name, rows) => {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const text = [keys.join(','), ...rows.map(r => keys.map(k => JSON.stringify(r[k] ?? '')).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  a.download = `${name}.csv`;
  a.click();
};

async function addLogo(doc) {
  try {
    const blob = await (await fetch('/hrms/aurov-logo.png')).blob();
    const url = await new Promise(resolve => { const f = new FileReader(); f.onload = () => resolve(f.result); f.readAsDataURL(blob); });
    doc.addImage(url, 'PNG', 14, 8, 36, 24);
  } catch { /* logo is optional */ }
}

async function sheetPdf(rows, month, who) {
  const doc = new jsPDF({ orientation: 'landscape' });
  await addLogo(doc);
  doc.setFontSize(16);
  doc.text('AUROV HRMS - Salary Statement', 58, 18);
  doc.setFontSize(10);
  doc.text(`${monthName(month)} | ${rows.length} people | Generated ${new Date().toLocaleDateString('en-IN')} by ${who}`, 58, 25);
  const total = rows.reduce((s, r) => s + Number(earned(r)), 0);
  autoTable(doc, {
    startY: 38,
    head: [['ID', 'Name', 'Role', 'Monthly salary', 'Working days present', 'Paid off', 'Paid leave', 'Absent', 'Payable days', 'Deduction', 'Earned salary', 'Status']],
    body: rows.map(r => [r.employeeId, r.name, r.jobRole, rs(r.monthlySalary), r.presentDays, count(r.paidOffDays), count(r.paidLeaveDays), r.absentCount, count(r.payableDays), rs(r.deduction), rs(earned(r)), r.status]),
    foot: [['', '', '', '', '', '', '', '', '', 'Total earned', rs(total), '']],
    headStyles: { fillColor: [0, 59, 99] },
    footStyles: { fillColor: [57, 181, 74] },
    styles: { fontSize: 9 },
  });
  doc.save(`aurov-salary-${month}.pdf`);
}

const Badge = ({ s }) => <span className={'b ' + String(s).toLowerCase()}>{String(s).toLowerCase()}</span>;

const LateNote = ({ r }) => (r.exempt
  ? <small className="muted">No late rule</small>
  : <>{r.lateCount}{r.halfDayCount > 0 && <small className="sub">+ {r.halfDayCount} half day(s)</small>}{r.lateCount > 0 && r.latesLeftBeforeCut < 3 && <small className="sub">{r.latesLeftBeforeCut} more = next cut</small>}</>);

// ---------- every role: my payslips ----------

export function MyPayslips() {
  const [rows, setRows] = useState(null);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true, request = 0;
    const load = async () => {
      const id = ++request;
      try {
        const data = await payrollApi.mine();
        if (active && id === request) { setRows(data); setError(''); }
      } catch (e) {
        if (active && id === request) setError(e.message);
      }
    };
    load();
    const timer = setInterval(load, 30000);
    window.addEventListener('focus', load);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', load); };
  }, []);

  if (error) return <p className="emp-err" role="alert">{error}</p>;
  if (!rows) return <p className="muted">Loading…</p>;
  if (!rows.length) return <p className="muted">No payslips yet.</p>;

  const cur = rows[0];
  return (
    <>
      {Number(cur.monthlySalary) > 0 && <Earnings r={cur} />}
      <div className="emp-card">
        <h3>{monthName(cur.month)} {cur.status === 'Paid' ? '' : '(month to date)'}</h3>
        {Number(cur.monthlySalary) <= 0 && <p className="emp-err">Your monthly salary has not been set yet. Please contact HR.</p>}
        <dl className="emp-dl">
          <div><dt>Monthly salary</dt><dd>{inr(cur.monthlySalary)}</dd></div>
          <div><dt>Working days checked in</dt><dd>{cur.presentDays}</dd></div>
          <div><dt>Paid holidays / weekly offs</dt><dd>{count(cur.paidOffDays)}</dd></div>
          <div><dt>Approved paid leave</dt><dd>{count(cur.paidLeaveDays)}</dd></div>
          <div><dt>Payable days</dt><dd>{count(cur.payableDays)}</dd></div>
          <div><dt>Late days</dt><dd>{cur.exempt ? 'Not applicable' : cur.lateCount}</dd></div>
          <div><dt>Absent days</dt><dd>{cur.absentCount || 0}</dd></div>
          <div><dt>Salary deduction</dt><dd>{`${inr(cur.deduction)} (${days(cur.deductionDays)})`}</dd></div>
          <div><dt>Earned salary</dt><dd><b>{inr(earned(cur))}</b></dd></div>
          <div><dt>Status</dt><dd><Badge s={cur.status} /></dd></div>
        </dl>
        {cur.awaitingCheckIn && <p className="muted">Today's working day will earn salary after a valid check-in or approved paid leave.</p>}
        {!cur.exempt && cur.status !== 'Paid' && (
          <p className="muted" style={{ marginTop: 12 }}>
            Check in by 10:15 to stay on time. After 11:15, half a day is cut. {cur.latesLeftBeforeCut === 3 ? 'Every 3 late days cut half a day of salary.' : `${cur.latesLeftBeforeCut} more late day${cur.latesLeftBeforeCut === 1 ? '' : 's'} and half a day of salary will be cut.`}
            {' '}The final amount is fixed when payroll is paid.
          </p>
        )}
        {cur.lateDays.length > 0 && <ul style={{ margin: '12px 0 0', paddingLeft: 18 }}>{cur.lateDays.map(d => <li key={d.date}>{lateLine(d)}</li>)}</ul>}
      </div>

      <div className="emp-card">
        <h3>Payslips</h3>
        <div className="tw">
          <table>
            <thead><tr>{['Month', 'Monthly salary', 'Payable days', 'Late days', 'Deduction', 'Earned salary', 'Status', ''].map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.month}>
                  <td>{monthName(r.month)}</td>
                  <td>{inr(r.monthlySalary)}</td>
                  <td>{count(r.payableDays)}</td>
                  <td>{r.exempt ? '-' : r.lateCount}</td>
                  <td>{inr(r.deduction)}</td>
                  <td><b>{inr(earned(r))}</b></td>
                  <td><Badge s={r.status} /></td>
                  <td className="act">
                    {r.lateDays.length > 0 && <button className="link" onClick={() => setOpen(open === r.month ? null : r.month)}>Late days</button>}
                    {r.month < thisMonth()
                      ? <button className="link" onClick={() => payslipPdf(r)}><Download size={13} /> PDF</button>
                      : <small className="muted"> Payslip after month ends</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {open && <ul style={{ paddingLeft: 18 }}>{rows.find(r => r.month === open).lateDays.map(d => <li key={d.date}>{lateLine(d)}</li>)}</ul>}
      </div>
    </>
  );
}

// ---------- Admin / Super Admin: the payroll sheet ----------

function Sheet({ user }) {
  const sa = isSuperAdmin(user);
  const [month, setMonth] = useState(thisMonth);
  const [rows, setRows] = useState(null);
  const [open, setOpen] = useState(null);
  const [edit, setEdit] = useState(null); // { actorId, value }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const request = useRef(0);
  const activeMonth = useRef(month);
  activeMonth.current = month;
  const load = useCallback(async () => {
    if (activeMonth.current !== month) return;
    const id = ++request.current;
    try {
      const data = await payrollApi.sheet(month);
      if (id === request.current && activeMonth.current === month) { setRows(data); setError(''); }
    } catch (e) {
      if (id === request.current && activeMonth.current === month) { setRows([]); setError(e.message); }
    }
  }, [month]);
  useEffect(() => {
    setRows(null); setOpen(null); setEdit(null); setError(''); setMessage(''); load();
    const timer = setInterval(load, 30000);
    window.addEventListener('focus', load);
    return () => { request.current++; clearInterval(timer); window.removeEventListener('focus', load); };
  }, [load]);

  const run = async work => {
    setError(''); setMessage(''); setBusy(true);
    try { await work(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const saveSalary = () => run(async () => {
    await payrollApi.saveSalary(edit.actorId, Number(edit.value));
    setEdit(null);
    setMessage('Salary saved. It applies to every month that is not paid yet; paid months keep their old figure.');
    await load();
  });

  const payAll = () => run(async () => {
    if (month >= thisMonth()) return;
    if (!(await appConfirm(`Mark payroll for ${monthName(month)} as paid? Paid months are locked and later salary edits will not change them.`))) return;
    const res = await payrollApi.pay(month, null);
    setMessage(`${res.paid} payslip${res.paid === 1 ? '' : 's'} marked paid.${res.skippedNoSalary ? ` ${res.skippedNoSalary} skipped because no salary is set.` : ''}`);
    await load();
  });

  if (!rows) return <p className="muted">Loading…</p>;

  const pending = rows.filter(r => r.status !== 'Paid').length;
  const total = rows.reduce((s, r) => s + Number(earned(r)), 0);
  const cut = rows.reduce((s, r) => s + Number(r.deduction), 0);
  const canEdit = r => r.actorId > 0 || sa;

  return (
    <>
      <div className="notice">
        Earned salary = monthly salary ÷ calendar days in the month × payable days. Working days require a valid check-in; published holidays, weekly offs and approved paid leave within the allowance are paid. Future days and days before joining are excluded. Existing late / half-day rules still apply (Super Admin is exempt from late deductions).
      </div>
      {error && <p className="emp-err" role="alert">{error}</p>}
      {message && <p className="lg-ok" role="status">{message}</p>}

      <div className="g5 g3s">
        {[['Total earned salary', inr(total)], ['People', rows.length], ['Deductions', inr(cut)], ['Pending', pending], ['Paid', rows.length - pending]].map(([k, v]) => (
          <div className="card stat" key={k} style={{ '--c': '#0875C1' }}><div><small>{k}</small><h1>{v}</h1></div></div>
        ))}
      </div>

      <div className="bar">
        <input type="month" value={month} max={thisMonth()} disabled={busy} onChange={e => e.target.value && setMonth(e.target.value)} />
        <b className="grow">{monthName(month)} salary sheet{month === thisMonth() ? ' (month to date)' : ''}</b>
        <button className="btn ghost" onClick={load} disabled={busy}>Refresh</button>
        <button className="btn ghost" onClick={() => toCsv(`payroll-${month}`, rows.map(r => ({ id: r.employeeId, name: r.name, role: r.jobRole, monthlySalary: r.monthlySalary, workingDaysPresent: r.presentDays, paidOffDays: r.paidOffDays, paidLeaveDays: r.paidLeaveDays, absentDays: r.absentCount, payableDays: r.payableDays, grossAccrued: r.grossAccrued, lateDays: r.exempt ? '' : r.lateCount, cutDays: r.deductionDays, deduction: r.deduction, earnedSalary: earned(r), status: r.status })))}>Export CSV</button>
        <button className="btn ghost" onClick={() => sheetPdf(rows, month, user.name)}><Download size={14} /> Download PDF</button>
        <button className="btn" disabled={!pending || busy || month >= thisMonth()} title={month >= thisMonth() ? 'Available after the month ends' : undefined} onClick={payAll}>Mark all paid{pending ? ` (${pending})` : ''}</button>
      </div>

      <div className="tw">
        <table>
          <thead><tr>{['Employee', 'Monthly salary', 'Working days present', 'Paid off', 'Paid leave', 'Absent', 'Late days', 'Payable days', 'Deduction', 'Earned salary', 'Status', ''].map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(r => (
              <Fragment key={r.actorId}>
                <tr>
                  <td><b>{r.name}</b><small className="sub">{r.employeeId === '-' ? '' : `${r.employeeId} · `}{r.jobRole}</small></td>
                  <td>
                    {edit?.actorId === r.actorId
                      ? <span style={{ display: 'inline-flex', gap: 6 }}>
                          <input type="number" min="1" step="0.01" style={{ width: 120 }} value={edit.value} onChange={e => setEdit({ ...edit, value: e.target.value })} />
                          <button className="link" disabled={busy} onClick={saveSalary}>Save</button>
                          <button className="link" onClick={() => setEdit(null)}>Cancel</button>
                        </span>
                      : Number(r.monthlySalary) > 0 ? inr(r.monthlySalary) : <span className="b rejected">not set</span>}
                  </td>
                  <td>{r.presentDays}{r.awaitingCheckIn && <small className="sub">Awaiting today's check-in</small>}</td>
                  <td>{count(r.paidOffDays)}</td>
                  <td>{count(r.paidLeaveDays)}</td>
                  <td>{r.absentCount}</td>
                  <td><LateNote r={r} /></td>
                  <td>{count(r.payableDays)}</td>
                  <td>{Number(r.deduction) > 0 ? `${inr(r.deduction)} (${days(r.deductionDays)})` : '-'}</td>
                  <td><b>{inr(earned(r))}</b></td>
                  <td><Badge s={r.status} /></td>
                  <td className="act">
                    {r.lateDays.length > 0 && <button className="link" onClick={() => setOpen(open === r.actorId ? null : r.actorId)}>Late days</button>}
                    {canEdit(r) && r.status !== 'Paid' && edit?.actorId !== r.actorId && (
                      <button className="link" onClick={() => setEdit({ actorId: r.actorId, value: Number(r.monthlySalary) || '' })}>Edit salary</button>
                    )}
                    {r.month < thisMonth() && <button className="link" onClick={() => payslipPdf(r)}>Payslip</button>}
                  </td>
                </tr>
                {open === r.actorId && (
                  <tr><td colSpan={12}><ul style={{ margin: 0, paddingLeft: 18 }}>{r.lateDays.map(d => <li key={d.date}>{lateLine(d)}</li>)}</ul></td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {month === thisMonth() && <p className="muted">Live earnings are refreshed every 30 seconds. Payroll can be marked paid after the month ends.</p>}
      {!rows.length && <p className="muted">No one to show for this month.</p>}
      {!sa && <p className="muted">You can see Employees, Team Leaders, Department Heads and your own payslip. Admin salaries are managed by the Super Admin.</p>}
    </>
  );
}

export default function PayrollPage({ user }) {
  const [tab, setTab] = useState('mine');
  return (
    <>
      <div className="bar" style={{ gap: 10, marginBottom: 16 }}>
        <button type="button" className={'btn ' + (tab === 'all' ? '' : 'ghost')} onClick={() => setTab('all')}>All payrolls</button>
        <button type="button" className={'btn ' + (tab === 'mine' ? '' : 'ghost')} onClick={() => setTab('mine')}>My payslip</button>
      </div>
      {tab === 'all' ? <Sheet user={user} /> : <MyPayslips />}
    </>
  );
}
