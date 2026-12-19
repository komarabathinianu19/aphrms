import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckSquare, Plus, X, Upload, FileText, Download, Clock } from 'lucide-react';
import './taskDetails.css';
import { taskApi } from './api/taskApi';

// ==========================================================
// TASK CENTER - shared by Super Admin, Admin, Department Head,
// Team Leader and Employee.
//
// Who can assign to whom (enforced again by the backend):
//   Super Admin      -> anyone
//   Admin            -> anyone except Super Admin
//   Department Head  -> Department Heads, Team Leaders, Employees
//   Team Leader      -> Employees
//   Employee         -> cannot assign
// Only the person a task is assigned to can post updates.
// Notifications: the assigner and the worker's Department Head only.
// ==========================================================

const COLUMNS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'COMPLETED', label: 'Completed' },
];

const LEVEL = {
  SUPERADMIN: 'Super Admin',
  ADMIN: 'Admin',
  DEPARTMENT_HEAD: 'Department Head',
  TEAM_LEADER: 'Team Leader',
  EMPLOYEE: 'Employee',
};

function capabilities(user) {
  const role = String(user?.role || '').toLowerCase();
  const job = String(user?.jobRole || '').toLowerCase();
  if (role === 'superadmin') return { rank: 5, assign: true, mine: false, team: true };
  if (role === 'admin') return { rank: 4, assign: true, mine: true, team: true };
  if (job === 'department head') return { rank: 3, assign: true, mine: true, team: true };
  if (job === 'team leader') return { rank: 2, assign: true, mine: true, team: true };
  return { rank: 1, assign: false, mine: true, team: false };
}

const fmtTime = v => v
  ? new Date(v).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short',
      hour: 'numeric', minute: '2-digit', hour12: true,
    })
  : '-';

const initials = name => String(name || '?')
  .split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();

// ----------------------------------------------------------
// ASSIGN TASK MODAL
// ----------------------------------------------------------

function AssignModal({ people, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: '', description: '', person: '', priority: 'URGENT', dueDate: '',
  });
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInput = useRef(null);
  const set = k => e => setForm({ ...form, [k]: e.target.value });
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  const submit = async e => {
    e.preventDefault();
    if (saving) return;
    setError('');
    const chosen = people.find(p => `${p.type}:${p.id}` === form.person);
    if (!chosen) { setError('Select a person.'); return; }
    setSaving(true);
    try {
      const saved = await taskApi.saveTask({
        title: form.title,
        description: form.description,
        assignedTo: chosen.id,
        assignedToType: chosen.type,
        priority: form.priority,
        dueDate: form.dueDate,
        files,
      });
      onSaved(saved);
    } catch (err) {
      setError(err.message || 'Unable to assign task.');
      setSaving(false);
    }
  };

  const pick = e => {
    const chosen = Array.from(e.target.files || []);
    e.target.value = '';
    setFiles(prev => [...prev, ...chosen].slice(0, 5));
  };

  return (
    <div className="task-editor-wrap">
      <form className="card urgent-task-modal task-editor" onSubmit={submit} aria-busy={saving}>
        <div className="task-modal-heading">
          <span className="task-heading-icon"><CheckSquare size={24} /></span>
          <div>
            <h3>Assign Task</h3>
            <p>Give work to someone below your level.</p>
          </div>
          <button type="button" className="task-close" disabled={saving} onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="task-editor-grid">
        <label>Task title *
          <input required maxLength={200} value={form.title} onChange={set('title')}
            disabled={saving} placeholder="Enter task title" />
        </label>

        <label>Assign to *
          <select required value={form.person} onChange={set('person')} disabled={saving}>
            <option value="">Select person</option>
            {people.map(p => (
              <option key={`${p.type}:${p.id}`} value={`${p.type}:${p.id}`}>
                {p.name} — {LEVEL[p.level] || p.role}{p.employeeId ? ` (${p.employeeId})` : ''}
              </option>
            ))}
          </select>
        </label>
        {!people.length && <p className="err task-editor-wide">There is nobody you can assign tasks to yet.</p>}

        <label>Priority *
          <select value={form.priority} onChange={set('priority')} disabled={saving}>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
          </select>
        </label>

        <label>Due date *
          <input type="date" required min={today} value={form.dueDate}
            onChange={set('dueDate')} disabled={saving} />
        </label>

        <label className="task-editor-wide">Task instructions *
          <textarea required rows={4} maxLength={5000} value={form.description}
            onChange={set('description')} disabled={saving}
            placeholder="Explain what needs to be done" />
        </label>

        <div className="task-editor-wide">
        <label>PDF attachments <small className="task-optional">(optional, max 5, 10 MB each)</small></label>
        <input ref={fileInput} type="file" accept="application/pdf,.pdf" multiple hidden onChange={pick} />
        <button type="button" className="task-upload-area" disabled={saving || files.length >= 5}
          onClick={() => fileInput.current?.click()}>
          <Upload size={22} />
          <span>Click to add PDF files</span>
        </button>
        {!!files.length && (
          <div className="task-file-list">
            {files.map((f, i) => (
              <div className="task-file-row" key={`${f.name}-${i}`}>
                <FileText size={18} />
                <div className="task-file-info">
                  <strong>{f.name}</strong>
                  <small>{(f.size / 1024).toFixed(0)} KB</small>
                </div>
                <button type="button" className="task-close" disabled={saving}
                  onClick={() => setFiles(files.filter((_, x) => x !== i))} aria-label="Remove file">
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        </div>
        {error && <p className="err task-editor-wide" role="alert">{error}</p>}
        </div>

        <div className="task-modal-footer">
          <button type="button" className="btn ghost" disabled={saving} onClick={onClose}>Cancel</button>
          <button className="btn" disabled={saving || !people.length}>
            {saving ? 'Assigning task...' : 'Assign Task'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ----------------------------------------------------------
// TASK DETAILS PANEL (+ progress log + update form for assignee)
// ----------------------------------------------------------

function TaskDetailsPanel({ taskId, me, onClose, onChanged }) {
  const panel = useRef(null);
  useEffect(() => {
    const node = panel.current;
    node.focus({ preventScroll: true });
    if (node.getBoundingClientRect().top < 76 || node.getBoundingClientRect().top > window.innerHeight * 0.45) {
      node.scrollIntoView({ block: 'start' });
    }
  }, [taskId]);
  const [task, setTask] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState([]);
  const [links, setLinks] = useState([]);
  const pickRef = useRef(null);
  const SHEET = /^https:\/\/docs\.google\.com\/spreadsheets\/d\//;

  const load = useCallback(async () => {
    try {
      setTask(await taskApi.taskById(taskId));
    } catch (e) {
      setError(e.message);
    }
  }, [taskId]);

  useEffect(() => { load(); }, [load]);

  const mine = task
    && Number(task.assignedTo) === Number(me.id)
    && (task.assignedToType || 'EMPLOYEE') === me.type;

  const post = async status => {
    if (busy) return;
    if (!status && !message.trim()) { setError('Write an update message.'); return; }
    if (links.some(l => !l.title.trim() || !SHEET.test(l.url.trim()))) {
      setError('Each link needs a title and a https://docs.google.com/spreadsheets/d/ address.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const saved = await taskApi.addTaskUpdate(task.id, message.trim(), status, { files, links });
      setTask(saved);
      setMessage('');
      setFiles([]);
      setLinks([]);
      onChanged(saved);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="task-editor-wrap">
      <section ref={panel} tabIndex={-1} aria-labelledby="task-details-heading"
        className="card urgent-task-modal task-editor task-details-panel">
        <div className="task-modal-heading">
          <span className="task-heading-icon"><CheckSquare size={24} /></span>
          <div><h3 id="task-details-heading">Task Details</h3></div>
          <button type="button" className="task-close" onClick={onClose} aria-label="Close task details">
            <X size={20} />
          </button>
        </div>

        {!task && !error && <p>Loading task...</p>}
        {error && <p className="err" role="alert">{error}</p>}

        {task && (
          <>
            <div className="task-detail-title">
              <h2>{task.title}</h2>
              <span className={`task-status ${task.status.toLowerCase()}`}>
                {COLUMNS.find(c => c.key === task.status)?.label || task.status}
              </span>
            </div>

            <div className="task-detail-grid">
              <div><small>Assigned to</small><strong>{task.employeeName}</strong></div>
              <div><small>Assigned by</small>
                <strong>{task.assignedByName} ({LEVEL[task.assignedByRole] || task.assignedByRole})</strong></div>
              <div><small>Priority</small><strong>{task.priority}</strong></div>
              <div><small>Due date</small><strong>{task.dueDate}</strong></div>
              <div><small>Created</small><strong>{fmtTime(task.createdAt)}</strong></div>
              <div><small>Completed</small><strong>{fmtTime(task.completedAt)}</strong></div>
            </div>

            <div className="task-detail-content">
            <div>
            <h4>Task instructions</h4>
            <p className="task-description">{task.description}</p>
            {task.overdue && <div className="task-overdue">Task is overdue.</div>}

            </div>
            <div>
            <h4>PDF attachments</h4>
            {!(task.attachments || []).length && <p>No attachments.</p>}
            <div className="task-file-list">
              {(task.attachments || []).map(f => (
                <div className="task-file-row" key={f.id}>
                  <FileText size={18} />
                  <div className="task-file-info">
                    <strong>{f.fileName}</strong>
                    <small>{(f.fileSize / 1024).toFixed(0)} KB</small>
                  </div>
                  <button type="button" className="btn ghost"
                    onClick={() => taskApi.downloadTaskAttachment(task.id, f.id, f.fileName)
                      .catch(e => setError(e.message))}>
                    <Download size={15} /> Download
                  </button>
                </div>
              ))}
            </div>

            </div>
            </div>
            <h4>Work updates</h4>
            {task.detailVisible === false
              ? <p>Summary view: progress notes are private to the assignee and their department managers.</p>
              : !(task.updates || []).length && <p>No updates yet.</p>}
            <div className="task-file-list">
              {(task.updates || []).map(u => (
                <div className="task-file-row" key={u.id} style={{ alignItems: 'flex-start' }}>
                  <Clock size={18} />
                  <div className="task-file-info">
                    <strong>{u.authorName} &middot; {COLUMNS.find(c => c.key === u.statusAfter)?.label || u.statusAfter}</strong>
                    <small>{fmtTime(u.createdAt)}</small>
                    <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{u.message}</p>
                    {(u.links || []).map((l, i) => (
                      <a key={i} href={l.url} target="_blank" rel="noopener noreferrer">{l.title}</a>
                    ))}
                    {(u.files || []).map(f => (
                      <button key={f.id} type="button" className="btn ghost"
                        onClick={() => taskApi.downloadUpdateFile(task.id, u.id, f.id, f.fileName)
                          .catch(e => setError(e.message))}>
                        <Download size={15} /> {f.fileName} ({Math.ceil(f.fileSize / 1024)} KB)
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {mine && task.status !== 'COMPLETED' && (
              <>
                <h4>Post an update</h4>
                <textarea rows={3} maxLength={2000} value={message} disabled={busy}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="What is the progress? (required for a plain update)" />
                <input ref={pickRef} type="file" multiple hidden
                  accept=".pdf,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
                  onChange={e => { setFiles(prev => [...prev, ...e.target.files].slice(0, 5)); e.target.value = ''; }} />
                <button type="button" className="task-upload-area" disabled={busy || files.length >= 5}
                  onClick={() => pickRef.current?.click()}>
                  <Upload size={20} /><span>Add evidence (PDF, Excel, image; max 5, 10 MB each)</span>
                </button>
                {files.map((f, i) => (
                  <div className="task-file-row" key={`${f.name}-${i}`}>
                    <FileText size={18} />
                    <div className="task-file-info"><strong>{f.name}</strong><small>{Math.ceil(f.size / 1024)} KB</small></div>
                    {f.type.startsWith('image/') && (
                      <img alt="" height="40" src={URL.createObjectURL(f)} onLoad={e => URL.revokeObjectURL(e.target.src)} />
                    )}
                    <button type="button" className="task-close" disabled={busy} aria-label="Remove file"
                      onClick={() => setFiles(files.filter((_, x) => x !== i))}><X size={16} /></button>
                  </div>
                ))}
                {links.map((l, i) => (
                  <div className="task-file-row" key={i}>
                    <input placeholder="Link title" value={l.title} disabled={busy}
                      onChange={e => setLinks(links.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                    <input placeholder="Google Sheets URL" value={l.url} disabled={busy}
                      onChange={e => setLinks(links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
                    <button type="button" className="task-close" disabled={busy} aria-label="Remove link"
                      onClick={() => setLinks(links.filter((_, x) => x !== i))}><X size={16} /></button>
                  </div>
                ))}
                <button type="button" className="btn ghost" disabled={busy || links.length >= 10}
                  onClick={() => setLinks([...links, { title: '', url: '' }])}>Add Google Sheet link</button>
                <div className="task-modal-footer">
                  {task.status === 'PENDING' && (
                    <button type="button" className="btn ghost" disabled={busy}
                      onClick={() => post('IN_PROGRESS')}>Start work</button>
                  )}
                  <button type="button" className="btn ghost" disabled={busy}
                    onClick={() => post(null)}>Post update</button>
                  {task.status === 'IN_PROGRESS' && (
                    <button type="button" className="btn" disabled={busy}
                      onClick={() => post('COMPLETED')}>Mark completed</button>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

// ----------------------------------------------------------
// TASK BOARD
// ----------------------------------------------------------

function Board({ tasks, showAssignee, showAssigner, onOpen }) {
  return (
    <div className="urgent-task-board">
      {COLUMNS.map(col => {
        const items = tasks.filter(t => t.status === col.key);
        return (
          <div className="urgent-task-column" key={col.key}>
            <div className="task-column-heading">
              <span className={`task-column-dot ${col.key.toLowerCase()}`} />
              <strong>{col.label}</strong>
              <span className="task-column-count">{items.length}</span>
            </div>
            {!items.length && <div className="task-empty">No {col.label.toLowerCase()} tasks</div>}
            {items.map(t => (
              <div className="urgent-task-card" key={t.id} role="button" tabIndex={0}
                onClick={e => onOpen(t.id, e.currentTarget)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(t.id, e.currentTarget); } }}>
                <div className="task-card-top">
                  <strong>{t.title}</strong>
                  <span className={`task-priority ${String(t.priority).toLowerCase()}`}>{t.priority}</span>
                </div>
                <p>{t.description}</p>
                <div className="task-card-employee">
                  <span className="av">{initials(showAssigner ? t.assignedByName : t.employeeName)}</span>
                  <div>
                    <strong>{showAssigner ? `From ${t.assignedByName}` : t.employeeName}</strong>
                    {showAssignee && showAssigner && <small>To {t.employeeName}</small>}
                  </div>
                </div>
                <div className="task-card-meta"><span>Due {t.dueDate}</span></div>
                {t.overdue && <span className="task-overdue">Overdue</span>}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

// ----------------------------------------------------------
// PAGE
// ----------------------------------------------------------

export default function TaskCenter({ user }) {
  const cap = useMemo(() => capabilities(user), [user]);
  const me = useMemo(() => ({
    id: user.id,
    type: String(user.role).toLowerCase() === 'employee' ? 'EMPLOYEE' : 'USER',
  }), [user]);

  const tabs = [
    cap.mine && ['mine', 'My tasks'],
    cap.assign && ['assigned', 'Assigned by me'],
    cap.team && ['team', cap.rank >= 4 ? 'All tasks' : 'Department tasks'],
  ].filter(Boolean);

  const [tab, setTab] = useState(tabs[0][0]);
  const [data, setData] = useState({});
  const [people, setPeople] = useState([]);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [success, setSuccess] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [openId, setOpenId] = useState(null);
  const location = useLocation();
  const trigger = useRef(null);
  const request = useRef(0);
  const showDetails = (id, element) => {
    request.current++;
    trigger.current = element;
    setOpenId(id);
  };
  const closeDetails = () => {
    setOpenId(null);
    const button = trigger.current;
    requestAnimationFrame(() => {
      if (button?.isConnected) button.focus();
    });
  };

  const load = useCallback(async () => {
    try {
      const [mine, assigned, team] = await Promise.all([
        cap.mine ? taskApi.myTasks() : [],
        cap.assign ? taskApi.tasks() : [],
        cap.team ? taskApi.teamTasks() : [],
      ]);
      setData({ mine, assigned, team });
      setError('');
    } catch (e) {
      setError(e.message || 'Unable to load tasks.');
    } finally {
      setLoaded(true);
    }
  }, [cap]);

  useEffect(() => {
    load();
    const refresh = () => load();
    window.addEventListener('hrms:tasks-changed', refresh);
    const timer = setInterval(load, 15000);
    return () => {
      window.removeEventListener('hrms:tasks-changed', refresh);
      clearInterval(timer);
    };
  }, [load]);

  // open a task straight from a notification (/tasks?taskId=12)
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('taskId');
    if (id && Number(id) > 0) showDetails(Number(id), null);
  }, [location.search, location.key]);

  const openAssign = async () => {
    setError('');
    try {
      const ticket = ++request.current;
      const options = await taskApi.assignable();
      if (ticket !== request.current) return;
      setOpenId(null);
      setPeople(options);
      setAssigning(true);
    } catch (e) {
      setError(e.message);
    }
  };

  const tasks = data[tab] || [];

  return (
    <>
      <div className="bar">
        <div className="task-page-caption">
          <strong>Tasks</strong>
          <small>
            {tab === 'mine' && 'Work assigned to you. Open a task to post updates.'}
            {tab === 'assigned' && 'Work you assigned. You are notified when it is updated.'}
            {tab === 'team' && 'Monitoring view. You cannot update these tasks.'}
          </small>
        </div>
        {cap.assign && (
          <button className="btn task-add-button" onClick={openAssign}>
            <Plus size={18} /> Assign Task
          </button>
        )}
      </div>

      {tabs.length > 1 && (
        <div className="bar" style={{ gap: 8 }}>
          {tabs.map(([key, label]) => (
            <button key={key} className={`btn${tab === key ? '' : ' ghost'}`} onClick={() => { setOpenId(null); setTab(key); }}>
              {label}{data[key] ? ` (${data[key].length})` : ''}
            </button>
          ))}
        </div>
      )}

      {success && <p className="ok" role="status">{success}</p>}
      {error && <p className="err" role="alert">{error}</p>}

      {!loaded && !error && <p role="status">Loading tasks...</p>}
      {assigning && (
        <div hidden={openId != null}>
        <AssignModal
          people={people}
          onClose={() => setAssigning(false)}
          onSaved={saved => {
            setAssigning(false);
            setSuccess(`Task assigned to ${saved.employeeName}.`);
            setTimeout(() => setSuccess(''), 4000);
            if (cap.assign) setTab('assigned');
            load();
          }}
        />
        </div>
      )}

      {openId && (
        <TaskDetailsPanel
          key={openId}
          taskId={openId}
          me={me}
          onClose={closeDetails}
          onChanged={load}
        />
      )}

      <Board
        tasks={tasks}
        showAssigner={tab !== 'assigned'}
        showAssignee={tab === 'team'}
        onOpen={showDetails}
      />

    </>
  );
}
