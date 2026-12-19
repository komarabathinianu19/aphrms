// Closed-eye check. A face mesh model (MediaPipe FaceMesh, /models/facemesh.json) traces
// the eyelids, which the 68-point landmarks cannot do reliably when the eyes are shut.
// The score is eye height divided by eye width; open eyes are usually 0.2 - 0.35.
// Raise EYE_LIMIT if closed eyes get through; lower it if open eyes are rejected.
const EYE_LIMIT = 0.18;

const RIGHT = [33, 160, 158, 133, 153, 144];
const LEFT = [362, 385, 387, 263, 373, 380];

let model;
export async function loadEyeModel(faceapi) {
  model = model || await faceapi.tf.loadGraphModel('/hrms/models/facemesh.json');
}

export async function eyesClosed(faceapi, canvas, box) {
  const { tf } = faceapi;
  // square around the face, with some margin, scaled to the model's 192 x 192 input
  const size = Math.max(box.width, box.height) * 1.5;
  const crop = document.createElement('canvas');
  crop.width = crop.height = 192;
  const g = crop.getContext('2d');
  g.scale(192 / size, 192 / size);
  g.drawImage(canvas, size / 2 - (box.x + box.width / 2), size / 2 - (box.y + box.height / 2));

  const output = tf.tidy(() => model.execute(
    tf.browser.fromPixels(crop).toFloat().div(255).expandDims(0), 'Identity_2'));
  const mesh = await output.data();
  output.dispose();

  const point = i => [mesh[i * 3], mesh[i * 3 + 1]];
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const openness = eye => {
    const p = eye.map(point);
    return (gap(p[1], p[5]) + gap(p[2], p[4])) / (2 * gap(p[0], p[3]));
  };
  const score = Math.min(openness(RIGHT), openness(LEFT));
  console.debug('eye openness', score.toFixed(2)); // for tuning EYE_LIMIT
  return score < EYE_LIMIT;
}
