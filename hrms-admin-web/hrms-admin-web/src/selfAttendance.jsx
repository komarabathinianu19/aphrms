import { useEffect, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import Selfie, { loadFaceApi } from './selfie';
import { attendanceApi, getLocation, time } from './api/attendanceApi';

export default function SelfAttendance() {
  const [data, setData] = useState(null);
  const [action, setAction] = useState(null); // 'ENROLL' | 'IN' | 'OUT'
  const [place, setPlace] = useState(null);
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [lateWarn, setLateWarn] = useState(false);

  const load = () => attendanceApi.status().then(setData).catch(e => setError(e.message));
  useEffect(() => {
    load();
    loadFaceApi().catch(() => {}); // get the face models ready early; the camera reports errors
  }, []);

  const start = async type => {
    setError('');
    setMessage('');
    if (type !== 'ENROLL') {
      setLocating(true);
      try {
        const coords = await getLocation();
        setPlace({ coords, at: Date.now() });
      } catch (e) {
        setError(e.message);
        return;
      } finally {
        setLocating(false);
      }
    }
    // heads-up only; the server decides what counts as late
    const nowInIndia = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
    setLateWarn(type === 'IN' && !data?.exempt && nowInIndia > '10:15');
    setAction(type);
  };

  const capture = async shot => {
    if (action === 'ENROLL') {
      await attendanceApi.enroll(shot);
      setMessage('Face registered. You can check in now.');
    } else {
      // reuse the location read just before the camera opened; read again only if it is old
      let now = place.coords;
      if (Date.now() - place.at > 60000) {
        now = await getLocation();
        setPlace({ coords: now, at: Date.now() });
      }
      await attendanceApi.punch({
        type: action,
        latitude: now.latitude,
        longitude: now.longitude,
        accuracy: now.accuracy,
        ...shot,
      });
      setMessage(action === 'IN' ? (lateWarn ? 'Checked in. This day is marked late.' : 'Checked in.') : 'Checked out.');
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
            <>
            {lateWarn && <p className="emp-err" role="alert">It is after 10:15, so this check-in will be marked late.</p>}
            <Selfie
              shots={action === 'ENROLL' ? 3 : 1}
              label={action === 'ENROLL' ? 'Take photo' : action === 'IN' ? 'Take photo and check in' : 'Take photo and check out'}
              onCapture={capture}
              onCancel={() => setAction(null)}
            />
            </>
          ) : !data.faceEnrolled ? (
            <div className="emp-form">
              <h3>Register your face (one time, 3 photos)</h3>
              <label className="emp-check">
                <input type="checkbox" checked={consent} onChange={() => setConsent(!consent)} />
                I agree that my photo and face data are stored and used to mark attendance.
              </label>
              <button className="btn" disabled={!consent} onClick={() => start('ENROLL')}>Open camera</button>
            </div>
          ) : (
            <>
              <dl className="emp-dl">
                <div><dt>Today’s check-in</dt><dd>{time(today?.checkIn)} {today?.late && <span className="b late">Late {today.minutesLate} min</span>}</dd></div>
                <div><dt>Today’s check-out</dt><dd>{time(today?.checkOut)} {today?.earlyOut && <span className="b pending">Before 6:00 PM</span>}</dd></div>
                {!data.exempt && <div><dt>Late days this month</dt><dd>{data.monthLates}</dd></div>}
              </dl>
              {data.exempt ? (
                <p className="muted">Super Admin can check in and out at any time.</p>
              ) : (
                <p className="muted">
                  Office time is 10:00 to 6:00 PM. Check in by 10:15 to be on time.
                  {data.monthLates === 0 && ' Every 3 late days in a month cut half a day of salary.'}
                  {data.monthLates > 0 && (Number(data.monthDeductionDays) > 0
                    ? ` ${Number(data.monthDeductionDays)} ${Number(data.monthDeductionDays) === 1 ? 'day' : 'days'} of salary will be cut this month for late coming.`
                    : ` ${data.latesLeftBeforeCut} more late day${data.latesLeftBeforeCut === 1 ? '' : 's'} and half a day of salary will be cut.`)}
                </p>
              )}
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
              <thead><tr><th>Date</th><th>Check in</th><th>Check out</th><th></th></tr></thead>
              <tbody>
                {data.history.map(r => (
                  <tr key={r.id}><td>{r.date}</td><td>{time(r.checkIn)}</td><td>{time(r.checkOut)}</td><td>{r.late && <span className="b late">Late</span>}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
