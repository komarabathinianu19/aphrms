import type { Vec2 } from '../data/types';
import { boundaryRing } from '../data/project';
import { commonAreas } from '../data/commonAreas';
import { roadMeshes } from '../data/roads';
import { insetPolygon, pointInPolygon, polygonBounds, signedArea } from './geometry';
import type { TreeInstance, TreeKind } from './sceneData';

/**
 * Landscape generator (presentation only — the source sheet draws no trees):
 *  - a dense, mixed-species tree belt hugging the OUTSIDE of the layout boundary
 *  - the open-park layout (jogging loop, spurs, plaza, playground)
 *  - the club-house garden (fountain plaza, paths, planting)
 * Everything is deterministic (seeded) so the 3D view and the PDF export show the same trees.
 */

export const BLOOM_COLORS = ['#e8679f', '#f28ab8', '#e8679f', '#f08a3a', '#d9474a', '#f3c93f', '#c24b9c', '#f5a3c7'];

/* ───────────────────────── small geometry helpers ───────────────────────── */

export function chaikin(pts: Vec2[], iters: number, closed = true): Vec2[] {
  let p = pts;
  for (let it = 0; it < iters; it++) {
    const out: Vec2[] = [];
    const n = p.length, m = closed ? n : n - 1;
    if (!closed) out.push(p[0]);
    for (let i = 0; i < m; i++) {
      const a = p[i], b = p[(i + 1) % n];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    if (!closed) out.push(p[n - 1]);
    p = out;
  }
  return p;
}

function distSeg(x: number, z: number, a: Vec2, b: Vec2) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
  return Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
}

export function distToPolyline(x: number, z: number, pts: Vec2[], closed: boolean) {
  let d = Infinity;
  const m = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < m; i++) d = Math.min(d, distSeg(x, z, pts[i], pts[(i + 1) % pts.length]));
  return d;
}

export function mulberry(seed: number) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** spatial hash for road triangle lookup — works for any MeshData */
const RC = 40;
const rcKey = (gx: number, gz: number) => (gx + 4096) * 16384 + (gz + 4096);

function buildCells(m: { positions: number[]; indices: number[] }) {
  const cells = new Map<number, number[]>();
  for (let i = 0; i < m.indices.length; i += 3) {
    const xs = [0, 1, 2].map((k) => m.positions[m.indices[i + k] * 2]);
    const zs = [0, 1, 2].map((k) => m.positions[m.indices[i + k] * 2 + 1]);
    for (let gx = Math.floor(Math.min(...xs) / RC); gx <= Math.floor(Math.max(...xs) / RC); gx++)
      for (let gz = Math.floor(Math.min(...zs) / RC); gz <= Math.floor(Math.max(...zs) / RC); gz++) {
        const k = rcKey(gx, gz);
        (cells.get(k) ?? cells.set(k, []).get(k)!).push(i);
      }
  }
  return cells;
}

function inTriMesh(px: number, pz: number, i: number, m: { positions: number[]; indices: number[] }) {
  const a = m.indices[i] * 2, b = m.indices[i + 1] * 2, c = m.indices[i + 2] * 2, P = m.positions;
  const d1 = (px - P[b]) * (P[a + 1] - P[b + 1]) - (P[a] - P[b]) * (pz - P[b + 1]);
  const d2 = (px - P[c]) * (P[b + 1] - P[c + 1]) - (P[b] - P[c]) * (pz - P[c + 1]);
  const d3 = (px - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (pz - P[a + 1]);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

function makeRoadChecker(m: { positions: number[]; indices: number[] }) {
  let cells: Map<number, number[]> | null = null;
  const onPoint = (x: number, z: number) => {
    cells ??= buildCells(m);
    const list = cells.get(rcKey(Math.floor(x / RC), Math.floor(z / RC)));
    return !!list && list.some((i) => inTriMesh(x, z, i, m));
  };
  return (x: number, z: number, pad = 10) =>
    onPoint(x, z) || onPoint(x + pad, z) || onPoint(x - pad, z) || onPoint(x, z + pad) || onPoint(x, z - pad);
}

/** True if (x,z) is on or within `pad` ft of an existing (external) road triangle. */
export const nearExistingRoad = makeRoadChecker(roadMeshes.existing);

/** True if (x,z) is on or within `pad` ft of an internal road network triangle. */
export const nearInternalRoad = makeRoadChecker(roadMeshes.network);

/* ───────────────────────── boundary tree belt ───────────────────────── */

const pick = <T,>(r: number, table: [number, T][]): T => {
  let acc = 0;
  for (const [w, v] of table) { acc += w; if (r < acc) return v; }
  return table[table.length - 1][1];
};

type Row = { off: number; step: number; skip: number; kinds: [number, TreeKind][]; s0: number; s1: number };
const ROWS: Row[] = [
  { off: 10, step: 12, skip: 0.05, s0: 0.8, s1: 1.15, kinds: [[0.5, 'shrub'], [0.2, 'bush'], [0.3, 'round']] },
  { off: 28, step: 19, skip: 0.03, s0: 1.0, s1: 1.55, kinds: [[0.58, 'round'], [0.14, 'bloom'], [0.1, 'palm'], [0.18, 'cone']] },
  { off: 48, step: 21, skip: 0.05, s0: 1.05, s1: 1.7, kinds: [[0.62, 'round'], [0.1, 'bloom'], [0.14, 'palm'], [0.14, 'cone']] },
  { off: 68, step: 22, skip: 0.1, s0: 1.0, s1: 1.6, kinds: [[0.66, 'round'], [0.06, 'bloom'], [0.16, 'palm'], [0.12, 'cone']] },
  { off: 90, step: 24, skip: 0.3, s0: 1.0, s1: 1.5, kinds: [[0.7, 'round'], [0.04, 'bloom'], [0.14, 'palm'], [0.12, 'cone']] },
];

export function boundaryBelt(): TreeInstance[] {
  const rnd = mulberry(7781);
  const ring = boundaryRing;
  const sgn = signedArea(ring) >= 0 ? 1 : -1;
  const out: TreeInstance[] = [];
  const taken = new Map<number, [number, number][]>();
  const HC = 14;
  const hk = (gx: number, gz: number) => (gx + 4096) * 16384 + (gz + 4096);
  const free = (x: number, z: number, minD: number) => {
    for (let gx = Math.floor((x - minD) / HC); gx <= Math.floor((x + minD) / HC); gx++)
      for (let gz = Math.floor((z - minD) / HC); gz <= Math.floor((z + minD) / HC); gz++)
        for (const q of taken.get(hk(gx, gz)) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < minD) return false;
    return true;
  };
  const add = (x: number, z: number, kind: TreeKind, s: number, minD: number) => {
    if (pointInPolygon(x, z, ring) || nearExistingRoad(x, z, 11) || !free(x, z, minD)) return;
    const k = hk(Math.floor(x / HC), Math.floor(z / HC));
    (taken.get(k) ?? taken.set(k, []).get(k)!).push([x, z]);
    const color = kind === 'bloom' || kind === 'bush' ? BLOOM_COLORS[Math.floor(rnd() * BLOOM_COLORS.length)] : undefined;
    out.push({ x, z, s, kind, rot: rnd() * 6.28, tint: rnd(), color });
  };

  const n = ring.length;
  const normals: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    normals.push([(dz / l) * sgn, (-dx / l) * sgn]); // outward
  }
  const phase = rnd() * 6;
  const width = (arc: number) => 0.82 + 0.2 * Math.sin(arc * 0.0113 + phase) + 0.1 * Math.sin(arc * 0.037 + phase * 2);

  for (const row of ROWS) {
    let arc = 0;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      if (l < 1e-6) continue;
      const ux = dx / l, uz = dz / l, nm = normals[i];
      for (let t = row.step * (0.3 + rnd() * 0.5); t < l; t += row.step * (0.8 + rnd() * 0.4)) {
        if (rnd() < row.skip) continue;
        const off = row.off * width(arc + t) + (rnd() - 0.5) * 7;
        const al = (rnd() - 0.5) * 6;
        const x = a[0] + ux * (t + al) + nm[0] * off, z = a[1] + uz * (t + al) + nm[1] * off;
        const kind = pick(rnd(), row.kinds);
        add(x, z, kind, row.s0 + rnd() * (row.s1 - row.s0), kind === 'shrub' || kind === 'bush' ? 5 : 14);
      }
      arc += l;
    }
    // fan fill at every vertex so convex corners don't show a gap in the belt
    for (let i = 0; i < n; i++) {
      const n1 = normals[(i + n - 1) % n], n2 = normals[i], v = ring[i];
      for (let k = 0; k <= 3; k++) {
        const f = k / 3, dxn = n1[0] * (1 - f) + n2[0] * f, dzn = n1[1] * (1 - f) + n2[1] * f, l = Math.hypot(dxn, dzn) || 1;
        const off = row.off * 0.85 + (rnd() - 0.5) * 6;
        const kind = pick(rnd(), row.kinds);
        add(v[0] + (dxn / l) * off, v[1] + (dzn / l) * off, kind, row.s0 + rnd() * (row.s1 - row.s0), kind === 'shrub' || kind === 'bush' ? 5 : 14);
      }
    }
  }
  return out;
}

/* ───────────────────────── open park ───────────────────────── */

export interface ParkLayout {
  loop: Vec2[];
  spurs: Vec2[][];
  plaza: { c: Vec2; r: number };
  play: { c: Vec2; r: number };
  trees: TreeInstance[];
}

export function parkLayout(): ParkLayout {
  const park = commonAreas.find((a) => a.kind === 'park')!;
  const rnd = mulberry(4242);
  const ring = park.ring;
  const cen = park.centroid;

  // jogging loop: the park outline pulled inwards and rounded off
  let inner = insetPolygon(ring, 30);
  let loop = chaikin(inner, 3);
  if (!loop.every((p) => pointInPolygon(p[0], p[1], ring))) {
    inner = ring.map((p) => [cen[0] + (p[0] - cen[0]) * 0.7, cen[1] + (p[1] - cen[1]) * 0.7] as Vec2);
    loop = chaikin(inner, 3);
  }
  loop = loop.filter((p) => pointInPolygon(p[0], p[1], ring));

  const plaza = { c: [cen[0], cen[1]] as Vec2, r: 22 };
  // spurs: plaza -> the loop's west-most and east-most points
  const west = loop.reduce((a, b) => (b[0] < a[0] ? b : a));
  const east = loop.reduce((a, b) => (b[0] > a[0] ? b : a));
  const bend = (to: Vec2): Vec2[] => {
    const mid: Vec2 = [(plaza.c[0] + to[0]) / 2, (plaza.c[1] + to[1]) / 2 + (to[0] < plaza.c[0] ? -14 : 12)];
    return chaikin([plaza.c, mid, to], 3, false);
  };
  const spurs = [bend(west), bend(east)];

  // playground in the east lobe of the park (clear of the loop)
  const b = polygonBounds(ring);
  let play = { c: [b.x1 - 38, (b.z1 + b.z0) / 2 + 40] as Vec2, r: 15 };
  if (!pointInPolygon(play.c[0], play.c[1], ring)) play = { c: [cen[0] + 90, cen[1] + 16] as Vec2, r: 15 };

  // planting: dart-throwing keeps trees apart and off the paths
  const trees: TreeInstance[] = [];
  const spacing = 19;
  const pts: Vec2[] = [];
  const clearOfPaths = (x: number, z: number, pad: number) =>
    distToPolyline(x, z, loop, true) > pad && spurs.every((s) => distToPolyline(x, z, s, false) > pad) &&
    Math.hypot(x - plaza.c[0], z - plaza.c[1]) > plaza.r + 12 && Math.hypot(x - play.c[0], z - play.c[1]) > play.r + 10;
  for (let tries = 0; tries < 6000 && pts.length < 130; tries++) {
    const x = b.x0 + rnd() * (b.x1 - b.x0), z = b.z0 + rnd() * (b.z1 - b.z0);
    if (!pointInPolygon(x, z, ring) || distToPolyline(x, z, ring, true) < 5) continue;
    if (!clearOfPaths(x, z, 13)) continue;
    if (pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < spacing)) continue;
    pts.push([x, z]);
    trees.push({ x, z, s: 0.8 + rnd() * 0.6, kind: pick(rnd(), [[0.56, 'round'], [0.13, 'bloom'], [0.15, 'palm'], [0.16, 'cone']] as [number, TreeKind][]), rot: rnd() * 6.28, tint: rnd(), color: undefined });
  }
  for (const t of trees) if (t.kind === 'bloom') t.color = BLOOM_COLORS[Math.floor(rnd() * BLOOM_COLORS.length)];

  // low flowering hedge along the park edge + flower ring round the plaza
  const sgn = signedArea(ring) >= 0 ? 1 : -1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz);
    for (let t = 6; t < l - 3; t += 8 + rnd() * 3) {
      const x = a[0] + (dx / l) * t - (dz / l) * 4 * sgn, z = a[1] + (dz / l) * t + (dx / l) * 4 * sgn;
      if (pointInPolygon(x, z, ring)) trees.push({ x, z, s: 0.7 + rnd() * 0.35, kind: rnd() < 0.5 ? 'bush' : 'shrub', rot: rnd() * 6.28, tint: rnd(), color: BLOOM_COLORS[Math.floor(rnd() * BLOOM_COLORS.length)] });
    }
  }
  for (let k = 0; k < 14; k++) {
    const ang = (k / 14) * Math.PI * 2, rr = plaza.r + 5;
    trees.push({ x: plaza.c[0] + Math.cos(ang) * rr, z: plaza.c[1] + Math.sin(ang) * rr, s: 0.8, kind: 'bush', rot: 0, tint: rnd(), color: BLOOM_COLORS[k % BLOOM_COLORS.length] });
  }
  return { loop, spurs, plaza, play, trees };
}

/* ───────────────────────── club-house garden ───────────────────────── */

/** footprint of the (illustrative) club-house model + its car park: keep planting out of it */
export const CLUB_KEEP_OUT = { x0: 190, x1: 398, z0: -300, z1: -78 };

export interface ClubGarden {
  fountain: { c: Vec2; r: number; plazaR: number };
  paths: Vec2[][];
  trees: TreeInstance[];
}

export function clubGarden(): ClubGarden {
  const club = commonAreas.find((a) => a.kind === 'club')!;
  const rnd = mulberry(99);
  const ring = club.ring;
  const fountain = { c: [128, -142] as Vec2, r: 15, plazaR: 30 };
  const paths: Vec2[][] = [
    chaikin([[fountain.c[0] + 24, fountain.c[1] + 12], [172, -128], [206, -118]], 3, false),
    chaikin([[fountain.c[0] + 10, fountain.c[1] - 26], [158, -208], [196, -246], [250, -300]], 3, false),
  ];
  const K = CLUB_KEEP_OUT;
  const inKeep = (x: number, z: number, pad = 0) => x > K.x0 - pad && x < K.x1 + pad && z > K.z0 - pad && z < K.z1 + pad;
  const trees: TreeInstance[] = [];
  const pts: Vec2[] = [];
  const b = polygonBounds(ring);
  for (let tries = 0; tries < 8000 && pts.length < 190; tries++) {
    const x = b.x0 + rnd() * (b.x1 - b.x0), z = b.z0 + rnd() * (b.z1 - b.z0);
    if (!pointInPolygon(x, z, ring) || inKeep(x, z, 6)) continue;
    if (distToPolyline(x, z, ring, true) < 4) continue;
    if (Math.hypot(x - fountain.c[0], z - fountain.c[1]) < fountain.plazaR + 12) continue;
    if (paths.some((p) => distToPolyline(x, z, p, false) < 9)) continue;
    if (pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < 19)) continue;
    pts.push([x, z]);
    const kind = pick(rnd(), [[0.52, 'round'], [0.12, 'bloom'], [0.2, 'palm'], [0.16, 'cone']] as [number, TreeKind][]);
    trees.push({ x, z, s: 0.85 + rnd() * 0.65, kind, rot: rnd() * 6.28, tint: rnd(), color: kind === 'bloom' ? BLOOM_COLORS[Math.floor(rnd() * BLOOM_COLORS.length)] : undefined });
  }
  // flower ring around the fountain plaza + low hedge along the parcel edge
  for (let k = 0; k < 22; k++) {
    const ang = (k / 22) * Math.PI * 2, rr = fountain.plazaR + 5;
    trees.push({ x: fountain.c[0] + Math.cos(ang) * rr, z: fountain.c[1] + Math.sin(ang) * rr, s: 0.85, kind: 'bush', rot: 0, tint: rnd(), color: BLOOM_COLORS[k % BLOOM_COLORS.length] });
  }
  const sgn = signedArea(ring) >= 0 ? 1 : -1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz);
    for (let t = 6; t < l - 3; t += 9 + rnd() * 3) {
      const x = a[0] + (dx / l) * t - (dz / l) * 4 * sgn, z = a[1] + (dz / l) * t + (dx / l) * 4 * sgn;
      if (pointInPolygon(x, z, ring) && !inKeep(x, z, 4)) trees.push({ x, z, s: 0.7 + rnd() * 0.35, kind: rnd() < 0.5 ? 'bush' : 'shrub', rot: rnd() * 6.28, tint: rnd(), color: BLOOM_COLORS[Math.floor(rnd() * BLOOM_COLORS.length)] });
    }
  }
  return { fountain, paths, trees };
}
