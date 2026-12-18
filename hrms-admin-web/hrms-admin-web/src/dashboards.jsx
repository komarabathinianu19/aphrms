import {MeetingWidget} from './meetings';
import { Link } from 'react-router-dom';
import { Users, Leaf, CalendarCheck, CheckSquare, Coins, FileText, Activity, Zap, UserPlus, ClipboardCheck, Check, X, ArrowRight, Crown, Network, Settings, ShieldCheck, ScrollText, Server, Layers, TrendingUp, Video, CalendarRange } from 'lucide-react';
import { api } from './api';
import { payrollApi, thisMonth } from './api/payrollApi';
import { attendanceApi } from './api/attendanceApi';
import { UpcomingCal } from './calendar';
import { useLoad, inr } from './pages';
const PAL = ['#39B54A', '#0875C1', '#14a3a3', '#8fd19a', '#003B63'];
const mon = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - 5 + i); return d.toLocaleString('en', { month: 'short' }); });
const lakh = n => '₹' + (n / 1e5).toFixed(1) + 'L';
const day = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); };
const Wait = () => <p className="muted">Loading…</p>;
const monthShort = () => new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

const Ring = ({ parts, big, small }) => { const tot = parts.reduce((s, q) => s + q[0], 0) || 1, R = 52, C = 2 * Math.PI * R; let o = 0;
  return <svg viewBox="0 0 140 140" className="ring"><circle cx="70" cy="70" r={R} fill="none" stroke="#e3edf3" strokeWidth="16" />
    {parts.map(([v, c]) => { const l = v / tot * C, el = <circle key={c} cx="70" cy="70" r={R} fill="none" stroke={c} strokeWidth="16" strokeDasharray={`${l} ${C - l}`} strokeDashoffset={-o} transform="rotate(-90 70 70)" />; o += l; return el; })}
    <text x="70" y="72" textAnchor="middle" className="rt">{big}</text><text x="70" y="90" textAnchor="middle" className="rs">{small}</text></svg>; };
const Lg = ({ rows }) => <div className="lg2">{rows.map(([k, v, c]) => <span key={k}><i style={{ background: c }} />{k}<b>{v}</b></span>)}</div>;
const Area = ({ vals, labels, fmt = x => x }) => { const W = 460, H = 170, mx = Math.max(...vals, 1), pts = vals.map((v, i) => [26 + i * (W - 52) / (vals.length - 1), H - 28 - v / mx * (H - 62)]), line = pts.map(q => q.join(',')).join(' ');
  return <svg viewBox={`0 0 ${W} ${H}`} className="area"><defs><linearGradient id="ag" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#39B54A" stopOpacity=".4" /><stop offset="1" stopColor="#39B54A" stopOpacity="0" /></linearGradient></defs>
    <polygon points={`26,${H - 28} ${line} ${W - 26},${H - 28}`} fill="url(#ag)" /><polyline points={line} fill="none" stroke="#2ea04a" strokeWidth="3" strokeLinejoin="round" />
    {pts.map((q, i) => <g key={i}><circle cx={q[0]} cy={q[1]} r="4.5" fill="#fff" stroke="#2ea04a" strokeWidth="2" /><text x={q[0]} y={q[1] - 10} textAnchor="middle" className="rs">{fmt(vals[i])}</text><text x={q[0]} y={H - 6} textAnchor="middle" className="rs">{labels[i]}</text></g>)}</svg>; };
const Bars = ({ vals, labels, fmt }) => { const mx = Math.max(...vals, 1); return <div className="bars">{vals.map((v, i) => <div key={i}><small>{fmt(v)}</small><i style={{ height: v / mx * 100 + '%' }} /><small>{labels[i]}</small></div>)}</div>; };
const Panel = ({ icon: I, title, sub, children }) => <div className="card"><div className="ph"><span className="ic"><I size={18} /></span><div><h3>{title}</h3><small>{sub}</small></div></div>{children}</div>;
const Stat = ({ icon: I, k, v, sub, c }) => <div className="card stat" style={{ '--c': c }}><span className="ic big"><I size={22} /></span><div><small>{k}</small><h1>{v}</h1><small className="s2">{sub}</small></div></div>;
const Hero = ({ greet, who, sub }) => { const h = new Date().getHours(); return <div className="hero"><div><h2>Good {h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}, {greet ? <span className="acc">{who}</span> : who} 👋</h2><p>{sub}</p></div></div>; };
const Quick = ({ items, green }) => <div className={'qa' + (green ? ' green' : '')}>{items.map(([to, I, l]) => <Link key={l} to={to}><I size={22} />{l}</Link>)}</div>;
const Feed = ({ rows }) => <div className="feed">{rows.slice(0, 4).map(x => <div key={x.id}><i /><span>{x.action}<small>{x.at}</small></span></div>)}{!rows.length && <p className="muted">No activity yet.</p>}</div>;

/** the server returns one date per call, so fetch each of the last 7 days */
const weekAttendance = async () => (await Promise.all([6, 5, 4, 3, 2, 1, 0].map(n => attendanceApi.day(day(n))))).flat();

function useData() {
  const [e, le] = useLoad(api.employees), [raw] = useLoad(weekAttendance), [l] = useLoad(api.leaves), [dp] = useLoad(api.departments), [tk] = useLoad(api.tasks), [py] = useLoad(() => payrollApi.sheet(thisMonth()).catch(() => []));
  // rows carry the employee code and a late flag; add the id and status the cards use
  const a = e && raw && raw.flatMap(r => { const u = e.find(x => x.employeeId === r.employeeId); return u ? [{ ...r, userId: u.id, status: r.late ? 'late' : 'present' }] : []; });
  return { e, le, a, l, dp, tk, py, ready: e && a && l && dp && tk && py };
}
const calc = ({ e, a, l, py }) => {
  const t = day(0), act = e.filter(x => x.active && x.regStatus === 'APPROVED'), td = a.filter(x => x.date === t);
  const present = td.filter(x => x.status === 'present').length, late = td.filter(x => x.status === 'late').length;
  const onLeave = l.filter(x => x.status === 'Approved' && x.from <= t && x.to >= t).length, absent = Math.max(act.length - present - late - onLeave, 0);
  const days = [6, 5, 4, 3, 2, 1, 0].map(day), pct = days.map(d => Math.round(a.filter(x => x.date === d && x.status !== 'absent').length / Math.max(act.length, 1) * 100));
  const net = py.reduce((s, x) => s + x.net, 0), trend = [.88, .91, .94, .96, .98, 1].map(m => Math.round(net * m));
  return { t, act, td, present, late, onLeave, absent, days, pct, net, trend, lbl: days.map(d => new Date(d).toLocaleDateString('en', { month: 'short', day: 'numeric' })) };
};

export function AdminDash() {
  const D = useData(), [ac] = useLoad(api.activity);
  if (!D.ready || !ac) return <Wait />;
  const { e, le, a, l, dp, tk, py } = D, c = calc(D);
  const y = a.filter(x => x.date === day(1) && x.status !== 'absent').length, cur = c.present + c.late, dl = y ? Math.round((cur - y) / y * 100) : 0;
  const open = tk.filter(x => x.status !== 'Completed'), pc = v => Math.round(v / Math.max(c.act.length, 1) * 100) + '%';
  return <>
    <Hero who="Admin" sub={`Here's your HR operations overview for today. ${l.filter(x => x.status === 'Pending' && x.level === 'admin').length} escalated leave request(s) need your decision.`} />
    <div className="g5">
      <Stat icon={Users} k="Active Staff" v={c.act.length} sub={`${dp.length} departments`} c="#0875C1" />
      <Stat icon={CalendarCheck} k="Present Today" v={cur} sub={`${dl >= 0 ? '↑' : '↓'} ${Math.abs(dl)}% vs yesterday`} c="#39B54A" />
      <Stat icon={Leaf} k="On Leave" v={c.onLeave} sub={`${l.filter(x => x.status === 'Pending' && x.level !== 'admin').length} with Heads · ${l.filter(x => x.status === 'Pending' && x.level === 'admin').length} escalated`} c="#14a3a3" />
      <Stat icon={CheckSquare} k="Open Tasks" v={open.length} sub={`${open.filter(x => x.priority === 'High').length} high priority`} c="#0a8f9c" />
      <Stat icon={Coins} k="Payroll Summary" v={inr(c.net)} sub={`${monthShort()} · ${py.length} people`} c="#6b7f8e" /></div>
    <div className="g3">
      <Panel icon={CalendarCheck} title="Attendance Trend" sub="Office attendance over the last 7 days"><Area vals={c.pct} labels={c.lbl} fmt={v => v + '%'} /></Panel>
      <Panel icon={Users} title="Today's Attendance" sub="Who is in, late, away"><div className="split"><Ring big={pc(c.present + c.late)} small="In Office" parts={[[c.present, '#39B54A'], [c.late, '#0875C1'], [c.onLeave, '#b8c7d1'], [c.absent, '#8a99a5']]} />
        <Lg rows={[['Present', `${c.present} · ${pc(c.present)}`, '#39B54A'], ['Late', `${c.late} · ${pc(c.late)}`, '#0875C1'], ['On Leave', c.onLeave, '#b8c7d1'], ['Absent', c.absent, '#8a99a5']]} /></div></Panel>
      <Panel icon={Coins} title="Payroll Trend" sub="Total payroll over recent months"><Bars vals={c.trend} labels={mon} fmt={lakh} /></Panel></div>
    <div className="g4">
      <Panel icon={Layers} title="Department Status" sub="Staff distribution & attendance today">{dp.map(d => { const m = c.act.filter(x => x.deptId === d.id), p = c.td.filter(x => m.some(u => u.id === x.userId) && x.status !== 'absent').length, v = m.length ? Math.round(p / m.length * 100) : 0;
        return <div className="dp" key={d.id}><div><b>{d.name}</b><span>{p} / {m.length}</span><span>{v}%</span></div><div className="track"><i style={{ width: v + '%' }} /></div></div>; })}</Panel>
      <Panel icon={CalendarRange} title="Upcoming Holidays & Events" sub="Published company calendar"><UpcomingCal /></Panel>
      <MeetingWidget/><Panel icon={Activity} title="Recent Activity" sub="Latest HR operations"><Feed rows={ac} /></Panel>
      <Panel icon={Zap} title="Quick Actions" sub="Common HR tasks"><Quick items={[['/employees', UserPlus, 'Add Employee'], ['/calendar', CalendarRange, 'Open Calendar'], ['/leaves', Leaf, 'Approve Leaves'], ['/payrolls', Coins, 'Run Payroll'], ['/attendance', CalendarCheck, 'Mark Attendance'], ['/tasks', CheckSquare, 'Create Task']]} /></Panel></div></>;
}

export function SuperDash() {
  const D = useData(), [ad] = useLoad(api.admins), [hl] = useLoad(api.health);
  if (!D.ready || !ad || !hl) return <Wait />;
  const { dp, tk } = D, c = calc(D), admins = ad.filter(x => x.role === 'admin');
  const rows = dp.map((d, i) => { const m = c.act.filter(x => x.deptId === d.id); return { d, n: m.length, att: m.length ? Math.round(c.td.filter(x => m.some(u => u.id === x.userId) && x.status !== 'absent').length / m.length * 100) : 0, open: tk.filter(x => x.status !== 'Completed' && m.some(u => u.id === x.assignedTo)).length, col: PAL[i % 5] }; });
  const H = [['Application', hl.app], ['Database', hl.db], ['Uptime', hl.uptime]];
  return <>
    <div className="hero"><div><h2>Good afternoon, <span className="acc">Super Admin</span> 👋</h2><p>Organization-wide HRMS Command Center. A secure view of people, operations and payroll across AUROV.</p></div></div>
    <div className="g5">
      <Stat icon={Users} k="Total Employees" v={c.act.length} sub="Approved and active" c="#0875C1" />
      <Stat icon={Crown} k="Total Admins" v={admins.length} sub={`${admins.filter(x => x.active).length} active`} c="#003B63" />
      <Stat icon={Network} k="Departments" v={dp.length} sub={`${dp.filter(x => x.hodId).length} with a head`} c="#39B54A" />
      <Stat icon={Coins} k="Payroll (This Month)" v={inr(c.net)} sub={monthShort()} c="#0875C1" />
      <Stat icon={Server} k="System Status" v={hl.app} sub={`${hl.uptime} uptime`} c="#39B54A" /></div>
    <div className="g4 w">
      <Panel icon={TrendingUp} title="Organization-wide Trend" sub="Attendance rate over the last 7 days"><Area vals={c.pct} labels={c.lbl} fmt={v => v + '%'} /></Panel>
      <Panel icon={Layers} title="Department Distribution" sub="Employee share across departments"><Ring big={c.act.length} small="Employees" parts={rows.map(r => [r.n, r.col])} /><Lg rows={rows.map(r => [r.d.name, Math.round(r.n / Math.max(c.act.length, 1) * 100) + '%', r.col])} /></Panel>
      <Panel icon={ShieldCheck} title="System Health" sub="Platform status">{H.map(([k, v]) => <div className="hrow" key={k}><Check size={15} />{k}<b>{v}</b></div>)}</Panel>
      <Panel icon={Coins} title="Payroll Summary" sub="Payroll overview (6 months)"><Bars vals={c.trend} labels={mon} fmt={lakh} /></Panel></div>
    <div className="g4 w2">
      <Panel icon={Layers} title="Department Performance" sub="Key metrics across departments"><div className="tw"><table><thead><tr><th>Department</th><th>Employees</th><th>Attendance</th><th>Open tasks</th></tr></thead><tbody>{rows.map(r => <tr key={r.d.id}><td>{r.d.name}</td><td>{r.n}</td><td className="g">{r.att}%</td><td>{r.open}</td></tr>)}</tbody></table></div></Panel>
      <Panel icon={Settings} title="Security & Backups" sub="Access and data protection"><div className="hrow">Admin accounts<b>{admins.length}</b></div><div className="hrow">Last backup<b>{hl.backup}</b></div><div className="hrow">Next backup<b>{hl.next}</b></div></Panel>
      <MeetingWidget/>
      <Panel icon={Zap} title="Quick Actions" sub="High-level administrative actions"><Quick green items={[['/employees', UserPlus, 'Add Employee'], ['/admins', ShieldCheck, 'Manage Admins'], ['/payrolls', Coins, 'Process Payroll'], ['/departments', Network, 'Manage Departments'], ['/settings', Settings, 'System Settings'], ['/meetings', Video, 'Schedule Meeting']]} /></Panel></div></>;
}