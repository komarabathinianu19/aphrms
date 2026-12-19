import boundaryJson from './generated/boundary.json';
import entrancesJson from './generated/entrances.json';
import metaJson from './generated/meta.json';
import type { Vec2 } from './types';

export const NA = 'Not available in source file';

export const boundaryRing = (boundaryJson as { ring: Vec2[] }).ring;
export const meta = metaJson as {
  ftPerPt: number;
  boundaryAreaSqFt: number;
  roadAreaSqFt: number;
  plottedAreaSqFt: number;
  plotCount: number;
  sheetBBoxFt: [number, number, number, number]; // minX, minZ, maxX, maxZ
  sheetOriginPt: [number, number];
};

/**
 * Text taken verbatim from the title block of the original sheet
 * ("TOTAL LAY-OUT AREA = Acre 109-38.50 Guntas" ... ). 1 Acre = 40 Guntas.
 */
export const project = {
  name: 'THE CELEBRITY VALLEY',
  type: 'Farm Layout',
  location: 'Ramnathgudpalle, mominpet',
  surveyNumbers: NA,
  promoter: NA,
  totalLayoutArea: 'Acre 109-38.50 Guntas',
  roadArea: 'Acre 38-15.00 Guntas',
  parkArea: 'Acre 01-00.00 Guntas',
  clubArea: 'Acre 02-00.00 Guntas',
  totalPlottedArea: 'Acre 68-23.50 Guntas',
  plotCount: meta.plotCount, // 2,454 plot numbers printed on the sheet
  north: 'Top of sheet (north arrow on source drawing)',
  scaleNote: "No printed scale on the sheet. Feet scale derived from the printed 30' plot frontage (13.2 pt on the A1 sheet).",
  /** stated totals converted to acres (1 Acre = 40 Guntas) for the geometry cross-check */
  statedAcres: { layout: 109 + 38.5 / 40, road: 38 + 15 / 40, plotted: 68 + 23.5 / 40 },
};

export const disclaimer =
  'Visualisation generated from the supplied master-plan data. Survey/CAD verification is required for legal and construction dimensions.';

/**
 * Where an existing road meets the layout boundary. The source sheet does NOT label an entrance;
 * these are inferred from the linework (proposed 60' road continues into an existing road).
 */
export interface EntrancePoint {
  id: string;
  name: string;
  position: Vec2;
  /** unit vector pointing from the layout OUT towards the existing road */
  outward: Vec2;
  roadWidthFt: number;
  primary: boolean;
  inferred: true;
}
const rawEntrances = entrancesJson as unknown as { position: Vec2; towardExisting: Vec2 }[];
const norm = (v: Vec2): Vec2 => {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
};
// The north-east junction is where every existing road converges and leaves the sheet -> primary.
const sorted = [...rawEntrances].sort((a, b) => b.position[0] - a.position[0]);
export const entrances: EntrancePoint[] = sorted.map((e, i) => ({
  id: i === 0 ? 'entrance-main' : 'entrance-west',
  name: i === 0 ? 'Main Entrance' : 'West Access',
  position: e.position,
  outward: norm(e.towardExisting),
  roadWidthFt: 60, // measured from the source: both connecting road strips are 27 pt (= 60 ft) wide
  primary: i === 0,
  inferred: true,
}));

export const bounds = {
  minX: meta.sheetBBoxFt[0],
  minZ: meta.sheetBBoxFt[1],
  maxX: meta.sheetBBoxFt[2],
  maxZ: meta.sheetBBoxFt[3],
  cx: (meta.sheetBBoxFt[0] + meta.sheetBBoxFt[2]) / 2,
  cz: (meta.sheetBBoxFt[1] + meta.sheetBBoxFt[3]) / 2,
  w: meta.sheetBBoxFt[2] - meta.sheetBBoxFt[0],
  d: meta.sheetBBoxFt[3] - meta.sheetBBoxFt[1],
};

/**
 * Booking form settings ("Book Now" on available plots). When the customer submits the form:
 *   1. webhookUrl  -> the details are POSTed there as JSON (Google Apps Script, Formspree, Zapier, your API...)
 *   2. else whatsapp -> WhatsApp opens with the details pre-filled  (digits only, with country code: '919876543210')
 *   3. else email  -> the mail app opens with the details pre-filled
 * Set at least one of them.
 */
export const booking = {
  webhookUrl: '',
  whatsapp: '918977384773', // Ph: 89773 84773 (from the project sheet)
  email: 'info@aawininfraprojects.com',
};
