import { useEffect, useState, useRef } from 'react';

import {
  Users,
  FileText,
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
  Download,
  CalendarRange,
  Plus,
  UploadCloud,
  Paperclip,
  X,
  Clock,
  DownloadCloud,
  BellRing,
  AlertCircle
} from 'lucide-react';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { api, today } from './api';
import { useLoad, inr, FormModal, Badge, Wait, csv } from './pages';
const PAL = ['#39B54A', '#0875C1', '#14a3a3', '#8fd19a', '#003B63'];
const ini = n => String(n || '?').split(' ').map(w => w[0]).join('').slice(0, 2);
const me = () => JSON.parse(localStorage.getItem('user') || '{}');
const n = (a, f) => a.filter(f).length;

const HEADS = {
  '/employees': [Users, 'Employees', 'Everyone across Aurov, by role and department', api.employees, e => [['Total', n(e, x => x.regStatus === 'APPROVED')], ['Dept Heads', n(e, x => x.role === 'Department Head')], ['Team Leaders', n(e, x => x.role === 'Team Leader')], ['Sign-ups waiting', n(e, x => x.regStatus === 'PENDING')]]],
  '/attendance': [CalendarCheck, 'Attendance', 'GPS check-ins. Outside the office needs a DIGIPIN + 5-second video, reviewed by the Head, then the Admin', api.attendance, a => [['Present today', n(a, x => x.date === today() && x.status !== 'absent')], ['Late today', n(a, x => x.date === today() && x.status === 'late')], ['With Head', n(a, x => x.verify === 'PENDING_HOD_REVIEW')], ['Escalated to Admin', n(a, x => x.verify === 'PENDING_ADMIN_REVIEW')]]],
  '/leaves': [Leaf, 'Leaves', 'Casual, Sick and Earned leave requests', api.leaves, l => [['With Head', n(l, x => x.status === 'Pending' && x.level !== 'admin')], ['Escalated to Admin', n(l, x => x.status === 'Pending' && x.level === 'admin')], ['Approved', n(l, x => x.status === 'Approved')], ['Rejected', n(l, x => x.status === 'Rejected')]]],
  '/updates': [Layers, 'Work updates', 'Daily progress submitted by employees', api.updates, u => [['Today', n(u, x => x.date === today())], ['Total', u.length]]],
  
'/tasks': [
  CheckSquare,
  'Tasks',
  'Assign and track urgent or special employee work',
  api.tasks,
  tasks => [
    [
      'Pending',
      tasks.filter(
        x => x.status === 'PENDING'
      ).length
    ],
    [
      'In Progress',
      tasks.filter(
        x => x.status === 'IN_PROGRESS'
      ).length
    ],
    [
      'Completed',
      tasks.filter(
        x => x.status === 'COMPLETED'
      ).length
    ]
  ]
],

  '/calendar': [CalendarRange, 'Calendar', 'Company holidays and events, shared with every employee', api.calendar, c => [['Holidays', n(c, x => x.type === 'Holiday')], ['Events', n(c, x => x.type === 'Event')], ['Schedule', 'Company calendar']]],
  '/meetings': [Video, 'Meetings', 'Schedule and collaborate with authorized participants', api.meetings, m => [['Upcoming', n(m, x => x.date >= today())], ['Held', n(m, x => x.date < today())]]],
  '/departments': [Network, 'Departments', 'Heads, headcount and attendance at a glance', api.departments, d => [['Departments', d.length]]],
  '/payrolls': [Coins, 'Payrolls', 'Salary overview, edits and PDF statements', api.payroll, p => [['Employees', p.length], ['Pending', n(p, x => x.status === 'Pending')], ['Paid', n(p, x => x.status === 'Paid')]]],
  '/settings': [Cog, 'Settings', 'Office location, timings and attendance rules'],
  '/admins': [ShieldCheck, 'Admins', 'Accounts that manage the HR console', api.admins, a => [['Admins', n(a, x => x.role === 'admin')], ['Active', n(a, x => x.role === 'admin' && x.active)]]],
};
function Head({ icon: I, title, sub, src, calc }) {
  const [d] = useLoad(src || (async () => 0));
  return <div className="phead"><span className="ic big"><I size={24} /></span><div className="pt"><h2>{title}</h2><p>{sub}</p></div><div className="chips">{d && calc ? calc(d).map(([k, v]) => <span key={k}><b>{v}</b>{k}</span>) : null}</div></div>;
}
export const Banner = ({ path }) => { const h = HEADS[path]; return h ? <Head key={path} icon={h[0]} title={h[1]} sub={h[2]} src={h[3]} calc={h[4]} /> : null; };



// =====================================================
// URGENT TASK - ASSIGN TASK MODAL
// =====================================================

function AssignTaskModal({
  employees,
  onSave,
  onClose,
}) {

  const [form, setForm] = useState({

    title: '',

    assignedTo: '',

    description: '',

    priority: 'URGENT',

    dueDate: today(),

  });

  const [files, setFiles] = useState([]);

  const [error, setError] = useState('');

  const [saving, setSaving] = useState(false);

  const saveLock = useRef(false);

  const fileInput = useRef(null);

  const set = key => event => {

    const value = event.target.value;

    setForm(previous => ({

      ...previous,

      [key]: value,

    }));

  };

  // ==========================================
  // ADD OPTIONAL PDF FILES
  // ==========================================

  const addFiles = incoming => {

    if (saveLock.current) return;

    setError('');

    const selected = Array.from(incoming || []);

    const combined = [...files];

    for (const file of selected) {

      if (!file.name.toLowerCase().endsWith('.pdf')) {

        setError('Only PDF files are allowed.');

        return;

      }

      if (
        file.size === 0 ||
        file.size > 10 * 1024 * 1024
      ) {

        setError(
          `${file.name} must be a valid file of up to 10 MB.`
        );

        return;

      }

      const duplicate = combined.some(

        existing =>

          existing.name === file.name &&

          existing.size === file.size &&

          existing.lastModified === file.lastModified

      );

      if (!duplicate) {

        combined.push(file);

      }

    }

    if (combined.length > 5) {

      setError(
        'Maximum 5 PDF attachments are allowed.'
      );

      return;

    }

    setFiles(combined);

  };

  // ==========================================
  // REMOVE ATTACHMENT
  // ==========================================

  const removeFile = index => {

    setFiles(previous =>

      previous.filter(
        (_, i) => i !== index
      )

    );

  };

  // ==========================================
  // ASSIGN TASK
  // ==========================================

  const submit = async event => {

    event.preventDefault();

    if (saveLock.current) return;

    setError('');

    if (!form.title.trim()) {

      return setError(
        'Enter task title.'
      );

    }

    if (!form.assignedTo) {

      return setError(
        'Please select an employee.'
      );

    }

    if (!form.description.trim()) {

      return setError(
        'Enter task instructions.'
      );

    }

    if (
      !form.dueDate ||
      form.dueDate < today()
    ) {

      return setError(
        'Select a valid due date.'
      );

    }

    saveLock.current = true;

    setSaving(true);

    try {

      await onSave({

        ...form,

        files,

      });

      onClose();

    } catch (err) {

      setError(

        err.message ||

        'Unable to assign task.'

      );

    } finally {

      saveLock.current = false;

      setSaving(false);

    }

  };

  return (

    <div className="ov">

      <form
        className="modal urgent-task-modal"
        onSubmit={submit}
        aria-busy={saving}
      >

        <div className="task-modal-heading">

          <span className="task-heading-icon">

            <CheckSquare size={24} />

          </span>

          <div>

            <h3>Assign Task</h3>

            <p>

              Assign urgent or special work
              to an employee.

            </p>

          </div>

          <button
            type="button"
            className="task-close"
            disabled={saving}
            onClick={onClose}
            aria-label="Close"
          >

            <X size={20} />

          </button>

        </div>

        {/* TASK TITLE */}

        <label>

          Task title *

          <input

            required

            maxLength={200}

            value={form.title}

            onChange={set('title')}

            disabled={saving}

            placeholder="Enter task title"

          />

        </label>

        {/* ACTIVE EMPLOYEE DROPDOWN */}

        <label>

          Assign to employee *

          <select

            required

            value={form.assignedTo}

            onChange={set('assignedTo')}

            disabled={saving}

          >

            <option value="">

              Select employee

            </option>

            {employees.map(employee => (

              <option
                key={employee.id}
                value={employee.id}
              >

                {employee.name}

                {' — '}

                {employee.employeeId || employee.role}

              </option>

            ))}

          </select>

        </label>

        {!employees.length && (

          <p className="err">

            No active approved employees available.

          </p>

        )}

        {/* TASK INSTRUCTIONS */}

        <label>

          Task instructions *

          <textarea

            required

            rows={4}

            maxLength={5000}

            value={form.description}

            onChange={set('description')}

            disabled={saving}

            placeholder="Describe the work to be completed..."

          />

        </label>

        {/* PRIORITY AND DUE DATE */}

        <div className="row2">

          <label>

            Priority

            <select

              value={form.priority}

              onChange={set('priority')}

              disabled={saving}

            >

              <option value="HIGH">

                High

              </option>

              <option value="URGENT">

                Urgent

              </option>

            </select>

          </label>

          <label>

            Due date *

            <input

              type="date"

              required

              min={today()}

              value={form.dueDate}

              onChange={set('dueDate')}

              disabled={saving}

            />

          </label>

        </div>

        {/* OPTIONAL PDF UPLOAD */}

        <label>

          PDF attachments

          <small className="task-optional">

            Optional

          </small>

        </label>

        <input

          ref={fileInput}

          type="file"

          accept=".pdf,application/pdf"

          multiple

          hidden

          disabled={saving}

          onChange={event => {

            addFiles(event.target.files);

            event.target.value = '';

          }}

        />

        <button

          type="button"

          className="task-upload-area"

          disabled={saving || files.length >= 5}

          onClick={() =>

            fileInput.current?.click()

          }

          onDragOver={event => {

            event.preventDefault();

          }}

          onDrop={event => {

            event.preventDefault();

            if (!saving) {

              addFiles(
                event.dataTransfer.files
              );

            }

          }}

        >

          <UploadCloud size={30} />

          <strong>

            Upload PDF documents

          </strong>

          <span>

            Browse or drag and drop PDF files

          </span>

          <small>

            Maximum 5 files · 10 MB each

          </small>

        </button>

        {/* SELECTED PDF LIST */}

        {files.length > 0 && (

          <div className="task-file-list">

            {files.map((file, index) => (

              <div

                className="task-file-row"

                key={`${file.name}-${index}`}

              >

                <FileText size={22} />

                <div className="task-file-info">

                  <strong>

                    {file.name}

                  </strong>

                  <small>

                    {(file.size / 1024 / 1024).toFixed(2)}

                    {' MB'}

                  </small>

                </div>

                <button

                  type="button"

                  className="task-close"

                  disabled={saving}

                  onClick={() => removeFile(index)}

                  aria-label="Remove attachment"

                >

                  <X size={17} />

                </button>

              </div>

            ))}

          </div>

        )}

        {/* EMPLOYEE NOTIFICATION INFORMATION */}

        <div className="task-notice">

          <BellRing size={20} />

          <span>

            The task will be assigned to the selected
            employee. Mobile notification delivery
            will be enabled after employee app integration.

          </span>

        </div>

        {error && (

          <p className="err" role="alert">

            {error}

          </p>

        )}

        <div className="task-modal-footer">

          <button

            type="button"

            className="btn ghost"

            disabled={saving}

            onClick={onClose}

          >

            Cancel

          </button>

          <button

            type="submit"

            className="btn"

            disabled={saving || !employees.length}

          >

            {saving

              ? 'Assigning task...'

              : 'Assign Task'}

          </button>

        </div>

      </form>

    </div>

  );

}


// =====================================================
// URGENT TASK - DETAILS MODAL
// =====================================================

function TaskDetailsModal({
  task,
  onClose,
}) {

  const [error, setError] = useState('');

  const [downloading, setDownloading] =
    useState(null);

  const download = async file => {

    if (downloading !== null) return;

    setError('');

    setDownloading(file.id);

    try {

      await api.downloadTaskAttachment(

        task.id,

        file.id,

        file.fileName

      );

    } catch (err) {

      setError(

        err.message ||

        'Unable to download PDF.'

      );

    } finally {

      setDownloading(null);

    }

  };

  const statusLabels = {

    PENDING: 'Pending',

    IN_PROGRESS: 'In Progress',

    COMPLETED: 'Completed',

  };

  const formatTime = value =>

    value

      ? String(value).replace('T', ' ').slice(0, 16)

      : '-';

  return (

    <div className="ov">

      <div className="modal urgent-task-modal">

        <div className="task-modal-heading">

          <span className="task-heading-icon">

            <CheckSquare size={24} />

          </span>

          <div>

            <h3>Task Details</h3>

            <p>Assigned urgent work</p>

          </div>

          <button

            className="task-close"

            onClick={onClose}

            aria-label="Close"

          >

            <X size={20} />

          </button>

        </div>

        <div className="task-detail-title">

          <h2>{task.title}</h2>

          <span

            className={`task-status ${task.status.toLowerCase()}`}

          >

            {statusLabels[task.status]}

          </span>

        </div>

        <div className="task-detail-grid">

          <div>

            <small>Assigned employee</small>

            <strong>{task.employeeName}</strong>

          </div>

          <div>

            <small>Assigned by</small>

            <strong>{task.assignedByName}</strong>

          </div>

          <div>

            <small>Priority</small>

            <strong>{task.priority}</strong>

          </div>

          <div>

            <small>Due date</small>

            <strong>{task.dueDate}</strong>

          </div>

          <div>

            <small>Assigned at (IST)</small>

            <strong>

              {formatTime(task.createdAt)}

            </strong>

          </div>

          <div>

            <small>Completed at (IST)</small>

            <strong>

              {formatTime(task.completedAt)}

            </strong>

          </div>

        </div>

        <h4>Task instructions</h4>

        <p className="task-description">

          {task.description}

        </p>

        {task.overdue && (

          <div className="task-overdue">

            <AlertCircle size={17} />

            Task is overdue.

          </div>

        )}

        <h4>PDF attachments</h4>

        {!(task.attachments || []).length && (

          <p className="muted">

            No PDF attachments.

          </p>

        )}

        <div className="task-file-list">

          {(task.attachments || []).map(file => (

            <div
              className="task-file-row"
              key={file.id}
            >

              <FileText size={23} />

              <div className="task-file-info">

                <strong>{file.fileName}</strong>

                <small>

                  {(file.fileSize / 1024 / 1024).toFixed(2)}

                  {' MB'}

                </small>

              </div>

              <button

                type="button"

                className="link"

                disabled={downloading !== null}

                onClick={() => download(file)}

              >

                {downloading === file.id

                  ? 'Downloading...'

                  : <DownloadCloud size={20} />}

              </button>

            </div>

          ))}

        </div>

        {task.completionNote && (

          <>

            <h4>Employee completion response</h4>

            <p className="task-description">

              {task.completionNote}

            </p>

          </>

        )}

        {task.employeeNotificationPending && (

          <div className="task-notice">

            <BellRing size={18} />

            <span>

              Employee notification delivery pending
              mobile integration.

            </span>

          </div>

        )}

        {error && (

          <p className="err">{error}</p>

        )}

        <div className="task-modal-footer">

          <button

            className="btn ghost"

            onClick={onClose}

          >

            Close

          </button>

        </div>

      </div>

    </div>

  );

}


// =====================================================
// URGENT TASK - MAIN TASK BOARD
// =====================================================

export function Tasks() {

  const [tasks, setTasks] = useState(null);

  const [employees, setEmployees] = useState([]);

  const [showAssign, setShowAssign] =
    useState(false);

  const [selectedId, setSelectedId] =
    useState(null);

  const [loadingEmployees, setLoadingEmployees] =
    useState(false);

  const [error, setError] = useState('');

  const [success, setSuccess] = useState('');

  const loadSequence = useRef(0);

  const user = me();

  const role = String(

    user.role || ''

  ).toLowerCase();

  const canAssign =

    role === 'admin' ||

    role === 'superadmin';

  const columns = [

    {
      key: 'PENDING',
      label: 'Pending',
    },

    {
      key: 'IN_PROGRESS',
      label: 'In Progress',
    },

    {
      key: 'COMPLETED',
      label: 'Completed',
    },

  ];

  // ==========================================
  // LOAD REAL TASKS
  // ==========================================

  const load = async () => {

    const sequence = ++loadSequence.current;

    try {

      const data = await api.tasks();

      if (sequence !== loadSequence.current) {

        return false;

      }

      setTasks(data);

      setError('');

      return true;

    } catch (err) {

      if (sequence === loadSequence.current) {

        setError(

          err.message ||

          'Unable to load tasks.'

        );

      }

      return false;

    }

  };

  // ==========================================
  // AUTO REFRESH EVERY 5 SECONDS
  // ==========================================

  useEffect(() => {

    let stopped = false;

    let running = false;

    const refresh = async () => {

      if (
        stopped ||
        running ||
        document.hidden
      ) return;

      running = true;

      try {

        await load();

      } finally {

        running = false;

      }

    };

    refresh();

    const timer = setInterval(

      refresh,

      5000

    );

    window.addEventListener(

      'focus',

      refresh

    );

    return () => {

      stopped = true;

      loadSequence.current++;

      clearInterval(timer);

      window.removeEventListener(

        'focus',

        refresh

      );

    };

  }, [user.id, role]);

  // ==========================================
  // OPEN TASK FROM NOTIFICATION URL
  // ==========================================

  useEffect(() => {

    const taskId = new URLSearchParams(

      window.location.search

    ).get('taskId');

    if (taskId && tasks) {

      const task = tasks.find(

        x => String(x.id) === taskId

      );

      if (task) {

        setSelectedId(task.id);

      }

    }

  }, [tasks === null, window.location.search]);

  // ==========================================
  // OPEN ASSIGN TASK FORM
  // ==========================================

  const openAssign = async () => {

    if (!canAssign || loadingEmployees) return;

    setLoadingEmployees(true);

    setError('');

    setSuccess('');

    try {

      const data = await api.taskEmployees();

      setEmployees(data);

      setShowAssign(true);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoadingEmployees(false);

    }

  };

  // ==========================================
  // SAVE TASK
  // ==========================================

  const save = async form => {

    const saved = await api.saveTask(form);

    setTasks(previous => [

      saved,

      ...(previous || []).filter(

        task => task.id !== saved.id

      ),

    ]);

    setSuccess(

      `Task assigned successfully to ${saved.employeeName}.`

    );

    await load();

  };

  // ==========================================
  // LOADING / ERROR
  // ==========================================

  if (!tasks) {

    if (error) {

      return (

        <div className="card">

          <p className="err">{error}</p>

          <button

            className="btn"

            onClick={load}

          >

            Retry

          </button>

        </div>

      );

    }

    return <Wait />;

  }

  const selectedTask = tasks.find(

    task => task.id === selectedId

  );

  // ==========================================
  // MAIN TASKS UI
  // ==========================================

  return (

    <>

      <div className="bar">

        <div className="task-page-caption">

          <strong>Urgent & Special Tasks</strong>

          <small>

            Track work assigned by your account.

          </small>

        </div>

        {canAssign && (

          <button

            className="btn task-add-button"

            disabled={loadingEmployees}

            onClick={openAssign}

          >

            <Plus size={18} />

            {loadingEmployees

              ? 'Loading employees...'

              : 'Add Task'}

          </button>

        )}

      </div>

      {success && (

        <p className="ok" role="status">

          {success}

        </p>

      )}

      {error && (

        <p className="err" role="alert">

          {error}

        </p>

      )}

      {/* THREE STATUS COLUMNS */}

      <div className="urgent-task-board">

        {columns.map(column => {

          const items = tasks.filter(

            task => task.status === column.key

          );

          return (

            <section

              className="urgent-task-column"

              key={column.key}

            >

              <div className="task-column-heading">

                <span

                  className={`task-column-dot ${column.key.toLowerCase()}`}

                />

                <strong>{column.label}</strong>

                <span className="task-column-count">

                  {items.length}

                </span>

              </div>

              {!items.length && (

                <div className="task-empty">

                  No {column.label.toLowerCase()} tasks

                </div>

              )}

              {items.map(task => (

                <button

                  type="button"

                  className="urgent-task-card"

                  key={task.id}

                  onClick={() =>

                    setSelectedId(task.id)

                  }

                >

                  <div className="task-card-top">

                    <strong>{task.title}</strong>

                    <span

                      className={`task-priority ${task.priority.toLowerCase()}`}

                    >

                      {task.priority === 'URGENT'

                        ? 'Urgent'

                        : 'High'}

                    </span>

                  </div>

                  <p>

                    {task.description}

                  </p>

                  <div className="task-card-employee">

                    <span className="av">

                      {ini(task.employeeName)}

                    </span>

                    <div>

                      <strong>

                        {task.employeeName}

                      </strong>

                      <small>Assigned employee</small>

                    </div>

                  </div>

                  <div className="task-card-meta">

                    <span>

                      <Clock size={14} />

                      Due {task.dueDate}

                    </span>

                    <span>

                      <Paperclip size={14} />

                      {(task.attachments || []).length}

                    </span>

                  </div>

                  {task.overdue && (

                    <span className="task-overdue">

                      <AlertCircle size={14} />

                      Overdue

                    </span>

                  )}

                  <div className="task-card-bottom">

                    View task details

                  </div>

                </button>

              ))}

            </section>

          );

        })}

      </div>

      {/* ASSIGN TASK POPUP */}

      {showAssign && (

        <AssignTaskModal

          employees={employees}

          onSave={save}

          onClose={() => setShowAssign(false)}

        />

      )}

      {/* TASK DETAILS POPUP */}

      {selectedTask && (

        <TaskDetailsModal

          task={selectedTask}

          onClose={() => setSelectedId(null)}

        />

      )}

    </>

  );

}

export function Departments() {
  const [d, load] = useLoad(api.departments), [e] = useLoad(api.employees), [a] = useLoad(api.attendance), [m, setM] = useState(null);
  if (!d || !e || !a) return <Wait />;
  const heads = e.filter(x => x.role === 'Department Head');
  return <><div className="bar"><button className="btn" onClick={() => setM({ hodId: '' })}>Add department</button></div>
    <div className="cards3">{d.map((x, i) => { const mem = e.filter(u => u.deptId === x.id && u.regStatus === 'APPROVED'), h = e.find(u => u.id === +x.hodId), p = n(a, r => r.date === today() && r.status !== 'absent' && mem.some(u => u.id === r.userId)), v = mem.length ? Math.round(p / mem.length * 100) : 0;
      return <div className="card dcard" key={x.id} style={{ '--c': PAL[i % 5] }}><h3>{x.name}</h3><div className="kr"><span className="av">{ini(h?.name)}</span><div><b>{h?.name || 'No head assigned'}</b><small className="sub">Department Head</small></div></div>
        <div className="dstats"><span><b>{mem.length}</b>Staff</span><span><b>{n(mem, u => u.role === 'Team Leader')}</b>Team Leaders</span><span><b>{v}%</b>In today</span></div><div className="track"><i style={{ width: v + '%' }} /></div><button className="link" onClick={() => setM(x)}>Edit department</button></div>; })}</div>
    {m && <FormModal title="Department" init={m} onClose={() => setM(null)} onSave={async f => { await api.saveDepartment({ ...f, hodId: f.hodId === '' ? '' : +f.hodId }); load(); }}
      fields={[{ k: 'name', label: 'Department name' }, { k: 'hodId', label: 'Head of department', options: [{ v: '', l: 'Not assigned' }, ...heads.map(u => ({ v: u.id, l: `${u.name} (${u.designation})` }))] }]} />}</>;
}



export {default as Meetings} from './meetings';

export function Payrolls() {
  const [p, load] = useLoad(api.payroll), [e, le] = useLoad(api.employees), [dp] = useLoad(api.departments), [m, setM] = useState(null);
  if (!p || !e || !dp) return <Wait />;
  const rows = p.map(x => { const u = e.find(z => z.id === x.userId) || {}, basic = u.monthlySalary || 0; return { ...x, u, basic, net: basic - x.ded, dept: dp.find(d => d.id === u.deptId)?.name || '-' }; });
  const tot = rows.reduce((s, x) => s + x.net, 0), pend = n(rows, x => x.status === 'Pending'), byD = dp.map(d => [d.name, rows.filter(x => x.u.deptId === d.id).reduce((s, x) => s + x.net, 0)]), mx = Math.max(...byD.map(b => b[1]), 1);
  const rs = v => 'Rs. ' + Number(v).toLocaleString('en-IN'), month = p[0]?.month || '';
  const pdf = async () => {
    const doc = new jsPDF();
    try { const b = await (await fetch('/aurov-logo.png')).blob(), url = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); doc.addImage(url, 'PNG', 14, 8, 36, 24); } catch (err) { /* logo optional */ }
    doc.setFontSize(16); doc.text('AUROV HRMS - Salary Statement', 58, 18); doc.setFontSize(10); doc.text(`${month} | ${rows.length} employees | Generated ${new Date().toLocaleDateString('en-IN')} by ${me().name}`, 58, 25);
    autoTable(doc, { startY: 38, head: [['ID', 'Employee', 'Department', 'Role', 'Monthly salary', 'Deduction', 'Net pay']], body: rows.map(x => [x.u.employeeId, x.u.name, x.dept, x.u.role, rs(x.basic), rs(x.ded), rs(x.net)]), foot: [['', '', '', '', '', 'Total net', rs(tot)]], headStyles: { fillColor: [0, 59, 99] }, footStyles: { fillColor: [57, 181, 74] }, styles: { fontSize: 9 } });
    doc.save(`aurov-salary-${month.replace(/\s/g, '-').toLowerCase()}.pdf`);
  };
  return <>
    <div className="notice">Salary figures are demo data. After the backend is connected, enter each employee's real salary with Edit salary.</div>
    <div className="g5 g3s">{[['Total net payroll', inr(tot)], ['Employees', rows.length], ['Pending', pend], ['Paid', n(rows, x => x.status === 'Paid')]].map(([k, v]) => <div className="card stat" key={k} style={{ '--c': '#0875C1' }}><div><small>{k}</small><h1>{v}</h1></div></div>)}</div>
    <div className="card"><h3>Net payroll by department</h3>{byD.map(([k, v], i) => <div className="hb" key={k}><span>{k}</span><div className="track"><i style={{ width: v / mx * 100 + '%', background: PAL[i % 5] }} /></div><b>{inr(v)}</b></div>)}</div>
    <div className="bar"><b className="grow">{month} salary sheet</b><button className="btn ghost" onClick={() => csv('payroll', rows.map(x => ({ id: x.u.employeeId, name: x.u.name, department: x.dept, salary: x.basic, deduction: x.ded, net: x.net, status: x.status })))}>Export CSV</button>
      <button className="btn ghost" onClick={pdf}><Download size={14} /> Download PDF</button><button className="btn" disabled={!pend} onClick={() => api.payrollRun().then(load)}>Run payroll{pend ? ` (${pend})` : ''}</button></div>
    <div className="tw"><table><thead><tr>{['Employee', 'Department', 'Monthly salary', 'Deduction', 'Net pay', 'Status', ''].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(x => <tr key={x.id}><td><b>{x.u.name}</b><small className="sub">{x.u.employeeId} · {x.u.role}</small></td><td>{x.dept}</td><td>{inr(x.basic)}</td><td>{inr(x.ded)}</td><td><b>{inr(x.net)}</b></td><td><Badge s={x.status} /></td><td className="act"><button className="link" onClick={() => setM(x.u)}>Edit salary</button></td></tr>)}</tbody></table></div>
    {m && <FormModal title={`Salary · ${m.name}`} init={m} onClose={() => setM(null)} onSave={async f => { await api.saveEmployee({ ...m, monthlySalary: +f.monthlySalary || 0 }); le(); }} fields={[{ k: 'monthlySalary', label: 'Monthly salary (₹)', type: 'number' }]} />}</>;
}
