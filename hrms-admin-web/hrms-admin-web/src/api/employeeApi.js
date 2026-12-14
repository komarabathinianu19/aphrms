const BASE = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:8085/api'
).replace(/\/+$/, '');

async function request(method, path, body) {

  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error(
      'Your session has expired. Please log in again.'
    );
  }

  let response;

  try {

    response = await fetch(`${BASE}${path}`, {

      method,

      cache: 'no-store',

      headers: {

        'Content-Type': 'application/json',

        Authorization: `Bearer ${token}`,

      },

      body:
        body !== undefined
          ? JSON.stringify(body)
          : undefined,

    });

  } catch (error) {

    throw new Error(
      'Unable to connect to HRMS Java backend.'
    );

  }

  const data = await response.json()
    .catch(() => null);

  if (!response.ok) {

    throw new Error(

      data?.error ||

      data?.message ||

      `Employee request failed (${response.status})`

    );
  }

  return data;
}

// Notify all mounted dashboard components

function notifyEmployeeChange() {

  window.dispatchEvent(
    new Event('hrms:employees-changed')
  );

  localStorage.setItem(
    'hrms_employee_sync',
    String(Date.now())
  );
}

export const employeeApi = {

  // GET ALL EMPLOYEES

  employees: () =>
    request('GET', '/employees'),

  // GET SINGLE EMPLOYEE

  getEmployee: id =>
    request('GET', `/employees/${id}`),

  // ADD OR EDIT EMPLOYEE

  saveEmployee: async employee => {

    const payload = {

      employeeId: employee.employeeId,

      name: employee.name,

      gender: employee.gender || null,

      email: employee.email,

      mobile: employee.mobile,

      monthlySalary:
        Number(employee.monthlySalary) || 0,

      designation: employee.designation,

      role: employee.role,

      deptId: Number(employee.deptId),

      active: employee.active ?? true,

      regStatus:
        employee.regStatus || 'APPROVED',

      joiningDate: employee.joiningDate || null,

      version: employee.version ?? null,

    };

    const saved = employee.id

      ? await request(
          'PUT',
          `/employees/${employee.id}`,
          payload
        )

      : await request(
          'POST',
          '/employees',
          payload
        );

    notifyEmployeeChange();

    return saved;
  },

  // ACTIVATE OR DEACTIVATE EMPLOYEE

  changeStatus: async (id, active) => {

    const result = await request(

      'PATCH',

      `/employees/${id}/status`,

      { active }

    );

    notifyEmployeeChange();

    return result;
  },

  // COMMON DASHBOARD SUMMARY

  employeeSummary: () =>
    request('GET', '/employees/summary'),

};