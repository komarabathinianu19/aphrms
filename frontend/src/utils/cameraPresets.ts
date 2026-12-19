import * as THREE from 'three';
import { bounds, entrances } from '../data/project';
import { connectivity } from '../data/connectivity';
import { commonAreas } from '../data/commonAreas';
import { plotsById } from '../data/plots';
import type { PresetName } from '../state/store';
import { toRad } from './coordinates';
import { CLUB } from './clubModel';

export const FOV = 38;
export const TOP_POLAR = 0.0001;
export const MAX_POLAR = 1.42;
export const MIN_DIST = 35;
export const MAX_DIST = 26000;

export interface CamState { target: THREE.Vector3; az: number; polar: number; dist: number }
export const cloneState = (s: CamState): CamState => ({ target: s.target.clone(), az: s.az, polar: s.polar, dist: s.dist });

/** distance at which the whole layout fits the viewport when seen from straight above */
export function fitDistance(aspect: number) {
  const t = Math.tan(toRad(FOV / 2));
  const needH = bounds.d * 1.0, needW = (bounds.w * 1.04) / aspect;
  if (aspect < 0.8) { /* portrait: default view is rotated so the long axis runs up the screen */
    return Math.max(bounds.w * 1.05, (bounds.d * 1.05) / aspect) / (2 * t);
  }
  return Math.max(needH, needW) / (2 * t);
}

export function presetState(name: PresetName, aspect: number, mode: '2d' | '3d'): CamState {
  const flat = mode === '2d';
  const polar3 = (v: number) => (flat ? TOP_POLAR : v);
  const az = (v: number) => (flat ? 0 : v);
  const fit = fitDistance(aspect);
  const park = commonAreas.find((a) => a.kind === 'park')!;
  const club = commonAreas.find((a) => a.kind === 'club')!;
  const main = entrances.find((e) => e.primary) ?? entrances[0];
  switch (name) {
    case 'top':
      return { target: new THREE.Vector3(bounds.cx, 0, bounds.cz), az: 0, polar: TOP_POLAR, dist: fit };
    case 'entrance': {
      const inx = main.position[0] - main.outward[0] * 40, inz = main.position[1] - main.outward[1] * 40;
      return { target: new THREE.Vector3(inx, 8, inz), az: flat ? 0 : Math.atan2(main.outward[0], main.outward[1]), polar: polar3(1.2), dist: flat ? 700 : 330 };
    }
    case 'connect': {
      // frame the whole layout + the connectivity road (north-up)
      const xs = [bounds.minX, bounds.maxX, ...connectivity.approach.map((p) => p[0]), ...connectivity.highway.map((p) => p[0])];
      const zs = [bounds.minZ, bounds.maxZ, ...connectivity.approach.map((p) => p[1]), ...connectivity.highway.map((p) => p[1])];
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      const t = Math.tan(toRad(FOV / 2));
      const dist = (Math.max((z1 - z0) / 0.86, (x1 - x0) / (0.9 * aspect)) / (2 * t)) * 1.05;
      return { target: new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2), az: 0, polar: polar3(0.35), dist };
    }
    case 'park':
      return { target: new THREE.Vector3(park.centroid[0], 0, park.centroid[1]), az: az(-0.35), polar: polar3(0.95), dist: flat ? 420 : 400 };
    case 'club':
      // aerial 3/4 view of the club-house model (looking north-east from the road side), like a sales-brochure render
      return { target: new THREE.Vector3(CLUB.centre[0], 0, CLUB.centre[1] + 6), az: az(-0.4), polar: polar3(0.8), dist: flat ? 380 : 370 };
    case 'full':
    default:
      return { target: new THREE.Vector3(bounds.cx, 0, bounds.cz + (flat ? 0 : 140)), az: az(aspect < 0.8 ? 1.3 : -0.3), polar: polar3(aspect < 0.8 ? 0.85 : 1.0), dist: fit * (flat ? 1 : aspect < 0.8 ? 1.12 : 0.98) };
  }
}

export function plotState(id: string, current: CamState, mode: '2d' | '3d', close: boolean, aspect = 1.6): CamState {
  const k = aspect < 1 ? Math.min(2.2, 1 / (aspect * 1.15)) : 1; // keep ~3 plots across on portrait phones
  const p = plotsById.get(id)!;
  const flat = mode === '2d';
  return {
    target: new THREE.Vector3(p.centroid[0], 0, p.centroid[1]),
    az: flat ? 0 : current.az,
    polar: flat ? TOP_POLAR : close ? 1.0 : 0.95,
    dist: k * (close ? (flat ? 90 : 120) : flat ? 200 : 260),
  };
}

/** Cinematic sequence for Presentation Mode. Each key is a destination; `dur` seconds to reach it (eased). */
export interface PresentationKey { state: CamState; dur: number; hold: number; caption: string }
export function presentationKeys(aspect: number): PresentationKey[] {
  const fit = fitDistance(aspect);
  const main = entrances.find((e) => e.primary) ?? entrances[0];
  const park = commonAreas.find((a) => a.kind === 'park')!;
  const club = commonAreas.find((a) => a.kind === 'club')!;
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const entAz = Math.atan2(main.outward[0], main.outward[1]);
  return [
    { state: { target: V(bounds.cx, 0, bounds.cz + 120), az: -0.5, polar: 1.0, dist: fit * 0.95 }, dur: 5, hold: 2, caption: 'The Celebrity Valley — Farm Layout' },
    { state: { target: V(main.position[0], 6, main.position[1] + 60), az: entAz + 0.35, polar: 1.28, dist: 300 }, dur: 8, hold: 3, caption: 'Entrance — where the layout meets the existing road' },
    { state: { target: V(main.position[0] - 60, 4, main.position[1] + 380), az: entAz - 0.2, polar: 1.15, dist: 420 }, dur: 6, hold: 0, caption: 'Proposed 60 ft wide road' },
    { state: { target: V(600, 4, 50), az: 1.5, polar: 1.2, dist: 520 }, dur: 9, hold: 0, caption: 'Main 60 ft road spine' },
    { state: { target: V(-900, 4, 50), az: 1.5, polar: 1.2, dist: 520 }, dur: 12, hold: 0, caption: 'Internal road network — 30 ft & 60 ft roads' },
    { state: { target: V(park.centroid[0], 0, park.centroid[1]), az: 0.3, polar: 1.0, dist: 380 }, dur: 9, hold: 3, caption: 'Open Park — 1 Acre' },
    { state: { target: V(club.centroid[0], 0, club.centroid[1]), az: 2.6, polar: 1.0, dist: 520 }, dur: 8, hold: 3, caption: 'Club House parcel — 2 Acre' },
    { state: { target: V(bounds.cx, 0, bounds.cz + 100), az: 2.8, polar: 0.95, dist: fit * 0.98 }, dur: 8, hold: 0, caption: 'Complete master plan' },
    { state: { target: V(bounds.cx, 0, bounds.cz + 140), az: -0.3 + Math.PI * 2, polar: 0.92, dist: fit * 1.03 }, dur: 10, hold: 3, caption: '2,454 plots · 109 Ac 38.5 Guntas' },
  ];
}
