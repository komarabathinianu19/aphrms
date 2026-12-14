// Payroll requests (real backend). Identity always comes from the login token.
const BASE = (
  import.meta.env.VITE_API_URL || 'http://localhost:8085/api'
).replace(/\/+$/, '');

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(BASE + path, {
      method,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Unable to connect to the HRMS backend.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || data.message || `Request failed (${response.status})`);
  }
  return data;
}

export const payrollApi = {
  // Admin / Super Admin: the payroll sheet for one month (yyyy-MM)
  sheet: month => request('GET', `/payroll?month=${encodeURIComponent(month)}`),
  // Admin / Super Admin: lock the month. ids = null pays everyone you can see
  pay: (month, ids) => request('POST', '/payroll/pay', { month, ids: ids || null }),
  // Admin / Super Admin: change a fixed monthly salary (only Super Admin for Admin accounts)
  saveSalary: (actorId, monthlySalary) => request('PUT', `/payroll/salary/${actorId}`, { monthlySalary }),
  // every role: my own payslips, newest month first
  mine: () => request('GET', '/employee/payroll'),
};

export const thisMonth = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7);

export const monthName = ym => new Date(`${ym}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
