import { entrances } from './project';
import type { Vec2 } from './types';

/**
 * Approach ("connectivity") road to the Main Entrance, traced from the route map supplied with the project
 * (blue line, red pin = Main Entrance). The map had no scale bar, so the trace is converted to layout feet with an
 * ASSUMED 4 m per map-pixel - the SHAPE is from the map, the LENGTH is approximate. Change M_PER_PX to rescale.
 */
const M_PER_PX = 4;
const FT_PER_PX = M_PER_PX * 3.28084;

const ENTRANCE_PX: Vec2 = [772, 714]; // red pin on the map
/** pixel trace, entrance -> junction on the Shankarpalli-Mominpet Rd */
const APPROACH_PX: Vec2[] = [
  [772, 714], [777, 690], [784, 655], [790, 625], [788, 605], [798, 592], [793, 572], [790, 545], [800, 522], [820, 508],
  [845, 490], [864, 470], [868, 442], [880, 430], [888, 400], [892, 346], [905, 334], [908, 305], [915, 280], [926, 250], [947, 222],
];
/** a short stretch of the main road on both sides of the junction (west end -> junction -> east end) */
const HIGHWAY_PX: Vec2[] = [[850, 140], [900, 180], [947, 222], [1000, 252], [1060, 285], [1150, 325]];

const main = entrances.find((e) => e.primary) ?? entrances[0];
const toFt = ([x, y]: Vec2): Vec2 => [main.position[0] + (x - ENTRANCE_PX[0]) * FT_PER_PX, main.position[1] + (y - ENTRANCE_PX[1]) * FT_PER_PX];

/**
 * The sheet's own EXISTING ROAD already leaves the Main Entrance northwards as a 60' strip (x 1954.6..2014.6) and stops at the
 * edge of the drawing (z = -2152.4, the break mark). The connectivity road must be THAT road continued - same centre line,
 * same width, same surface - so the traced route is attached at that end instead of being started again at the gate.
 */
export const EXISTING_ROAD_END: Vec2 = [1984.6, -2152.4];
const LEAD_FT = 150; // straight run north before the traced bends begin (keeps the join smooth)

const full = APPROACH_PX.map(toFt);
const cum = full.map((_, i) => full.slice(1, i + 1).reduce((t, p, k) => t + Math.hypot(p[0] - full[k][0], p[1] - full[k][1]), 0));
const cutLen = main.position[1] - EXISTING_ROAD_END[1] + LEAD_FT; // route length already covered by the existing road + lead
const at = cum.findIndex((c) => c >= cutLen);
const shift: Vec2 = [EXISTING_ROAD_END[0] - (full[at][0]), (EXISTING_ROAD_END[1] - LEAD_FT) - full[at][1]];
const move = (p: Vec2): Vec2 => [p[0] + shift[0], p[1] + shift[1]];

export const connectivity = {
  /** starts exactly where the sheet's existing road ends */
  approach: [EXISTING_ROAD_END, [EXISTING_ROAD_END[0], EXISTING_ROAD_END[1] - LEAD_FT] as Vec2, ...full.slice(at + 1).map(move)],
  highway: HIGHWAY_PX.map(toFt).map(move),
  junction: move(full[full.length - 1]),
  entrance: main.position,
  /** same 60' as the existing road it continues */
  widthFt: 60,
  roadName: 'Shankarpalli – Mominpet Rd',
  /** approx. length from the Main Entrance, ft (existing stretch + continuation) */
  approachLengthFt: cum[cum.length - 1],
};
