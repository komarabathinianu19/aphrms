import { useEffect, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import Selfie, { loadFaceApi } from './selfie';
import { CheckoutBox, CheckoutApprovals } from './missedCheckout';
import { OutdoorCheckinBox, OutdoorApprovals, OutdoorTag } from './outdoorCheckin';
import { attendanceApi, getLocation, time } from './api/attendanceApi';

export default function SelfAttendance({ showApprovals = true }) {
  const [data, setData] = useState(null);
  const [action, setAction] = useState(null); // 'ENROLL' | 'IN' | 'OUT'
  const [place, setPlace] = useState(null);
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [lateWarn, setLateWarn] = useState('');

  const load = () => attendanceApi.status().then(setData).catch(e => setError(e.message));
  useEffect(() => {
    load();
    loadFaceApi().catch(() => {}); // get the face models ready early; the camera reports errors
  }, []);

  // while waiting for approval, unlock the button without a page refresh
  // early: also brings the Check out button back at closing time
  const waiting = data?.missed?.request?.status === 'Pending' || data?.outdoor?.status === 'Pending' || Boolean(data?.early);
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [waiting]);

  // opens and closes the buttons at 9:30 AM and 6:30 PM without a page refresh
  useEffect(() => {
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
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
    // after an approved missed check-out the check-in is recorded at the time the request was sent
    const countedAt = data?.checkInAs ? data.checkInAs.slice(11, 16) : nowInIndia;
    setLateWarn(type !== 'IN' || data?.exempt ? '' : countedAt > '11:15' ? 'half' : countedAt > '10:15' ? 'late' : '');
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
      setMessage(action === 'IN' ? (lateWarn === 'half' ? 'Checked in after 11:15. Half a day of salary will be cut.' : lateWarn ? 'Checked in. This day is marked late.' : 'Checked in.') : 'Checked out.');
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
            {lateWarn && <p className="emp-err" role="alert">{lateWarn === 'half' ? `${data?.checkInAs ? 'The time you sent your request is' : 'It is'} after 11:15, so half a day of salary will be cut for today.` : `${data?.checkInAs ? 'The time you sent your request is' : 'It is'} after 10:15, so this check-in will be marked late.`}</p>}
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
                <div><dt>Today’s check-in</dt><dd>{time(today?.checkIn)} <OutdoorTag row={today} /> {today?.late && <span className="b late">{today.halfDay ? 'Half day' : `Late ${today.minutesLate} min`}</span>}</dd></div>
                <div><dt>Today’s check-out</dt><dd>{time(today?.checkOut)} {today?.earlyOut && <span className="b pending">Before 6:00 PM</span>}</dd></div>
                {!data.exempt && <div><dt>Late days this month</dt><dd>{data.monthLates}</dd></div>}
                {!data.exempt && <div><dt>Half days this month</dt><dd>{data.monthHalfDays}</dd></div>}
              </dl>
              {data.exempt ? (
                <p className="muted">Super Admin can check in and out at any time.</p>
              ) : (
                <p className="muted">
                  Office time is 10:00 to 6:00 PM. Check-in opens at 9:30; check in by 10:15 to be on time.
                  After 11:15, half a day is cut. Check-out closes at 6:30 PM.
                  {` ${data.latesLeftBeforeCut} more late day${data.latesLeftBeforeCut === 1 ? '' : 's'} and half a day of salary will be cut.`}
                  {Number(data.monthDeductionDays) > 0 && ` Salary cut so far this month: ${Number(data.monthDeductionDays)} day(s).`}
                </p>
              )}
              {!data.officeSet ? (
                <p className="emp-err">Office location is not set yet. Please contact Admin.</p>
              ) : !today && data.missed ? (
                <CheckoutBox kind="missed" item={data.missed} onSent={load} />
              ) : data.early ? (
                <CheckoutBox kind="early" item={data.early} onSent={load} />
              ) : today?.checkOut ? (
                <p>Your attendance for today is complete.</p>
              ) : (
                <>
                  {!today && data.checkInAs && (
                    <p className="lg-ok" role="status" style={{ marginTop: 18 }}>
                      Approved. Your check-in will be recorded at <b>{time(data.checkInAs)}</b>, the time you sent your request.
                    </p>
                  )}
                  <button className="btn" style={{ marginTop: 18 }} disabled={locating || !(today ? data.checkOutOpen : data.checkInOpen)} onClick={() => start(today ? 'OUT' : 'IN')}>
                    {locating ? 'Getting location…' : today ? 'Check out' : 'Check in'}
                  </button>
                  {!(today ? data.checkOutOpen : data.checkInOpen) && (
                    <p className="muted">{today ? 'Check-out closed at 6:30 PM.' : 'Check-in is open from 9:30 AM to 6:30 PM.'}</p>
                  )}
                  {!today && data.checkInOpen && <OutdoorCheckinBox item={data.outdoor} onSent={load} />}
                </>
              )}
            </>
          )}
        </div>
      )}

      {showApprovals && <><CheckoutApprovals kind="missed" hideWhenEmpty /><CheckoutApprovals kind="early" hideWhenEmpty /><OutdoorApprovals hideWhenEmpty /></>}

      {data?.history.length > 0 && (
        <div className="emp-card">
          <h3>Recent days</h3>
          <div className="tw">
            <table>
              <thead><tr><th>Date</th><th>Check in</th><th>Check out</th><th></th></tr></thead>
              <tbody>
                {data.history.map(r => (
                  <tr key={r.id}><td>{r.date}</td><td>{time(r.checkIn)}</td><td>{time(r.checkOut)}</td><td>{r.late && <span className="b late">{r.halfDay ? 'Half day' : 'Late'}</span>} <OutdoorTag row={r} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
