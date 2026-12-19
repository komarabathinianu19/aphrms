import * as THREE from 'three';
import type { Vec2 } from '../data/types';

export function signedArea(p: Vec2[]) {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

export function polygonArea(p: Vec2[]) {
  return Math.abs(signedArea(p));
}

export function polygonBounds(p: Vec2[]) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of p) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return { x0, z0, x1, z1 };
}

export function pointInPolygon(x: number, z: number, p: Vec2[]) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Offset a simple polygon inwards by d (feet) — used to leave a thin visible gap between
 * neighbouring plots. Falls back to the original polygon if the offset degenerates.
 */
export function insetPolygon(p: Vec2[], d: number): Vec2[] {
  const n = p.length;
  if (n < 3 || d <= 0) return p;
  const s = signedArea(p) >= 0 ? 1 : -1;
  const lines: { px: number; pz: number; dx: number; dz: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const l = Math.hypot(dx, dz);
    if (l < 1e-6) continue;
    dx /= l; dz /= l;
    // interior is to the left of the edge for positive area: left normal = (-dz, dx)
    lines.push({ px: a[0] - dz * d * s, pz: a[1] + dx * d * s, dx, dz });
  }
  const out: Vec2[] = [];
  for (let i = 0; i < lines.length; i++) {
    const A = lines[(i + lines.length - 1) % lines.length], B = lines[i];
    const den = A.dx * B.dz - A.dz * B.dx;
    if (Math.abs(den) < 1e-6) { out.push([B.px, B.pz]); continue; }
    const t = ((B.px - A.px) * B.dz - (B.pz - A.pz) * B.dx) / den;
    out.push([A.px + A.dx * t, A.pz + A.dz * t]);
  }
  const a0 = polygonArea(p), a1 = polygonArea(out);
  if (!isFinite(a1) || a1 <= 0 || a1 > a0 || a1 < a0 * 0.4 || signedArea(out) * s < 0) return p;
  return out;
}

export function triangulate(poly: Vec2[]): number[][] {
  return THREE.ShapeUtils.triangulateShape(poly.map(([x, z]) => new THREE.Vector2(x, z)), []);
}

/** Growable typed-array-friendly builder for merged prism geometry (flat top + 4 sides). */
export class PrismBuilder {
  positions: number[] = [];
  normals: number[] = [];
  colors: number[] = [];
  indices: number[] = [];

  /** returns [vertexStart, vertexCount] */
  add(poly: Vec2[], y0: number, y1: number, top: THREE.Color, side: THREE.Color): [number, number] {
    const start = this.positions.length / 3;
    const n = poly.length;
    const tris = triangulate(poly);
    // top face
    for (const [x, z] of poly) {
      this.positions.push(x, y1, z);
      this.normals.push(0, 1, 0);
      this.colors.push(top.r, top.g, top.b);
    }
    for (const t of tris) {
      const a = poly[t[0]], b = poly[t[1]], c = poly[t[2]];
      const cross = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      if (cross >= 0) this.indices.push(start + t[0], start + t[1], start + t[2]);
      else this.indices.push(start + t[0], start + t[2], start + t[1]);
    }
    // sides
    const s = signedArea(poly) >= 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const l = Math.hypot(dx, dz) || 1;
      const nx = (dz / l) * s, nz = (-dx / l) * s; // outward
      const base = this.positions.length / 3;
      this.positions.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]);
      for (let k = 0; k < 4; k++) {
        this.normals.push(nx, 0, nz);
        this.colors.push(side.r, side.g, side.b);
      }
      this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return [start, this.positions.length / 3 - start];
  }

  build(withColor = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    if (withColor) g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.indices.length > 65535 ? new THREE.Uint32BufferAttribute(this.indices, 1) : new THREE.Uint16BufferAttribute(this.indices, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/** Single prism (used for selection / hover highlights). */
export function prismGeometry(poly: Vec2[], y0: number, y1: number) {
  const b = new PrismBuilder();
  const c = new THREE.Color(1, 1, 1);
  b.add(poly, y0, y1, c, c);
  return b.build(false);
}

/** Flat triangulated polygon at height y (pads, park lawn ...). uv = world / uvScale */
export function flatPolygonGeometry(ring: Vec2[], y: number, uvScale = 40) {
  const tris = triangulate(ring);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const [x, z] of ring) { pos.push(x, y, z); uv.push(x / uvScale, z / uvScale); }
  for (const t of tris) {
    const a = ring[t[0]], b = ring[t[1]], c = ring[t[2]];
    const cross = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
    if (cross >= 0) idx.push(t[0], t[1], t[2]); else idx.push(t[0], t[2], t[1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Ribbon of constant width along a closed ring (boundary line, curb ...). */
export function ribbonGeometry(ring: Vec2[], width: number, y: number, closed = true) {
  const pos: number[] = [], idx: number[] = [];
  const n = ring.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1;
    const nx = (-dz / l) * width / 2, nz = (dx / l) * width / 2;
    const k = pos.length / 3;
    pos.push(a[0] + nx, y, a[1] + nz, a[0] - nx, y, a[1] - nz, b[0] - nx, y, b[1] - nz, b[0] + nx, y, b[1] + nz);
    idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Vertical translucent wall along a ring (survey-boundary "curtain"). */
export function wallGeometry(ring: Vec2[], y0: number, y1: number) {
  const pos: number[] = [], idx: number[] = [];
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const k = pos.length / 3;
    pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Uniform grid for O(1) "which plot is under this ground point" lookups. */
export class PolygonGrid<T extends { polygon: Vec2[] }> {
  private cells = new Map<number, T[]>();
  constructor(items: T[], private cell = 80) {
    for (const it of items) {
      const b = polygonBounds(it.polygon);
      for (let gx = Math.floor(b.x0 / cell); gx <= Math.floor(b.x1 / cell); gx++)
        for (let gz = Math.floor(b.z0 / cell); gz <= Math.floor(b.z1 / cell); gz++) {
          const k = this.key(gx, gz);
          (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(it);
        }
    }
  }
  private key(gx: number, gz: number) {
    return (gx + 2048) * 8192 + (gz + 2048);
  }
  query(x: number, z: number): T | null {
    const list = this.cells.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell)));
    if (!list) return null;
    for (const it of list) if (pointInPolygon(x, z, it.polygon)) return it;
    return null;
  }
}

export function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Points along a ring every `step` feet, pulled `inset` feet toward the centroid-side (interior). */
export function pointsAlongRing(ring: Vec2[], step: number, inset: number): Vec2[] {
  const s = signedArea(ring) >= 0 ? 1 : -1;
  const out: Vec2[] = [];
  let carry = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const l = Math.hypot(dx, dz);
    if (l < 1e-6) continue;
    const ux = dx / l, uz = dz / l;
    let t = step - carry;
    while (t <= l) {
      out.push([a[0] + ux * t - uz * inset * s, a[1] + uz * t + ux * inset * s]);
      t += step;
    }
    carry = l - (t - step);
  }
  return out.filter((p) => pointInPolygon(p[0], p[1], ring));
}
