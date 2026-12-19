import { jsPDF } from 'jspdf';
import { plots } from '../data/plots';
import { commonAreas } from '../data/commonAreas';
import { roadMeshes, roadLabels } from '../data/roads';
import { boundaryRing, meta, project, disclaimer } from '../data/project';
import type { Vec2 } from '../data/types';
import { buildTrees } from './sceneData';
import type { TreeInstance } from './sceneData';
import { CLUB, buildClub } from './clubModel';
import { insetPolygon, pointInPolygon, polygonBounds, signedArea } from './geometry';

/**
 * HD "3D top-view" master-plan export.
 * Everything is drawn as VECTOR graphics straight from the layout data (plot polygons, roads, park, club house),
 * so the PDF stays razor sharp at any zoom — plot numbers remain readable when zoomed in on a phone or printed on A0.
 */

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mul = (c: RGB, k: number): RGB => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)].map(Math.round) as RGB;
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;

const STATUS: Record<string, string> = { available: '#3f9ce0', reserved: '#e0a23a', sold: '#c5554a' };

function plotColor(number: string, status: string | null): RGB {
  let h = 0;
  for (let i = 0; i < number.length; i++) h = (h * 31 + number.charCodeAt(i)) >>> 0;
  const v = 1 + ((h % 1000) / 1000 - 0.5) * 0.1;
  if (status && STATUS[status]) return mul(hex(STATUS[status]), v);
  const n = parseInt(number, 10) || 0;
  return mul(hex(n % 2 ? '#a3cf6c' : '#7db554'), v);
}

export interface ExportOptions {
  /** page width x height in mm (default A0 landscape) */
  /** physical paper width in mm (default A3 landscape = 420). Artwork is laid out on a 1189 x 841 grid and scaled to fit. */
  paperWidthMm?: number;
  showNumbers?: boolean;
  showTrees?: boolean;
  /** draw the enlarged club-house detail panel on the sheet (default true) */
  clubInset?: boolean;
}

export function buildMapPdf(opts: ExportOptions = {}): jsPDF {
  const [PW, PH] = [1189, 841]; // virtual drawing grid (A0 proportions = A3 proportions)
  const K = (opts.paperWidthMm ?? 420) / PW; // physical scale (A3: 0.353)
  const showNumbers = opts.showNumbers ?? true;
  const showTrees = opts.showTrees ?? true;
  const clubInset = opts.clubInset ?? false; // club-house detail panel removed by default (pass { clubInset: true } to bring it back)
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [PW, PH], compress: true });
  // artwork is laid out on the virtual 1189 x 841 grid; a PDF 'cm' transform scales everything (lines, fonts) to the real paper size
  (doc.internal as any).write('q', K.toFixed(6), '0 0', K.toFixed(6), '0 0 cm');
  doc.setProperties({ title: 'Vibrant Shadnagar — 3D Top View Master Plan', subject: project.type, creator: 'Vibrant Shadnagar viewer' });

  // ── page layout ──────────────────────────────────────────────────────────
  const M = 0; // FULL-BLEED: the map runs edge-to-edge on the sheet — no margin, no border, no header / panels
  const IM = 8; // only the club-house inset panel keeps a small gap from the sheet edge
  const mapX0 = M, mapY0 = M, mapX1 = PW - M, mapY1 = PH - M;
  const pad = 45; // ft of breathing room around everything that is drawn (trees included)
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  const grow = (x: number, z: number) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; };
  for (const m of [roadMeshes.existing, roadMeshes.network, roadMeshes.roads60]) for (let i = 0; i < m.positions.length; i += 2) grow(m.positions[i], m.positions[i + 1]); // existing roads in full
  for (const v of boundaryRing) grow(v[0], v[1]);
  // trees / hedges sit on and just outside the boundary (+ their lean & shadow) — include them so nothing is clipped at the sheet edge
  if (showTrees) for (const t of buildTrees(false)) {
    const r = (t.kind === 'shrub' ? 3.6 : t.kind === 'bush' ? 3.8 : t.kind === 'cone' ? 6 : 10) * t.s; // radius in ft
    grow(t.x - r - 3, t.z - r - 8); grow(t.x + r * 1.9, t.z + r * 1.9);
  }
  const bx0 = minX - pad, bx1 = maxX + pad, bz0 = minZ - pad, bz1 = maxZ + pad;
  const S = Math.min((mapX1 - mapX0) / (bx1 - bx0), (mapY1 - mapY0) / (bz1 - bz0)); // mm per ft
  const offX = mapX0 + ((mapX1 - mapX0) - (bx1 - bx0) * S) / 2;
  const offY = mapY0 + ((mapY1 - mapY0) - (bz1 - bz0) * S) / 2;
  const X = (x: number) => offX + (x - bx0) * S;
  const Y = (z: number) => offY + (z - bz0) * S;
  const FX = mapX0, FY = mapY0, FW = mapX1 - mapX0, FH = mapY1 - mapY0; // map frame = whole sheet

  // 3D look: raised blocks lean "up-left" (viewer is slightly south-east of straight above); sun is north-west
  const H_FT = 5; // extrusion height of a plot, in ft
  const LEAN: Vec2 = [-0.3 * H_FT * S, -1.0 * H_FT * S]; // top-face shift, in mm
  const SHADOW: Vec2 = [0.85 * H_FT * S * 1.1, 1.0 * H_FT * S * 1.1]; // shadow offset toward SE, in mm

  const setFill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
  const setDraw = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
  const setText = (c: RGB) => doc.setTextColor(c[0], c[1], c[2]);
  const alpha = (a: number) => doc.setGState(new (doc as any).GState({ opacity: a, 'stroke-opacity': a }));
  const poly = (pts: number[][], style: 'F' | 'S' | 'FD') => {
    if (pts.length < 3) return;
    const lines: number[][] = [];
    for (let i = 1; i < pts.length; i++) lines.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]);
    doc.lines(lines, pts[0][0], pts[0][1], [1, 1], style, true);
  };
  const toMM = (p: Vec2): number[] => [X(p[0]), Y(p[1])];

  // ── paper & land ─────────────────────────────────────────────────────────
  setFill(hex('#f4f1e8')); doc.rect(0, 0, PW, PH, 'F');
  // surrounding land
  setFill(hex('#dde6c9')); doc.rect(FX, FY, FW, FH, 'F');
  // (background grid removed — plain land colour)

  // layout footprint (soil pad) under everything inside the boundary
  setFill(hex('#cdbf9f')); poly(boundaryRing.map(toMM), 'F');

  // ── roads ────────────────────────────────────────────────────────────────
  const drawMesh = (m: { positions: number[]; indices: number[] }, c: RGB, edge: RGB | null) => {
    setFill(c); setDraw(c); doc.setLineWidth(0.22); doc.setLineJoin('round');
    for (let i = 0; i < m.indices.length; i += 3) {
      const t = [0, 1, 2].map((k) => { const v = m.indices[i + k]; return [X(m.positions[v * 2]), Y(m.positions[v * 2 + 1])]; });
      poly(t, 'FD');
    }
    void edge;
  };
  drawMesh(roadMeshes.existing, hex('#9a9da0'), null);
  drawMesh(roadMeshes.network, hex('#6e7278'), null);
  drawMesh(roadMeshes.roads60, hex('#5d6168'), null);

  // ── common areas (park / club house / leftovers) ─────────────────────────
  for (const a of commonAreas) {
    const fill = a.kind === 'park' ? hex('#79b957') : a.kind === 'club' ? hex('#c9d6e3') : hex('#b9c79e');
    setFill(fill); setDraw(a.kind === 'park' ? hex('#4d8a38') : hex('#6c7f94')); doc.setLineWidth(0.35);
    poly(a.ring.map(toMM), 'FD');
    if (a.kind === 'club') { // light hatch: "parcel only, no building drawn in the source"
      setDraw(hex('#aebdcc')); doc.setLineWidth(0.18);
      const xs = a.ring.map((p) => p[0]), zs = a.ring.map((p) => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      const sp = z1 - z0;
      for (let k = x0 - sp; k < x1; k += 22) {
        // line x = k + (z - z0)  → clip to the polygon by sorting its edge crossings
        const ts: number[] = [];
        for (let i = 0; i < a.ring.length; i++) {
          const p = a.ring[i], q = a.ring[(i + 1) % a.ring.length];
          const f = (v: Vec2) => v[0] - k - (v[1] - z0);
          const fp = f(p), fq = f(q);
          if ((fp < 0) !== (fq < 0)) ts.push(p[1] + ((q[1] - p[1]) * fp) / (fp - fq));
        }
        ts.sort((m, n) => m - n);
        for (let i = 0; i + 1 < ts.length; i += 2) doc.line(X(k + ts[i] - z0), Y(ts[i]), X(k + ts[i + 1] - z0), Y(ts[i + 1]));
      }
    }
  }


  // ── club-house model (oblique "doll-house" view) ─────────────────────────
  const clubModel = buildClub();
  const drawClub = (fx: (x: number) => number, fz: (z: number) => number, sc: number, kk = 0.5) => {
    const LVx = -0.3 * sc * kk, LVy = -1.0 * sc * kk; // lean per ft of height (mm)
    const P = (x: number, z: number, h: number) => [fx(x) + LVx * h, fz(z) + LVy * h];
    const lw = 0.03 + 0.05 * sc;
    type R = { x0: number; x1: number; z0: number; z1: number; b: number; t: number; c: RGB };
    const rs: R[] = clubModel.boxes.map((k) => {
      const x0 = CLUB.X0 + k.x, z1 = CLUB.Z0 - k.y;
      return { x0, x1: x0 + k.w, z0: z1 - k.d, z1, b: k.z, t: k.z + k.h, c: hex(k.c) };
    });
    const pads = rs.filter((r) => r.t <= 1.6).sort((a, b) => a.b - b.b || a.t - b.t);
    const solids = rs.filter((r) => r.t > 1.6).sort((a, b) => (a.z0 + a.z1) / 2 - (b.z0 + b.z1) / 2 || a.t - b.t);
    const drawBox = (r: R) => {
      const flat = r.t - r.b < 0.3;
      if (!flat) {
        setFill(mul(r.c, 0.8)); setDraw(mul(r.c, 0.55)); doc.setLineWidth(lw);
        poly([P(r.x0, r.z1, r.b), P(r.x1, r.z1, r.b), P(r.x1, r.z1, r.t), P(r.x0, r.z1, r.t)], 'FD'); // south face
        setFill(mul(r.c, 0.62));
        poly([P(r.x1, r.z1, r.b), P(r.x1, r.z0, r.b), P(r.x1, r.z0, r.t), P(r.x1, r.z1, r.t)], 'FD'); // east face
      }
      setFill(r.c); setDraw(flat ? r.c : mul(r.c, 0.6)); doc.setLineWidth(flat ? 0.02 : lw);
      poly([P(r.x0, r.z0, r.t), P(r.x1, r.z0, r.t), P(r.x1, r.z1, r.t), P(r.x0, r.z1, r.t)], 'FD'); // top
    };
    pads.forEach(drawBox);
    // pool water
    {
      const { x, y, w, d } = clubModel.pool;
      const x0 = CLUB.X0 + x, z1 = CLUB.Z0 - y, z0 = z1 - d, h = 1.95;
      setFill(hex('#2fa0dc')); setDraw(hex('#2fa0dc')); doc.setLineWidth(0.05);
      poly([P(x0, z0, h), P(x0 + w, z0, h), P(x0 + w, z1, h), P(x0, z1, h)], 'FD');
      doc.saveGraphicsState(); alpha(0.35); setDraw([255, 255, 255]); doc.setLineWidth(0.05 + 0.04 * sc);
      for (let k = 1; k < 9; k++) { const zz = z0 + (d / 9) * k; const a = P(x0 + 2, zz, h), b2 = P(x0 + w - 2, zz, h); doc.line(a[0], a[1], b2[0], b2[1]); }
      doc.restoreGraphicsState();
    }
    // soft shadows cast to the south-east by the walls & furniture
    doc.saveGraphicsState(); alpha(0.22); setFill([20, 24, 16]);
    for (const r of solids) {
      if (r.t < 2.5) continue;
      const h = r.t, dx = 0.5 * h * sc * 0.5, dy = 0.6 * h * sc * 0.5;
      poly([[fx(r.x0) + dx, fz(r.z0) + dy], [fx(r.x1) + dx, fz(r.z0) + dy], [fx(r.x1) + dx, fz(r.z1) + dy], [fx(r.x0) + dx, fz(r.z1) + dy]], 'F');
    }
    doc.restoreGraphicsState();
    solids.forEach(drawBox);
    // umbrellas
    for (const k of clubModel.cones) {
      const wx = CLUB.X0 + k.x, wz = CLUB.Z0 - k.y, c = P(wx, wz, k.z);
      setFill(hex(k.c)); setDraw(mul(hex(k.c), 0.65)); doc.setLineWidth(lw);
      doc.circle(c[0], c[1], k.r * sc, 'FD');
      setFill(mul(hex(k.c), 1.25)); doc.circle(c[0] - k.r * sc * 0.2, c[1] - k.r * sc * 0.2, k.r * sc * 0.45, 'F');
    }
  };

  drawClub(X, Y, S);

  // ── plot shadows (on roads & ground), then 3D plot blocks north → south ──
  const sorted = plots
    .map((p) => ({ p, ring: insetPolygon(p.polygon, 0.4) }))
    .sort((a, b) => a.p.centroid[1] - b.p.centroid[1]);

  doc.saveGraphicsState();
  alpha(0.3); setFill([20, 28, 12]);
  for (const { ring } of sorted) poly(ring.map((v) => [X(v[0]) + SHADOW[0], Y(v[1]) + SHADOW[1]]), 'F');
  doc.restoreGraphicsState();

  doc.setLineJoin('miter');
  for (const { p, ring } of sorted) {
    const col = plotColor(p.number, p.status);
    const base = ring.map(toMM);
    const sa = signedArea(ring) >= 0 ? 1 : -1; // winding → outward normal direction
    // side faces: only those that face the viewer (opposite the lean direction)
    setFill(mul(col, 0.62)); setDraw(mul(col, 0.62)); doc.setLineWidth(0.05);
    for (let i = 0; i < base.length; i++) {
      const a = base[i], b = base[(i + 1) % base.length];
      const ex = b[0] - a[0], ey = b[1] - a[1];
      const nx = ey * sa, ny = -ex * sa; // outward normal (mm space; y down)
      if (nx * -LEAN[0] + ny * -LEAN[1] <= 0) continue;
      poly([a, b, [b[0] + LEAN[0], b[1] + LEAN[1]], [a[0] + LEAN[0], a[1] + LEAN[1]]], 'FD');
    }
    // top face
    const top = base.map((v) => [v[0] + LEAN[0], v[1] + LEAN[1]]);
    setFill(col); setDraw(mix(col, [40, 55, 25], 0.55)); doc.setLineWidth(0.09);
    poly(top, 'FD');
  }

  // ── plot numbers (vector text, centred on each plot's top face) ──────────
  if (showNumbers) {
    doc.setFont('helvetica', 'bold');
    setText([22, 40, 18]);
    for (const { p } of sorted) {
      const n = p.number;
      doc.setFontSize(n.length >= 4 ? 6.2 : n.length === 3 ? 6.8 : 7.4);
      doc.text(n, X(p.centroid[0]) + LEAN[0], Y(p.centroid[1]) + LEAN[1], { align: 'center', baseline: 'middle' });
    }
  }

  // ── boundary (dashed) ────────────────────────────────────────────────────
  setDraw(hex('#8a1f1f')); doc.setLineWidth(0.55); (doc as any).setLineDash([3.2, 1.6], 0);
  poly(boundaryRing.map(toMM), 'S');
  (doc as any).setLineDash([], 0);

  // ── trees (illustrative) ─────────────────────────────────────────────────
  if (showTrees) {
    const trees = buildTrees(false);
    doc.saveGraphicsState();
    alpha(0.28); setFill([20, 30, 12]);
    for (const t of trees) {
      const r = (t.kind === 'shrub' ? 3.6 : t.kind === 'bush' ? 3.8 : t.kind === 'cone' ? 6 : 10) * t.s * S;
      doc.ellipse(X(t.x) + r * 0.9, Y(t.z) + r * 0.9, r, r * 0.9, 'F');
    }
    doc.restoreGraphicsState();
    // realistic top-down tree canopies — ALL GREEN. Ragged scalloped crown built from leaf-cluster rings, branch hints,
    // sunlit (north-west) / shaded (south-east) clusters and leaf speckle; conifers and palms keep their own shapes.
    const GREENS = ['#2c6e38', '#3a8240', '#4a9040', '#5c9c3c', '#33763c', '#6aa241'].map(hex);
    const pickGreen = (u: number) => GREENS[Math.min(GREENS.length - 1, Math.floor(u * GREENS.length))];
    const drawTree = (t: TreeInstance, cx: number, cy: number, r: number) => {
      let sd = (Math.floor(Math.abs(t.rot) * 1e4) ^ Math.floor(Math.abs(t.x) * 7) ^ Math.floor(Math.abs(t.z) * 13)) >>> 0 || 1;
      const rnd = () => { sd = (sd + 0x6d2b79f5) >>> 0; let x = sd; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
      const lit = (ang: number) => 0.5 - (0.5 * (Math.cos(ang) + Math.sin(ang))) / Math.SQRT2; // 1 facing the sun (NW), 0 facing away
      const tone = 0.92 + t.tint * 0.16;
      const species = mix(pickGreen(rnd()), pickGreen(t.tint), 0.5);
      doc.setLineWidth(0.07);
      const ring = (base: RGB, n: number, dist: number, cr: number, shade: number, ox: number, oy: number) => {
        const a0 = rnd() * 6.283;
        for (let i = 0; i < n; i++) {
          const ang = a0 + (i / n) * 6.283 + (rnd() - 0.5) * 0.6, d = dist * r * (0.85 + rnd() * 0.3);
          const k = shade * (0.78 + 0.44 * lit(ang)) * (0.94 + rnd() * 0.12);
          setFill(mul(base, k)); setDraw(mul(base, k * 0.62));
          doc.circle(cx + Math.cos(ang) * d + ox * r, cy + Math.sin(ang) * d + oy * r, cr * r * (0.82 + rnd() * 0.36), 'FD');
        }
      };
      const speckle = (base: RGB, n: number) => {
        for (let i = 0; i < n; i++) {
          const sun = i % 3 !== 2; // two light leaves for every dark gap
          const ang = (sun ? 3.9 : 0.75) + (rnd() - 0.5) * 3.4, d = Math.sqrt(rnd()) * r * 0.8;
          setFill(mul(base, sun ? 1.38 : 0.5));
          doc.circle(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d, r * (0.045 + rnd() * 0.05), 'F');
        }
      };
      const star = (R: number, spikes: number, inner: number, a0: number, ox: number, oy: number) => {
        const pts: number[][] = [];
        for (let i = 0; i < spikes * 2; i++) { const ang = a0 + (i * Math.PI) / spikes, rad = i % 2 ? R * inner : R; pts.push([cx + ox + Math.cos(ang) * rad, cy + oy + Math.sin(ang) * rad]); }
        poly(pts, 'FD');
      };
      if (t.kind === 'cone') { // conifer: pointed, layered, deep green
        const base = mix(hex('#245f34'), hex('#2f7a40'), t.tint), a0 = rnd() * 6.283;
        setFill(mul(base, 0.7 * tone)); setDraw(mul(base, 0.42)); star(r, 13, 0.5, a0, 0, 0);
        setFill(mul(base, 0.9 * tone)); star(r * 0.8, 13, 0.5, a0 + 0.12, -r * 0.04, -r * 0.04);
        setFill(mul(base, 1.12 * tone)); star(r * 0.58, 11, 0.5, a0 + 0.25, -r * 0.08, -r * 0.08);
        setFill(mul(base, 1.35 * tone)); star(r * 0.34, 9, 0.5, a0 + 0.4, -r * 0.12, -r * 0.12);
        setFill(mul(base, 0.5)); doc.circle(cx - r * 0.12, cy - r * 0.12, r * 0.06, 'F');
      } else if (t.kind === 'palm') { // palm: arched fronds with mid-ribs around a small crown
        const base = mix(hex('#3f8f42'), hex('#5aa545'), t.tint), n = 11, a0 = t.rot;
        for (let i = 0; i < n; i++) {
          const ang = a0 + (i * 6.283) / n + (rnd() - 0.5) * 0.15, ux = Math.cos(ang), uy = Math.sin(ang), px = -uy, py = ux;
          const L = r * (1.0 + rnd() * 0.15), w = r * 0.17, curl = (rnd() - 0.5) * r * 0.2;
          setFill(mul(base, (0.74 + 0.44 * lit(ang)) * tone)); setDraw(mul(base, 0.42)); doc.setLineWidth(0.07);
          poly([[cx, cy], [cx + ux * L * 0.45 + px * w, cy + uy * L * 0.45 + py * w], [cx + ux * L + px * curl, cy + uy * L + py * curl], [cx + ux * L * 0.45 - px * w, cy + uy * L * 0.45 - py * w]], 'FD');
          setDraw(mul(base, 0.55)); doc.setLineWidth(0.05); doc.line(cx, cy, cx + ux * L * 0.95, cy + uy * L * 0.95);
        }
        setFill(mul(base, 0.45)); setDraw(mul(base, 0.3)); doc.setLineWidth(0.07); doc.circle(cx, cy, r * 0.12, 'FD');
      } else if (t.kind === 'shrub' || t.kind === 'bush') { // small green shrub
        const base = mul(mix(species, hex('#4a9040'), 0.4), tone);
        setFill(mul(base, 0.55)); setDraw(mul(base, 0.4)); doc.circle(cx, cy, r * 0.95, 'FD');
        ring(base, 6, 0.55, 0.45, 0.9, 0, 0);
        ring(base, 3, 0.2, 0.4, 1.08, -0.08, -0.08);
        speckle(base, 5);
      } else { // broadleaf shade tree (round / flowering types rendered as green too)
        const base = mul(t.kind === 'bloom' ? mix(species, hex('#7ab648'), 0.45) : species, tone);
        setFill(mul(base, 0.5)); setDraw(mul(base, 0.36)); doc.circle(cx, cy, r * 0.88, 'FD'); // shaded under-crown
        ring(base, 9, 0.72, 0.34, 0.78, 0, 0); // ragged outer rim
        ring(base, 6, 0.46, 0.38, 0.95, -0.03, -0.03);
        setDraw(mul(base, 0.4)); doc.setLineWidth(0.05); // branch hints showing through gaps
        for (let i = 0; i < 4; i++) { const ang = rnd() * 6.283; doc.line(cx, cy, cx + Math.cos(ang) * r * 0.6, cy + Math.sin(ang) * r * 0.6); }
        doc.setLineWidth(0.07);
        ring(base, 4, 0.22, 0.34, 1.12, -0.09, -0.09); // sunlit top crown
        speckle(base, 12);
      }
    };
    for (const t of [...trees].sort((a, b) => a.z - b.z)) {
      const r = (t.kind === 'shrub' ? 3.6 : t.kind === 'bush' ? 3.8 : t.kind === 'cone' ? 6 : 10) * t.s * S;
      drawTree(t, X(t.x) + LEAN[0] * 1.5, Y(t.z) + LEAN[1] * 1.5, r);
    }
  }

  // ── road & area captions ─────────────────────────────────────────────────
  doc.setFont('helvetica', 'bold');
  // snap each caption to the middle of the free gap (the road) beside the printed anchor point
  const cell = 100, bucket = new Map<string, typeof plots>();
  for (const p of plots) {
    const b = polygonBounds(p.polygon);
    for (let cx = Math.floor(b.x0 / cell); cx <= Math.floor(b.x1 / cell); cx++) for (let cz = Math.floor(b.z0 / cell); cz <= Math.floor(b.z1 / cell); cz++) {
      const key = cx + ',' + cz; (bucket.get(key) ?? bucket.set(key, []).get(key)!).push(p);
    }
  }
  const inPlot = (x: number, z: number) => (bucket.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)) ?? []).some((p) => pointInPolygon(x, z, p.polygon));
  const snap = (pos: Vec2, dir: [number, number]): Vec2 => {
    const px = -dir[1], pz = dir[0]; // perpendicular
    const free = (o: number) => !inPlot(pos[0] + px * o, pos[1] + pz * o);
    let best: [number, number] | null = null;
    for (let o = -50; o <= 50;) {
      if (!free(o)) { o += 1; continue; }
      let e = o; while (e < 50 && free(e + 1)) e += 1;
      if (e - o >= 8 && (!best || Math.abs((o + e) / 2) < Math.abs((best[0] + best[1]) / 2))) best = [o, e];
      o = e + 1;
    }
    if (!best) return pos;
    const m = (best[0] + best[1]) / 2;
    return [pos[0] + px * m, pos[1] + pz * m];
  };
  for (const l of roadLabels) {
    const vertical = Math.abs(l.dir[1]) > Math.abs(l.dir[0]);
    const txt = l.kind === '60' ? "60' WIDE ROAD" : l.kind === '30' ? "30' ROAD" : 'EXISTING ROAD';
    doc.setFontSize(l.kind === '30' ? 4.6 : 6.2);
    setText(l.kind === 'existing' ? [50, 54, 58] : [240, 240, 232]);
    const at = l.kind === 'existing' ? l.position : snap(l.position, l.dir);
    const cap = doc.getFontSize() * 0.3528 * 0.36; // half cap-height (mm): centre the glyphs on the road
    const w = doc.getTextWidth(txt) + 0.15 * txt.length; // (align:'center' is unreliable with rotated text → centre by hand)
    if (vertical) doc.text(txt, X(at[0]) + cap, Y(at[1]) + w / 2, { angle: 90, charSpace: 0.15 });
    else doc.text(txt, X(at[0]) - w / 2, Y(at[1]) + cap, { charSpace: 0.15 });
  }
  const halo = (txt: string, x: number, y: number, size: number, col: RGB) => {
    doc.setFontSize(size); doc.setFont('helvetica', 'bold');
    doc.setLineWidth(size * 0.075); setDraw([255, 255, 255]); setText([255, 255, 255]);
    doc.text(txt, x, y, { align: 'center', baseline: 'middle', renderingMode: 'fillThenStroke' } as any);
    setText(col);
    doc.text(txt, x, y, { align: 'center', baseline: 'middle' });
  };
  for (const a of commonAreas) {
    if (a.kind === 'common') continue;
    const lp: [number, number] = a.kind === 'club' ? [305, -338] : a.centroid; // club label sits north of the building
    const cx = X(lp[0]), cy = Y(lp[1]);
    setFill([255, 255, 255]); doc.saveGraphicsState(); alpha(0.72);
    doc.roundedRect(cx - 24, cy - 10, 48, 19, 4, 4, 'F'); doc.restoreGraphicsState();
    if (a.kind === 'park') { halo('OPEN PARK', cx, cy - 4, 15, [28, 90, 28]); halo('1 Acre', cx, cy + 3.5, 9, [28, 90, 28]); }
    else { halo('CLUB HOUSE', cx, cy - 4, 14, [32, 56, 90]); halo('2 Acre', cx, cy + 3, 9, [32, 56, 90]); }
  }


  // ── club-house detail panel (enlarged oblique view) ──────────────────────
  if (clubInset) {
    // marker on the main map
    setDraw(hex('#1f3a24')); doc.setLineWidth(0.5); (doc as any).setLineDash([2, 1.2], 0);
    doc.rect(X(200), Y(-296), (392 - 200) * S, (-80 + 296) * S, 'S'); (doc as any).setLineDash([], 0);
    setFill(hex('#1f3a24')); doc.circle(X(200), Y(-296), 3.2, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); setText([255, 255, 255]); doc.text('A', X(200) - 1.1, Y(-296) + 1.2);

    const ix = PW - IM - 275, iy = PH - IM - 262, iw = 269, ih = 256; // panel (virtual mm)
    setFill([255, 255, 255]); setDraw(hex('#1f3a24')); doc.setLineWidth(0.7); doc.roundedRect(ix, iy, iw, ih, 2.5, 2.5, 'FD');
    setFill(hex('#1f3a24')); doc.roundedRect(ix, iy, iw, 13, 2.5, 2.5, 'F'); doc.rect(ix, iy + 7, iw, 6, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); setText([255, 255, 255]);
    doc.text('A   CLUB HOUSE — 3D VIEW  (illustrative concept)', ix + 7, iy + 8.6, { charSpace: 0.5 });
    const wx0 = 203, wx1 = 394, wz0 = -294, wz1 = -62; // world window (ft)
    const sc = Math.min((iw - 10) / (wx1 - wx0), (ih - 22) / (wz1 - wz0));
    const ox = ix + (iw - (wx1 - wx0) * sc) / 2, oy = iy + 13 + 4;
    const fx = (x: number) => ox + (x - wx0) * sc, fz = (z: number) => oy + (z - wz0) * sc;
    // lawn, 60' road at the front, plots on the east edge
    setFill(hex('#cfe0b4')); doc.rect(fx(wx0), fz(wz0), (wx1 - wx0) * sc, (wz1 - wz0) * sc, 'F');
    setFill(hex('#6e7278')); doc.rect(fx(wx0), fz(-82.7), (wx1 - wx0) * sc, (wz1 + 82.7) * sc, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7); setText([240, 240, 232]); doc.text("60' WIDE ROAD", fx(298) - 11, fz(-72) + 1.2, { charSpace: 0.3 });
    setFill(plotColor('2', null)); doc.rect(fx(390.5), fz(wz0), (wx1 - 390.5) * sc, (-82.7 - wz0) * sc, 'F');
    // hatch of the parcel (same CAD hatch) kept subtle
    setDraw(hex('#e2b27a')); doc.setLineWidth(0.12);
    for (let k = wx0 - 230; k < wx1; k += 11) { const a = [Math.max(k, wx0), -82.7 - Math.max(0, wx0 - k)], b = [Math.min(k + 230, 390), -82.7 - (Math.min(k + 230, 390) - k)]; if (b[0] > a[0] && b[1] > wz0) doc.line(fx(a[0]), fz(a[1]), fx(b[0]), fz(Math.max(b[1], wz0))); }
    drawClub(fx, fz, sc, 0.75);
    // labels
    const lab = (t: string, x: number, z: number, size = 6.5) => halo(t, fx(x), fz(z), size, [30, 40, 30]);
    lab('DINING HALL', CLUB.X0 + 44, CLUB.Z0 - 108, 6.8); lab('DANCE FLOOR', CLUB.X0 + 44, CLUB.Z0 - 82, 6);
    lab('BAR', CLUB.X0 + 107, CLUB.Z0 - 122, 6); lab('GAMES ROOM', CLUB.X0 + 44, CLUB.Z0 - 5, 6);
    lab('WASHROOMS', CLUB.X0 + 122, CLUB.Z0 - 82, 5.5); lab('SWIMMING POOL', CLUB.X0 + 151, CLUB.Z0 - 63, 6.5);
    lab('OPEN-AIR TERRACE', CLUB.X0 + 88, CLUB.Z0 - 160, 6.5); lab('CAR PARK', CLUB.X0 + 88, CLUB.Z0 + 33, 6.5);
    lab('ENTRANCE', CLUB.X0 + 90, CLUB.Z0 - 3, 5.5);
    // north arrow + note
    setFill(hex('#b02a2a')); poly([[ix + iw - 14, iy + 20], [ix + iw - 17, iy + 30], [ix + iw - 11, iy + 30]], 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); setText(hex('#b02a2a')); doc.text('N', ix + iw - 14, iy + 35, { align: 'center' });
    doc.setFont('helvetica', 'italic'); doc.setFontSize(6); setText([110, 108, 96]);
    doc.text('Concept layout for visualisation — not from the source drawing', ix + 6, iy + ih - 3);
  }

  // no frame / mask: the surrounding land + existing roads bleed right off every edge of the sheet

  (doc.internal as any).write('Q');
  // physical page size (the artwork was laid out on the virtual grid, scaleFactor already maps it)
  const mb = (doc.internal as any).getPageInfo(1).pageContext.mediaBox;
  mb.topRightX = PW * K * (72 / 25.4); mb.topRightY = PH * K * (72 / 25.4);
  return doc;
}

/** Build the master plan and download it as a vector PDF (replaces the old JPG download). */
export function downloadMapPdf(opts: ExportOptions = {}, filename = 'Vibrant-Shadnagar-Master-Plan.pdf'): void {
  buildMapPdf(opts).save(filename);
}
