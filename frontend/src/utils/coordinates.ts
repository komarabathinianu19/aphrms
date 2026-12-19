import { meta } from '../data/project';

/** Scene units are FEET.  x = East, z = South, y = up. North is -z (top of the source sheet). */
export const FT_PER_PT = meta.ftPerPt;
export const PLOT_H = 2.6; // plots stand this far above the ground (ft)
export const ROAD_Y = 0.25;
export const PAD_Y = 0;
export const GROUND_Y = -0.7;

/** Placement of the original sheet (A1, 2384 x 1684 pt) in world space — used for the 2D reference overlay. */
export const SHEET = {
  widthFt: 2384 * FT_PER_PT,
  heightFt: 1684 * FT_PER_PT,
  centerX: (2384 / 2 - meta.sheetOriginPt[0]) * FT_PER_PT,
  centerZ: (1684 / 2 - meta.sheetOriginPt[1]) * FT_PER_PT,
};

export const SQFT_PER_ACRE = 43560;
export const SQFT_PER_GUNTA = 1089; // 1 Acre = 40 Guntas

export const toRad = (d: number) => (d * Math.PI) / 180;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** shortest-path angle interpolation */
export function lerpAngle(a: number, b: number, t: number) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export function acresGuntas(sqft: number) {
  const totalGuntas = sqft / SQFT_PER_GUNTA;
  const ac = Math.floor(totalGuntas / 40);
  const g = totalGuntas - ac * 40;
  return `${ac}-${g.toFixed(2).padStart(5, '0')}`;
}
