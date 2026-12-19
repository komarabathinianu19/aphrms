/**
 * Club House — ILLUSTRATIVE CONCEPT (the source sheet only shows the 2-acre parcel, no building).
 * A cut-away "doll-house" model: dining hall with dance floor & bar, games room, washrooms, swimming pool courtyard with
 * loungers & umbrellas, back terrace and a front car park. Sized to sit inside the CAD club parcel
 * (the right-angled corner next to the 60' road).  Units = feet.
 *
 * Local frame: xl = metres-from-west-wall, yl = from the SOUTH (road side) front wall, zl = up.
 */
export const CLUB = {
  X0: 210, // world x of the building's west wall
  Z0: -122, // world z of the building's south (front) wall;  +yl goes NORTH  = world -z
  W: 176,
  D: 128,
  centre: [298, -186] as [number, number],
};

export interface Box { x: number; y: number; z: number; w: number; d: number; h: number; c: string }
export interface Cone { x: number; y: number; z: number; r: number; h: number; c: string }

export const BASE = 0.9; // just above the club-parcel hatch
const C = {
  wall: '#ebe9e2', wallDk: '#cfcdc5', slab: '#b8b4a8', wood: '#d9b98c', dance: '#a87b4d', tile: '#d8cdb4', stone: '#a4a8ac', stoneLt: '#b9bcc0',
  coping: '#8b5e3a', deck: '#8d6b4b', green: '#3c8f4a', felt: '#2f7d3f', rail: '#6b4428', bar: '#5b3b24', shelf: '#b5651d', white: '#f6f6f2', black: '#202124',
  asphalt: '#575a5f', line: '#eceae0', wc: '#c3ccd2', office: '#cbb894', lawn: '#9ccb6b', pave: '#c9c2ae',
};
const CARS = ['#17181a', '#1d1f23', '#c9ccd1', '#f2f2f2', '#7a1f1f', '#23395b', '#17181a', '#8f9399', '#17181a', '#f2f2f2', '#2c4a2f', '#c9ccd1'];

export function buildClub() {
  const boxes: Box[] = [];
  const cones: Cone[] = [];
  const b = (x: number, y: number, w: number, d: number, z: number, h: number, c: string) => boxes.push({ x, y, z, w, d, h, c });

  const T = 1.1, WH = 9.5; // wall thickness / height
  const { W, D } = CLUB;

  // ground pads: car park, building slab, back terrace, front apron
  b(-4, -34, W + 8, 33, 0, 0.5, C.asphalt); // car park (south of the front wall)
  for (let i = 0; i <= 12; i++) b(i * 14.5 - 2, -33, 0.35, 17, 0.5, 0.05, C.line); // bay lines
  b(-4, -1, W + 8, 1, 0, 0.55, C.pave);
  b(0, 0, W, D, 0, 1.2, C.slab); // slab
  b(0, D, W, 36, 0, 0.9, C.deck); // back terrace deck
  b(W, 10, 14, D - 10, 0, 0.9, C.deck); // east deck strip (sun-bathing)

  // floors
  const fl = 1.2;
  b(0, 40, 88, D - 40, fl, 0.2, C.wood); // dining hall
  b(24, 62, 40, 40, fl + 0.2, 0.15, C.dance); // dance floor
  b(0, 0, 88, 38, fl, 0.2, C.office); // games / office
  b(88, 0, 22, D, fl, 0.2, C.tile); // corridor
  b(110, 66, 24, D - 66, fl, 0.2, C.wc); // washrooms
  b(110, 0, 24, 66, fl, 0.2, C.tile);
  b(134, 0, W - 134, D, fl, 0.2, C.stone); // pool courtyard

  // walls
  const wallsY = fl + 0.2;
  const wall = (x: number, y: number, w: number, d: number, h = WH, c = C.wall) => b(x, y, w, d, wallsY, h, c);
  wall(0, 0, 80, T); wall(100, 0, W - 100, T, 6, C.wallDk); // front (entrance gap x 80–100)
  wall(0, 0, T, D); wall(W - T, 0, T, D, 6, C.wallDk); // west / east
  wall(0, D - T, W, T); // north
  wall(0, 38, 40, T); wall(52, 38, 36, T); // hall | games
  wall(88, 0, T, 38); // games | corridor
  wall(110, 0, T, 28); wall(110, 40, T, 26); // corridor | washroom (gaps)
  wall(110, 66, 24, T); // wc front
  wall(110, 98, 24, T);
  wall(133, 66, T, D - 66);
  // washroom partitions (black cubicle doors)
  for (const y0 of [70, 102]) for (let i = 0; i < 4; i++) b(114 + i * 5, y0, 0.4, 14, wallsY, 6, C.black);
  // pool-courtyard low privacy wall in front of washrooms
  wall(134, 0, 12, T, 5, C.wallDk);

  // bar (north wall of the hall)
  b(92, D - 12, 30, 3, wallsY, 3.6, C.bar);
  b(92, D - 4, 30, 2.4, wallsY, 7.5, C.shelf);
  for (let i = 0; i < 6; i++) b(95 + i * 4.6, D - 9, 1.6, 1.6, wallsY + 3.6, 1.8, C.white); // bar stools
  // office / games furniture
  b(4, 4, 14, 2.6, wallsY, 2.6, C.rail); // desk
  b(4, 30, 22, 2, wallsY, 6, C.shelf); // shelving
  for (const x of [34, 62]) { // billiard tables
    b(x, 10, 11, 20, wallsY, 2.9, C.rail);
    b(x + 1, 11, 9, 18, wallsY + 2.9, 0.1, C.felt);
  }
  b(74, 5, 10, 5, wallsY, 2.4, C.white); // sofa
  // corridor planters
  b(92, 6, 3, 3, wallsY, 1.4, C.green); b(104, 6, 3, 3, wallsY, 1.4, C.green);

  // dining tables + chairs
  const table = (cx: number, cy: number, z: number, big = false) => {
    const s = big ? 6 : 4.6;
    b(cx - s / 2, cy - s / 2, s, s, z + 2.4, 0.3, C.white);
    b(cx - 0.4, cy - 0.4, 0.8, 0.8, z, 2.4, C.white);
    for (const [dx, dy] of [[-s / 2 - 1.5, 0], [s / 2 + 1.5, 0], [0, -s / 2 - 1.5], [0, s / 2 + 1.5]]) {
      b(cx + dx - 0.9, cy + dy - 0.9, 1.8, 1.8, z + 1.4, 0.3, C.white);
      b(cx + dx - 0.9 + (dx === 0 ? 0 : Math.sign(dx) * 0.7), cy + dy - 0.9 + (dy === 0 ? 0 : Math.sign(dy) * 0.7), dx === 0 ? 1.8 : 0.3, dy === 0 ? 0.3 : 1.8, z + 1.7, 1.7, C.white);
    }
  };
  const tz = wallsY;
  for (const y of [48, 56, 104, 112, 120]) for (const x of [8, 18, 28, 38, 48, 58, 68, 78]) if (y > 100 || x < 14 || x > 70) table(x, y, tz);
  for (const y of [64, 74, 84, 94]) { table(8, y, tz); table(78, y, tz); table(70, y, tz); }
  // back-terrace tables (three rows, like an open-air restaurant)
  for (const x of [14, 30, 46, 62, 78, 94, 110, 126, 142, 158]) for (const y of [D + 10, D + 24]) table(x, y, 0.9);
  // pool + coping
  const px = 138, py = 22, pw = 26, pd = 82;
  const cz = fl + 0.2;
  b(px - 3, py - 3, pw + 6, 3, cz, 0.7, C.coping); b(px - 3, py + pd, pw + 6, 3, cz, 0.7, C.coping);
  b(px - 3, py, 3, pd, cz, 0.7, C.coping); b(px + pw, py, 3, pd, cz, 0.7, C.coping);
  const pool = { x: px, y: py, w: pw, d: pd };
  // loungers along east strip
  for (let i = 0; i < 7; i++) {
    const y = 14 + i * 12.5;
    b(W - 7.5, y, 6, 2.6, wallsY, 1.1, C.white);
    b(W - 7.5, y + 1.8, 6, 0.4, wallsY + 1.1, 1.4, C.white);
    cones.push({ x: W - 4.2, y: y + 6.2, z: wallsY + 9.2, r: 4.2, h: 1.4, c: i % 2 ? '#2f8f6a' : '#3b9b5a' });
    b(W - 4.7, y + 5.9, 0.4, 0.4, wallsY, 9.4, C.white);
  }
  // cars
  CARS.forEach((c, i) => {
    const x = 3 + i * 14.5;
    b(x + 0.4, -31, 6.6, 15, 0.55, 2.0, c);
    b(x + 1.0, -27, 5.4, 7, 2.55, 2.0, '#2a3138'); // cabin
    b(x + 1.3, -26.6, 4.8, 6.2, 4.55, 0.15, c); // roof
  });
  return { boxes, cones, pool };
}

