import type { PlotEditable } from './types';

/**
 * ==========================================================================
 *  EDIT PLOT DATA HERE  (this is the ONLY file you need for day-to-day changes)
 * ==========================================================================
 * Key = the plot number exactly as printed on the source sheet ("125").
 * Any field you set replaces the value derived from the layout.
 *
 *   "125": { status: "available", price: 4500000, areaSqYards: 242, facing: "East" },
 *   "126": { status: "sold", customerName: "A. Kumar", bookingStatus: "Registered" },
 *   "127": { status: "reserved", notes: "Held till 30 Oct" },
 *
 * Nothing is invented: until you add values here, status / price / customer etc. stay null
 * and the UI says "Not available in source file".
 */
export const plotOverrides: Record<string, Partial<PlotEditable>> = {
  // "125": { status: 'available', price: 4500000 },
};
