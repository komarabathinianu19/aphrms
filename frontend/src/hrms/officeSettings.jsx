import { useEffect, useState } from 'react';
import { attendanceApi, getLocation } from './api/attendanceApi';

export function OfficeSettings() {
  const [office, setOffice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setError('');
    attendanceApi.office().then(data => {
      if (current) setOffice({
        latitude: data.latitude ?? '', longitude: data.longitude ?? '',
        radiusMeters: data.radiusMeters ?? 200,
      });
    }).catch(e => { if (current) setError(e.message); });
    return () => { current = false; };
  }, [attempt]);

  async function run(work) {
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try { await work(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  const useHere = () => run(async () => {
    const c = await getLocation();
    setOffice(prev => ({ ...prev, latitude: c.latitude, longitude: c.longitude }));
    setMessage(`Location accuracy is about ${Math.round(c.accuracy)} m. Review the coordinates before saving.`);
  });

  function save(event) {
    event.preventDefault();
    run(async () => {
      const saved = await attendanceApi.saveOffice({
        latitude: Number(office.latitude), longitude: Number(office.longitude),
        radiusMeters: Number(office.radiusMeters),
      });
      setOffice(saved);
      setMessage('Office location saved.');
    });
  }

  const field = (key, label, min, max, step = 'any') => (
    <label>{label}
      <input type="number" step={step} min={min} max={max} required disabled={busy}
        value={office[key]} onChange={e => {
          setMessage('');
          setError('');
          setOffice({ ...office, [key]: e.target.value });
        }} />
    </label>
  );

  if (!office) return error
    ? <div role="alert">{error} <button className="btn ghost" onClick={() => setAttempt(n => n + 1)}>Retry</button></div>
    : <p role="status">Loading office location…</p>;

  return <form className="card form" onSubmit={save}>
    <h3>Office location</h3>
    {field('latitude', 'Latitude', -90, 90)}
    {field('longitude', 'Longitude', -180, 180)}
    {field('radiusMeters', 'Allowed radius (metres)', 30, 2000, 1)}
    <div className="selfie-actions">
      <button type="button" className="btn ghost" disabled={busy} onClick={useHere}>Use my current location</button>
      <button className="btn" disabled={busy}>Save settings</button>
    </div>
    {error && <p role="alert" className="emp-err">{error}</p>}
    {message && <p role="status" className="ok">{message}</p>}
  </form>;
}
