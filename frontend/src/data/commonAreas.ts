import json from './generated/commonAreas.json';
import type { CommonArea, Vec2 } from './types';

type Raw = { ring: Vec2[]; centroid: Vec2; areaSqFt: number; label?: string; statedArea?: string };
const raw = json as unknown as { park: Raw; club: Raw; unlabelled: Raw[] };

export const commonAreas: CommonArea[] = [
  { id: 'park', kind: 'park', label: 'Open Park', statedArea: raw.park.statedArea ?? null, ring: raw.park.ring, centroid: raw.park.centroid, areaSqFt: raw.park.areaSqFt },
  { id: 'club', kind: 'club', label: 'Club House', statedArea: raw.club.statedArea ?? null, ring: raw.club.ring, centroid: raw.club.centroid, areaSqFt: raw.club.areaSqFt },
  // Unlabelled leftover parcels inside the boundary -> "Common Area" (nothing is assumed about their use)
  ...raw.unlabelled.map((u, i): CommonArea => ({ id: `common-${i + 1}`, kind: 'common', label: 'Common Area', statedArea: null, ring: u.ring, centroid: u.centroid, areaSqFt: u.areaSqFt })),
];
