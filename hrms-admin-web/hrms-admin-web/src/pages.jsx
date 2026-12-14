import { useEffect, useState, useRef } from 'react';
import {
  ClipboardList,
  Eye,
  Users,
  CheckCircle2,
  Clock,
  FileCheck,
  Search
} from 'lucide-react';
import { Trail } from './approvals';
import AttendanceAdmin from './attendanceAdmin';
import { attendanceApi } from './api/attendanceApi';
import SelfAttendance from './selfAttendance';
import { api, today } from './api';
export const useLoad = fn => { const [d, setD] = useState(null); const load = () => fn().then(setD); useEffect(() => { load(); }, []); return [d, load]; };
export const csv = (name, rows) => { if (!rows.length) return; const k = Object.keys(rows[0]); const t = [k.join(','), ...rows.map(r => k.map(c => JSON.stringify(r[c] ?? '')).join(','))].join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = name + '.csv'; a.click(); };
export const Badge = ({ s }) => <span className={'b ' + String(s).toLowerCase().replace(/\s/g, '_')}>{String(s).toLowerCase().replace(/_/g, ' ')}</span>;
export const Table = ({ head, children }) => <div className="tw"><table><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
export const Wait = () => <p className="muted">Loading…</p>;
export const ROLES = [['Employee', 'Employee'], ['Team Leader', 'Team Leader'], ['Department Head', 'Department Head']];


// ============================================
// FORM MODAL WITH SAVE ALERTS
// ============================================

export function FormModal({
  title,
  fields,
  init,
  onSave,
  onClose,
}) {

  const [f, setF] = useState(init);

  const [err, setErr] = useState('');

  const [saving, setSaving] = useState(false);

  const [result, setResult] = useState(null);

  // Prevent duplicate API submissions
  const savingRef = useRef(false);

  const isAddEmployee =
    title.toLowerCase() === 'add employee';

  const isEditEmployee =
    title.toLowerCase() === 'edit employee';

  const locked = saving || result !== null;

  // ==========================================
  // HANDLE SAVE
  // ==========================================

  const submit = async event => {

    event.preventDefault();

    // Prevent multiple clicks
    if (savingRef.current || result) {
      return;
    }

    savingRef.current = true;

    setSaving(true);
    setErr('');

    try {

      // Wait for actual backend response
      await onSave(f);

      setResult({

        success: true,

        title: isAddEmployee
          ? 'Employee added successfully!'
          : isEditEmployee
          ? 'Employee updated successfully!'
          : 'Saved successfully!',

        message: isAddEmployee
          ? 'Employee details have been saved successfully.'
          : 'Your changes have been saved successfully.',

      });

    } catch (error) {

      const message =
        error.message ||
        'Unable to save details. Please try again.';

      setErr(message);

      setResult({

        success: false,

        title: isAddEmployee
          ? 'Unable to add employee'
          : 'Unable to save changes',

        message,

      });

    } finally {

      savingRef.current = false;

      setSaving(false);
    }
  };

  // ==========================================
  // ALERT OK BUTTON
  // ==========================================

  const closeAlert = () => {

    if (result?.success) {

      setResult(null);

      onClose();

    } else {

      // Preserve entered form details
      setResult(null);
    }
  };

  // ==========================================
  // FORM UI
  // ==========================================

  return (

    <div className="ov">

      <form

        className="modal"

        onSubmit={submit}

        aria-busy={saving}

      >

        <h3>{title}</h3>

        {fields.map(x => (

          <label key={x.k}>

            {x.label}

            {x.options ? (

              <select

                disabled={locked}

                value={f[x.k] ?? ''}

                required={x.req !== false}

                onChange={event => {

                  const value = event.target.value;

                  setF(previous => ({

                    ...previous,

                    [x.k]: value,

                  }));

                }}

              >

                {x.options.map(option => (

                  <option

                    key={option.v}

                    value={option.v}

                  >

                    {option.l}

                  </option>

                ))}

              </select>

            ) : (

              <input

                type={x.type || 'text'}

                required={x.req !== false}

                disabled={locked}

                value={f[x.k] ?? ''}

                onChange={event => {

                  const value = event.target.value;

                  setF(previous => ({

                    ...previous,

                    [x.k]: value,

                  }));

                }}

              />

            )}

          </label>

        ))}

        {/* SAVING MESSAGE */}

        {saving && (

          <div

            className="save-progress"

            role="status"

            aria-live="polite"

          >

            <span className="save-spinner" />

            <div>

              <strong>

                {isAddEmployee

                  ? 'Adding employee...'

                  : 'Saving changes...'}

              </strong>

              <small>

                Please wait. Do not click again.

              </small>

            </div>

          </div>

        )}

        {/* ERROR MESSAGE */}

        {err && !saving && (

          <p className="err" role="alert">

            {err}

          </p>

        )}

        {/* FORM BUTTONS */}

        <div className="row">

          <button

            type="button"

            className="btn ghost"

            disabled={locked}

            onClick={onClose}

          >

            Cancel

          </button>

          <button

            type="submit"

            className="btn"

            disabled={locked}

            style={{

              opacity: locked ? 0.65 : 1,

              cursor: locked
                ? 'not-allowed'
                : 'pointer',

              display: 'inline-flex',

              alignItems: 'center',

              justifyContent: 'center',

              gap: 8,

            }}

          >

            {saving && (

              <span className="save-spinner white" />

            )}

            {saving

              ? 'Saving...'

              : 'Save Changes'}

          </button>

        </div>

      </form>

      {/* SUCCESS / FAILURE ALERT */}

      {result && (

        <div className="save-alert-overlay">

          <div

            className="save-alert-box"

            role="alertdialog"

            aria-modal="true"

            aria-labelledby="save-alert-title"

            aria-describedby="save-alert-message"

          >

            <div

              className={

                'save-alert-icon ' +

                (result.success
                  ? 'success'
                  : 'failure')

              }

            >

              {result.success ? '✓' : '!'}

            </div>

            <h2 id="save-alert-title">

              {result.title}

            </h2>

            <p id="save-alert-message">

              {result.message}

            </p>

            <button

              type="button"

              className="save-alert-button"

              autoFocus

              onClick={closeAlert}

            >

              OK

            </button>

          </div>

        </div>

      )}

    </div>
  );
}

export function Employees() {
  const [e, load] = useLoad(api.employees), [dp] = useLoad(api.departments);
  const [q, setQ] = useState(new URLSearchParams(location.search).get('q') || ''), [r, setR] = useState(''), [m, setM] = useState(null);
  if (!e || !dp) return <Wait />;
  const dn = id => dp.find(d => d.id === id)?.name || '-';
  const rows = e.filter(x => x.regStatus === 'APPROVED' && (x.name + x.email).toLowerCase().includes(q.toLowerCase()) && (!r || x.role === r));
  const fields = [{ k: 'name', label: 'Full name' }, { k: 'gender', label: 'Gender', options: [{ v: '', l: 'Select gender' }, { v: 'Male', l: 'Male' }, { v: 'Female', l: 'Female' }] }, { k: 'email', label: 'Email', type: 'email' }, { k: 'employeeId', label: 'Employee ID' }, { k: 'mobile', label: 'Mobile (10 digits)' }, { k: 'monthlySalary', label: 'Monthly salary (₹)', type: 'number' }, { k: 'designation', label: 'Designation' }, { k: 'role', label: 'Role', options: ROLES.map(([v, l]) => ({ v, l })) }, { k: 'deptId', label: 'Department', options: dp.map(d => ({ v: d.id, l: d.name })) }];
  return <>
    <div className="bar"><input placeholder="Search name or email" value={q} onChange={x => setQ(x.target.value)} />
      <select value={r} onChange={x => setR(x.target.value)}><option value="">All roles</option>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <button className="btn ghost" onClick={() => csv('employees', rows.map(({ id, ...x }) => x))}>Export CSV</button>
      <button className="btn" onClick={() => setM({ role: 'Employee', deptId: dp[0].id, active: true, regStatus: 'APPROVED' })}>Add employee</button></div>
    <Table head={['Name', 'Email', 'Role', 'Department', 'Status', '']}>{rows.map(x => <tr key={x.id}><td><b>{x.name}</b><small className="sub">{x.employeeId} · {x.designation}</small></td><td>{x.email}</td><td>{ROLES.find(o => o[0] === x.role)[1]}</td><td>{dn(x.deptId)}</td><td><Badge s={x.active ? 'active' : 'inactive'} /></td>
      <td className="act"><button className="link" onClick={() => setM(x)}>Edit</button><button className="link" onClick={() => api.saveEmployee({ ...x, active: !x.active }).then(load)}>{x.active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</Table>
    {m && <FormModal title={m.id ? 'Edit employee' : 'Add employee'} fields={fields} init={m} onClose={() => setM(null)} onSave={async f => { await api.saveEmployee({ ...f, deptId: +f.deptId, monthlySalary: +f.monthlySalary || 0 }); load(); }} />}</>;
}

function DailyAttendance() {
  const [a, load] = useLoad(api.attendance), [e] = useLoad(api.employees), [dp] = useLoad(api.departments);
  const [d, setD] = useState(today()), [s, setS] = useState(''), [err, setErr] = useState('');
  if (!a || !e || !dp) return <Wait />;
  const admin = JSON.parse(localStorage.getItem('user') || '{}').role === 'admin';
  const headOf = uid => { const u = e.find(x => x.id === uid); return e.find(h => h.id === dp.find(y => y.id === u?.deptId)?.hodId)?.name; };
  const rows = a.filter(x => (!d || x.date === d) && (!s || x.verify === s)).map(x => ({ ...x, name: e.find(u => u.id === x.userId)?.name }));
  const set = (x, verify) => api.attendanceAct({ id: x.id, verify }).then(() => { setErr(''); load(); }).catch(z => setErr(z.message));
  return <>
    <div className="bar"><input type="date" value={d} onChange={x => setD(x.target.value)} /><button className="btn ghost" onClick={() => setD('')}>All dates</button>
      <select value={s} onChange={x => setS(x.target.value)}><option value="">All verification</option><option value="VERIFIED_LOCAL">Office verified</option><option value="PENDING_HOD_REVIEW">Outside office, with Department Head</option><option value="PENDING_ADMIN_REVIEW">Escalated to Admin</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option></select>
      <button className="btn ghost" onClick={() => csv('attendance', rows.map(x => ({ name: x.name, date: x.date, in: x.in, out: x.out, status: x.status, verification: x.verify, digipin: x.digipin || '', decidedBy: x.actionBy || '' })))}>Export CSV</button>
      {!admin && <span className="muted">View only. The Admin decides escalated check-ins.</span>}</div>
    {err && <p className="err">{err}</p>}
    <Table head={['Employee', 'Date', 'Check-in', 'Check-out', 'Status', 'Verification', 'Handled by', 'Location proof', '']}>{rows.map(x => <tr key={x.id}><td>{x.name}</td><td>{x.date}</td><td>{x.in || '-'}</td><td>{x.out || '-'}</td><td><Badge s={x.status} /></td><td>{x.verify ? <Badge s={x.verify} /> : '-'}</td>
      <td>{x.verify && x.verify !== 'VERIFIED_LOCAL' ? <Trail x={x} pending={x.verify.startsWith('PENDING')} level={x.verify === 'PENDING_ADMIN_REVIEW' ? 'admin' : 'head'} headName={headOf(x.userId)} /> : '-'}</td>
      <td>{x.status !== 'absent' ? <span className="proof"><a href={`https://maps.google.com/?q=${x.lat},${x.lng}`} target="_blank" rel="noreferrer">Open map</a>{x.digipin && <code title="DIGIPIN of the check-in spot">{x.digipin}</code>}{x.video && <a href={x.video} target="_blank" rel="noreferrer">Watch 5s video</a>}</span> : '-'}</td>
      <td className="act">{admin && x.verify === 'PENDING_ADMIN_REVIEW' && <><button className="link" onClick={() => set(x, 'APPROVED')}>Approve</button><button className="link red" onClick={() => set(x, 'REJECTED')}>Reject</button></>}</td></tr>)}</Table>
    {!rows.length && <p className="muted">No attendance records match these filters.</p>}</>;
}

// =====================================================
// ATTENDANCE MANAGEMENT - ADMIN AND SUPER ADMIN
// =====================================================

export function Attendance() {

  const [tab, setTab] = useState(() => {

  const selectedTab = new URLSearchParams(
    window.location.search
  ).get('tab');

  return ['daily', 'mine', 'missed', 'early'].includes(selectedTab)
    ? selectedTab
    : 'daily';

});

useEffect(() => {

  const selectedTab = new URLSearchParams(
    window.location.search
  ).get('tab');

  if (['daily', 'mine', 'missed', 'early'].includes(selectedTab)) {
    setTab(selectedTab);
  }

}, [window.location.search]);


  const tabs = [
    {
      id: 'daily',
      label: 'Daily Attendance',
    },
    {
      id: 'mine',
      label: 'My Attendance',
    },
    {
      id: 'missed',
      label: 'Missed Check-out',
    },
    {
      id: 'early',
      label: 'Early Check-out',
    },
  ];

  return (

    <>

      {/* ATTENDANCE TABS */}

      <div
        className="bar"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 16,
        }}
      >

        {tabs.map(item => (

          <button

            key={item.id}

            type="button"

            className={
              'btn ' +
              (tab === item.id ? '' : 'ghost')
            }

            onClick={() => setTab(item.id)}

          >

            {item.label}

          </button>

        ))}

      </div>

      {/* EXISTING DAILY ATTENDANCE */}

      {tab === 'daily' && <AttendanceAdmin />}

      {/* CHECK IN / CHECK OUT FOR THE LOGGED-IN ADMIN */}

      {tab === 'mine' && <SelfAttendance />}

      {/* MISSED CHECK-OUT REQUESTS */}

      {tab === 'missed' && (

        <AttendanceRequestPanel type="MISSED_CHECKOUT" />

      )}

      {/* EARLY CHECK-OUT REQUESTS */}

      {tab === 'early' && (

        <AttendanceRequestPanel type="EARLY_CHECKOUT" />

      )}

    </>

  );
}


// =====================================================
// ATTENDANCE APPROVAL REQUEST PANEL
// =====================================================

function AttendanceRequestPanel({ type }) {

  const missed = type === 'MISSED_CHECKOUT';

  const title = missed
    ? 'Missed Check-out Requests'
    : 'Early Check-out Requests';

  const actionLabel = missed
    ? 'Enable Check-in'
    : 'Enable Check-out';

  return (

    <div
      className="card"
      style={{
        padding: 20,
        width: '100%',
        boxSizing: 'border-box',
      }}
    >

      <h3>{title}</h3>

      <p className="muted">

        {missed

          ? 'Review employees who forgot their previous check-out and requested permission to check in.'

          : 'Review employees requesting permission to check out before 6:00 PM.'

        }

      </p>

      <p
        className="muted"
        style={{
          padding: 12,
          background: '#f0f7fa',
          borderRadius: 8,
          margin: '16px 0',
        }}
      >

        Approval flow: Department Head → Admin → Super Admin

      </p>

      <Table

        head={[

          'Employee',

          'Department',

          'Date',

          'Request time',

          'Reason',

          'Approval level',

          missed
            ? 'Check-in status'
            : 'Check-out status',

          'Handled by',

          'Action',

        ]}

      >

        <tr>

          <td
            colSpan={9}
            style={{
              padding: 25,
              textAlign: 'center',
            }}
          >

            No {missed ? 'missed' : 'early'} check-out
            requests available.

          </td>

        </tr>

      </Table>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 10,
          marginTop: 20,
        }}
      >

        <button
          type="button"
          className="btn"
          disabled
        >

          {actionLabel}

        </button>

        <button
          type="button"
          className="btn ghost"
          disabled
        >

          Reject Request

        </button>

        <small className="muted">

          Approval actions require a valid backend request.

        </small>

      </div>

    </div>

  );
}


export function Leaves() {
  const [l, load] = useLoad(api.leaves), [e] = useLoad(api.employees), [dp] = useLoad(api.departments), [st] = useLoad(api.settings); const [t, setT] = useState('Escalated'), [err, setErr] = useState('');
  if (!l || !e || !dp || !st) return <Wait />;
  const admin = JSON.parse(localStorage.getItem('user') || '{}').role === 'admin';
  const headOf = uid => { const u = e.find(x => x.id === uid); return e.find(h => h.id === dp.find(y => y.id === u?.deptId)?.hodId)?.name; };
  const TABS = { Escalated: x => x.status === 'Pending' && x.level === 'admin', 'With Head': x => x.status === 'Pending' && x.level !== 'admin', Approved: x => x.status === 'Approved', Rejected: x => x.status === 'Rejected', all: () => true };
  const rows = l.filter(TABS[t]), act = (x, status) => api.leaveAct({ id: x.id, status }).then(() => { setErr(''); load(); }).catch(z => setErr(z.message));
  return <>
    <div className="bar">{Object.keys(TABS).map(k => <button key={k} className={'btn ' + (t === k ? '' : 'ghost')} onClick={() => setT(k)}>{k} {k !== 'all' && <small>({l.filter(TABS[k]).length})</small>}</button>)}
      {!admin && <span className="muted">View only. The Admin decides escalated requests.</span>}</div>
    <p className="muted">Every request goes to the employee&rsquo;s Department Head first. If the Head does not respond in {st.escalationMinutes || 30} minutes it escalates here. Decisions made by Heads are listed under Approved / Rejected with their name.</p>
    {err && <p className="err">{err}</p>}
    <Table head={['Employee', 'Type', 'From', 'To', 'Reason', 'Status', 'Handled by', '']}>{rows.map(x => <tr key={x.id}><td>{e.find(u => u.id === x.userId)?.name}</td><td>{x.type}</td><td>{x.from}</td><td>{x.to}</td><td>{x.reason}</td><td><Badge s={x.status} /></td>
      <td><Trail x={x} pending={x.status === 'Pending'} level={x.level} headName={headOf(x.userId)} /></td>
      <td className="act">{admin && x.status === 'Pending' && x.level === 'admin' && <><button className="link" onClick={() => act(x, 'Approved')}>Approve</button><button className="link red" onClick={() => act(x, 'Rejected')}>Reject</button></>}</td></tr>)}</Table>
    {!rows.length && <p className="muted">No {t === 'all' ? '' : t.toLowerCase() + ' '}leave requests.</p>}</>;
}


// =====================================================
// WORK UPDATES - ADMIN & SUPER ADMIN
// READ ONLY EMPLOYEE DAILY WORK REPORTS
// =====================================================

export function Updates() {

  const [updates, setUpdates] = useState([]);

  const [employees, setEmployees] = useState([]);

  const [departments, setDepartments] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  // ==========================================
  // FILTERS
  // ==========================================

  const [department, setDepartment] = useState('');

  const [status, setStatus] = useState('');

  const [search, setSearch] = useState('');

  const [date, setDate] = useState(today());

  // ==========================================
  // LOAD DATA
  // ==========================================

  useEffect(() => {

    let stopped = false;

    let running = false;

    const load = async () => {

      if (stopped || running) return;

      running = true;

      try {

        const [u, e, d] = await Promise.all([

          api.updates(),

          api.employees(),

          api.departments(),

        ]);

        if (!stopped) {

          if (
            !Array.isArray(u) ||
            !Array.isArray(e) ||
            !Array.isArray(d)
          ) {
            throw new Error('Invalid work updates response.');
          }

          setUpdates(u);

          setEmployees(e);

          setDepartments(d);

          setError('');

        }

      } catch (err) {

        if (!stopped) {

          setError(

            err.message ||

            'Unable to load work updates.'

          );

        }

      } finally {

        running = false;

        if (!stopped) {

          setLoading(false);

        }

      }

    };

    load();

    const timer = setInterval(() => {

      if (!document.hidden) {

        load();

      }

    }, 10000);

    window.addEventListener('focus', load);

    return () => {

      stopped = true;

      clearInterval(timer);

      window.removeEventListener('focus', load);

    };

  }, []);

  // ==========================================
  // ACTIVE APPROVED EMPLOYEES
  // ==========================================

 
const activeEmployees = employees.filter(employee => {

  const role = String(employee.role || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ');

  return (
    employee.active === true &&
    String(employee.regStatus || '')
      .trim()
      .toUpperCase() === 'APPROVED' &&
    ['employee', 'team leader'].includes(role)
  );

});


  // ==========================================
  // DEPARTMENT NAME
  // ==========================================

  const departmentName = id => {

    return departments.find(

      item => String(item.id) === String(id)

    )?.name || 'Not assigned';

  };

  // ==========================================
  // NORMALIZE STATUS
  // ==========================================

  const normalizeStatus = value => {

    const text = String(value || '')

      .trim()

      .toUpperCase()

      .replace(/[\s-]+/g, '_');

    if (text === 'COMPLETED') {

      return 'Completed';

    }

    if (text === 'IN_PROGRESS') {

      return 'In Progress';

    }

    if (text === 'PENDING') {

      return 'Pending';

    }

    // Old records may not have a work status.

    return 'Submitted';

  };

  // ==========================================
  // BUILD EMPLOYEE WORK UPDATE RECORDS
  // ==========================================

  const records = activeEmployees.map(employee => {

    const employeeUpdates = updates

      .filter(update => {

        const employeeId =

          update.employeeId ?? update.userId;

        const workDate =

          update.workDate ?? update.date;

        return (

          String(employeeId) === String(employee.id) &&

          String(workDate || '').slice(0, 10) === date

        );

      })

      .sort((a, b) => {

        const timeA = String(

          a.submittedAt || a.createdAt || ''

        );

        const timeB = String(

          b.submittedAt || b.createdAt || ''

        );

        return (

          timeB.localeCompare(timeA) ||

          Number(b.id || 0) - Number(a.id || 0)

        );

      });

    // Latest submitted daily report.

    const update = employeeUpdates[0];

    return {

      id: employee.id,

      employeeCode: employee.employeeId,

      employeeName: employee.name,

      departmentId: employee.deptId,

      department: departmentName(employee.deptId),

      workSummary: update

        ? (

            update.workSummary ||

            update.workCompleted ||

            update.text ||

            update.summary ||

            'Work update submitted'

          )

        : 'No work update submitted',

      status: update

        ? normalizeStatus(update.status)

        : 'Not Submitted',

      submitted: Boolean(update),

      submittedAt: update?.submittedAt || null,

      date,

    };

  });

  // ==========================================
  // SUMMARY COUNTS
  // ==========================================

  const totalEmployees = records.length;

  const submitted = records.filter(

    record => record.submitted

  ).length;

  const completed = records.filter(

    record => record.status === 'Completed'

  ).length;

  const notSubmitted = records.filter(

    record => !record.submitted

  ).length;

  // ==========================================
  // FILTER TABLE RECORDS
  // ==========================================

  const filteredRecords = records.filter(record => {

    const matchDepartment =

      !department ||

      String(record.departmentId) === department;

    const matchStatus =

      !status ||

      record.status === status;

    const searchText = [

      record.employeeName,

      record.employeeCode,

      record.department,

      record.workSummary,

    ].join(' ').toLowerCase();

    const matchSearch = searchText.includes(

      search.trim().toLowerCase()

    );

    return (

      matchDepartment &&

      matchStatus &&

      matchSearch

    );

  });

  // ==========================================
  // RESET FILTERS
  // ==========================================

  const resetFilters = () => {

    setDepartment('');

    setStatus('');

    setSearch('');

    setDate(today());

  };

  const summaryCards = [

    {

      label: 'Total Employees',

      value: totalEmployees,

      icon: Users,

      color: 'blue',

    },

    {

      label: 'Updates Submitted',

      value: submitted,

      icon: FileCheck,

      color: 'green',

    },

    {

      label: 'Work Completed',

      value: completed,

      icon: CheckCircle2,

      color: 'cyan',

    },

    {

      label: 'Not Submitted',

      value: notSubmitted,

      icon: Clock,

      color: 'red',

    },

  ];

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) return <Wait />;

  // ==========================================
  // MAIN SCREEN
  // ==========================================

  return (

    <div className="wu-dashboard">

      {/* PAGE HEADING */}

      <div className="wu-heading">

        <div className="wu-heading-icon">

          <ClipboardList size={24} />

        </div>

        <div>

          <h2>Work Updates</h2>

          <p>Daily employee work activity</p>

        </div>

      </div>

      {/* ERROR MESSAGE */}

      {error && (

        <div className="wu-error" role="alert">

          {error}

        </div>

      )}

      {!error && (

        <>

          {/* SUMMARY CARDS */}

          <div className="wu-summary-grid">

            {summaryCards.map(card => {

              const Icon = card.icon;

              return (

                <div

                  className="wu-summary-card"

                  key={card.label}

                >

                  <div>

                    <p>{card.label}</p>

                    <h2 className={`wu-${card.color}`}>

                      {card.value}

                    </h2>

                  </div>

                  <div

                    className={`wu-stat-icon wu-bg-${card.color}`}

                  >

                    <Icon size={22} />

                  </div>

                </div>

              );

            })}

          </div>

          {/* FILTERS AND WORK UPDATES TABLE */}

          <div className="wu-content">

            <div className="wu-filters">

              {/* DEPARTMENT FILTER */}

              <label>

                Department

                <select

                  value={department}

                  onChange={event =>

                    setDepartment(event.target.value)

                  }

                >

                  <option value="">

                    All Departments

                  </option>

                  {departments.map(item => (

                    <option

                      key={item.id}

                      value={String(item.id)}

                    >

                      {item.name}

                    </option>

                  ))}

                </select>

              </label>

              {/* STATUS FILTER */}

              <label>

                Status

                <select

                  value={status}

                  onChange={event =>

                    setStatus(event.target.value)

                  }

                >

                  <option value="">All Status</option>

                  <option value="Completed">

                    Completed

                  </option>

                  <option value="In Progress">

                    In Progress

                  </option>

                  <option value="Pending">

                    Pending

                  </option>

                  <option value="Submitted">

                    Submitted

                  </option>

                  <option value="Not Submitted">

                    Not Submitted

                  </option>

                </select>

              </label>

              {/* DATE FILTER */}

              <label>

                Work date

                <input

                  type="date"

                  value={date}

                  max={today()}

                  required

                  onChange={event => {

                    if (event.target.value) {

                      setDate(event.target.value);

                    }

                  }}

                />

              </label>

              {/* EMPLOYEE SEARCH */}

              <label>

                Search employee

                <div className="wu-search">

                  <Search size={17} />

                  <input

                    type="search"

                    placeholder="Search name or employee ID"

                    value={search}

                    onChange={event =>

                      setSearch(event.target.value)

                    }

                  />

                </div>

              </label>

            </div>

            {/* TABLE HEADER */}

            <div className="wu-table-heading">

              <span>

                {filteredRecords.length} employee records

              </span>

              <button

                type="button"

                className="wu-reset"

                onClick={resetFilters}

              >

                Reset filters

              </button>

            </div>

            {/* WORK UPDATES TABLE */}

            <div className="wu-table-wrap">

              <table className="wu-table">

                <thead>

                  <tr>

                    <th>Employee</th>

                    <th>Department</th>

                    <th>Work summary</th>

                    <th>Status</th>

                  </tr>

                </thead>

                <tbody>

                  {filteredRecords.map(record => (

                    <tr key={record.id}>

                      <td>

                        <div className="wu-employee">

                          <span className="wu-avatar">

                            {String(record.employeeName || '?')

                              .split(' ')

                              .filter(Boolean)

                              .map(word => word[0])

                              .join('')

                              .slice(0, 2)

                              .toUpperCase()}

                          </span>

                          <div>

                            <strong>

                              {record.employeeName}

                            </strong>

                            <small>

                              {record.employeeCode || '-'}

                            </small>

                          </div>

                        </div>

                      </td>

                      <td>

                        {record.department}

                      </td>

                      <td className="wu-work-summary">

                        {record.workSummary}

                      </td>

                      <td>

                        <span

                          className={

                            'wu-status ' +

                            record.status

                              .toLowerCase()

                              .replace(/\s+/g, '-')

                          }

                        >

                          {record.status}

                        </span>

                      </td>

                    </tr>

                  ))}

                  {!filteredRecords.length && (

                    <tr>

                      <td

                        colSpan={4}

                        className="wu-empty"

                      >

                        <ClipboardList size={28} />

                        <p>No work updates found</p>

                        <small>

                          No employee records match the selected filters.

                        </small>

                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

            {/* READ ONLY INFORMATION */}

            <div className="wu-readonly">

              <Eye size={17} />

              <span>

                Read-only access for Admin and Super Admin

              </span>

            </div>

          </div>

        </>

      )}

    </div>

  );

}


export function Departments() {
  const [d, load] = useLoad(api.departments), [e] = useLoad(api.employees); const [m, setM] = useState(null);
  if (!d || !e) return <Wait />;
  const fields = [{ k: 'name', label: 'Department name' }, { k: 'hodId', label: 'Head of department', options: [{ v: '', l: 'Not assigned' }, ...e.filter(x => x.role === 'Department Head').map(x => ({ v: x.id, l: x.name }))] }];
  return <><div className="bar"><button className="btn" onClick={() => setM({ hodId: '' })}>Add department</button></div>
    <Table head={['Department', 'HOD', 'Employees', '']}>{d.map(x => <tr key={x.id}><td>{x.name}</td><td>{e.find(u => u.id === +x.hodId)?.name || '-'}</td><td>{e.filter(u => u.deptId === x.id).length}</td><td className="act"><button className="link" onClick={() => setM(x)}>Edit</button></td></tr>)}</Table>
    {m && <FormModal title={m.id ? 'Edit department' : 'Add department'} fields={fields} init={m} onClose={() => setM(null)} onSave={async f => { await api.saveDepartment({ ...f, hodId: f.hodId === '' ? '' : +f.hodId }); load(); }} />}</>;
}

export function Settings() {
  const [s] = useLoad(api.settings); const [f, setF] = useState(null); const [ok, setOk] = useState(false); const [err, setErr] = useState('');
  useEffect(() => {
    if (!s) return;
    setF(s);
    // the office location that attendance really uses is kept in the backend: show it once saved
    attendanceApi.office().then(o => { if (o.radiusMeters) setF(x => ({ ...x, officeLat: o.latitude, officeLng: o.longitude, radius: o.radiusMeters })); }).catch(() => {});
  }, [s]);
  if (!f) return <Wait />;
  const F = [['officeLat', 'Office latitude', 'number'], ['officeLng', 'Office longitude', 'number'], ['radius', 'Check-in radius (metres)', 'number'], ['shiftStart', 'Office start', 'time'], ['graceUntil', 'On-time until (grace)', 'time'], ['cutoff', 'Late cut-off', 'time'], ['autoCheckout', 'Auto check-out', 'time'], ['escalationMinutes', 'Escalate unanswered approvals to Admin after (minutes)', 'number']];
  return <form className="card form" onSubmit={async e => {
    e.preventDefault(); setErr('');
    try {
      // save the office location in the backend first, so check-in uses it
      await attendanceApi.saveOffice({ latitude: Number(f.officeLat), longitude: Number(f.officeLng), radiusMeters: Number(f.radius) });
      await api.saveSettings(f);
      setOk(true);
    } catch (x) { setOk(false); setErr(x.message); }
  }}>
    {F.map(([k, l, t]) => <label key={k}>{l}<input type={t} step="any" required value={f[k]} onChange={e => { setOk(false); setF({ ...f, [k]: t === 'number' ? +e.target.value : e.target.value }); }} /></label>)}
    <button className="btn">Save settings</button>{err && <p className="emp-err" role="alert">{err}</p>}{ok && <p className="ok">Settings saved.</p>}</form>;
}

export function Admins() {
  const [a, load] = useLoad(api.admins); const [m, setM] = useState(null);
  if (!a) return <Wait />;
  const rows = a.filter(x => x.role === 'admin');
  return <><div className="bar"><button className="btn" onClick={() => setM({ role: 'admin', active: true })}>Add admin</button></div>
    <Table head={['Name', 'Email', 'Status', '']}>{rows.map(x => <tr key={x.id}><td>{x.name}</td><td>{x.email}</td><td><Badge s={x.active ? 'active' : 'inactive'} /></td>
      <td className="act"><button className="link" onClick={() => setM(x)}>Edit</button><button className="link" onClick={() => api.saveAdmin({ ...x, active: !x.active }).then(load)}>{x.active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</Table>
    {m && <FormModal title={m.id ? 'Edit admin' : 'Add admin'} fields={[{ k: 'name', label: 'Name' }, { k: 'email', label: 'Email', type: 'email' }, { k: 'password', label: m.id ? 'New password (leave blank to keep)' : 'Password', type: 'password', req: !m.id }]} init={m} onClose={() => setM(null)} onSave={async f => { const { password, ...rest } = f; await api.saveAdmin(password ? f : rest); load(); }} />}</>;
}


function Crud({ title, btn, src, save, cols, fields, init }) {
  const [d, load] = useLoad(src), [m, setM] = useState(null);
  if (!d) return <Wait />;
  return <><div className="bar"><button className="btn" onClick={() => setM(init)}>{btn}</button></div>
    <Table head={[...cols.map(c => c[0]), '']}>{d.map(x => <tr key={x.id}>{cols.map(c => <td key={c[0]}>{c[1](x)}</td>)}<td className="act"><button className="link" onClick={() => setM(x)}>Edit</button></td></tr>)}</Table>
    {m && <FormModal title={title} fields={fields} init={m} onClose={() => setM(null)} onSave={async f => { await save(f); load(); }} />}</>;
}
const AUD = ['All departments', 'Sales', 'Legal', 'Accounts', 'Digital', 'IT'].map(v => ({ v, l: v }));

export function Tasks() {
  const [e] = useLoad(api.employees);
  if (!e) return <Wait />;
  const nm = id => e.find(u => u.id === +id)?.name, o = a => a.map(v => ({ v, l: v }));
  return <Crud title="Task" btn="Add task" src={api.tasks} save={f => api.saveTask({ ...f, assignedTo: +f.assignedTo })} init={{ priority: 'Medium', status: 'Pending', assignedTo: e[0].id }}
    cols={[['Task', x => x.title], ['Assigned to', x => nm(x.assignedTo)], ['Priority', x => <Badge s={x.priority} />], ['Due', x => x.due], ['Status', x => <Badge s={x.status} />]]}
    fields={[{ k: 'title', label: 'Task title' }, { k: 'assignedTo', label: 'Assign to', options: e.filter(u => u.regStatus === 'APPROVED').map(u => ({ v: u.id, l: u.name })) }, { k: 'priority', label: 'Priority', options: o(['High', 'Medium', 'Low']) }, { k: 'due', label: 'Due date', type: 'date' }, { k: 'status', label: 'Status', options: o(['Pending', 'In Progress', 'Under Review', 'Completed']) }]} />;
}
export const Meetings = () => <Crud title="Meeting" btn="Schedule meeting" src={api.meetings} save={api.saveMeeting} init={{ audience: 'All departments' }}
  cols={[['Meeting', x => x.title], ['Date', x => x.date], ['Time', x => x.time], ['Audience', x => x.audience]]}
  fields={[{ k: 'title', label: 'Title' }, { k: 'date', label: 'Date', type: 'date' }, { k: 'time', label: 'Time', type: 'time' }, { k: 'audience', label: 'Audience', options: AUD }]} />;
export const Announcements = () => <Crud title="Announcement" btn="New announcement" src={api.announcements} save={f => api.saveAnnouncement({ ...f, date: f.date || today() })} init={{ audience: 'All departments' }}
  cols={[['Title', x => <b>{x.title}</b>], ['Message', x => x.body], ['Audience', x => x.audience], ['Posted', x => x.date]]}
  fields={[{ k: 'title', label: 'Title' }, { k: 'body', label: 'Message' }, { k: 'audience', label: 'Audience', options: AUD }]} />;

export const inr = n => '₹' + Number(n).toLocaleString('en-IN');
export function Payrolls() {
  const [p, load] = useLoad(api.payroll), [e] = useLoad(api.employees);
  if (!p || !e) return <Wait />;
  const nm = id => e.find(u => u.id === id)?.name, tot = p.reduce((s, x) => s + x.net, 0), pend = p.filter(x => x.status === 'Pending').length;
  return <><div className="bar"><b className="grow">Nov 2026 · {p.length} employees · Total {inr(tot)}</b>
    <button className="btn ghost" onClick={() => csv('payroll', p.map(x => ({ name: nm(x.userId), month: x.month, basic: x.basic, allowances: x.allow, deductions: x.ded, net: x.net, status: x.status })))}>Export CSV</button>
    <button className="btn" disabled={!pend} onClick={() => api.payrollRun().then(load)}>Run payroll{pend ? ` (${pend})` : ''}</button></div>
    <Table head={['Employee', 'Monthly salary', 'Additions', 'Absence deduction', 'Net pay', 'Status']}>{p.map(x => <tr key={x.id}><td>{nm(x.userId)}</td><td>{inr(x.basic)}</td><td>{inr(x.allow)}</td><td>{inr(x.ded)}</td><td><b>{inr(x.net)}</b></td><td><Badge s={x.status} /></td></tr>)}</Table></>;
}