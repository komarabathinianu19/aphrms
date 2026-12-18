import { BASE } from './base';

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

export const attendanceApi = {
  status: () => request('GET', '/employee/attendance'),
  enroll: body => request('POST', '/employee/attendance/face', body),
  punch: body => request('POST', '/employee/attendance/punch', body),
  explain: (kind, reason) => request('POST', `/employee/attendance/${kind}-checkout`, { reason }),
  checkoutRequests: kind => request('GET', `/employee/attendance/${kind}-checkout`),
  decideCheckout: (kind, id, status) => request('PUT', `/employee/attendance/${kind}-checkout/${id}`, { status }),
  outdoorRequest: body => request('POST', '/employee/attendance/outdoor-checkin', body),
  outdoorList: () => request('GET', '/employee/attendance/outdoor-checkin'),
  outdoorPhoto: id => request('GET', `/employee/attendance/outdoor-checkin/${id}/photo`),
  outdoorDecide: (id, status) => request('PUT', `/employee/attendance/outdoor-checkin/${id}`, { status }),
  day: date => request('GET', `/attendance?date=${date}`),
  photos: id => request('GET', `/attendance/${id}/photos`),
  faces: () => request('GET', '/attendance/faces'),
  resetFace: id => request('DELETE', `/attendance/faces/${id}`),
  late: month => request('GET', `/attendance/late?month=${month}`),
  office: () => request('GET', '/attendance/office'),
  saveOffice: body => request('PUT', '/attendance/office', body),
};

export const getLocation = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error('This browser cannot read your location.'));
    return;
  }
  navigator.geolocation.getCurrentPosition(
    p => resolve(p.coords),
    e => reject(new Error(e.code === 1
      ? 'Location is blocked. Allow location for this site and try again.'
      : 'Could not get your location. Turn on GPS and try again.')),
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
  );
});

export const time = value => (value
  ? new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  : '-');
