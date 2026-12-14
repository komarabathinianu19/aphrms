


// ==============================================
// AUROV HRMS - CENTRAL API CONFIGURATION
// ==============================================

import { authApi } from './api/authApi';
import { employeeApi } from './api/employeeApi';
import { meetingApi } from './api/meetingApi';
import { calendarApi } from './api/calendarApi';
import { announcementApi } from './api/announcementApi';
import { taskApi } from './api/taskApi';

// Employee and authentication modules use REAL backend.
// Remaining modules retain temporary local storage
// until their Java backend endpoints are implemented.

const USE_MOCK = true;

const BASE = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:8085/api'
).replace(/\/+$/, '');

// New storage key to isolate previous dummy records.
// Existing old storage is not deleted.

const KEY = 'hrms_web_db_v6_clean';

// ==============================================
// DATE UTILITIES
// ==============================================

const dAgo = n => {

  const d = new Date();

  d.setDate(d.getDate() - n);

  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
};

export const today = () => dAgo(0);

const clone = x =>
  JSON.parse(JSON.stringify(x));

// ==============================================
// INITIAL EMPTY DATABASE
// NO DUMMY EMPLOYEES
// NO DUMMY ATTENDANCE
// NO DUMMY ADMIN ACCOUNTS
// ==============================================

function seed() {

  return {

    // Temporary department configuration
    // until Department API is connected.

    departments: [

      {
        id: 1,
        name: 'Sales',
        hodId: '',
      },

      {
        id: 2,
        name: 'Legal',
        hodId: '',
      },

      {
        id: 3,
        name: 'Accounts',
        hodId: '',
      },

      {
        id: 4,
        name: 'Digital',
        hodId: '',
      },

      {
        id: 5,
        name: 'IT',
        hodId: '',
      },

   

    ],

    // No employee seed records

    employees: [],

    attendance: [],

    leaves: [],

    updates: [],

    tasks: [],

    payroll: [],

    meetings: [],

    announcements: [],

    audit: [],

    admins: [],

    accessRequests: [],

    calendar: [],

    settings: {

      officeLat: 17.4474,

      officeLng: 78.3855,

      radius: 200,

      shiftStart: '10:00',

      graceUntil: '10:15',

      cutoff: '10:30',

      autoCheckout: '18:30',

      escalationMinutes: 30,

    },

  };
}

// ==============================================
// LOAD LOCAL CONFIGURATION
// ==============================================

function loadLocalDatabase() {

  const initial = seed();

  try {

    const saved = JSON.parse(
      localStorage.getItem(KEY) || 'null'
    );

    if (
      !saved ||
      typeof saved !== 'object'
    ) {

      return initial;

    }

    return {

      ...initial,

      ...saved,

      // Employees are never loaded from localStorage

      employees: [],

      settings: {

        ...initial.settings,

        ...saved.settings,

      },

    };

  } catch (error) {

    console.error(
      'Unable to load local HRMS configuration:',
      error
    );

    return initial;
  }
}

let db = loadLocalDatabase();

// ==============================================
// LOCAL STORAGE PERSISTENCE
// ==============================================

const persist = () => {

  localStorage.setItem(

    KEY,

    JSON.stringify({

      ...db,

      // Never persist employee records locally

      employees: [],

    })

  );
};

// ==============================================
// CURRENT AUTHENTICATED USER
// ==============================================

function currentUser() {

  try {

    return JSON.parse(
      localStorage.getItem('user') || '{}'
    );

  } catch {

    return {};

  }
}

const isAdmin = () =>
  currentUser().role === 'admin';

const who = () =>
  currentUser().name || 'System';

// ==============================================
// LOCAL ACTIVITY LOG
// ==============================================

const log = action => {

  db.audit.unshift({

    id: Date.now() + Math.random(),

    by: who(),

    action,

    at: new Date().toLocaleString(
      'en-IN'
    ),

  });

};

// ==============================================
// APPROVAL WORKFLOW UTILITIES
// ==============================================

const hm = iso => {

  if (!iso) return '-';

  return new Date(iso)
    .toLocaleTimeString('en-IN', {

      hour: '2-digit',

      minute: '2-digit',

    });

};

function tick() {

  const now = Date.now();

  let changed = false;

  // Leave escalation

  db.leaves.forEach(leave => {

    if (

      leave.status === 'Pending'

      && leave.level === 'head'

      && leave.escalateAt

      && new Date(
        leave.escalateAt
      ).getTime() <= now

    ) {

      leave.level = 'admin';

      leave.escalatedAt =
        leave.escalateAt;

      changed = true;

    }

  });

  // Attendance escalation

  db.attendance.forEach(record => {

    if (

      record.verify ===
        'PENDING_HOD_REVIEW'

      && record.escalateAt

      && new Date(
        record.escalateAt
      ).getTime() <= now

    ) {

      record.verify =
        'PENDING_ADMIN_REVIEW';

      record.level = 'admin';

      record.escalatedAt =
        record.escalateAt;

      changed = true;

    }

  });

  if (changed) {

    persist();

  }
}

// ==============================================
// LOCAL LIST
// ==============================================

const list = key => async () => {

  return clone(
    db[key] || []
  );

};

// ==============================================
// LOCAL ADD / EDIT
// ONLY FOR MODULES NOT YET CONNECTED
// ==============================================

const upsert = (
  key,
  label
) => async item => {

  if (key === 'employees') {

    throw new Error(

      'Employee records must be saved '
      + 'using the Java backend.'

    );
  }

  if (!Array.isArray(db[key])) {

    db[key] = [];

  }

  const rows = db[key];

  let saved;

  if (item.id) {

    const existing = rows.find(

      x => Number(x.id) === Number(item.id)

    );

    if (!existing) {

      throw new Error(
        `${label} not found`
      );

    }

    Object.assign(
      existing,
      item
    );

    saved = existing;

    log(
      `Updated ${label} ${item.name || ''}`
    );

  } else {

    saved = {

      ...item,

      id: Date.now(),

    };

    rows.unshift(saved);

    log(
      `Created ${label} ${item.name || ''}`
    );

  }

  persist();

  return clone(saved);
};

// ==============================================
// TEMPORARY LOCAL MODULE FUNCTIONS
// NO MOCK LOGIN
// NO MOCK OTP
// NO DUMMY EMPLOYEE CREATION
// ==============================================

const mock = {

  // ============================================
  // LEAVE APPROVAL
  // ============================================

  leaveAct: async ({
    id,
    status,
  }) => {

    tick();

    const leave = db.leaves.find(

      x => Number(x.id) === Number(id)

    );

    if (!leave) {

      throw new Error(
        'Leave request not found'
      );

    }

    if (!isAdmin()) {

      throw new Error(

        'Only the Admin can decide '
        + 'escalated requests. '

        + 'Super Admin has view access.'

      );

    }

    if (leave.status !== 'Pending') {

      throw new Error(

        'This request was already decided'

      );

    }

    if (leave.level !== 'admin') {

      throw new Error(

        'Still with the Department Head. '
        + `It escalates at ${hm(leave.escalateAt)}.`

      );

    }

    if (
      !['Approved', 'Rejected'].includes(status)
    ) {

      throw new Error(
        'Invalid leave status'
      );

    }

    Object.assign(leave, {

      status,

      actionBy: who(),

      actionRole: 'Admin',

      actionAt: new Date()
        .toISOString(),

    });

    log(

      `Leave #${id} ${status} by Admin`

    );

    persist();

    return clone(leave);
  },

  // ============================================
  // ATTENDANCE APPROVAL
  // ============================================

  attendanceAct: async ({
    id,
    verify,
  }) => {

    tick();

    const attendance =
      db.attendance.find(

        x => Number(x.id) === Number(id)

      );

    if (!attendance) {

      throw new Error(
        'Attendance record not found'
      );

    }

    if (!isAdmin()) {

      throw new Error(

        'Only the Admin can decide '
        + 'escalated check-ins.'

      );

    }

    if (

      attendance.verify !==
      'PENDING_ADMIN_REVIEW'

    ) {

      throw new Error(

        attendance.verify ===
          'PENDING_HOD_REVIEW'

          ? `Still with the Department Head. `
            + `Escalates at ${hm(attendance.escalateAt)}.`

          : 'This check-in was already decided'

      );

    }

    if (
      !['APPROVED', 'REJECTED'].includes(verify)
    ) {

      throw new Error(
        'Invalid attendance verification status'
      );

    }

    Object.assign(attendance, {

      verify,

      actionBy: who(),

      actionRole: 'Admin',

      actionAt: new Date()
        .toISOString(),

    });

    log(

      `Attendance #${id} ${verify} by Admin`

    );

    persist();

    return clone(attendance);
  },

  // ============================================
  // PAYROLL
  // ============================================

  payrollRun: async () => {

    db.payroll.forEach(payroll => {

      if (payroll.status === 'Pending') {

        payroll.status = 'Processed';

      }

    });

    log(
      'Payroll processing completed'
    );

    persist();

    return {

      success: true,

    };

  },

  // ============================================
  // SYSTEM HEALTH
  // ============================================

  health: async () => {

    // Do not display fabricated uptime
    // or backup information.

    try {

      return await http(

        'GET',

        '/system/health'

      );

    } catch {

      return {

        app: 'Not verified',

        db: 'Not verified',

        uptime: '-',

        backup: '-',

        next: '-',

      };

    }

  },

  // ============================================
  // DELETE CALENDAR ENTRY
  // ============================================

  calendarDel: async ({ id }) => {

    db.calendar = db.calendar.filter(

      x => Number(x.id) !== Number(id)

    );

    log(
      'Removed calendar entry'
    );

    persist();

    return {

      success: true,

    };

  },

  // ============================================
  // SAVE OFFICE SETTINGS
  // ============================================

  saveSettings: async settings => {

    db.settings = {

      ...db.settings,

      ...settings,

    };

    log(
      'Updated office settings'
    );

    persist();

    return clone(
      db.settings
    );

  },

};

// ==============================================
// REAL JAVA BACKEND HTTP REQUEST
// ==============================================

async function http(
  method,
  path,
  body
) {

  const token =
    localStorage.getItem('token');

  const headers = {

    Accept: 'application/json',

    'Content-Type': 'application/json',

  };

  if (token) {

    headers.Authorization =
      `Bearer ${token}`;

  }

  let response;

  try {

    response = await fetch(

      BASE + path,

      {

        method,

        headers,

        cache: 'no-store',

        body:

          body !== undefined

          && method !== 'GET'

          && method !== 'HEAD'

            ? JSON.stringify(body)

            : undefined,

      }

    );

  } catch {

    throw new Error(

      'Unable to connect to '
      + 'AUROV HRMS Java backend.'

    );

  }

  if (response.status === 204) {

    return null;

  }

  const data = await response.json()
    .catch(() => null);

  if (!response.ok) {

    if (response.status === 401) {

      throw new Error(

        'Your session has expired. '
        + 'Please log in again.'

      );

    }

    if (response.status === 403) {

      throw new Error(

        'You do not have permission '
        + 'to perform this operation.'

      );

    }

    throw new Error(

      data?.error

      || data?.message

      || response.statusText

      || `Request failed (${response.status})`

    );

  }

  if (data?.success === false) {

    throw new Error(

      data.error

      || data.message

      || 'Request failed'

    );

  }

  return data;
}

// ==============================================
// HYBRID API HELPERS
// ONLY FOR UNCONNECTED MODULES
// ==============================================

const fn = (value, argument) =>

  typeof value === 'function'

    ? value(argument)

    : value;

const def = (
  localMethod,
  method,
  path
) => argument => {

  if (USE_MOCK) {

    return localMethod(argument);

  }

  return http(

    fn(method, argument),

    fn(path, argument),

    argument

  );

};

const sv = (
  key,
  label,
  base
) => def(

  upsert(key, label),

  argument =>
    argument.id
      ? 'PUT'
      : 'POST',

  argument =>
    argument.id
      ? `${base}/${argument.id}`
      : base

);

// ==============================================
// CENTRAL HRMS API EXPORT
// ==============================================

export const api = {

  // ============================================
  // 1. REAL JAVA AUTHENTICATION
  // ============================================

  login: authApi.login,

  otpSend: authApi.otpSend,

  otpVerify: authApi.otpVerify,

  forgotPassword: authApi.forgotPassword,

  resetPassword: authApi.resetPassword,

  requestAccess: authApi.requestAccess,

  // ============================================
  // 2. REAL EMPLOYEE MANAGEMENT
  // MYSQL DATABASE ONLY
  // ADMIN AND SUPER ADMIN SHARE SAME DATA
  // ============================================

  employees: employeeApi.employees,

  saveEmployee: employeeApi.saveEmployee,

  getEmployee: employeeApi.getEmployee,

  changeEmployeeStatus: employeeApi.changeStatus,

  employeeSummary: employeeApi.employeeSummary,

  // ============================================
  // 3. DEPARTMENT MANAGEMENT
  // ============================================

  departments: def(

    list('departments'),

    'GET',

    '/departments'

  ),

  saveDepartment: sv(

    'departments',

    'Department',

    '/departments'

  ),

  // ============================================
  // 4. ATTENDANCE
  // ============================================

  attendance: def(

    async () => {

      tick();

      return clone(
        db.attendance
      );

    },

    'GET',

    '/attendance'

  ),

  attendanceAct: def(

    mock.attendanceAct,

    'PATCH',

    argument =>
      `/attendance/${argument.id}/verification`

  ),

  // ============================================
  // 5. LEAVES
  // ============================================

  leaves: def(

    async () => {

      tick();

      return clone(
        db.leaves
      );

    },

    'GET',

    '/leaves'

  ),

  leaveAct: def(

    mock.leaveAct,

    'PATCH',

    argument =>
      `/leaves/${argument.id}/status`

  ),

  // ============================================
  // 6. WORK UPDATES
  // ============================================

  updates: def(

    list('updates'),

    'GET',

    '/work-updates'

  ),

  // ============================================
  // 7. OFFICE SETTINGS
  // ============================================

  settings: def(

    async () =>
      clone(db.settings),

    'GET',

    '/settings'

  ),

  saveSettings: def(

    mock.saveSettings,

    'PUT',

    '/settings'

  ),

  // ============================================
  // 8. ADMIN MANAGEMENT
  // ============================================

  // admins: def(

  //   list('admins'),

  //   'GET',

  //   '/admins'

  // ),
  // REAL ADMIN DATA FROM MYSQL

admins: () => http(
    'GET',
    '/admins'
),

adminSummary: () => http(
    'GET',
    '/admins/summary'
),

  // Prevent creating administrator credentials
  // in browser localStorage.

  saveAdmin: async admin => {

    return http(

      admin.id ? 'PUT' : 'POST',

      admin.id
        ? `/admins/${admin.id}`
        : '/admins',

      admin

    );

  },

  // ============================================
  // 9. PAYROLL
  // ============================================

  payroll: def(

    list('payroll'),

    'GET',

    '/payroll'

  ),

  payrollRun: def(

    mock.payrollRun,

    'POST',

    '/payroll/run'

  ),

  // ============================================
  // 10. ACTIVITY AND SYSTEM HEALTH
  // ============================================

  activity: def(

    list('audit'),

    'GET',

    '/activity'

  ),

  health: def(

    mock.health,

    'GET',

    '/system/health'

  ),

  // ============================================
// 11. REAL COMPANY CALENDAR - JAVA + MYSQL
// ============================================

calendar: () =>
  calendarApi.calendar(),

saveCalendar: form =>
  calendarApi.saveCalendar(form),

deleteCalendar: form =>
  calendarApi.deleteCalendar(form),

calendarById: id =>
  calendarApi.calendarById(id),

upcomingCalendar: () =>
  calendarApi.upcomingCalendar(),

monthlyCalendar: (year, month) =>
  calendarApi.monthlyCalendar(year, month),
 
// ==========================================
// REAL URGENT TASK MANAGEMENT
// JAVA + MYSQL
// ==========================================

tasks: () =>
  taskApi.tasks(),

saveTask: form =>
  taskApi.saveTask(form),

taskEmployees: () =>
  taskApi.taskEmployees(),

taskSummary: () =>
  taskApi.taskSummary(),

taskById: id =>
  taskApi.taskById(id),

taskAttachments: taskId =>
  taskApi.taskAttachments(taskId),

downloadTaskAttachment: (
  taskId,
  attachmentId,
  fileName
) =>
  taskApi.downloadTaskAttachment(
    taskId,
    attachmentId,
    fileName
  ),


 
// ==========================================
// REAL MEETINGS - JAVA + MYSQL
// ==========================================

meetings: meetingApi.meetings,

saveMeeting: meetingApi.saveMeeting,

meetingParticipants:
  meetingApi.meetingParticipants,

completeMeeting:
  meetingApi.completeMeeting,
  
// ==========================================
// REAL ANNOUNCEMENT BACKEND APIs
// ==========================================

announcements: () =>
  announcementApi.announcements(),

saveAnnouncement: form =>
  announcementApi.saveAnnouncement(form),

deleteAnnouncement: id =>
  announcementApi.deleteAnnouncement(id),

announcementById: id =>
  announcementApi.announcementById(id),

announcementCount: () =>
  announcementApi.announcementCount(),
};