import { useEffect, useRef, useState } from 'react';

let models;
async function loadFaceApi() {
  const faceapi = await import('@vladmandic/face-api');
  models = models || Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
    faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
    faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
  ]).catch(e => { models = null; throw e; });
  await models;
  return faceapi;
}

// Opens the front camera. onCapture receives { photo, descriptor }.
export default function Selfie({ label, onCapture, onCancel }) {
  const video = useRef(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let stream;
    let closed = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('The camera only works on https:// or http://localhost.');
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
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
    try {
      const faceapi = await loadFaceApi();
      const v = video.current;
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = Math.round((480 * v.videoHeight) / v.videoWidth);
      canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
      const found = await faceapi
        .detectAllFaces(canvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.6 }))
        .withFaceLandmarks()
        .withFaceDescriptors();
      if (found.length !== 1) {
        throw new Error(found.length
          ? 'More than one face found. Only you should be in the picture.'
          : 'No face found. Face the camera in good light.');
      }
      await onCapture({
        photo: canvas.toDataURL('image/jpeg', 0.8),
        descriptor: Array.from(found[0].descriptor),
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="selfie">
      <video ref={video} playsInline muted />
      {error && <p className="emp-err" role="alert">{error}</p>}
      <div className="selfie-actions">
        <button className="btn" disabled={!ready || busy} onClick={capture}>
          {busy ? 'Checking…' : ready ? label : 'Starting camera…'}
        </button>
        <button className="btn ghost" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
