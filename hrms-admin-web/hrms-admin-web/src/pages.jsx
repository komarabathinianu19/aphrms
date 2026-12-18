import { useEffect, useState, useRef } from 'react';
import AttendanceAdmin from './attendanceAdmin';
import SelfAttendance from './selfAttendance';
import { CheckoutApprovals } from './missedCheckout';
import { OutdoorApprovals } from './outdoorCheckin';
import { api } from './api';
export function useLoad(fn) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = async () => {
    setError('');
    try { setData(await fn()); }
    catch (e) { setError(e.message || 'Unable to load data.'); }
  };
  useEffect(() => { load(); }, []);
  return [data, load, error];
}
export const csv = (name, rows) => { if (!rows.length) return; const k = Object.keys(rows[0]); const t = [k.join(','), ...rows.map(r => k.map(c => JSON.stringify(r[c] ?? '')).join(','))].join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = name + '.csv'; a.click(); };
export const Badge = ({ s }) => <span className={'b ' + String(s).toLowerCase().replace(/\s/g, '_')}>{String(s).toLowerCase().replace(/_/g, ' ')}</span>;
export const Table = ({ head, children }) => <div className="tw"><table><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
export const Wait = () => <p className="muted">Loading…</p>;
export const ROLES = [['Employee', 'Employee'], ['Team Leader', 'Team Leader'], ['Department Head', 'Department Head']];
// FORM MODAL WITH SAVE ALERTS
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
  // HANDLE SAVE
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
  // ALERT OK BUTTON
  const closeAlert = () => {
    if (result?.success) {
      setResult(null);
      onClose();
    } else {
      // Preserve entered form details
      setResult(null);
    }
  };
  // FORM UI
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
  const [e, load, error] = useLoad(api.employees), [dp] = useLoad(api.departments);
  const [q, setQ] = useState(new URLSearchParams(location.search).get('q') || ''), [r, setR] = useState(''), [m, setM] = useState(null);
  if (error) return <p role="alert">{error} <button onClick={load}>Retry</button></p>;
  if (!e || !dp) return <Wait />;
  const dn = id => dp.find(d => d.id === id)?.name || '-';
  const rows = e.filter(x => x.regStatus === 'APPROVED' && (x.name + x.email).toLowerCase().includes(q.toLowerCase()) && (!r || x.role === r));
  const fields = [{ k: 'name', label: 'Full name' }, { k: 'gender', label: 'Gender', options: [{ v: '', l: 'Select gender' }, { v: 'Male', l: 'Male' }, { v: 'Female', l: 'Female' }] }, { k: 'email', label: 'Email', type: 'email' }, { k: 'employeeId', label: 'Employee ID' }, { k: 'mobile', label: 'Mobile (10 digits)' }, { k: 'monthlySalary', label: 'Monthly salary (₹)', type: 'number' }, { k: 'designation', label: 'Designation' }, { k: 'role', label: 'Role', options: ROLES.map(([v, l]) => ({ v, l })) }, { k: 'deptId', label: 'Department', options: dp.map(d => ({ v: d.id, l: d.name })) }];
  return <>
    <div className="bar"><input placeholder="Search name or email" value={q} onChange={x => setQ(x.target.value)} />
      <select value={r} onChange={x => setR(x.target.value)}><option value="">All roles</option>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <button className="btn ghost" onClick={() => csv('employees', rows.map(({ id, ...x }) => x))}>Export CSV</button>
      <button className="btn" onClick={() => setM({ role: 'Employee', deptId: dp[0].id, active: true, regStatus: 'APPROVED' })}>Add employee</button></div>
    <Table head={['Name', 'Email', 'Role', 'Department', 'Status', '']}>{rows.map(x => <tr key={x.id}><td><b>{x.name}</b><small className="sub">{x.employeeId} · {x.designation}</small></td><td>{x.email}</td><td>{ROLES.find(o => o[0] === x.role)?.[1] || x.role}</td><td>{dn(x.deptId)}</td><td><Badge s={x.active ? 'active' : 'inactive'} /></td>
      <td className="act"><button className="link" onClick={() => setM(x)}>Edit</button><button className="link" onClick={() => api.saveEmployee({ ...x, active: !x.active }).then(load)}>{x.active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</Table>
    {m && <FormModal title={m.id ? 'Edit employee' : 'Add employee'} fields={fields} init={m} onClose={() => setM(null)} onSave={async f => { await api.saveEmployee({ ...f, deptId: +f.deptId, monthlySalary: +f.monthlySalary || 0 }); load(); }} />}</>;
}
export function Attendance() {
  const [tab, setTab] = useState(() => {
  const selectedTab = new URLSearchParams(
    window.location.search
  ).get('tab');
  return ['daily', 'mine', 'missed', 'early', 'outdoor'].includes(selectedTab)
    ? selectedTab
    : 'daily';
});
useEffect(() => {
  const selectedTab = new URLSearchParams(
    window.location.search
  ).get('tab');
  if (['daily', 'mine', 'missed', 'early', 'outdoor'].includes(selectedTab)) {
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
    {
      id: 'outdoor',
      label: 'Outdoor Check-in',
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
      {tab === 'mine' && <SelfAttendance showApprovals={false} />}
      {/* MISSED CHECK-OUT REQUESTS */}
      {tab === 'missed' && (
        <CheckoutApprovals kind="missed" />
      )}
      {/* EARLY CHECK-OUT REQUESTS */}
      {tab === 'early' && (
        <CheckoutApprovals kind="early" />
      )}
      {/* OUTDOOR CHECK-IN REQUESTS */}
      {tab === 'outdoor' && <OutdoorApprovals />}
    </>
  );
}
export function Admins() {
  const [a, load, error] = useLoad(api.admins); const [m, setM] = useState(null);
  if (error) return <p role="alert">{error} <button onClick={load}>Retry</button></p>;
  if (!a) return <Wait />;
  const rows = a.filter(x => x.role === 'admin');
  return <><div className="bar"><button className="btn" onClick={() => setM({ role: 'admin', active: true })}>Add admin</button></div>
    <Table head={['Name', 'Email', 'Status', '']}>{rows.map(x => <tr key={x.id}><td>{x.name}</td><td>{x.email}</td><td><Badge s={x.active ? 'active' : 'inactive'} /></td>
      <td className="act"><button className="link" onClick={() => setM(x)}>Edit</button><button className="link" onClick={() => api.saveAdmin({ ...x, active: !x.active }).then(load)}>{x.active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</Table>
    {m && <FormModal title={m.id ? 'Edit admin' : 'Add admin'} fields={[{ k: 'name', label: 'Name' }, { k: 'email', label: 'Email', type: 'email' }, { k: 'password', label: m.id ? 'New password (leave blank to keep)' : 'Password', type: 'password', req: !m.id }]} init={m} onClose={() => setM(null)} onSave={async f => { const { password, ...rest } = f; await api.saveAdmin(password ? f : rest); load(); }} />}</>;
}
