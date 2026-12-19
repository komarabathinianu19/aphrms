import { Fragment, useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import Selfie from './selfie';
import { attendanceApi, getLocation, time } from './api/attendanceApi';

const LEVEL = { head: 'Department Head', admin: 'Admin', superadmin: 'Super Admin' };

export const mapLink = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;

/** Small "Outdoor" tag with the DigiPIN, used in attendance lists. */
export function OutdoorTag({ row }) {
  if (!row?.outdoor) return null;
  return (
    <span className="b pending" title="Checked in from outside the office with approval">
      Outdoor{row.digipin ? ` · ${row.digipin}` : ''}
    </span>
  );
}

/**
 * For someone who is away from the office on office work: sends the live location (the server adds the
 * DigiPIN) and a selfie for approval. The check-in is recorded at the time the request is sent.
 * item = today's latest request from the status call, or null.
 */
export function OutdoorCheckinBox({ item, onSent }) {
  const [step, setStep] = useState('idle'); // idle | form | camera
  const [purpose, setPurpose] = useState('');
  const [place, setPlace] = useState(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');

  const pending = item?.status === 'Pending';

  const openCamera = async () => {
    setError('');
    setLocating(true);
    try {
      const coords = await getLocation();
      setPlace({ coords, at: Date.now() });
      setStep('camera');
    } catch (e) {
      setError(e.message);
    } finally {
      setLocating(false);
    }
  };

  const capture = async shot => {
    // the location is read again if it is old, so the approver sees where the person is now
    let coords = place.coords;
    if (Date.now() - place.at > 60000) {
      coords = await getLocation();
      setPlace({ coords, at: Date.now() });
    }
    const made = await attendanceApi.outdoorRequest({
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy,
      purpose: purpose.trim() || null,
      ...shot,
    });
    setSent(`Sent for approval with DigiPIN ${made.digipin}. Your check-in will be recorded at ${time(made.requestedAt)}.`);
    setStep('idle');
    setPurpose('');
    await onSent();
  };

  if (pending) {
    return (
      <div className="emp-form" style={{ marginTop: 18 }} role="status">
        <h3><MapPin size={18} /> Outdoor check-in is waiting for approval</h3>
        <p>
          With the {LEVEL[item.level]}. If nobody answers in 30 minutes it moves to the next level.
          Once approved, your check-in is recorded at <b>{time(item.requestedAt)}</b>, the time you sent the request.
        </p>
        <p className="muted">
          DigiPIN {item.digipin} · <a href={mapLink(item.latitude, item.longitude)} target="_blank" rel="noreferrer">view on map</a>
        </p>
      </div>
    );
  }

  return (
    <div className="emp-form" style={{ marginTop: 18 }}>
      <h3><MapPin size={18} /> Outside the office on office work?</h3>
      {sent && <p className="lg-ok" role="status">{sent}</p>}
      {item?.status === 'Rejected' && (
        <p className="emp-err" role="alert">{item.actionBy} rejected your outdoor check-in. You can send a new request.</p>
      )}
      {step === 'idle' && (
        <>
          <p className="muted">Turn on your location and take a photo. Your Department Head approves it, and then your check-in is recorded.</p>
          <button className="btn ghost" onClick={() => { setStep('form'); setSent(''); }}>Check in from here</button>
        </>
      )}
      {step === 'form' && (
        <>
          <label>
            Purpose (optional)
            <input maxLength={300} value={purpose} onChange={e => setPurpose(e.target.value)} placeholder="Client visit, site inspection…" />
          </label>
          {error && <p className="emp-err" role="alert">{error}</p>}
          <button className="btn" disabled={locating} onClick={openCamera}>{locating ? 'Getting location…' : 'Turn on location and continue'}</button>{' '}
          <button className="btn ghost" disabled={locating} onClick={() => setStep('idle')}>Cancel</button>
        </>
      )}
      {step === 'camera' && (
        <>
          <p className="muted">
            Your location was found (accurate to about {Math.round(place.coords.accuracy)} m). Take a photo to send it for approval.
          </p>
          <Selfie label="Take photo and send for approval" onCapture={capture} onCancel={() => setStep('idle')} />
        </>
      )}
    </div>
  );
}

/** For Department Head, Admin and Super Admin: the requests waiting for them and the ones decided. */
export function OutdoorApprovals({ hideWhenEmpty }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(null); // { id, src }

  const load = () => attendanceApi.outdoorList()
    .then(r => { setRows(r); setError(''); })
    .catch(e => setError(e.message));

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, []);

  const decide = async (id, status) => {
    try {
      await attendanceApi.outdoorDecide(id, status);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const showPhoto = async id => {
    if (photo?.id === id) {
      setPhoto(null);
      return;
    }
    try {
      const { photo: src } = await attendanceApi.outdoorPhoto(id);
      setPhoto({ id, src });
    } catch (e) {
      setError(e.message);
    }
  };

  if (hideWhenEmpty && !rows?.length) return null;

  return (
    <div className="emp-card">
      <h3>Outdoor check-in requests</h3>
      <p className="muted">Department Head, then Admin, then Super Admin. 30 minutes each. Approved check-ins are recorded at the time the request was sent.</p>
      {error && <p className="emp-err" role="alert">{error}</p>}
      <div className="tw">
        <table>
          <thead><tr><th>Name</th><th>Sent at</th><th>Place</th><th>Purpose</th><th>Photo</th><th>Status</th><th>Handled by</th><th></th></tr></thead>
          <tbody>
            {rows?.map(r => (
              <Fragment key={r.id}>
                <tr>
                  <td>{r.name}<br /><small>{r.jobRole}</small></td>
                  <td>{r.date}<br />{time(r.requestedAt)}</td>
                  <td>
                    <b>{r.digipin}</b><br />
                    <small>{Number(r.latitude).toFixed(5)}, {Number(r.longitude).toFixed(5)} · ±{r.accuracy} m</small><br />
                    <a href={mapLink(r.latitude, r.longitude)} target="_blank" rel="noreferrer">Open map</a>
                    {r.distance > 0 && <small> · {r.distance} m from office</small>}
                  </td>
                  <td>{r.purpose || '-'}</td>
                  <td><button type="button" className="link" onClick={() => showPhoto(r.id)}>{photo?.id === r.id ? 'Hide' : 'View'}</button></td>
                  <td>{r.status === 'Pending' ? `With ${LEVEL[r.level]}` : r.status}</td>
                  <td>{r.actionBy || '-'}</td>
                  <td>
                    {r.canDecide && (
                      <>
                        <button className="link" onClick={() => decide(r.id, 'Approved')}>Approve</button>
                        <button className="link red" onClick={() => decide(r.id, 'Rejected')}>Reject</button>
                      </>
                    )}
                  </td>
                </tr>
                {photo?.id === r.id && (
                  <tr><td colSpan={8}><img src={photo.src} alt={`Selfie of ${r.name}`} style={{ maxWidth: 240, borderRadius: 8 }} /></td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {rows && !rows.length && <p className="muted">No requests.</p>}
    </div>
  );
}
