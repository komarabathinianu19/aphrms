import { useEffect, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import Selfie from './selfie';
import { attendanceApi, getLocation, time } from './api/attendanceApi';

export default function SelfAttendance() {
  const [data, setData] = useState(null);
  const [action, setAction] = useState(null); // 'ENROLL' | 'IN' | 'OUT'
  const [place, setPlace] = useState(null);
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);

  const load = () => attendanceApi.status().then(setData).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const start = async type => {
    setError('');
    setMessage('');
    if (type !== 'ENROLL') {
      setLocating(true);
      try {
        setPlace(await getLocation());
      } catch (e) {
        setError(e.message);
        return;
      } finally {
        setLocating(false);
      }
    }
    setAction(type);
  };

  const capture = async shot => {
    if (action === 'ENROLL') {
      await attendanceApi.enroll(shot);
      setMessage('Face registered. You can check in now.');
    } else {
      // read the location again, at the moment of the photo
      const now = await getLocation().catch(() => place);
      await attendanceApi.punch({
        type: action,
        latitude: now.latitude,
        longitude: now.longitude,
        accuracy: now.accuracy,
        ...shot,
      });
      setMessage(action === 'IN' ? 'Checked in.' : 'Checked out.');
    }
    setAction(null);
    await load();
  };

  const today = data?.today;

  return (
    <>
      <div className="phead">
        <CalendarCheck size={28} />
        <div className="pt">
          <h2>Attendance</h2>
          <p>Check in and out from the office with your location and a selfie.</p>
        </div>
      </div>

      {error && <p className="emp-err" role="alert">{error}</p>}
      {message && <p className="lg-ok" role="status">{message}</p>}

      {data && (
        <div className="emp-card">
          {action ? (
            <Selfie
              label={action === 'ENROLL' ? 'Take photo' : action === 'IN' ? 'Take photo and check in' : 'Take photo and check out'}
              onCapture={capture}
              onCancel={() => setAction(null)}
            />
          ) : !data.faceEnrolled ? (
            <div className="emp-form">
              <h3>Register your face (one time)</h3>
              <label className="emp-check">
                <input type="checkbox" checked={consent} onChange={() => setConsent(!consent)} />
                I agree that my photo and face data are stored and used to mark attendance.
              </label>
              <button className="btn" disabled={!consent} onClick={() => start('ENROLL')}>Open camera</button>
            </div>
          ) : (
            <>
              <dl className="emp-dl">
                <div><dt>Today’s check-in</dt><dd>{time(today?.checkIn)}</dd></div>
                <div><dt>Today’s check-out</dt><dd>{time(today?.checkOut)}</dd></div>
              </dl>
              {!data.officeSet ? (
                <p className="emp-err">Office location is not set yet. Please contact Admin.</p>
              ) : today?.checkOut ? (
                <p>Your attendance for today is complete.</p>
              ) : (
                <button className="btn" style={{ marginTop: 18 }} disabled={locating} onClick={() => start(today ? 'OUT' : 'IN')}>
                  {locating ? 'Getting location…' : today ? 'Check out' : 'Check in'}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {data?.history.length > 0 && (
        <div className="emp-card">
          <h3>Recent days</h3>
          <div className="tw">
            <table>
              <thead><tr><th>Date</th><th>Check in</th><th>Check out</th></tr></thead>
              <tbody>
                {data.history.map(r => (
                  <tr key={r.id}><td>{r.date}</td><td>{time(r.checkIn)}</td><td>{time(r.checkOut)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
