import { useEffect, useRef, useState } from 'react';
import { eyesClosed, loadEyeModel } from './eyes';

let ready;
// Loads the models and runs them once, because the very first run is the slow one.
// Called when the Attendance page opens, so the camera does not have to wait for it.
export function loadFaceApi() {
  ready = ready || (async () => {
    const faceapi = await import('@vladmandic/face-api');
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri('/hrms/models'),
      faceapi.nets.faceLandmark68Net.loadFromUri('/hrms/models'),
      faceapi.nets.faceRecognitionNet.loadFromUri('/hrms/models'),
      loadEyeModel(faceapi),
    ]);
    const blank = document.createElement('canvas');
    blank.width = 480;
    blank.height = 360;
    await faceapi.detectAllFaces(blank, detector(faceapi));
    await faceapi.nets.faceLandmark68Net.detectLandmarks(blank);
    await faceapi.nets.faceRecognitionNet.computeFaceDescriptor(blank);
    await eyesClosed(faceapi, blank, { x: 0, y: 0, width: 360, height: 360 });
    return faceapi;
  })().catch(e => { ready = null; throw e; });
  return ready;
}

const detector = faceapi => new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.6 });

const STEPS = ['Look straight at the camera', 'Turn your head slightly left', 'Turn your head slightly right'];

// Opens the front camera. With shots={1}, onCapture receives { photo, descriptor }.
// With more shots it receives { photo (the first one), descriptors }.
export default function Selfie({ label, shots = 1, onCapture, onCancel }) {
  const video = useRef(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [taken, setTaken] = useState([]);

  useEffect(() => {
    let stream;
    let closed = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('The camera only works on https:// or http://localhost.');
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        if (closed) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        video.current.srcObject = stream;
        await video.current.play();
        await loadFaceApi();
        if (!closed) setReady(true);
      } catch (e) {
        if (!closed) {
          setError(e.name === 'NotAllowedError'
            ? 'Camera is blocked. Allow camera for this site and try again.'
            : e.message);
        }
      }
    })();
    return () => {
      closed = true;
      stream?.getTracks().forEach(t => t.stop());
    };
  }, []);

  const capture = async () => {
    setBusy(true);
    setError('');
    // let the button show "Checking…" before the face models keep the browser busy
    await new Promise(done => setTimeout(done, 30));
    try {
      const faceapi = await loadFaceApi();
      const v = video.current;
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = Math.round((480 * v.videoHeight) / v.videoWidth);
      canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
      const found = await faceapi
        .detectAllFaces(canvas, detector(faceapi))
        .withFaceLandmarks()
        .withFaceDescriptors();
      if (found.length !== 1) {
        throw new Error(found.length
          ? 'More than one face found. Only you should be in the picture.'
          : 'No face found. Face the camera in good light.');
      }
      if (await eyesClosed(faceapi, canvas, found[0].detection.box)) {
        throw new Error('Your eyes look closed. Keep them open and take the photo again.');
      }
      const shot = {
        photo: canvas.toDataURL('image/jpeg', 0.8),
        descriptor: Array.from(found[0].descriptor),
      };
      if (shots === 1) {
        await onCapture(shot);
        return;
      }
      const all = [...taken, shot];
      if (all.length < shots) {
        setTaken(all);
        return;
      }
      // if saving fails, the first two photos are kept and only the last is retaken
      await onCapture({ photo: all[0].photo, descriptors: all.map(x => x.descriptor) });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="selfie">
      {shots > 1 && <p><strong>Photo {taken.length + 1} of {shots}:</strong> {STEPS[taken.length]}, eyes open.</p>}
      <video ref={video} playsInline muted />
      {taken.length > 0 && (
        <div className="shots">
          {taken.map((t, i) => <img key={i} src={t.photo} alt={`Photo ${i + 1}`} style={{ width: 90 }} />)}
        </div>
      )}
      {error && <p className="emp-err" role="alert">{error}</p>}
      <div className="selfie-actions">
        <button className="btn" disabled={!ready || busy} onClick={capture}>
          {busy ? 'Checking…' : ready ? label : 'Starting camera…'}
        </button>
        {taken.length > 0 && <button className="btn ghost" disabled={busy} onClick={() => setTaken([])}>Start again</button>}
        <button className="btn ghost" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
