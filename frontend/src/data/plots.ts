import geometryJson from './generated/plotGeometry.json';
import sourceJson from './generated/plotSourceData.json';
import { plotOverrides } from './plotOverrides';
import type { Facing, Plot, Vec2 } from './types';

/**
 * PLOT DATA  =  plotSourceData.json (derived from the PDF)  +  plotOverrides.ts (your edits)
 * PLOT GEOMETRY lives separately in generated/plotGeometry.json  (id -> polygon in feet)
 * Rendering code only ever receives the merged `plots` array below.
 */
interface SourceRow {
  id: string;
  number: string;
  areaSqFt: number;
  areaSqYards: number;
  dimensionsFt: [number, number] | null;
  roadWidthFt: number | null;
  roadWidthsFt: number[];
  facing: Facing | null;
  isRectangular: boolean;
  centroid: Vec2;
  pdfDimensionLabels?: string[];
}

const geometry = geometryJson as unknown as Record<string, Vec2[]>;
const source = sourceJson as unknown as SourceRow[];

export const plots: Plot[] = source.map((s) => {
  const o = plotOverrides[s.number] ?? {};
  const has = <K extends keyof typeof o>(k: K) => o[k] !== undefined;
  return {
    id: s.id,
    number: s.number,
    polygon: geometry[s.id],
    centroid: s.centroid,
    areaSqFt: has('areaSqYards') && o.areaSqYards != null ? o.areaSqYards * 9 : s.areaSqFt,
    areaSqYards: has('areaSqYards') ? o.areaSqYards ?? null : s.areaSqYards,
    dimensionsFt: has('dimensionsFt') ? o.dimensionsFt ?? null : s.dimensionsFt,
    roadWidthFt: has('roadWidthFt') ? o.roadWidthFt ?? null : s.roadWidthFt,
    roadWidthsFt: s.roadWidthsFt,
    facing: has('facing') ? o.facing ?? null : s.facing,
    isRectangular: s.isRectangular,
    pdfDimensionLabels: s.pdfDimensionLabels ?? [],
    status: o.status ?? null,
    price: o.price ?? null,
    customerName: o.customerName ?? null,
    bookingStatus: o.bookingStatus ?? null,
    villaModel: o.villaModel ?? null,
    photos: o.photos ?? [],
    documents: o.documents ?? [],
    notes: o.notes ?? null,
    derived: {
      area: !has('areaSqYards'),
      dimensions: !has('dimensionsFt') && s.dimensionsFt != null,
      road: !has('roadWidthFt') && s.roadWidthFt != null,
      facing: !has('facing') && s.facing != null,
    },
  };
});

export const plotsById = new Map(plots.map((p) => [p.id, p]));
export const plotsByNumber = new Map(plots.map((p) => [p.number, p]));
