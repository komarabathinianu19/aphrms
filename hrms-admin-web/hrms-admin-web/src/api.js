import { BASE } from './api/base';
import { employeeApi } from './api/employeeApi';
import { attendanceApi } from './api/attendanceApi';
import { calendarApi } from './api/calendarApi';
import { taskApi } from './api/taskApi';

export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

// Department names and selected heads are still local to this browser.
// Keep the old key and preserve unrelated data when updating this list.
const KEY = 'hrms_web_db_v6_clean';
const defaults = ['Sales', 'Legal', 'Accounts', 'Digital', 'IT']
  .map((name, i) => ({ id: i + 1, name, hodId: '' }));

function readConfiguration() {
  const config = JSON.parse(localStorage.getItem(KEY) || '{}');
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('Cannot read saved department settings.');
  }
  return config;
}

async function departments() {
  try {
    const rows = readConfiguration().departments;
    return Array.isArray(rows) ? rows : defaults;
  } catch {
    return defaults;
  }
}

async function saveDepartment(item) {
  const config = readConfiguration();
  const rows = Array.isArray(config.departments) ? config.departments : [...defaults];
  const index = rows.findIndex(row => Number(row.id) === Number(item.id));
  if (item.id && index === -1) throw new Error('Department not found.');
  const saved = item.id ? { ...rows[index], ...item } : { ...item, id: Date.now() };
  if (item.id) rows[index] = saved;
  else rows.unshift(saved);
  localStorage.setItem(KEY, JSON.stringify({ ...config, departments: rows }));
  return saved;
}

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
export const api = {
  employees: employeeApi.employees,
  saveEmployee: employeeApi.saveEmployee,
  departments,
  saveDepartment,
  attendance: () => attendanceApi.day(today()),
  updates: () => http('GET', '/work-logs/summary?date=' + today()),
  admins: () => http('GET', '/admins'),
  saveAdmin: admin => http(admin.id ? 'PUT' : 'POST', admin.id ? '/admins/' + admin.id : '/admins', admin),
  calendar: calendarApi.calendar,
  tasks: taskApi.teamTasks,
};
