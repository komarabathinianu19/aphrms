import { Users, CheckSquare, CalendarCheck, Leaf, Layers, Network, Coins, Settings as Cog, ShieldCheck, CalendarRange } from 'lucide-react';
import { useState } from 'react';
import { api, today } from './api';
import { leaveApi } from './api/leaveApi';
import { useLoad, FormModal, Wait } from './pages';
const PAL = ['#39B54A', '#0875C1', '#14a3a3', '#8fd19a', '#003B63'];
const ini = n => String(n || '?').split(' ').map(w => w[0]).join('').slice(0, 2);
const n = (a, f) => a.filter(f).length;

const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);
const HEADS = {
  '/employees': [Users, 'Employees', 'Everyone across Aurov, by role and department', api.employees, e => [['Total', n(e, x => x.regStatus === 'APPROVED')], ['Dept Heads', n(e, x => x.role === 'Department Head')], ['Team Leaders', n(e, x => x.role === 'Team Leader')], ['Sign-ups waiting', n(e, x => x.regStatus === 'PENDING')]]],
  '/attendance': [CalendarCheck, 'Attendance', 'Daily check-ins, late arrivals and checkout requests', api.attendance,
    rows => [['Checked in today', rows.length], ['Late today', n(rows, x => x.late)]]],
  '/leaves': [Leaf, 'Leaves', 'Leave requests and upcoming approved leaves', leaveApi.list, l => [['Upcoming', n(l, x => x.status === 'Approved' && x.dates.some(d => d >= today()))], ['Pending', n(l, x => x.status === 'Pending')], ['Approved', n(l, x => x.status === 'Approved')], ['Rejected', n(l, x => x.status === 'Rejected')]]],
  '/updates': [Layers, 'Work updates', 'Employee submissions today', api.updates,
    rows => [['Submitted', sum(rows, 'submitted')], ['Pending', sum(rows, 'notSubmitted')], ['Not required', sum(rows, 'notRequired')]]],
  
  '/tasks': [CheckSquare, 'Tasks', 'Tasks across the company', api.tasks, tasks =>
    [['Pending', n(tasks, t => t.status === 'PENDING')], ['In progress', n(tasks, t => t.status === 'IN_PROGRESS')], ['Completed', n(tasks, t => t.status === 'COMPLETED')]]],
  '/calendar': [CalendarRange, 'Calendar', 'Company holidays and events, shared with every employee', api.calendar, c => [['Holidays', n(c, x => x.type === 'Holiday')], ['Events', n(c, x => x.type === 'Event')]]],
  '/departments': [Network, 'Departments', 'Heads, headcount and attendance at a glance', api.departments, d => [['Departments', d.length]]],
  '/payrolls': [Coins, 'Payrolls', 'Fixed salaries, late-coming deductions and payslips for every role'],
  '/settings': [Cog, 'Settings', 'Office coordinates and allowed check-in radius'],
  '/admins': [ShieldCheck, 'Admins', 'Accounts that manage the HR console', api.admins, a => [['Admins', n(a, x => x.role === 'admin')], ['Active', n(a, x => x.role === 'admin' && x.active)]]],
};
function Head({ icon: I, title, sub, src, calc }) {
  const [d, , error] = useLoad(src || (async () => 0));
  return <div className="phead"><span className="ic big"><I size={24} /></span><div className="pt"><h2>{title}</h2><p>{sub}</p></div><div className="chips">{error && <small role="status">Counts unavailable</small>}{d && calc ? calc(d).map(([k, v]) => <span key={k}><b>{v}</b>{k}</span>) : null}</div></div>;
}
export const Banner = ({ path }) => { const h = HEADS[path]; return h ? <Head key={path} icon={h[0]} title={h[1]} sub={h[2]} src={h[3]} calc={h[4]} /> : null; };



export function Departments() {
  const [d, load] = useLoad(api.departments), [e, reload, employeeError] = useLoad(api.employees), [a, , error] = useLoad(api.attendance), [m, setM] = useState(null);
  if (employeeError) return <p role="alert">{employeeError} <button onClick={reload}>Retry</button></p>;
  if (!d || !e || (!a && !error)) return <Wait />;
  const checkedIn = new Set((a || []).map(row => row.employeeId).filter(id => id && id !== '-'));
  const heads = e.filter(x => x.role === 'Department Head');
  return <><div className="bar"><button className="btn" onClick={() => setM({ hodId: '' })}>Add department</button><small className="muted">Department names and head assignments are saved in this browser.</small></div>
    <div className="cards3">{d.map((x, i) => { const mem = e.filter(u => u.deptId === x.id && u.active && u.regStatus === 'APPROVED'), h = e.find(u => u.id === +x.hodId), p = n(mem, u => checkedIn.has(u.employeeId)), v = mem.length ? Math.round(p / mem.length * 100) : 0;
      return <div className="card dcard" key={x.id} style={{ '--c': PAL[i % 5] }}><h3>{x.name}</h3><div className="kr"><span className="av">{ini(h?.name)}</span><div><b>{h?.name || 'No head assigned'}</b><small className="sub">Department Head</small></div></div>
        <div className="dstats"><span><b>{mem.length}</b>Staff</span><span><b>{n(mem, u => u.role === 'Team Leader')}</b>Team Leaders</span><span><b>{error ? '—' : v + '%'}</b>In today</span></div>{!error && <div className="track"><i style={{ width: v + '%' }} /></div>}<button className="link" onClick={() => setM(x)}>Edit department</button></div>; })}</div>
    {m && <FormModal title="Department" init={m} onClose={() => setM(null)} onSave={async f => { await api.saveDepartment({ ...f, hodId: f.hodId === '' ? '' : +f.hodId }); load(); }}
      fields={[{ k: 'name', label: 'Department name' }, { k: 'hodId', label: 'Head of department', options: [{ v: '', l: 'Not assigned' }, ...heads.map(u => ({ v: u.id, l: `${u.name} (${u.designation})` }))] }]} />}</>;
}
