import type { Plot } from './types';

/**
 * PRICING - taken from "Project details of Mominpet" (AAWIN Infra Projects).
 * Edit the numbers here if the rates change.
 */
export const pricing = {
  plotSizeSqYds: 242,          // net
  ratePerSqYd: 4999,           // Rs per sq. yard net
  basePlotPrice: 1199999,       // Total Plot Price stated in the sheet
  bookingAmount: 100000,
  northeastExtraPerSqYd: 200,  // Northeast corner
  road60ExtraPerSqYd: 150,     // 60 ft road (on top of basic price, facing & corner charge)
  notes: [
    'Northeast corner: extra ₹200 per sq. yard',
    '60 ft road: extra ₹150 per sq. yard, in addition to the basic price, facing & corner charge',
  ],
};

export interface PriceLine { label: string; amount: number; note: string }
export interface PlotPrice {
  base: number;
  extras: PriceLine[];
  total: number;
  booking: number;
}

/** Price for one plot: base price + the extra charges that apply to its facing / road. */
export function plotPrice(p: Plot): PlotPrice {
  const size = pricing.plotSizeSqYds;
  const base = p.price ?? pricing.basePlotPrice; // a manual price in plotOverrides.ts wins
  const extras: PriceLine[] = [];
  const f = p.facing ?? '';
  if (f === 'Northeast') {
    extras.push({ label: 'Northeast corner', amount: pricing.northeastExtraPerSqYd * size, note: 'Northeast corner: extra ₹200 per sq. yard' });
  }
  if (p.roadWidthsFt.includes(60) || p.roadWidthFt === 60) {
    extras.push({ label: '60 ft road', amount: pricing.road60ExtraPerSqYd * size, note: '60 ft road: extra ₹150 per sq. yard, in addition to the basic price, facing & corner charge' });
  }
  const total = base + extras.reduce((a, e) => a + e.amount, 0);
  return { base, extras, total, booking: pricing.bookingAmount };
}
