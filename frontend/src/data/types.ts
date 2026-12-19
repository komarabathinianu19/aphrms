/** [x, z] in FEET. +x = East, +z = South (North is -z, matching the north arrow on the source sheet). */
export type Vec2 = [number, number];

export type PlotStatus = 'available' | 'reserved' | 'sold';
export type Facing =
  | 'North' | 'South' | 'East' | 'West'
  | 'Northeast' | 'Northwest' | 'Southeast' | 'Southwest'
  | 'North-South' | 'East-West'; // corner plots facing two roads at once

/** Everything that can be edited by hand later (see plotOverrides.ts). null = not known. */
export interface PlotEditable {
  areaSqYards: number | null;
  dimensionsFt: [number, number] | null;
  roadWidthFt: number | null;
  facing: Facing | null;
  status: PlotStatus | null;
  price: number | null;
  customerName: string | null;
  bookingStatus: string | null;
  villaModel: string | null;
  photos: string[];
  documents: string[];
  notes: string | null;
}

export interface Plot extends PlotEditable {
  id: string; // "plot-125"  (internal unique ID)
  number: string; // "125"     (printed plot number from the source sheet)
  polygon: Vec2[]; // exact boundary reconstructed from the CAD linework (feet)
  centroid: Vec2;
  areaSqFt: number | null;
  /** where the values above came from */
  derived: {
    area: boolean; // computed from CAD geometry (source sheet prints dimensions, not areas)
    dimensions: boolean;
    road: boolean;
    facing: boolean;
  };
  roadWidthsFt: number[];
  isRectangular: boolean;
  /** Literal dimension annotations physically located within this plot in the supplied PDF. */
  pdfDimensionLabels: string[];
}

export interface CommonArea {
  id: string;
  label: string;
  statedArea: string | null; // exactly as printed on the source
  ring: Vec2[];
  centroid: Vec2;
  areaSqFt: number;
  kind: 'park' | 'club' | 'common';
}

export interface MeshData {
  positions: number[]; // x,z pairs (feet)
  indices: number[];
}
