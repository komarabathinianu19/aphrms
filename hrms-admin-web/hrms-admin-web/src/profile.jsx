import { appConfirm } from './dialog';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera } from 'lucide-react';
import './profile.css';

const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8085/api').replace(/\/+$/, '');
const DEPARTMENTS = { 1: 'Sales', 2: 'Legal', 3: 'Accounts', 4: 'Digital', 5: 'IT' };

async function api(path = '', body, method = body ? 'PUT' : 'GET') {
  const res = await fetch(`${BASE}/profile${path}`, {
    method, cache: 'no-store',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

/** square crop and shrink in the browser, so only a small JPEG is stored */
async function shrink(file) {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height), canvas = document.createElement('canvas');
  canvas.width = canvas.height = 384;
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 384, 384);
  g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 384, 384);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export function HeaderAvatar({ initials }) {
  const [photo, setPhoto] = useState(null);
  useEffect(() => {
    const load = () => api().then(p => setPhoto(p.photo)).catch(() => {});
    load();
    window.addEventListener('hrms:photo', load);
    return () => window.removeEventListener('hrms:photo', load);
  }, []);
  return <Link to="/profile" className="av av-link" aria-label="Open my profile">{photo ? <img src={photo} alt="" /> : initials}</Link>;
}

export function ProfilePage() {
  const [me, setMe] = useState(null), [error, setError] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { api().then(setMe).catch(e => setError(e.message)); }, []);

  const upload = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError(''); setNote(''); setBusy(true);
    try {
      const image = await shrink(file).catch(() => { throw new Error('That file could not be read. Choose a JPG or PNG photo.'); });
      await api('/photo', { image });
      setMe(m => ({ ...m, photo: image }));
      setNote('Photo saved.');
      window.dispatchEvent(new Event('hrms:photo'));
    } catch (ex) { setError(ex.message); } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!(await appConfirm('Remove your profile photo?'))) return;
    setError(''); setNote(''); setBusy(true);
    try {
      await api('/photo', null, 'DELETE');
      setMe(m => ({ ...m, photo: null }));
      setNote('Photo removed.');
      window.dispatchEvent(new Event('hrms:photo'));
    } catch (ex) { setError(ex.message); } finally { setBusy(false); }
  };

  if (!me) return <p className={error ? 'emp-err' : 'muted'}>{error || 'Loading…'}</p>;
  const rows = [['Full name', me.name], ['Email', me.email], ['Mobile', me.mobile], ['Gender', me.gender],
    ['Employee ID', me.employeeId], ['Designation', me.designation], ['Role', me.role],
    ['Department', DEPARTMENTS[me.deptId]], ['Joining date', me.joiningDate?.split('-').reverse().join('/')]];
  return (
    <div className="prof">
      <div className="prof-top">
        <label className="prof-photo">
          {me.photo ? <img src={me.photo} alt={me.name} /> : <b>{me.name?.[0]?.toUpperCase()}</b>}
          <span><Camera size={16} /></span>
          <input type="file" accept="image/*" disabled={busy} onChange={upload} aria-label="Upload profile photo" />
        </label>
        <div><h2>{me.name}</h2><p>{[me.designation, me.role].filter(Boolean).join(', ')}</p>
          <small role="status">{busy ? 'Saving…' : error || note || ''}</small>
          <div className="prof-actions">
            <label>{me.photo ? 'Edit photo' : 'Upload photo'}<input type="file" accept="image/*" disabled={busy} onChange={upload} /></label>
            {me.photo && <button type="button" disabled={busy} onClick={remove}>Remove photo</button>}
          </div></div>
      </div>
      <dl>{rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <p className="muted">Ask HR if any detail needs correcting.</p>
    </div>
  );
}
