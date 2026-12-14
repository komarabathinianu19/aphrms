
const BASE = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:8085/api'
).replace(/\/+$/, '');

// ==========================================
// AUTHENTICATED API REQUEST
// ==========================================

async function request(path, method = 'GET', body) {

  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error(
      'Your session has expired. Please login again.'
    );
  }

  const response = await fetch(`${BASE}${path}`, {

    method,

    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },

    cache: 'no-store',

    body: body !== undefined
      ? JSON.stringify(body)
      : undefined,

  });

  const data = response.status === 204
    ? null
    : await response.json().catch(() => null);

  if (!response.ok) {

    console.error('Announcement API Error:', {

      method,

      path,

      status: response.status,

      response: data,

    });

    if (response.status === 401) {

      throw new Error(
        'Your session has expired. Please login again.'
      );

    }

    if (response.status === 403) {

      throw new Error(

        data?.message ||

        'You do not have permission to perform this action.'

      );
    }

    if (response.status === 409) {

      throw new Error(
        'Announcement was modified. Refresh and try again.'
      );

    }

    throw new Error(

      data?.message ||

      data?.error ||

      `Request failed (${response.status}).`

    );
  }

  return data;
}

// ==========================================
// ANNOUNCEMENT UPDATE EVENT
// ==========================================

function notifyChange() {

  window.dispatchEvent(
    new Event('hrms:announcements-changed')
  );

}

// ==========================================
// ANNOUNCEMENT API
// ==========================================

export const announcementApi = {

  async announcements() {

    const data = await request('/announcements');

    if (!Array.isArray(data)) {

      throw new Error(
        'Invalid announcements response.'
      );

    }

    return data;
  },

  announcementById(id) {

    return request(`/announcements/${id}`);

  },

  announcementCount() {

    return request('/announcements/count');

  },

  // ==========================================
  // CREATE OR UPDATE ANNOUNCEMENT
  // ==========================================

  async saveAnnouncement(form) {

    let audience = String(
      form.audience || ''
    ).trim().toUpperCase();

    if (audience === 'ALL DEPARTMENTS') {

      audience = 'ALL';

    }

    const allowedAudiences = [

      'ALL',
      'SALES',
      'LEGAL',
      'ACCOUNTS',
      'DIGITAL',
      'IT',

    ];

    const payload = {

      title: String(
        form.title || ''
      ).trim(),

      message: String(
        form.body ?? form.message ?? ''
      ).trim(),

      audience,

      priority: String(
        form.priority || 'NORMAL'
      ).trim().toUpperCase(),

      version: form.version ?? null,

    };

    if (!payload.title) {

      throw new Error(
        'Announcement title is required.'
      );

    }

    if (!payload.message) {

      throw new Error(
        'Announcement message is required.'
      );

    }

    if (payload.title.length > 200) {

      throw new Error(
        'Title cannot exceed 200 characters.'
      );

    }

    if (payload.message.length > 5000) {

      throw new Error(
        'Message cannot exceed 5000 characters.'
      );

    }

    if (!allowedAudiences.includes(payload.audience)) {

      throw new Error(
        'Please select a valid audience.'
      );

    }

    const saved = await request(

      form.id
        ? `/announcements/${form.id}`
        : '/announcements',

      form.id ? 'PUT' : 'POST',

      payload

    );

    notifyChange();

    return saved;
  },

  // ==========================================
  // DELETE ANNOUNCEMENT
  // ==========================================

  async deleteAnnouncement(id) {

    const result = await request(

      `/announcements/${id}`,

      'DELETE'

    );

    notifyChange();

    return result;
  },

};
