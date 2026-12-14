


const BASE = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:8085/api'
).replace(/\/+$/, '');

// ==============================================
// BACKEND REQUEST
// ==============================================

async function request(method, path, body) {

  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error(
      'Session expired. Please login again.'
    );
  }

  let response;

  try {

    response = await fetch(`${BASE}${path}`, {

      method,

      cache: 'no-store',

      headers: {

        Accept: 'application/json',

        'Content-Type': 'application/json',

        Authorization: `Bearer ${token}`,

      },

      body: body === undefined
        ? undefined
        : JSON.stringify(body),

    });

  } catch {

    throw new Error(
      'Unable to connect to HRMS backend.'
    );
  }

  const data = await response.json()
    .catch(() => null);

  if (!response.ok) {

    throw new Error(

      data?.message ||

      data?.error ||

      `Meeting request failed (${response.status})`

    );
  }

  return data;
}

// ==============================================
// NOTIFY MEETING CHANGES
// ==============================================

function notifyMeetingChange() {

  window.dispatchEvent(
    new Event('hrms:meetings-changed')
  );

  localStorage.setItem(
    'hrms_meeting_sync',
    String(Date.now())
  );
}

// ==============================================
// VALIDATE PARTICIPANTS
// ==============================================

function prepareParticipants(meeting) {

  const selected =
    Array.isArray(meeting.participantDetails)

      ? meeting.participantDetails

      : Array.isArray(meeting.participants)

        ? meeting.participants

        : [];

  if (!selected.length) {

    throw new Error(
      'Select at least one participant.'
    );
  }

  const unique = new Map();

  selected.forEach(person => {

    if (
      !person ||
      typeof person !== 'object'
    ) {

      throw new Error(
        'Please update the meeting participant selector to use participant IDs.'
      );
    }

    const id = Number(person.id);

    const type = String(
      person.type || ''
    ).trim().toUpperCase();

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !['ADMIN', 'HOD'].includes(type)
    ) {

      throw new Error(
        'Invalid participant. Please select again.'
      );
    }

    unique.set(`${type}:${id}`, {

      id,

      type,

    });

  });

  return Array.from(unique.values());
}

// ==============================================
// MEETING API
// ==============================================

export const meetingApi = {

  // GET REAL MEETINGS

  meetings: () => request(
    'GET',
    '/meetings'
  ),

  // GET ACTIVE PARTICIPANTS

  meetingParticipants: () => request(
    'GET',
    '/meetings/participants'
  ),

  // CREATE / EDIT MEETING

  saveMeeting: async meeting => {

    if (!meeting) {

      throw new Error(
        'Meeting details are required.'
      );
    }

    const title = String(
      meeting.title || ''
    ).trim();

    const startTime = String(
      meeting.startTime ||
      meeting.time ||
      ''
    ).slice(0, 5);

    const endTime = String(
      meeting.endTime || ''
    ).slice(0, 5);

    if (!title) {

      throw new Error(
        'Meeting title is required.'
      );
    }

    if (!meeting.date) {

      throw new Error(
        'Meeting date is required.'
      );
    }

    if (!startTime || !endTime) {

      throw new Error(
        'Select From time and To time.'
      );
    }

    if (endTime <= startTime) {

      throw new Error(
        'End time must be after start time.'
      );
    }

    const participants =
      prepareParticipants(meeting);

    const payload = {

      title,

      date: meeting.date,

      startTime,

      endTime,

      description:
        meeting.description || '',

      participants,

      version:
        meeting.version ?? null,

    };

    const saved = meeting.id

      ? await request(

          'PUT',

          `/meetings/${meeting.id}`,

          payload

        )

      : await request(

          'POST',

          '/meetings',

          payload

        );

    notifyMeetingChange();

    return saved;
  },

  // COMPLETE MEETING

  completeMeeting: async id => {

    const result = await request(

      'PATCH',

      `/meetings/${id}/complete`

    );

    notifyMeetingChange();

    return result;
  },

};
