import MeetingsPage, {MeetingWidget} from './meetings';
import { useEffect, useState } from 'react';
import { Routes, Route, NavLink, Navigate, Link, useLocation } from 'react-router-dom';
import { Home, User, KeyRound, CalendarCheck, CheckSquare, CalendarRange, Megaphone, Coins, Leaf } from 'lucide-react';
import { MyLeaves, LeaveTabs, TeamLeaderLeaves } from './leaves';
import SelfAttendance from './selfAttendance';
import { MyPayslips } from './payroll';
import { selfApi } from './api/selfApi';
import TaskCenter from './tasks';
import WorkLogs from './workLogs';
import Reports from './reports';
import NotificationBell from './notifications';
import { CalendarPage } from './calendar';
import { AnnouncementPage, AnnouncementWidget } from './announcements';

// same list the admin screens use until the Department API exists
const DEPARTMENTS = { 1: 'Sales', 2: 'Legal', 3: 'Accounts', 4: 'Digital', 5: 'IT' };

const NAV = [
  ['/', 'Home', Home],
  ['/tasks', 'Tasks', CheckSquare],
  ['/updates', 'Work updates', CheckSquare],
  ['/reports', 'Reports', CheckSquare],
  ['/attendance', 'Attendance', CalendarCheck],
  ['/calendar', 'Calendar', CalendarRange],
  ['/meetings', 'Meetings', CalendarRange],
  ['/announcements', 'Announcements', Megaphone],
  ['/leaves', 'Leaves', Leaf],
  ['/payroll', 'My payroll', Coins],
  ['/profile', 'My profile', User],
  ['/password', 'Change password', KeyRound],
];

const date = value => value
  ? new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  : '-';

const Details = ({ items }) => (
  <dl className="emp-dl">
    {items.map(([label, value]) => (
      <div key={label}><dt>{label}</dt><dd>{value || '-'}</dd></div>
    ))}
  </dl>
);

const Head = ({ icon: Icon, title, text }) => (
  <div className="phead">
    <Icon size={28} />
    <div className="pt"><h2>{title}</h2><p>{text}</p></div>
  </div>
);

function ChangePassword() {
  const empty = { currentPassword: '', newPassword: '', confirm: '' };
  const [f, setF] = useState(empty);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const submit = async event => {
    event.preventDefault();
    setError('');
    setDone(false);
    if (f.newPassword !== f.confirm) {
      setError('New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const result = await selfApi.changePassword({
        currentPassword: f.currentPassword,
        newPassword: f.newPassword,
      });
      localStorage.setItem('token', result.token);
      setF(empty);
      setDone(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const input = (key, label, autoComplete) => (
    <label>
      {label}
      <input
        type={show ? 'text' : 'password'}
        required
        minLength={key === 'currentPassword' ? undefined : 12}
        autoComplete={autoComplete}
        value={f[key]}
        onChange={e => setF({ ...f, [key]: e.target.value })}
      />
    </label>
  );

  return (
    <>
      <Head icon={KeyRound} title="Change password" text="Use at least 12 characters." />
      <form className="emp-card emp-form" onSubmit={submit}>
        {input('currentPassword', 'Current password', 'current-password')}
        {input('newPassword', 'New password', 'new-password')}
        {input('confirm', 'Confirm new password', 'new-password')}
        <label className="emp-check">
          <input type="checkbox" checked={show} onChange={() => setShow(!show)} />
          Show passwords
        </label>
        {error && <p className="emp-err" role="alert">{error}</p>}
        {done && <p className="lg-ok" role="status">Password changed.</p>}
        <button className="btn" disabled={busy}>{busy ? 'Changing…' : 'Change password'}</button>
      </form>
    </>
  );
}

export default function EmployeeApp({ user, onLogout }) {
  const [me, setMe] = useState(user);
  const [error, setError] = useState('');

  useEffect(() => {
    selfApi.me()
      .then(setMe)
      .catch(e => (e.expired ? onLogout() : setError(e.message)));
  }, []);

  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  useEffect(() => { setMenu(false); }, [loc.pathname]);

  const department = DEPARTMENTS[me.deptId];
  const initials = String(me.name || '').split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className={`app emp${menu ? ' menu-open' : ''}`}>
      <div className="scrim" onClick={() => setMenu(false)} />
      <aside>
        <div className="logo"><img src="/aurov-logo.png" alt="Aurov Projects" /></div>
        {NAV.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === '/'}><Icon size={18} />{label}</NavLink>
        ))}
      </aside>
      <main>
        <header>
          <button type="button" className="menu-btn" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(m => !m)}>
            <span /><span /><span />
          </button>
          <b className="ttl">AUROV HRMS</b>
          <div className="hr" style={{ marginLeft: 'auto' }}>
            <NotificationBell key={`employee:${me.id}`} user={me} />
            <span className="av">{initials}</span>
            <div className="who"><b>{me.name}</b><small>{me.jobRole}</small></div>
            <button className="btn ghost" onClick={onLogout}>Log out</button>
          </div>
        </header>
        <section>
          {error && <p className="emp-err" role="alert">{error}</p>}
          <Routes>
            <Route path="/" element={
              <>
                <Head icon={Home} title={`Welcome, ${me.name}`} text={`${me.designation} · ${department || 'No department'}`} />
                <div className="emp-card">
                  <h3>Your work details</h3>
                  <Details items={[
                    ['Employee ID', me.employeeId],
                    ['Role', me.jobRole],
                    ['Department', department],
                    ['Joining date', date(me.joiningDate)],
                  ]} />
                </div>
                <div className="emp-card">
                  Still using the password from your email? <Link to="/password">Change your password</Link>.
                </div>
                <MeetingWidget/><AnnouncementWidget />
              </>
            } />
            <Route path="/tasks" element={<TaskCenter user={me} />} />
            <Route path="/updates" element={<WorkLogs user={me} />} />
            <Route path="/reports" element={<Reports user={me} />} />
            <Route path="/attendance" element={<SelfAttendance />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/meetings" element={<MeetingsPage />} />
            <Route path="/announcements" element={<AnnouncementPage user={me} />} />
            <Route path="/leaves" element={
              <>
                <Head icon={Leaf} title="Leaves" text={`${me.gender === 'Female' ? 2 : 1} paid leave${me.gender === 'Female' ? 's' : ''} a month. Unused leaves do not carry forward.`} />
                {me.jobRole === 'Department Head' ? <LeaveTabs />
                  : me.jobRole === 'Team Leader' ? <TeamLeaderLeaves /> : <MyLeaves />}
              </>
            } />
            <Route path="/payroll" element={
              <>
                <Head icon={Coins} title="My payroll" text="Your fixed monthly salary, late-coming deductions and payslips." />
                <MyPayslips />
              </>
            } />
            <Route path="/profile" element={
              <>
                <Head icon={User} title="My profile" text="Ask HR if any detail needs correcting." />
                <div className="emp-card">
                  <Details items={[
                    ['Full name', me.name],
                    ['Email', me.email],
                    ['Mobile', me.mobile],
                    ['Gender', me.gender],
                    ['Employee ID', me.employeeId],
                    ['Designation', me.designation],
                    ['Role', me.jobRole],
                    ['Department', department],
                    ['Joining date', date(me.joiningDate)],
                  ]} />
                </div>
              </>
            } />
            <Route path="/password" element={<ChangePassword />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </section>
      </main>
    </div>
  );
}
