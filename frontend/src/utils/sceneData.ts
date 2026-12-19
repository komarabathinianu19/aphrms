import * as THREE from 'three';
import { plots } from '../data/plots';
import { boundaryRing, entrances } from '../data/project';
import { roadMeshes } from '../data/roads';
import type { MeshData } from '../data/types';
import { GROUND_Y, PLOT_H, ROAD_Y } from './coordinates';
import { PolygonGrid, PrismBuilder, insetPolygon, pointInPolygon } from './geometry';
import { BLOOM_COLORS, boundaryBelt, clubGarden, mulberry, nearInternalRoad, parkLayout } from './landscape';

export type TreeKind = 'round' | 'cone' | 'palm' | 'shrub' | 'bloom' | 'bush';
/** `color` is set for flowering trees / bushes (kind 'bloom' | 'bush') */
export interface TreeInstance { x: number; z: number; s: number; kind: TreeKind; rot: number; tint: number; color?: string }

export interface PlotMesh {
  geometry: THREE.BufferGeometry;
  outline: THREE.BufferGeometry;
  ranges: { start: number; count: number }[]; // vertex range per plot (same order as `plots`)
  grid: PolygonGrid<(typeof plots)[number]>;
}

export interface SceneData {
  plotMesh: PlotMesh;
  roadNetwork: THREE.BufferGeometry;
  roads60: THREE.BufferGeometry;
  existing: THREE.BufferGeometry;
  curbs: THREE.BufferGeometry;
  trees: TreeInstance[];
}

const yieldToUI = () => new Promise<void>((r) => setTimeout(r, 0));

function roadGeometry(m: MeshData, y: number, uvScale = 50) {
  const g = new THREE.BufferGeometry();
  const n = m.positions.length / 2;
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = m.positions[i * 2], z = m.positions[i * 2 + 1];
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    uv[i * 2] = x / uvScale; uv[i * 2 + 1] = z / uvScale;
  }
  // earcut output winding is not guaranteed — force every triangle to face up
  const idx = new Uint32Array(m.indices.length);
  for (let i = 0; i < m.indices.length; i += 3) {
    const a = m.indices[i], b = m.indices[i + 1], c = m.indices[i + 2];
    const cross = (m.positions[b * 2 + 1] - m.positions[a * 2 + 1]) * (m.positions[c * 2] - m.positions[a * 2]) - (m.positions[b * 2] - m.positions[a * 2]) * (m.positions[c * 2 + 1] - m.positions[a * 2 + 1]);
    if (cross >= 0) { idx[i] = a; idx[i + 1] = b; idx[i + 2] = c; } else { idx[i] = a; idx[i + 1] = c; idx[i + 2] = b; }
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

/** Low, light curb along every road edge (edges used by exactly one road triangle). */
function curbGeometry(m: MeshData, y: number, width: number) {
  const count = new Map<string, [number, number, number]>();
  const key = (a: number, b: number) => (a < b ? `${a}_${b}` : `${b}_${a}`);
  for (let i = 0; i < m.indices.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = m.indices[i + k], b = m.indices[i + ((k + 1) % 3)];
      const kk = key(a, b);
      const e = count.get(kk);
      if (e) e[2]++; else count.set(kk, [a, b, 1]);
    }
  }
  const pos: number[] = [], idx: number[] = [];
  for (const [a, b, c] of count.values()) {
    if (c !== 1) continue;
    const ax = m.positions[a * 2], az = m.positions[a * 2 + 1], bx = m.positions[b * 2], bz = m.positions[b * 2 + 1];
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
    if (l < 0.3) continue;
    const nx = (-dz / l) * width / 2, nz = (dx / l) * width / 2;
    const k = pos.length / 3;
    pos.push(ax + nx, y, az + nz, ax - nx, y, az - nz, bx - nx, y, bz - nz, bx + nx, y, bz + nz);
    idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(new THREE.Uint32BufferAttribute(idx, 1));
  g.computeVertexNormals();
  return g;
}

export function plotBaseColor(number: string, dim = false) {
  // Luxury chessboard: alternating soft warm cream (#fffcde) and warm golden-cream (#decb8c).
  // Pure flat colors — no HSL jitter — so the exact hex shows on screen.
  const n = parseInt(number, 10) || 0;
  const c = new THREE.Color(n % 2 === 0 ? '#fffcde' : '#decb8c');
  return dim ? c.multiplyScalar(0.55) : c;
}

function buildPlots(): PlotMesh {
  const b = new PrismBuilder();
  const ranges: PlotMesh['ranges'] = [];
  const lines: number[] = [];
  const yl = PLOT_H + 0.05;
  for (const p of plots) {
    const poly = insetPolygon(p.polygon, 0.4);
    const topColor = plotBaseColor(p.number);
    // Side is the top color darkened by ×0.78 for natural 3D depth
    const sideColor = topColor.clone().multiplyScalar(0.78);
    const [start, count] = b.add(poly, 0, PLOT_H, topColor, sideColor);
    ranges.push({ start, count });
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], c = poly[(i + 1) % poly.length];
      lines.push(a[0], yl, a[1], c[0], yl, c[1]);
    }
  }
  const outline = new THREE.BufferGeometry();
  outline.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  return { geometry: b.build(true), outline, ranges, grid: new PolygonGrid(plots, 80) };
}

/** Returns true if the tree position (x, z) falls inside any plot polygon. */
function insideAnyPlot(x: number, z: number): boolean {
  for (const p of plots) {
    if (pointInPolygon(x, z, p.polygon)) return true;
  }
  return false;
}

export function buildTrees(withEntrances = true): TreeInstance[] {
  const rnd = mulberry(2024);
  // 1. dense mixed tree belt hugging the outside of the layout boundary
  const out: TreeInstance[] = boundaryBelt();
  // 2. open park: loop path, plaza, playground, dense planting
  out.push(...parkLayout().trees);
  // 3. club-house garden: fountain plaza, paths, planting (clear of the club-house model + car park)
  out.push(...clubGarden().trees);
  // 4. entrance planting (flowering trees + palms either side of each gate)
  for (const e of withEntrances ? entrances : []) {
    const tx = -e.outward[1], tz = e.outward[0]; // along the boundary
    for (const sgn of [-1, 1]) for (let k = 0; k < 4; k++) {
      const off = e.roadWidthFt / 2 + 14 + k * 24;
      const x = e.position[0] + tx * off * sgn + e.outward[0] * (-16 + rnd() * 8);
      const z = e.position[1] + tz * off * sgn + e.outward[1] * (-16 + rnd() * 8);
      const bloom = k % 2 === 0;
      out.push({ x, z, s: 1 + rnd() * 0.5, kind: bloom ? 'bloom' : 'palm', rot: rnd() * 6.28, tint: rnd(), color: bloom ? BLOOM_COLORS[Math.floor(rnd() * BLOOM_COLORS.length)] : undefined });
    }
  }
  // Remove any tree whose trunk base falls inside a plot polygon OR on an internal road
  return out.filter((t) => !insideAnyPlot(t.x, t.z) && !nearInternalRoad(t.x, t.z, 8));
}

export async function buildSceneData(onProgress: (p: number, label: string) => void): Promise<SceneData> {
  onProgress(0.05, 'Reading master-plan data'); await yieldToUI();
  const plotMesh = buildPlots();
  onProgress(0.45, `Building ${plots.length.toLocaleString()} plot solids`); await yieldToUI();
  const roadNetwork = roadGeometry(roadMeshes.network, ROAD_Y);
  const roads60 = roadGeometry(roadMeshes.roads60, ROAD_Y + 0.08);
  const existing = roadGeometry(roadMeshes.existing, GROUND_Y + 0.5);
  onProgress(0.7, 'Extruding roads and curbs'); await yieldToUI();
  const curbs = curbGeometry(roadMeshes.network, ROAD_Y + 0.35, 1.1);
  onProgress(0.85, 'Planting landscaping'); await yieldToUI();
  const trees = buildTrees();
  onProgress(0.95, 'Preparing scene'); await yieldToUI();
  return { plotMesh, roadNetwork, roads60, existing, curbs, trees };
}

export { boundaryRing };
