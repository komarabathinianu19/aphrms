import { appConfirm } from './dialog';
import { useEffect, useState } from 'react';
import { attendanceApi, getLocation, time } from './api/attendanceApi';

const todayInIndia = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const dayLabel = d => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const days = v => (Number(v) ? `${Number(v)} day${Number(v) === 1 ? '' : 's'}` : '-');

export default function AttendanceAdmin() {
  const [office, setOffice] = useState({ latitude: '', longitude: '', radiusMeters: 200 });
  const [date, setDate] = useState(todayInIndia);
  const [rows, setRows] = useState([]);
  const [faces, setFaces] = useState([]);
  const [lateMonth, setLateMonth] = useState(() => todayInIndia().slice(0, 7));
  const [lates, setLates] = useState([]);
  const [photos, setPhotos] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const run = async work => {
    setError('');
    setMessage('');
    try {
      await work();
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    run(async () => {
      const saved = await attendanceApi.office();
      if (saved.radiusMeters) setOffice(saved);
      setFaces(await attendanceApi.faces());
    });
  }, []);

  useEffect(() => {
    setRows([]);
    setPhotos(null);
    if (date) run(async () => setRows(await attendanceApi.day(date)));
  }, [date]);

  useEffect(() => {
    setLates([]);
    if (lateMonth) run(async () => setLates(await attendanceApi.late(lateMonth)));
  }, [lateMonth]);

  const useHere = () => run(async () => {
    const c = await getLocation();
    setOffice(o => ({ ...o, latitude: c.latitude, longitude: c.longitude }));
    setMessage(`Location read (accurate to about ${Math.round(c.accuracy)} m). Press Save.`);
  });

  const save = event => {
    event.preventDefault();
    run(async () => {
      await attendanceApi.saveOffice({
        latitude: Number(office.latitude),
        longitude: Number(office.longitude),
        radiusMeters: Number(office.radiusMeters),
      });
      setMessage('Office location saved.');
    });
  };

  const reset = async face => {
    if (!(await appConfirm(`Reset the registered face of ${face.name}?`))) return;
    run(async () => {
      await attendanceApi.resetFace(face.id);
      setFaces(await attendanceApi.faces());
    });
  };

  const field = (key, label) => (
    <label>
      {label}
      <input
        type="number"
        step="any"
        required
        value={office[key]}
        onChange={e => setOffice({ ...office, [key]: e.target.value })}
      />
    </label>
  );

  return (
    <>
      {error && <p className="emp-err" role="alert">{error}</p>}
      {message && <p className="lg-ok" role="status">{message}</p>}

      <form className="emp-card emp-form" onSubmit={save}>
        <h3>Office location</h3>
        {field('latitude', 'Latitude')}
        {field('longitude', 'Longitude')}
        {field('radiusMeters', 'Allowed radius (metres)')}
        <div className="selfie-actions">
          <button type="button" className="btn ghost" onClick={useHere}>Use my current location</button>
          <button className="btn">Save</button>
        </div>
      </form>

      <div className="emp-card">
        <h3>Daily attendance</h3>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} />
        <p className="muted">
          Office time 10:00 · check-in from 9:30 · on time until 10:15 · check-out until 6:30 PM · {rows.filter(r => r.late).length} late on this date.
          Every 3 late days in a month cut half a day of salary; a check-in after 11:15 cuts half a day on its own. Super Admin has no timing rule.
        </p>
        <div className="tw">
          <table>
            <thead><tr>{['Employee', 'ID', 'Role', 'Check in', 'Check out', 'Late this month', 'Photos'].map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td>{r.name}</td><td>{r.employeeId}</td><td>{r.jobRole}</td>
                  <td>
                    {time(r.checkIn)} <small>({r.inDistance} m)</small>{' '}
                    {r.late && <span className="b late">{r.halfDay ? 'Half day' : `Late ${r.minutesLate} min`}</span>}
                  </td>
                  <td>
                    {time(r.checkOut)} {r.outDistance != null && <small>({r.outDistance} m)</small>}{' '}
                    {r.earlyOut && <span className="b pending">Early</span>}
                  </td>
                  <td>
                    {r.jobRole === 'Super Admin' ? <small className="muted">No rule</small> : (
                      <>
                        {r.monthLates}
                        {Number(r.monthDeductionDays) > 0 && <small className="sub">{days(r.monthDeductionDays)} salary cut</small>}
                      </>
                    )}
                  </td>
                  <td><button type="button" className="btn ghost" onClick={() => run(async () => setPhotos({ name: r.name, ...await attendanceApi.photos(r.id) }))}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p className="muted">No check-ins on this date.</p>}
        {photos && (
          <>
            <h3>{photos.name}</h3>
            <div className="shots">
              {[['Registered', photos.registered], ['Check in', photos.checkIn], ['Check out', photos.checkOut]]
                .filter(([, src]) => src)
                .map(([label, src]) => <figure key={label}><img src={src} alt={label} /><figcaption>{label}</figcaption></figure>)}
            </div>
          </>
        )}
      </div>

      <div className="emp-card">
        <h3>Late comers</h3>
        <input type="month" value={lateMonth} onChange={e => e.target.value && setLateMonth(e.target.value)} />
        <div className="tw">
          <table>
            <thead><tr>{['Employee', 'ID', 'Role', 'Late days', 'Salary cut', 'Dates'].map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {lates.map(l => (
                <tr key={l.id}>
                  <td>{l.name}</td><td>{l.employeeId}</td><td>{l.jobRole}</td>
                  <td><b>{l.lateCount}</b>{l.halfDayCount > 0 && <small className="sub">+ {l.halfDayCount} half day(s)</small>}{l.lateCount % 3 !== 0 && <small className="sub">{l.latesLeftBeforeCut} more = next cut</small>}</td>
                  <td>{days(l.deductionDays)}</td>
                  <td><small>{l.dates.map(d => `${dayLabel(d.date)} ${d.checkIn}`).join(' · ')}</small></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!lates.length && <p className="muted">No late check-ins in this month.</p>}
      </div>

      <div className="emp-card">
        <h3>Registered faces</h3>
        <div className="shots">
          {faces.map(f => (
            <figure key={f.id}>
              <img src={f.photo} alt={f.name} />
              <figcaption>{f.name} ({f.employeeId})</figcaption>
              <button type="button" className="btn ghost" onClick={() => reset(f)}>Reset</button>
            </figure>
          ))}
        </div>
        {!faces.length && <p className="muted">No faces registered yet.</p>}
      </div>
    </>
  );
}
