
const BASE = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:8085/api'
).replace(/\/+$/, '');

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const MAX_FILES = 5;

// ==========================================
// AUTHENTICATED API REQUEST
// ==========================================

async function request(
  path,
  method = 'GET',
  body,
  download = false
) {

  const token = localStorage.getItem('token');

  if (!token) {

    throw new Error(
      'Your session has expired. Please login again.'
    );

  }

  const headers = {

    Authorization: `Bearer ${token}`,

    Accept: download
      ? '*/*'
      : 'application/json',

  };

  // Browser automatically generates multipart boundary.

  if (body && !(body instanceof FormData)) {

    headers['Content-Type'] = 'application/json';

  }

  let response;

  try {

    response = await fetch(`${BASE}${path}`, {

      method,

      headers,

      cache: 'no-store',

      body: body instanceof FormData

        ? body

        : body !== undefined

          ? JSON.stringify(body)

          : undefined,

    });

  } catch {

    throw new Error(
      'Unable to connect to HRMS backend.'
    );

  }

  if (!response.ok) {

    const data = await response
      .json()
      .catch(() => null);

    console.error('Task API Error:', {

      path,

      method,

      status: response.status,

    });

    if (response.status === 401) {

      throw new Error(
        'Your session has expired. Please login again.'
      );

    }

    if (response.status === 403) {

      throw new Error(
        data?.error ||
        data?.message ||
        'Access denied. Check your login session.'
      );

    }

    if (response.status === 413) {

      throw new Error(
        'PDF upload exceeds the permitted file size.'
      );

    }

    throw new Error(

      data?.message ||

      data?.error ||

      `Task request failed (${response.status}).`

    );

  }

  if (download) {

    return response.blob();

  }

  if (response.status === 204) {

    return null;

  }

  return response.json();

}

// ==========================================
// VALIDATE PDF FILES
// ==========================================

function validateFiles(files) {

  if (files.length > MAX_FILES) {

    throw new Error(
      'Maximum 5 PDF files are allowed.'
    );

  }

  for (const file of files) {

    if (!file.name.toLowerCase().endsWith('.pdf')) {

      throw new Error(
        'Only PDF files are allowed.'
      );

    }

    if (file.size === 0) {

      throw new Error(
        `${file.name} is empty.`
      );

    }

    if (file.size > MAX_FILE_SIZE) {

      throw new Error(
        `${file.name} exceeds 10 MB.`
      );

    }

  }

}

// ==========================================
// NOTIFY FRONTEND ABOUT TASK CHANGES
// ==========================================

function notifyChange() {

  window.dispatchEvent(

    new Event('hrms:tasks-changed')

  );

}

// ==========================================
// TASK APIs
// ==========================================

export const taskApi = {

  // GET OWN ASSIGNED TASKS

  async tasks() {

    const data = await request('/tasks');

    if (!Array.isArray(data)) {

      throw new Error(
        'Invalid task response.'
      );

    }

    return data;

  },

  // PEOPLE THE CURRENT USER MAY ASSIGN TO (each row has a "type")

  async assignable() {
    const data = await request('/tasks/assignable');
    if (!Array.isArray(data)) {
      throw new Error('Invalid assignable people response.');
    }
    return data;
  },

  // TASKS ASSIGNED TO ME

  async myTasks() {
    const data = await request('/tasks/mine');
    if (!Array.isArray(data)) {
      throw new Error('Invalid task response.');
    }
    return data;
  },

  // TEAM / OVERSIGHT VIEW (view only)

  async teamTasks() {
    const data = await request('/tasks/team');
    if (!Array.isArray(data)) {
      throw new Error('Invalid task response.');
    }
    return data;
  },

  // PROGRESS LOG OF A TASK

  taskUpdates(id) {
    return request(`/tasks/${id}/updates`);
  },

  // POST A WORK UPDATE (assignee only). status optional: IN_PROGRESS | COMPLETED

  async addTaskUpdate(id, message, status, evidence = {}) {
    const files = Array.from(evidence.files || []);
    const links = (evidence.links || []).map(l => ({ title: l.title.trim(), url: l.url.trim() }));
    const payload = { message, status: status || null, links };
    let body = payload;
    if (files.length) {
      if (files.length > MAX_FILES) throw new Error('Attach at most 5 files.');
      if (files.some(f => f.size === 0 || f.size > MAX_FILE_SIZE)) {
        throw new Error('Each file must be between 1 byte and 10 MB.');
      }
      body = new FormData();
      body.append('update', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
      files.forEach(f => body.append('files', f, f.name));
    }
    const saved = await request(`/tasks/${id}/updates`, 'POST', body);
    notifyChange();
    return saved;
  },

  // DOWNLOAD EVIDENCE OF A PROGRESS UPDATE (authorised again by the server)

  async downloadUpdateFile(taskId, updateId, fileId, fileName) {
    const blob = await request(
      `/tasks/${taskId}/updates/${updateId}/files/${fileId}`, 'GET', undefined, true);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || 'evidence';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  // GET ACTIVE EMPLOYEES

  async taskEmployees() {

    const data = await request('/tasks/employees');

    if (!Array.isArray(data)) {

      throw new Error(
        'Invalid employee response.'
      );

    }

    return data;

  },

  // GET TASK SUMMARY

  taskSummary() {

    return request('/tasks/summary');

  },

  // GET SINGLE TASK

  taskById(id) {

    return request(`/tasks/${id}`);

  },

  // ASSIGN NEW TASK

  async saveTask(form) {

    const files = Array.from(
      form.files || []
    );

    const payload = {

      title: String(
        form.title || ''
      ).trim(),

      description: String(
        form.description || ''
      ).trim(),

      assignedTo: Number(
        form.assignedTo
      ),

      assignedToType: form.assignedToType || 'EMPLOYEE',

      priority: String(
        form.priority || 'URGENT'
      ).toUpperCase(),

      dueDate: form.dueDate,

    };

    if (!payload.title) {

      throw new Error(
        'Task title is required.'
      );

    }

    if (payload.title.length > 200) {

      throw new Error(
        'Task title cannot exceed 200 characters.'
      );

    }

    if (!payload.description) {

      throw new Error(
        'Task instructions are required.'
      );

    }

    if (payload.description.length > 5000) {

      throw new Error(
        'Task instructions cannot exceed 5000 characters.'
      );

    }

    if (
      !Number.isInteger(payload.assignedTo) ||
      payload.assignedTo <= 0
    ) {

      throw new Error(
        'Please select an employee.'
      );

    }

    if (!payload.dueDate) {

      throw new Error(
        'Please select a due date.'
      );

    }

    if (!['HIGH', 'URGENT'].includes(
      payload.priority
    )) {

      throw new Error(
        'Invalid task priority.'
      );

    }

    validateFiles(files);

    // ======================================
    // MULTIPART REQUEST
    // ======================================

    const data = new FormData();

    data.append(

      'task',

      new Blob(

        [JSON.stringify(payload)],

        { type: 'application/json' }

      )

    );

    files.forEach(file => {

      data.append(

        'files',

        file,

        file.name

      );

    });

    const saved = await request(

      '/tasks',

      'POST',

      data

    );

    notifyChange();

    return saved;

  },

  // GET TASK ATTACHMENTS

  taskAttachments(taskId) {

    return request(

      `/tasks/${taskId}/attachments`

    );

  },

  // DOWNLOAD SECURE PDF

  async downloadTaskAttachment(
    taskId,
    attachmentId,
    fileName
  ) {

    const blob = await request(

      `/tasks/${taskId}/attachments/${attachmentId}/download`,

      'GET',

      undefined,

      true

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;

    link.download = fileName || 'attachment.pdf';

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {

      URL.revokeObjectURL(url);

    }, 1000);

  },

};
