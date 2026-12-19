import {MeetingWidget} from './meetings';
import { Link } from 'react-router-dom';
import { Users, Leaf, CalendarCheck, CheckSquare, Coins, Zap, UserPlus, Crown, Network, Settings, ShieldCheck, Layers, Video, CalendarRange } from 'lucide-react';
import { api } from './api';
import { payrollApi, thisMonth } from './api/payrollApi';
import { attendanceApi } from './api/attendanceApi';
import { UpcomingCal } from './calendar';
import { useLoad } from './pages';
import { leaveApi } from './api/leaveApi';
import { summarize } from './dashboardData';
const PAL = ['#39B54A', '#0875C1', '#14a3a3', '#8fd19a', '#003B63'];
const day = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); };
const Wait = () => <p className="muted">Loading…</p>;
const monthShort = () => new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

const Ring = ({ parts, big, small }) => { const tot = parts.reduce((s, q) => s + q[0], 0) || 1, R = 52, C = 2 * Math.PI * R; let o = 0;
  return <svg viewBox="0 0 140 140" className="ring"><circle cx="70" cy="70" r={R} fill="none" stroke="#e3edf3" strokeWidth="16" />
    {parts.map(([v, c], index) => { const l = v / tot * C, el = <circle key={index} cx="70" cy="70" r={R} fill="none" stroke={c} strokeWidth="16" strokeDasharray={`${l} ${C - l}`} strokeDashoffset={-o} transform="rotate(-90 70 70)" />; o += l; return el; })}
    <text x="70" y="72" textAnchor="middle" className="rt">{big}</text><text x="70" y="90" textAnchor="middle" className="rs">{small}</text></svg>; };
const Lg = ({ rows }) => <div className="lg2">{rows.map(([k, v, c], index) => <span key={index}><i style={{ background: c }} />{k}<b>{v}</b></span>)}</div>;
const Area = ({ vals, labels, fmt = x => x }) => { const W = 460, H = 170, mx = Math.max(...vals, 1), pts = vals.map((v, i) => [26 + i * (W - 52) / (vals.length - 1), H - 28 - v / mx * (H - 62)]), line = pts.map(q => q.join(',')).join(' ');
  return <svg viewBox={`0 0 ${W} ${H}`} className="area"><defs><linearGradient id="ag" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#39B54A" stopOpacity=".4" /><stop offset="1" stopColor="#39B54A" stopOpacity="0" /></linearGradient></defs>
    <polygon points={`26,${H - 28} ${line} ${W - 26},${H - 28}`} fill="url(#ag)" /><polyline points={line} fill="none" stroke="#2ea04a" strokeWidth="3" strokeLinejoin="round" />
    {pts.map((q, i) => <g key={i}><circle cx={q[0]} cy={q[1]} r="4.5" fill="#fff" stroke="#2ea04a" strokeWidth="2" /><text x={q[0]} y={q[1] - 10} textAnchor="middle" className="rs">{fmt(vals[i])}</text><text x={q[0]} y={H - 6} textAnchor="middle" className="rs">{labels[i]}</text></g>)}</svg>; };
const Panel = ({ icon: I, title, sub, children }) => <div className="card"><div className="ph"><span className="ic"><I size={18} /></span><div><h3>{title}</h3><small>{sub}</small></div></div>{children}</div>;
const Stat = ({ icon: I, k, v, sub, c }) => <div className="card stat" style={{ '--c': c }}><span className="ic big"><I size={22} /></span><div><small>{k}</small><h1>{v}</h1><small className="s2">{sub}</small></div></div>;
const Hero = ({ who, sub }) => <div className="hero"><div><h2>{who} dashboard</h2><p>{sub}</p></div></div>;
const Quick = ({ items, green }) => <div className={'qa' + (green ? ' green' : '')}>{items.map(([to, I, l]) => <Link key={l} to={to}><I size={22} />{l}</Link>)}</div>;

const inr = n => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2,
}).format(n);
const optional = load => load().catch(() => null);

async function getOverview(superAdmin) {
  const days = [6, 5, 4, 3, 2, 1, 0].map(day);
  const [employees, attendance, departments, tasks, payroll, leaves, admins] = await Promise.all([
    api.employees(), Promise.all(days.map(d => attendanceApi.day(d))), api.departments(),
    optional(api.tasks), optional(() => payrollApi.sheet(thisMonth())), optional(leaveApi.list),
    superAdmin ? optional(api.admins) : [],
  ]);
  const unavailable = Object.entries({ tasks, payroll, leaves, admins })
    .filter(([, data]) => data === null).map(([name]) => name);
  return {
    ...summarize({ employees, attendance: attendance.flat(), departments, tasks, payroll, leaves, days }),
    labels: days.map(d => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })),
    admins: admins?.filter(x => x.role.toLowerCase() === 'admin'),
    payrollPeople: payroll?.length, unavailable,
  };
}

function Overview({ superAdmin }) {
  const [data, reload, error] = useLoad(() => getOverview(superAdmin));
  if (error) return <p role="alert">{error} <button onClick={reload}>Retry</button></p>;
  if (!data) return <Wait />;
  const c = data;
  const colors = c.rows.map((_, i) => PAL[i % PAL.length]);
  const attendance = [
    ['On time', c.onTime, '#39B54A'], ['Late', c.late, '#0875C1'],
    ...(c.onLeave == null ? [] : [['On leave', c.onLeave, '#14a3a3']]),
    ['No check-in', c.missing, '#b8c7d1'],
  ];
  return <>
    <Hero who={superAdmin ? 'Super Admin' : 'Admin'} sub={superAdmin || c.onLeave == null
      ? 'Staff, attendance and payroll across AUROV'
      : 'Leave requests awaiting admin review · ' + c.waitingAdmin} />
    {!!c.unavailable.length && <p role="alert">Could not load {c.unavailable.join(', ')}. <button className="link" onClick={reload}>Retry</button></p>}
    <div className="overview-stats">
      <Stat icon={Users} k="Active staff" v={c.staff} sub="Approved employees" c="#0875C1" />
      {superAdmin && c.admins && <Stat icon={Crown} k="Total admins" v={c.admins.length} sub={c.admins.filter(x => x.active).length + ' active'} c="#003B63" />}
      {superAdmin && <Stat icon={Network} k="Departments" v={c.rows.filter(r => r.id != null).length} sub="With active staff" c="#39B54A" />}
      <Stat icon={CalendarCheck} k="Present today" v={c.checkedIn} sub={c.late + ' late arrivals'} c="#39B54A" />
      {!superAdmin && c.onLeave != null && <Stat icon={Leaf} k="On leave" v={c.onLeave} sub={c.waitingHead + ' requests with heads'} c="#14a3a3" />}
      {!superAdmin && c.open != null && <Stat icon={CheckSquare} k="Open tasks" v={c.open} sub={c.urgent + ' urgent'} c="#0a8f9c" />}
      {c.net != null && <Stat icon={Coins} k="Earned payroll" v={inr(c.net)} sub={monthShort() + ' · ' + c.payrollPeople + ' people'} c="#6b7f8e" />}
    </div>
    <div className="overview-panels">
      <Panel icon={CalendarCheck} title="Attendance trend" sub="Share of active staff checked in over the last 7 days">
        <Area vals={c.rates} labels={c.labels} fmt={v => v + '%'} />
      </Panel>
      {superAdmin
        ? <Panel icon={Layers} title="Department distribution" sub="Share of active staff">
            <Ring big={c.staff} small="Employees" parts={c.rows.map((r, i) => [r.size, colors[i]])} />
            <Lg rows={c.rows.map((r, i) => [r.name, r.share + '%', colors[i]])} />
          </Panel>
        : <Panel icon={Users} title="Today's attendance" sub="Active employees">
            <div className="split">
              <Ring big={c.rates.at(-1) + '%'} small="Checked in" parts={attendance.map(([, n, color]) => [n, color])} />
              <Lg rows={attendance} />
            </div>
          </Panel>}
      <Panel icon={Layers} title="Departments" sub="Attendance today">
        <div className="tw"><table><thead><tr>
          <th>Department</th><th>Checked in</th><th>Attendance</th>
          {superAdmin && c.open != null && <th>Open tasks</th>}
        </tr></thead><tbody>
          {c.rows.map(r => <tr key={r.id ?? 'none'}><td>{r.name}</td><td>{r.count} / {r.size}</td><td>{r.attendance}%</td>
            {superAdmin && c.open != null && <td>{r.open}</td>}</tr>)}
        </tbody></table></div>
      </Panel>
      <Panel icon={CalendarRange} title="Upcoming holidays and events" sub="Published company calendar"><UpcomingCal /></Panel>
      <MeetingWidget />
      <Panel icon={Zap} title="Quick actions" sub="Common HR tasks">
        <Quick green={superAdmin} items={superAdmin
          ? [['/employees', UserPlus, 'Employees'], ['/admins', ShieldCheck, 'View admins'], ['/payrolls', Coins, 'Payrolls'], ['/departments', Network, 'Departments'], ['/settings', Settings, 'Settings'], ['/meetings', Video, 'Meetings']]
          : [['/employees', UserPlus, 'Employees'], ['/calendar', CalendarRange, 'Calendar'], ['/leaves', Leaf, 'Leaves'], ['/payrolls', Coins, 'Payrolls'], ['/attendance', CalendarCheck, 'Attendance'], ['/tasks', CheckSquare, 'Tasks']]} />
      </Panel>
    </div>
  </>;
}

export function AdminDash() { return <Overview superAdmin={false} />; }
export function SuperDash() { return <Overview superAdmin />; }
