import * as THREE from 'three';
import { mulberry32 } from './geometry';

function canvas(w: number, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function finish(c: HTMLCanvasElement, repeat = true, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Procedural, tileable noise texture. base = "#rrggbb", amount = speckle strength. */
export function noiseTexture(base: string, amount: number, size = 256, seed = 1, blades = false) {
  const c = canvas(size), g = c.getContext('2d')!;
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const r = mulberry32(seed);
  const n = size * size * (blades ? 0.5 : 0.35);
  for (let i = 0; i < n; i++) {
    const x = r() * size, y = r() * size;
    const v = (r() - 0.5) * amount;
    g.fillStyle = v > 0 ? `rgba(255,255,240,${v})` : `rgba(0,0,0,${-v})`;
    if (blades) g.fillRect(x, y, 1, 2 + r() * 2); else g.fillRect(x, y, 1.4, 1.4);
    // wrap for tiling
    if (x > size - 3) g.fillRect(x - size, y, 1.4, 1.4);
    if (y > size - 3) g.fillRect(x, y - size, 1.4, 1.4);
  }
  return finish(c);
}

/**
 * Rich lush-grass texture for the selected-plot pop-up.
 * Mimics real turf: layered greens, individual blade strokes, bright tip highlights,
 * and dark shadow patches — much denser than the generic noiseTexture.
 */
export function lushGrassTexture(size = 512, seed = 42): THREE.Texture {
  const c = canvas(size), g = c.getContext('2d')!;
  const r = mulberry32(seed);

  // base gradient: darker at edges, brighter centre (natural light)
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.72);
  grad.addColorStop(0,   '#5fbb28');
  grad.addColorStop(0.5, '#4ea520');
  grad.addColorStop(1,   '#3a8410');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  // shadow blobs (depth between clumps)
  for (let i = 0; i < 220; i++) {
    const x = r() * size, y = r() * size, rx = 6 + r() * 18, ry = 3 + r() * 7;
    g.beginPath();
    g.ellipse(x, y, rx, ry, r() * Math.PI, 0, Math.PI * 2);
    g.fillStyle = `rgba(20,55,5,${0.08 + r() * 0.14})`;
    g.fill();
  }

  // grass blade strokes (the bulk of the texture)
  const bladeColors = ['#6ecf30','#58b820','#72d433','#45a018','#83e040','#3d9212','#a0f050'];
  const numBlades = size * 3.2;
  for (let i = 0; i < numBlades; i++) {
    const x = r() * size, y = r() * size;
    const len = 8 + r() * 22;
    const angle = -Math.PI / 2 + (r() - 0.5) * 0.9;
    const col = bladeColors[Math.floor(r() * bladeColors.length)];
    const alpha = 0.55 + r() * 0.45;
    const w = 0.8 + r() * 1.4;
    g.beginPath();
    g.moveTo(x, y);
    const cx = x + Math.cos(angle + 0.3) * len * 0.5;
    const cy = y + Math.sin(angle + 0.3) * len * 0.5;
    g.quadraticCurveTo(cx, cy, x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    // build rgba from hex
    const hx = parseInt(col.slice(1), 16);
    const [cr, cg2, cb] = [(hx >> 16) & 255, (hx >> 8) & 255, hx & 255];
    g.strokeStyle = `rgba(${cr},${cg2},${cb},${alpha})`;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.stroke();
  }

  // bright tip highlights
  for (let i = 0; i < size * 0.6; i++) {
    const x = r() * size, y = r() * size;
    const len = 4 + r() * 9;
    const angle = -Math.PI / 2 + (r() - 0.5) * 0.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    g.strokeStyle = `rgba(220,255,160,${0.25 + r() * 0.35})`;
    g.lineWidth = 0.6 + r() * 0.8;
    g.lineCap = 'round';
    g.stroke();
  }

  // fine specular sheen dots
  for (let i = 0; i < size * 0.4; i++) {
    const x = r() * size, y = r() * size;
    g.fillStyle = `rgba(255,255,220,${0.04 + r() * 0.10})`;
    g.fillRect(x, y, 1, 1);
  }

  return finish(c, true, true);
}

/**
 * Rich soil/earth texture for the sides of the selected-plot prism.
 * Warm browns with subtle strata and clumps — matches the image cross-section.
 */
export function richSoilTexture(size = 256, seed = 77): THREE.Texture {
  const c = canvas(size), g = c.getContext('2d')!;
  const r = mulberry32(seed);

  g.fillStyle = '#7a4e28';
  g.fillRect(0, 0, size, size);

  // horizontal soil strata
  let y = 0;
  while (y < size) {
    const h = 2 + r() * 6;
    const dark = r() > 0.5;
    g.fillStyle = dark ? `rgba(40,20,5,${0.06 + r() * 0.12})` : `rgba(180,110,50,${0.06 + r() * 0.10})`;
    g.fillRect(0, y, size, h);
    y += h + 4 + Math.floor(r() * 12);
  }

  // soil aggregate blobs
  for (let i = 0; i < 350; i++) {
    const x = r() * size, sy = r() * size;
    const rx = 2 + r() * 8, ry = 1 + r() * 5;
    g.beginPath();
    g.ellipse(x, sy, rx, ry, r() * Math.PI, 0, Math.PI * 2);
    const v = r();
    if (v < 0.33) g.fillStyle = `rgba(50,25,8,${0.1 + r() * 0.2})`;
    else if (v < 0.66) g.fillStyle = `rgba(160,90,35,${0.1 + r() * 0.15})`;
    else g.fillStyle = `rgba(200,140,70,${0.06 + r() * 0.12})`;
    g.fill();
  }

  // fine surface grain
  for (let i = 0; i < size * size * 0.2; i++) {
    const x = r() * size, sy = r() * size;
    const v = (r() - 0.5) * 0.3;
    g.fillStyle = v > 0 ? `rgba(220,160,90,${v})` : `rgba(30,15,5,${-v})`;
    g.fillRect(x, sy, 1.2, 1.2);
  }

  return finish(c, true, true);
}

export const grassTexture = () => noiseTexture('#86a15f', 0.3, 256, 11, true);
export const lawnTexture = () => noiseTexture('#5b8a3c', 0.3, 256, 12, true);
export const asphaltTexture = () => noiseTexture('#5c5f66', 0.2, 256, 5);
export const soilTexture = () => noiseTexture('#79b04f', 0.06, 256, 7);

/** diagonal hatch like the CAD hatch used for the club-house parcel */
export function hatchTexture(bg: string, line: string, size = 128) {
  const c = canvas(size), g = c.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, size, size);
  g.strokeStyle = line; g.lineWidth = 3; g.globalAlpha = 0.6;
  for (let i = -size; i < size * 2; i += size / 4) { g.beginPath(); g.moveTo(i, size); g.lineTo(i + size, 0); g.stroke(); }
  return finish(c);
}

/** Text on a transparent canvas (road captions / entrance sign). */
export function textTexture(text: string, opts: { font?: string; color?: string; bg?: string | null; w?: number; h?: number; letterSpacing?: string } = {}) {
  const w = opts.w ?? 512, h = opts.h ?? 96;
  const c = canvas(w, h), g = c.getContext('2d')!;
  if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = opts.color ?? '#ffffff';
  g.font = opts.font ?? '600 44px Inter, system-ui, sans-serif';
  (g as unknown as { letterSpacing: string }).letterSpacing = opts.letterSpacing ?? '4px';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 2);
  return finish(c, false);
}

/** Atlas of every plot number: 64 columns x N rows, each cell 64x32 px. */
export const LABEL_CELL = { w: 64, h: 32, cols: 64 };
export function numberAtlas(numbers: string[]) {
  const rows = Math.ceil(numbers.length / LABEL_CELL.cols);
  const c = canvas(LABEL_CELL.w * LABEL_CELL.cols, LABEL_CELL.h * rows);
  const g = c.getContext('2d')!;
  g.font = '700 25px Inter, Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round';
  numbers.forEach((n, i) => {
    const x = (i % LABEL_CELL.cols) * LABEL_CELL.w + LABEL_CELL.w / 2;
    const y = Math.floor(i / LABEL_CELL.cols) * LABEL_CELL.h + LABEL_CELL.h / 2 + 1;
    g.lineWidth = 5; g.strokeStyle = 'rgba(30,24,14,0.55)'; g.strokeText(n, x, y);
    g.fillStyle = '#fffaf0'; g.fillText(n, x, y);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return { texture: t, rows };
}
