// Requests made by a logged-in employee
import { BASE } from './base';

async function request(method, path, body, scope = 'employee') {
  let response;
  try {
    response = await fetch(`${BASE}/${scope}${path}`, {
      method,
      keepalive: path === '/logout',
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
    const error = new Error(data.error || data.message || `Request failed (${response.status})`);
    error.expired = response.status === 401 || response.status === 403;
    throw error;
  }
  return data;
}

export const selfApi = {
  me: () => request('GET', '/me'),
  changePassword: (body, admin) => request('POST', '/change-password', body, admin ? 'auth' : 'employee'),
  session: () => request('GET', '/session', undefined, 'auth'),
  logout: () => request('POST', '/logout', undefined, 'auth'),
};
