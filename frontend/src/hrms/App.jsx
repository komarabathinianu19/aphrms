import { HeaderAvatar, ProfilePage } from './profile';
import MeetingsPage from './meetings';

import { useState, useEffect } from 'react';
import {
  Routes,
  Route,
  NavLink,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom';
import {
  Home,
  Users,
  CheckSquare,
  CalendarCheck,
  Leaf,
  Layers,
  Video,
  Megaphone,
  Network,
  Coins,
  Settings as Cog,
  ShieldCheck,
  Search,
  Crown,
  CalendarDays,
  CalendarRange,
} from 'lucide-react';
import { Employees, Attendance, Admins } from './pages';
import { OfficeSettings } from './officeSettings';
import { SuperDash, AdminDash } from './dashboards';
import { Banner, Departments } from './departments';
import { CalendarPage } from './calendar';
import { AnnouncementPage, AnnouncementWidget } from './announcements';
import Login from './login';
import EmployeeApp, { ChangePassword } from './employee';
import { selfApi } from './api/selfApi';
import TaskCenter from './tasks';
import WorkLogs from './workLogs';
import Reports from './reports';
import { LeaveApprovals, LeaveTabs } from './leaves';
import PayrollPage from './payroll';
import NotificationBell from './notifications';
// ==========================================
// SIDEBAR NAVIGATION
// ==========================================
const NAV = [
  ['/', 'Dashboard', Home],
  ['/employees', 'Employees', Users],
  ['/tasks', 'Tasks', CheckSquare],
  ['/attendance', 'Attendance', CalendarCheck],
  ['/leaves', 'Leaves', Leaf],
  ['/updates', 'Work updates', Layers],
  ['/reports', 'Reports', Layers],
  ['/calendar', 'Calendar', CalendarRange],
  ['/meetings', 'Meetings', Video],
  ['/announcements', 'Announcements', Megaphone],
  ['/departments', 'Departments', Network],
  ['/payrolls', 'Payrolls', Coins],
  ['/settings', 'Settings', Cog],
  ['/admins', 'Admins', ShieldCheck, 1],
];
// ==========================================
// MAIN APPLICATION
// ==========================================
export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [failure, setFailure] = useState(false);
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const loc = useLocation();
  const [menu, setMenu] = useState(false);
  useEffect(() => { setMenu(false); }, [loc.pathname]);
  // ========================================
  const out = (revoke = true) => {
    if (revoke) selfApi.logout().catch(() => {
      window.alert('Signed out in this browser. The server could not confirm session revocation.');
    });
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    nav('/', { replace: true });
  };

  useEffect(() => {
    const sync = event => {
      if (event.key === 'token' || event.key === null) window.location.reload();
    };
    window.addEventListener('storage', sync);
    const token = localStorage.getItem('token');
    async function restore() {
      try {
        if (!token || new URLSearchParams(window.location.search).has('resetToken')) return;
        const saved = JSON.parse(localStorage.getItem('user') || 'null');
        if (!saved) return;
        const status = await selfApi.session();
        if (localStorage.getItem('token') === token) setUser({ ...saved, ...status });
      } catch (error) {
        if (error.expired) out(false);
        else setFailure(true);
      } finally {
        setChecking(false);
      }
    }
    restore();
    return () => window.removeEventListener('storage', sync);
  }, []);

  if (checking) return <p role="status">Checking sign-in…</p>;
  if (failure) return <div className="password-setup"><p>Unable to check your session.</p>
    <button className="btn" onClick={() => window.location.reload()}>Retry</button>
    <button className="btn ghost" onClick={() => { setFailure(false); out(); }}>Log out</button></div>;
  const enter = u => { setUser(u); nav('/', { replace: true }); };
  if (!user) return <Login setUser={enter} />;
  if (user.passwordSetupRequired) return (
    <div className="password-setup">
      <img src="/hrms/aurov-logo.png" alt="Aurov HRMS" width="120" />
      <ChangePassword setup admin={user.role !== 'employee'} onSaved={enter} />
      <button className="btn ghost" onClick={() => out()}>Log out</button>
    </div>
  );
  if (user.role === 'employee') return <EmployeeApp user={user} onLogout={out} />;
  const sa = String(user.role).toLowerCase() === 'superadmin';
  // ========================================
  // USER INITIALS
  // ========================================
  const initials = String(
    user.name || 'User'
  )
    .split(' ')
    .filter(Boolean)
    .map(word => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  // ========================================
  // MAIN APPLICATION UI
  // ========================================
  return (
    <div className={`app${menu ? ' menu-open' : ''}`}>
      {/* SIDEBAR */}
      <div className="scrim" onClick={() => setMenu(false)} />
      <aside>
        <div className="logo">
          <img
            src="/hrms/aurov-logo.png"
            alt="Aurov Projects"
          />
        </div>
        {sa && (
          <div className="sbrand">
            <b>AUROV HRMS</b>
            <span>
              <Crown size={13} />
              Super Admin
            </span>
          </div>
        )}
        {NAV
          .filter(item => (!item[3] || sa) && !(sa && item[0] === '/updates'))
          .map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
      </aside>
      {/* MAIN CONTENT */}
      <main>
        {/* HEADER */}
        <header>
          <button type="button" className="menu-btn" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(m => !m)}>
            <span /><span /><span />
          </button>
          <b className="ttl">
            {sa ? (
              <>
                <Crown size={20} />
                Super Admin Dashboard
              </>
            ) : (
              'AUROV HRMS Admin'
            )}
          </b>
          {/* EMPLOYEE SEARCH */}
          <form
            className="search"
            onSubmit={event => {
              event.preventDefault();
              nav(
                '/employees?q=' +
                encodeURIComponent(q)
              );
            }}
          >
            <Search size={16} />
            <input
              placeholder="Search employeesâ€¦"
              value={q}
              onChange={event =>
                setQ(event.target.value)
              }
            />
          </form>
          {/* HEADER RIGHT SECTION */}
          <div className="hr">
            {/* DATE */}
            <span className="dt">
              <CalendarDays size={16} />
              {new Date().toLocaleDateString(
                'en-IN',
                {
                  timeZone: 'Asia/Kolkata',
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }
              )}
            </span>
            {/* =================================
                REAL NOTIFICATION BELL
                ADMIN AND SUPER ADMIN
                ================================= */}
            <NotificationBell
              key={`${user.role}:${user.id}`}
              user={user}
            />
            {/* USER AVATAR */}
            <HeaderAvatar initials={initials} />
            {/* USER DETAILS */}
            <div className="who">
              <b>{user.name}</b>
              <small>
                {sa
                  ? 'AUROV HRMS'
                  : 'HR Operations'}
              </small>
            </div>
            {/* LOGOUT BUTTON */}
            <button
              className="btn ghost"
              onClick={out}
            >
              Log out
            </button>
          </div>
        </header>
        {/* PAGE CONTENT */}
        <section>
          {!['/announcements','/meetings'].includes(loc.pathname)&&<Banner path={loc.pathname} />}
          <Routes>
            {/* DASHBOARD */}
            <Route
              path="/"
              element={
                <> {sa ? <SuperDash /> : <AdminDash />} <AnnouncementWidget /> </>
              }
            />
            {/* EMPLOYEES */}
            <Route
              path="/employees"
              element={
                <Employees key={loc.search} />
              }
            />
            {/* CALENDAR */}
            <Route path="/profile" element={<ProfilePage />} />
              <Route
              path="/calendar"
              element={<CalendarPage />}
            />
            {/* TASKS */}
            <Route
              path="/tasks"
              element={<TaskCenter user={user} />}
            />
            {/* ATTENDANCE */}
            <Route
              path="/attendance"
              element={<Attendance />}
            />
            {/* LEAVES */}
            <Route
              path="/leaves"
              element={sa
                ? <LeaveApprovals initialTab="Upcoming" />
                : <LeaveTabs initialTab="Upcoming" />}
            />
            {/* WORK UPDATES */}
            <Route
              path="/updates"
              element={sa ? <Navigate to="/reports" replace /> : <WorkLogs user={user} />}
            />
            <Route
              path="/reports"
              element={<Reports user={user} />}
            />
            {/* MEETINGS */}
            <Route
              path="/meetings"
              element={<MeetingsPage />}
            />
            {/* ANNOUNCEMENTS */}
            <Route
              path="/announcements"
              element={<AnnouncementPage user={user} />}
            />
            {/* DEPARTMENTS */}
            <Route
              path="/departments"
              element={<Departments />}
            />
            {/* PAYROLLS */}
            <Route
              path="/payrolls"
              element={<PayrollPage user={user} />}
            />
            {/* SETTINGS */}
            <Route
              path="/settings"
              element={<div className="account-settings">
                <OfficeSettings />
                <div><ChangePassword admin onSaved={setUser} /></div>
              </div>}
            />
            {/* SUPER ADMIN ONLY */}
            {sa && (
              <Route
                path="/admins"
                element={<Admins />}
              />
            )}
            {/* INVALID ROUTE */}
            <Route
              path="*"
              element={<Navigate to="/" />}
            />
          </Routes>
        </section>
      </main>
    </div>
  );
}