
const BASE = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:8085/api'
).replace(/\/+$/, '');

// ==========================================
// BACKEND REQUEST
// ==========================================

async function request(method, path, body) {

  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error(
      'Session expired. Please login again.'
    );
  }

  const response = await fetch(`${BASE}${path}`, {

    method,

    cache: 'no-store',

    headers: {

      Accept: 'application/json',

      Authorization: `Bearer ${token}`,

      ...(body !== undefined
        ? { 'Content-Type': 'application/json' }
        : {}),

    },

    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {}),

  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {

    throw new Error(

      data?.error ||
      data?.message ||
      `Calendar request failed (${response.status})`

    );
  }

  return data;
}

// ==========================================
// CALENDAR REFRESH EVENT
// ==========================================

function notifyCalendarChanged() {

  window.dispatchEvent(
    new Event('hrms:calendar-changed')
  );

  try {

    localStorage.setItem(
      'hrms_calendar_sync',
      `${Date.now()}-${Math.random()}`
    );

  } catch {
    // Database save is already successful.
  }
}

// ==========================================
// CALENDAR API
// ==========================================

export const calendarApi = {

  // GET ALL HOLIDAYS AND EVENTS

  calendar: async () => {

    const data = await request(
      'GET',
      '/calendar'
    );

    if (!Array.isArray(data)) {

      throw new Error(
        'Invalid calendar response.'
      );
    }

    return data;
  },

  // GET SINGLE ENTRY

  calendarById: id =>
    request(
      'GET',
      `/calendar/${encodeURIComponent(id)}`
    ),

  // GET UPCOMING HOLIDAYS AND EVENTS

  upcomingCalendar: () =>
    request(
      'GET',
      '/calendar/upcoming'
    ),

  // GET MONTHLY CALENDAR

  monthlyCalendar: (year, month) =>
    request(

      'GET',

      `/calendar/month?year=${encodeURIComponent(year)}&month=${encodeURIComponent(month)}`

    ),

  // CREATE OR UPDATE HOLIDAY / EVENT

  saveCalendar: async form => {

    const title = String(
      form.title || ''
    ).trim();

    const date = String(
      form.date || ''
    );

    const type = form.type;

    const note = String(
      form.note || ''
    ).trim();

    if (!title) {

      throw new Error(
        'Please enter a title.'
      );
    }

    if (title.length > 200) {

      throw new Error(
        'Title must not exceed 200 characters.'
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {

      throw new Error(
        'Please select a valid date.'
      );
    }

    if (!['Holiday', 'Event'].includes(type)) {

      throw new Error(
        'Please select Holiday or Event.'
      );
    }

    if (note.length > 3000) {

      throw new Error(
        'Note must not exceed 3000 characters.'
      );
    }

    const payload = {

      title,

      date,

      type,

      note,

      version: form.version ?? null,

    };

    const editing = form.id != null;

    if (editing && form.version == null) {

      throw new Error(
        'Calendar entry is outdated. Refresh and try again.'
      );
    }

    const saved = await request(

      editing ? 'PUT' : 'POST',

      editing
        ? `/calendar/${encodeURIComponent(form.id)}`
        : '/calendar',

      payload

    );

    notifyCalendarChanged();

    return saved;
  },

  // DELETE HOLIDAY OR EVENT

  deleteCalendar: async form => {

    const id =
      typeof form === 'object'
        ? form?.id
        : form;

    if (id == null) {

      throw new Error(
        'Calendar entry ID is required.'
      );
    }

    const result = await request(

      'DELETE',

      `/calendar/${encodeURIComponent(id)}`

    );

    notifyCalendarChanged();

    return result;
  },

};
