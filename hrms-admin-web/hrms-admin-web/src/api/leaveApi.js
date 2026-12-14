const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8085/api').replace(/\/+$/, '');

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`${BASE}/leaves${path}`, {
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
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || data?.message || `Request failed (${response.status})`);
  }
  return data;
}

export const leaveApi = {
  mine: () => request('GET', '/me'),
  preview: dates => request('GET', `/preview?dates=${dates.join(',')}`),
  apply: body => request('POST', '', body),
  list: () => request('GET', ''),
  decide: (id, status) => request('PATCH', `/${id}/status`, { status }),
  setAdminGender: (userId, gender) => request('PUT', `/gender/${userId}`, { gender }),
};
