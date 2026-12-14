const BASE = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:8085/api'
).replace(/\/+$/, '');

// ==========================================
// BACKEND REQUEST
// ==========================================

async function request(method, path) {

  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Session expired. Please login again.');
  }

  const response = await fetch(`${BASE}${path}`, {

    method,

    cache: 'no-store',

    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },

  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {

    throw new Error(
      data?.error ||
      data?.message ||
      `Notification request failed (${response.status})`
    );
  }

  return data;
}

// ==========================================
// NOTIFICATION API
// ==========================================

export const notificationApi = {

  // Get all notifications

  notifications: () =>
    request('GET', '/notifications'),

  // Get unread notification count

  unreadCount: () =>
    request('GET', '/notifications/unread-count'),

  // Mark individual notification as read

  markRead: id =>
    request('PATCH', `/notifications/${id}/read`),

  // Mark all notifications as read

  markAllRead: () =>
    request('PATCH', '/notifications/read-all'),

};