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
const AUD = ['All departments', 'Sales', 'Legal', 'Accounts', 'Digital', 'IT'].map(v => ({ v, l: v }));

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

  '/calendar': [CalendarRange, 'Calendar', 'Company holidays and events, shared with every employee', api.calendar, c => [['Holidays', n(c, x => x.type === 'Holiday')], ['Events', n(c, x => x.type === 'Event')], ['Weekly off', 'Tuesday']]],
  '/meetings': [Video, 'Meetings', 'Super Admin meetings with Department Heads and Admins', api.meetings, m => [['Upcoming', n(m, x => x.date >= today())], ['Held', n(m, x => x.date < today())]]],
  '/announcements': [Megaphone, 'Announcements', 'Messages to every department or one', api.announcements, a => [['Posted', a.length]]],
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



export function Announcements() {

  const [d, setD] = useState(null);

  const [m, setM] = useState(null);

  const [err, setErr] = useState('');

  const [ok, setOk] = useState('');

  const [deleting, setDeleting] = useState(null);

  const deleteLock = useRef(false);

  const user = me();

  const role = String(
    user.role || ''
  ).trim().toLowerCase();

  const isAdmin = role === 'admin';

  const isSuperAdmin = role === 'superadmin';

  // ==========================================
  // FORMAT AUDIENCE
  // ==========================================

  const formatAudience = value => {

    const labels = {

      ALL: 'All departments',

      'ALL DEPARTMENTS': 'All departments',

      SALES: 'Sales',

      LEGAL: 'Legal',

      ACCOUNTS: 'Accounts',

      DIGITAL: 'Digital',

      IT: 'IT',

    };

    return labels[
      String(value || 'ALL')
        .trim()
        .toUpperCase()
    ] || value;

  };

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = value => {

    if (!value) return '-';

    const raw = String(value);

    const normalized =
      /(?:Z|[+-]\d{2}:\d{2})$/i.test(raw)
        ? raw
        : `${raw}+05:30`;

    const date = new Date(normalized);

    if (Number.isNaN(date.getTime())) {
      return raw;
    }

    return date.toLocaleString('en-IN', {

      timeZone: 'Asia/Kolkata',

      day: '2-digit',

      month: 'short',

      year: 'numeric',

      hour: '2-digit',

      minute: '2-digit',

      hour12: true,

    });

  };

  // ==========================================
  // EDIT AND DELETE PERMISSIONS
  // ==========================================

  const canManage = item => {

    if (isSuperAdmin) return true;

    return isAdmin &&

      user.id != null &&

      String(item.createdById) ===
      String(user.id) &&

      String(item.createdByRole)
        .toUpperCase() === 'ADMIN';

  };

  // ==========================================
  // LOAD ANNOUNCEMENTS
  // ==========================================

  const load = async () => {

    try {

      const data = await api.announcements();

      setD(data);

      setErr('');

      return true;

    } catch (error) {

      setErr(

        error.message ||
        'Unable to load announcements.'

      );

      return false;
    }
  };

  // ==========================================
  // AUTOMATIC REFRESH
  // ==========================================

  useEffect(() => {

    let stopped = false;

    let running = false;

    const refresh = async () => {

      if (stopped || running) return;

      running = true;

      try {

        const data = await api.announcements();

        if (!stopped) {

          setD(data);

          setErr('');

        }

      } catch (error) {

        if (!stopped) {

          setErr(error.message);

        }

      } finally {

        running = false;

      }
    };

    refresh();

    const timer = setInterval(refresh, 5000);

    window.addEventListener('focus', refresh);

    return () => {

      stopped = true;

      clearInterval(timer);

      window.removeEventListener(
        'focus',
        refresh
      );

    };

  }, [user.id, role]);

  // ==========================================
  // SAVE ANNOUNCEMENT
  // ==========================================

  const save = async form => {

    setErr('');

    setOk('');

    await api.saveAnnouncement({

      id: form.id,

      title: form.title,

      body: form.body,

      audience: form.audience,

      priority: form.priority || 'NORMAL',

      version: form.version ?? null,

    });

    setM(null);

    setOk(

      form.id

        ? 'Announcement updated successfully.'

        : 'Announcement published successfully.'

    );

    await load();

  };

  // ==========================================
  // DELETE ANNOUNCEMENT
  // ==========================================

  const remove = async item => {

    if (!canManage(item)) return;

    if (deleteLock.current) return;

    if (!window.confirm(
      `Delete "${item.title}"?`
    )) return;

    deleteLock.current = true;

    setDeleting(item.id);

    setErr('');

    setOk('');

    try {

      await api.deleteAnnouncement(item.id);

      setD(previous =>
        (previous || []).filter(
          x => x.id !== item.id
        )
      );

      setOk(
        'Announcement deleted successfully.'
      );

      await load();

    } catch (error) {

      setErr(error.message);

    } finally {

      deleteLock.current = false;

      setDeleting(null);

    }

  };

  // ==========================================
  // LOADING AND ERROR
  // ==========================================

  if (!d) {

    if (err) {

      return (

        <div className="card">

          <p className="err">{err}</p>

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

  // ==========================================
  // EXISTING ANNOUNCEMENT DESIGN
  // ==========================================

  return (

    <>

      <div className="bar">

        {(isAdmin || isSuperAdmin) && (

          <button

            className="btn"

            onClick={() => {

              setErr('');

              setOk('');

              setM({

                title: '',

                body: '',

                audience: 'All departments',

                priority: 'NORMAL',

              });

            }}

          >

            New announcement

          </button>

        )}

      </div>

      {ok && (

        <p className="ok">

          {ok}

        </p>

      )}

      {err && (

        <p className="err">

          {err}

        </p>

      )}

      <div className="cards3">

        {d.map(x => (

          <div
            className="card ann"
            key={x.id}
          >

            <span className="b">

              {formatAudience(x.audience)}

            </span>

            <h3>{x.title}</h3>

            <p style={{

              whiteSpace: 'pre-wrap',

              overflowWrap: 'anywhere',

            }}>

              {x.message ?? x.body}

            </p>

            <small className="sub">

              Posted {formatDate(x.createdAt)}

            </small>

            <small className="sub">

              Published by: {x.createdBy || '-'}

            </small>

            {canManage(x) && (

              <div
                className="row"
                style={{
                  gap: 16,
                  marginTop: 10,
                }}
              >

                <button

                  className="link"

                  onClick={() => setM({

                    ...x,

                    body: x.message ?? x.body ?? '',

                    audience: formatAudience(x.audience),

                  })}

                >

                  Edit

                </button>

                <button

                  className="link red"

                  disabled={deleting !== null}

                  onClick={() => remove(x)}

                >

                  {deleting === x.id

                    ? 'Deleting...'

                    : 'Delete'}

                </button>

              </div>

            )}

          </div>

        ))}

      </div>

      {!d.length && (

        <p className="muted">

          No announcements available.

        </p>

      )}

      {m && (

        <FormModal

          title="Announcement"

          init={m}

          onClose={() => setM(null)}

          onSave={save}

          fields={[

            {
              k: 'title',
              label: 'Title',
            },

            {
              k: 'body',
              label: 'Message',
            },

            {
              k: 'audience',
              label: 'Audience',
              options: AUD,
            },

          ]}

        />

      )}

    </>

  );

}

// =====================================================
// AUROV HRMS - REAL BACKEND MEETING MANAGEMENT
// =====================================================

const participantKey = person =>
  `${person.type}:${person.id}`;

const formatMeetingTime = value => {
  if (!value) return '-';

  const [hour, minute] = value.split(':');
  const h = Number(hour);

  return `${h % 12 || 12}:${minute} ${
    h >= 12 ? 'PM' : 'AM'
  }`;
};

const indiaToday = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

// =====================================================
// SCHEDULE / EDIT MEETING MODAL
// =====================================================

function MeetingModal({
  init,
  opts,
  onSave,
  onClose,
}) {

  const [f, setF] = useState({
    title: '',
    date: indiaToday(),
    startTime: '',
    endTime: '',
    description: '',
    ...init,
    participantDetails:
      init.participantDetails || [],
  });

  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const admins = opts.admins || [];
  const heads = opts.heads || [];

  const allPeople = [
    ...admins,
    ...heads,
  ];

  // UPDATE FORM FIELD

  const set = key => event => {

    const value = event.target.value;

    setF(previous => ({
      ...previous,
      [key]: value,
    }));
  };

  
// ===================================================
// ADD ALL OR INDIVIDUAL PARTICIPANTS
// ===================================================

const add = value => {

  if (!value || busy) return;

  let selected = [];

  // ALL ADMINS ONLY

  if (value === 'ALL_ADMINS') {

    selected = [...admins];

  // ALL DEPARTMENT HEADS ONLY

  } else if (value === 'ALL_HEADS') {

    selected = [...heads];

  // ALL ADMINS AND DEPARTMENT HEADS

  } else if (value === 'ALL_PARTICIPANTS') {

    selected = [...allPeople];

  } else {

    // ADD INDIVIDUAL PARTICIPANT

    selected = allPeople.filter(
      person => participantKey(person) === value
    );
  }

  const isGroup = [
    'ALL_ADMINS',
    'ALL_HEADS',
    'ALL_PARTICIPANTS',
  ].includes(value);

  setF(previous => {

    const unique = new Map();

    const participants = isGroup

      ? selected

      : [
          ...previous.participantDetails,
          ...selected,
        ];

    participants.forEach(person => {

      unique.set(
        participantKey(person),
        person
      );

    });

    return {

      ...previous,

      participantDetails:
        Array.from(unique.values()),

    };
  });

  setErr('');
};

  // ===================================================
  // REMOVE INDIVIDUAL PARTICIPANT
  // ===================================================

  const remove = key => {

    setF(previous => ({
      ...previous,

      participantDetails:
        previous.participantDetails.filter(
          person => participantKey(person) !== key
        ),
    }));
  };

  // ===================================================
  // SAVE MEETING
  // ===================================================

  const submit = async event => {

    event.preventDefault();

    if (busy) return;

    setErr('');

    if (!f.title.trim()) {
      return setErr('Enter meeting title.');
    }

    if (!f.date) {
      return setErr('Select meeting date.');
    }

    if (!f.startTime || !f.endTime) {
      return setErr(
        'Select From time and To time.'
      );
    }

    if (f.endTime <= f.startTime) {
      return setErr(
        'To time must be after From time.'
      );
    }

    const start = new Date(
      `${f.date}T${f.startTime}:00+05:30`
    );

    if (start.getTime() <= Date.now()) {
      return setErr(
        'Meeting start time must be in the future.'
      );
    }

    if (!f.participantDetails.length) {
      return setErr(
        'Add at least one participant.'
      );
    }

    setBusy(true);

    try {

      await onSave({
        ...f,
        title: f.title.trim(),
      });

      onClose();

    } catch (error) {

      setErr(
        error.message ||
        'Unable to save meeting.'
      );

    } finally {

      setBusy(false);
    }
  };

  // ===================================================
  // MODAL UI
  // ===================================================

  return (

    <div className="ov">

      <form
        className="modal"
        onSubmit={submit}
      >

        <h3>
          {f.id
            ? 'Edit meeting'
            : 'Schedule meeting'}
        </h3>

        <label>

          Meeting title

          <input
            required
            maxLength={200}
            value={f.title}
            onChange={set('title')}
            disabled={busy}
            placeholder="Enter meeting title"
          />

        </label>

        <label>

          Meeting date

          <input
            type="date"
            required
            min={indiaToday()}
            value={f.date}
            onChange={set('date')}
            disabled={busy}
          />

        </label>

        <div className="row2">

          <label>

            From time (IST)

            <input
              type="time"
              required
              value={f.startTime}
              onChange={set('startTime')}
              disabled={busy}
            />

          </label>

          <label>

            To time (IST)

            <input
              type="time"
              required
              value={f.endTime}
              onChange={set('endTime')}
              disabled={busy}
            />

          </label>

        </div>

        <label>

          Meeting description

          <textarea
            rows={3}
            maxLength={3000}
            value={f.description}
            onChange={set('description')}
            disabled={busy}
            placeholder="Enter meeting agenda"
            style={{
              width: '100%',
              padding: 12,
              borderRadius: 8,
              border: '1px solid #dce5e8',
              resize: 'vertical',
              font: 'inherit',
            }}
          />

        </label>

        {/* PARTICIPANT SELECTION */}

        <label>

          Add participant

          <select
            value=""
            disabled={busy}
            onChange={event =>
              add(event.target.value)
            }
          >

            <option value="">
              Select Department Head or Admin
            </option>

            <optgroup label="Groups">

              <option
                value="ALL_ADMINS"
                disabled={!admins.length}
              >
                All Admins ({admins.length})
              </option>

              <option
                value="ALL_HEADS"
                disabled={!heads.length}
              >
                All Departments ({heads.length})
              </option>

              <option
                value="ALL_PARTICIPANTS"
                disabled={!allPeople.length}
              >
                All Admins and Department Heads
              </option>

            </optgroup>

            <optgroup label="Active Admins">

              {admins.map(person => (

                <option
                  key={participantKey(person)}
                  value={participantKey(person)}
                  disabled={
                    f.participantDetails.some(
                      selected =>
                        participantKey(selected) ===
                        participantKey(person)
                    )
                  }
                >
                  {person.name} · Admin
                </option>

              ))}

            </optgroup>

            <optgroup label="Department Heads">

              {heads.map(person => (

                <option
                  key={participantKey(person)}
                  value={participantKey(person)}
                  disabled={
                    f.participantDetails.some(
                      selected =>
                        participantKey(selected) ===
                        participantKey(person)
                    )
                  }
                >
                  {person.name} · {
                    person.department ||
                    'Department Head'
                  }
                </option>

              ))}

            </optgroup>

          </select>

        </label>

        {!allPeople.length && (

          <p className="muted">
            No active participants available.
          </p>

        )}

        {/* SELECTED PARTICIPANTS */}

        <div className="row">

          <b className="grow">

            Selected participants
            ({f.participantDetails.length})

          </b>

          {!!f.participantDetails.length && (

            <button
              type="button"
              className="link red"
              disabled={busy}
              onClick={() =>
                setF(previous => ({
                  ...previous,
                  participantDetails: [],
                }))
              }
            >
              Remove all
            </button>

          )}

        </div>

        <div className="chipsr">

          {f.participantDetails.map(person => (

            <span
              className="chip"
              key={participantKey(person)}
            >

              {person.name}

              {' · '}

              {person.type === 'ADMIN'
                ? 'Admin'
                : 'Department Head'}

              <button
                type="button"
                disabled={busy}
                aria-label={`Remove ${person.name}`}
                onClick={() =>
                  remove(participantKey(person))
                }
              >
                ×
              </button>

            </span>

          ))}

        </div>

        {err && (

          <p className="err" role="alert">
            {err}
          </p>

        )}

        <div className="row">

          <button
            type="button"
            className="btn ghost"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="btn"
            disabled={busy}
          >
            {busy
              ? 'Saving meeting...'
              : 'Save meeting'}
          </button>

        </div>

      </form>

    </div>
  );
}

// =====================================================
// MAIN MEETINGS PAGE
// SUPER ADMIN AND ADMIN
// =====================================================

export function Meetings() {

  const sa =
    String(me().role || '').toLowerCase()
    === 'superadmin';

  const [mt, setMt] = useState(null);

  const [opts, setOpts] = useState({
    admins: [],
    heads: [],
  });

  const [m, setM] = useState(null);

  const [err, setErr] = useState('');

  const [ok, setOk] = useState('');

  const [busy, setBusy] = useState(false);

  const [
    loadingParticipants,
    setLoadingParticipants,
  ] = useState(false);

  // ===================================================
  // LOAD REAL MEETINGS
  // ===================================================

  const load = async () => {

    try {

      const data = await api.meetings();

      if (!Array.isArray(data)) {
        throw new Error(
          'Invalid meetings response.'
        );
      }

      setMt(data);
      setErr('');

      return data;

    } catch (error) {

      setErr(
        error.message ||
        'Unable to load meetings.'
      );

      return null;
    }
  };

  // ===================================================
  // AUTOMATIC REFRESH EVERY 5 SECONDS
  // ===================================================

  useEffect(() => {

    let stopped = false;

    let running = false;

    const refresh = async () => {

      if (running || stopped) return;

      running = true;

      try {

        const data = await api.meetings();

        if (!Array.isArray(data)) {

          throw new Error(
            'Invalid meetings response.'
          );
        }

        if (!stopped) {

          setMt(data);
          setErr('');
        }

      } catch (error) {

        if (!stopped) {

          setErr(
            error.message ||
            'Unable to load meetings.'
          );
        }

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
      'hrms:meetings-changed',
      refresh
    );

    window.addEventListener(
      'focus',
      refresh
    );

    return () => {

      stopped = true;

      clearInterval(timer);

      window.removeEventListener(
        'hrms:meetings-changed',
        refresh
      );

      window.removeEventListener(
        'focus',
        refresh
      );
    };

  }, [sa]);

  // ===================================================
  // OPEN SCHEDULE MEETING
  // FETCH ONLY ACTIVE PARTICIPANTS
  // ===================================================

  const openMeeting = async (
    existing = null
  ) => {

    if (!sa || loadingParticipants) return;

    setLoadingParticipants(true);

    setErr('');
    setOk('');

    try {

      const data =
        await api.meetingParticipants();

      const departments =
        await api.departments()
          .catch(() => []);

      setOpts({

        admins:
          data.admins || [],

        heads:
          (data.heads || []).map(head => ({

            ...head,

            department:
              departments.find(
                d => Number(d.id) ===
                Number(head.deptId)
              )?.name || 'Department Head',

          })),
      });

      if (existing) {

        setM({

          ...existing,

          startTime:
            existing.startTime?.slice(0, 5)
            || '',

          endTime:
            existing.endTime?.slice(0, 5)
            || '',

          participantDetails:
            existing.participantDetails || [],

        });

      } else {

        setM({

          title: '',

          date: indiaToday(),

          startTime: '',

          endTime: '',

          description: '',

          participantDetails: [],

        });
      }

    } catch (error) {

      setErr(
        error.message ||
        'Unable to load participants.'
      );

    } finally {

      setLoadingParticipants(false);
    }
  };

  // ===================================================
  // SAVE REAL MEETING IN MYSQL
  // ===================================================

  const saveMeeting = async form => {

    await api.saveMeeting(form);

    const refreshed = await load();

    setOk(

      form.id

        ? 'Meeting updated successfully.'

        : 'Meeting scheduled successfully. ' +
          'Invited Admins can now view it.'
    );

    if (!refreshed) {

      setErr(
        'Meeting saved, but refresh failed.'
      );
    }
  };

  // ===================================================
  // MARK MEETING COMPLETED
  // ===================================================

  const completeMeeting = async meeting => {

    if (!sa || busy) return;

    const confirmed = window.confirm(
      `Mark "${meeting.title}" as completed?`
    );

    if (!confirmed) return;

    setBusy(true);

    setErr('');
    setOk('');

    try {

      await api.completeMeeting(
        meeting.id
      );

      await load();

      setOk(
        'Meeting moved to Held successfully.'
      );

    } catch (error) {

      setErr(
        error.message ||
        'Unable to complete meeting.'
      );

    } finally {

      setBusy(false);
    }
  };

  // ===================================================
  // LOADING / ERROR HANDLING
  // ===================================================

  if (!mt) {

    if (err) {

      return (

        <div className="card">

          <p className="err">{err}</p>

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

  // ===================================================
  // MEETING STATUS FROM REAL BACKEND
  // ===================================================

  const upcoming = mt.filter(
    x => x.status === 'UPCOMING'
  );

  const ongoing = mt.filter(
    x => x.status === 'ONGOING'
  );

  const held = mt.filter(
    x => x.status === 'HELD'
  ).reverse();

  // ===================================================
  // MEETING CARD
  // ===================================================

  const card = x => {

    const dt = new Date(
      `${x.date}T00:00:00`
    );

    return (

      <div
        className="card mtg"
        key={x.id}
      >

        <div className="dbox">

          <b>{dt.getDate()}</b>

          {dt.toLocaleString(
            'en',
            { month: 'short' }
          )}

        </div>

        <div className="grow">

          <div className="row">

            <h3>{x.title}</h3>

            <Badge s={x.status} />

          </div>

          <small className="sub">

            {formatMeetingTime(x.startTime)}

            {' – '}

            {formatMeetingTime(x.endTime)}

            {' IST · Scheduled by '}

            {x.by || 'Super Admin'}

          </small>

          {x.description && (

            <p style={{
              whiteSpace: 'pre-wrap',
              marginTop: 10,
            }}>

              {x.description}

            </p>

          )}

          <div className="chipsr">

            {(x.participantDetails || []).map(
              person => (

                <span
                  className="chip"
                  key={participantKey(person)}
                >

                  {person.name}

                  {' · '}

                  {person.type === 'ADMIN'
                    ? 'Admin'
                    : 'Department Head'}

                </span>

              )
            )}

          </div>

          <small className="sub">

            {(x.participantDetails || []).length}
            {' participants'}

          </small>

        </div>

        {/* SUPER ADMIN ACTIONS ONLY */}

        {sa && (

          <div className="act">

            {x.status === 'UPCOMING' && (

              <button
                className="link"
                disabled={loadingParticipants}
                onClick={() => openMeeting(x)}
              >
                Edit
              </button>

            )}

            {(x.status === 'ONGOING' ||
              x.status === 'HELD') &&
              !x.completedAt && (

              <button
                className="btn"
                disabled={busy}
                onClick={() =>
                  completeMeeting(x)
                }
              >
                Mark completed
              </button>

            )}

          </div>

        )}

      </div>
    );
  };

  // ===================================================
  // MAIN MEETINGS UI
  // ===================================================

  return (

    <>

      {/* MEETING COUNTS */}

      <div className="g5 g3s">

        {[

          ['Upcoming Meetings', upcoming.length],

          ['Ongoing Meetings', ongoing.length],

          ['Held Meetings', held.length],

        ].map(([label, value]) => (

          <div
            className="card stat"
            key={label}
            style={{
              '--c': '#0875C1',
            }}
          >

            <div>

              <small>{label}</small>

              <h1>{value}</h1>

            </div>

          </div>

        ))}

      </div>

      {/* SCHEDULE MEETING BUTTON */}

      {sa ? (

        <div className="bar">

          <button
            className="btn"
            disabled={loadingParticipants}
            onClick={() => openMeeting()}
          >

            {loadingParticipants
              ? 'Loading participants...'
              : 'Schedule meeting'}

          </button>

        </div>

      ) : (

        <p className="muted">

          Only the Super Admin schedules meetings.
          You can view meetings assigned to you.

        </p>

      )}

      {err && (

        <p className="err">
          {err}
        </p>

      )}

      {ok && (

        <p className="ok">
          {ok}
        </p>

      )}

      {/* ONGOING MEETINGS */}

      <h3>
        Ongoing ({ongoing.length})
      </h3>

      {ongoing.map(card)}

      {!ongoing.length && (

        <p className="muted">
          No ongoing meetings.
        </p>

      )}

      {/* UPCOMING MEETINGS */}

      <h3>
        Upcoming ({upcoming.length})
      </h3>

      {upcoming.map(card)}

      {!upcoming.length && (

        <p className="muted">
          No upcoming meetings.
        </p>

      )}

      {/* HELD MEETINGS */}

      <h3>
        Held ({held.length})
      </h3>

      {held.map(card)}

      {!held.length && (

        <p className="muted">
          No completed or past meetings.
        </p>

      )}

      {/* MEETING MODAL */}

      {m && sa && (

        <MeetingModal
          init={m}
          opts={opts}
          onSave={saveMeeting}
          onClose={() => setM(null)}
        />

      )}

    </>
  );
}

// =====================================================
// END MEETING MANAGEMENT
// EXISTING PAYROLLS FUNCTION CONTINUES BELOW
// =====================================================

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
