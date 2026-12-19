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
// department id -> employee ID code (Sales, Legal, Accounts, Digital, IT)
const DEPT_CODES = { 1: 'SD', 2: 'LD', 3: 'AD', 4: 'DD', 5: 'IT' };
export const ROLES = [['Employee', 'Employee'], ['Team Leader', 'Team Leader'], ['Department Head', 'Department Head']];
// FORM MODAL WITH SAVE ALERTS
export function FormModal({
  title,
  fields,
  init,
  onSave,
  onClose,
  page = false,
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
      const saved = await onSave(f);
      setResult({
        success: true,
        title: isAddEmployee
          ? 'Employee added successfully!'
          : isEditEmployee
          ? 'Employee updated successfully!'
          : 'Saved successfully!',
        message: isAddEmployee
          ? (saved?.employeeId
              ? `Employee ID ${saved.employeeId} has been created.`
              : 'Employee details have been saved successfully.')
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
    <div className={page ? 'formpage' : 'ov'}>
      <form
        className={page ? 'card empform' : 'modal'}
        onSubmit={submit}
        aria-busy={saving}
      >
        {page ? (
          <div className="empform-head">
            <button
              type="button"
              className="btn ghost"
              disabled={locked}
              onClick={onClose}
            >
              ← Back to employees
            </button>
            <h3>{title}</h3>
          </div>
        ) : (
          <h3>{title}</h3>
        )}
        <div className={page ? 'empform-grid' : 'fields-flat'}>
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
                readOnly={x.readOnly}
                maxLength={x.maxLength}
                inputMode={x.inputMode}
                min={x.min}
                autoCapitalize={x.type === 'email' ? 'none' : undefined}
                spellCheck={x.type === 'email' ? false : undefined}
                value={x.value ? x.value(f) : (f[x.k] ?? '')}
                onChange={event => {
                  if (x.readOnly) return;
                  const value = x.digits
                    ? event.target.value.replace(/\D/g, '')
                    : event.target.value;
                  setF(previous => ({
                    ...previous,
                    [x.k]: value,
                  }));
                }}
              />
            )}
            {x.hint && <small className="hint">{x.hint}</small>}
          </label>
        ))}
        </div>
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
              : page && isAddEmployee
              ? 'Add Employee'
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
  // Employee ID preview: AP-<dept code>-<number>. The server makes the final ID when saving.
  const idPreview = f => {
    if (typeof f.employeeId === 'string') return f.employeeId;
    const code = DEPT_CODES[Number(f.deptId)];
    if (!code) return 'Select a department';
    const prefix = `AP-${code}-`;
    const used = e.map(x => String(x.employeeId || '').toUpperCase())
      .filter(id => id.startsWith(prefix) && /^\d+$/.test(id.slice(prefix.length)))
      .map(id => Number(id.slice(prefix.length)));
    const top = used.length ? Math.max(...used) : 0;
    const next = f.role === 'Department Head' && !used.includes(1) ? 1
      : f.role === 'Team Leader' && !used.includes(2) ? 2
      : f.role === 'Employee' ? Math.max(top, 2) + 1
      : top + 1;
    return prefix + String(next).padStart(3, '0');
  };
  const fields = [
    { k: 'name', label: 'Full name', maxLength: 150 },
    { k: 'gender', label: 'Gender', options: [{ v: '', l: 'Select gender' }, { v: 'Male', l: 'Male' }, { v: 'Female', l: 'Female' }] },
    { k: 'email', label: 'Email', type: 'email', maxLength: 254, hint: 'Capital or small letters' },
    { k: 'mobile', label: 'Mobile number', maxLength: 10, inputMode: 'numeric', digits: true, hint: '10 digits' },
    { k: 'deptId', label: 'Department', options: dp.map(d => ({ v: d.id, l: d.name })) },
    { k: 'role', label: 'Role', options: ROLES.map(([v, l]) => ({ v, l })) },
    { k: 'designation', label: 'Designation', maxLength: 255 },
    { k: 'employeeId', label: 'Employee ID', maxLength: 50, value: idPreview, req: false, hint: 'Generated automatically. You can change it. Capital or small letters are fine.' },
    { k: 'monthlySalary', label: 'Monthly salary (₹)', type: 'number', min: 1 },
  ];
  if (m) return <FormModal page title={m.id ? 'Edit employee' : 'Add employee'} fields={fields} init={m} onClose={() => setM(null)} onSave={async f => {
    const saved = await api.saveEmployee({ ...f, employeeId: (f.employeeId || '').trim(), deptId: +f.deptId, monthlySalary: +f.monthlySalary || 0 });
    load();
    return saved;
  }} />;
  return <>
    <div className="bar"><input placeholder="Search name or email" value={q} onChange={x => setQ(x.target.value)} />
      <select value={r} onChange={x => setR(x.target.value)}><option value="">All roles</option>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <button className="btn ghost" onClick={() => csv('employees', rows.map(({ id, ...x }) => x))}>Export CSV</button>
      <button className="btn" onClick={() => setM({ role: 'Employee', deptId: dp[0].id, active: true, regStatus: 'APPROVED' })}>Add employee</button></div>
    <Table head={['Name', 'Email', 'Role', 'Department', 'Status', '']}>{rows.map(x => <tr key={x.id}><td><b>{x.name}</b><small className="sub">{x.employeeId} · {x.designation}</small></td><td>{x.email}</td><td>{ROLES.find(o => o[0] === x.role)?.[1] || x.role}</td><td>{dn(x.deptId)}</td><td><Badge s={x.active ? 'active' : 'inactive'} /></td>
      <td className="act"><button className="link" onClick={() => setM(x)}>Edit</button><button className="link" onClick={() => api.saveEmployee({ ...x, active: !x.active }).then(load)}>{x.active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</Table>
</>;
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
  const [accounts, setAccounts] = useState(null);
  const [error, setError] = useState('');
  const load = async () => {
    setError('');
    try {
      setAccounts(await api.admins());
    } catch (e) {
      setError(e.message || 'Unable to load admin accounts.');
    }
  };
  useEffect(() => { load(); }, []);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const hasSalary = value => value !== null && value !== undefined && value !== '' &&
    Number.isFinite(Number(value)) && Number(value) >= 0;
  const salary = value => hasSalary(value)
    ? Number(value).toLocaleString('en-IN', {style:'currency', currency:'INR'})
    : 'Unavailable';
  if (error) return <p role="alert">{error} <button onClick={load}>Retry</button></p>;
  if (!accounts) return <Wait />;
  const rows = accounts.filter(account => account.role === 'admin');
  if (!rows.length) return <p>No admin accounts found.</p>;
  return <>
    {rows.some(account => !hasSalary(account.monthlySalary)) &&
      <p role="alert">Salary is missing from the server response. Restart the updated backend and reload this page before editing.</p>}
    <Table head={['Name', 'Email', 'Mobile Number', 'Monthly Salary', 'Status', 'Actions']}>
      {rows.map(account => <tr key={account.id}>
        <td>{account.name}</td><td>{account.email}</td><td>{account.mobile}</td>
        <td>{salary(account.monthlySalary)}</td>
        <td><Badge s={account.active ? 'active' : 'inactive'} /></td>
        <td><button className="link" onClick={() => setViewing(account)}>View</button>{' · '}
          <button className="link" disabled={!hasSalary(account.monthlySalary)} onClick={() => setEditing(account)}>Edit</button></td>
      </tr>)}
    </Table>
    {viewing && <div className="ov"><div className="modal" role="dialog" aria-label="Admin details">
      <h3>Admin Details</h3>
      <p>Name: {viewing.name}</p><p>Gender: {viewing.gender || 'Not specified'}</p>
      <p>Email: {viewing.email}</p><p>Mobile: {viewing.mobile}</p>
      <p>Monthly Salary: {salary(viewing.monthlySalary)}</p>
      <p>Status: {viewing.active ? 'Active' : 'Inactive'}</p>
      <button className="btn ghost" onClick={() => setViewing(null)}>Close</button>
    </div></div>}
    {editing && <FormModal title="Edit Admin" init={{...editing, gender: ['Male','Female','Other'].find(v => v.toLowerCase() === String(editing.gender || '').toLowerCase()) || '', active: String(editing.active), monthlySalary: editing.monthlySalary}}
      fields={[
        {k:'name', label:'Full Name', maxLength:255},
        {k:'gender', label:'Gender', req:false, options:[{v:'',l:'Not specified'}, ...['Male','Female','Other'].map(v=>({v,l:v}))]},
        {k:'email', label:'Email Address', type:'email', maxLength:255},
        {k:'mobile', label:'Mobile Number', digits:true, maxLength:10, inputMode:'numeric'},
        {k:'monthlySalary', label:'Monthly Salary (₹)', inputMode:'decimal'},
        {k:'active', label:'Account Status', options:[{v:'true',l:'Active'},{v:'false',l:'Inactive'}]}
      ]}
      onClose={() => setEditing(null)}
      onSave={async f => {
        if (!/^[0-9]{10}$/.test(String(f.mobile ?? '').trim())) throw new Error('Enter a 10-digit mobile number.');
        if (!/^[0-9]+(\.[0-9]{1,2})?$/.test(String(f.monthlySalary).trim())) throw new Error('Enter a valid non-negative salary with up to two decimal places.');
        const requestedSalary = Number(String(f.monthlySalary).trim());
        if (requestedSalary > 9999999999.99) throw new Error('Monthly salary exceeds the database limit.');
        const result = await api.updateAdmin(editing.id, {name:f.name, gender:f.gender, email:f.email, mobile:String(f.mobile ?? '').trim(), monthlySalary:String(f.monthlySalary).trim(), active:f.active === 'true'});
        if (!result?.success) throw new Error('The server did not confirm saving the admin.');
        // Read again from the backend after the update transaction completes.
        // Do not show "Saved successfully" based only on HTTP 200.
        let fresh;
        try {
          fresh = await api.admins();
        } catch {
          throw new Error('The server accepted the update, but reloading the saved details failed. Close and reload the page to verify the salary.');
        }
        if (!Array.isArray(fresh)) throw new Error('Invalid admin list response. Reload the page to verify the salary.');
        setAccounts(fresh);
        const saved = fresh.find(account => String(account.id) === String(editing.id));
        if (!saved || !hasSalary(saved.monthlySalary) || Number(saved.monthlySalary) !== requestedSalary) {
          throw new Error('Salary could not be verified from the database response. Check the backend and reload before retrying.');
        }
        return result;
      }} />}
  </>;
}
