import roadsJson from './generated/roads.json';
import labelsJson from './generated/roadLabels.json';
import type { MeshData, Vec2 } from './types';

/** Road surfaces, triangulated from the CAD linework (feet). */
export const roadMeshes = roadsJson as unknown as {
  network: MeshData; // every road inside the layout (60' + 30')
  roads60: MeshData; // the parts of the network that are 60' wide
  existing: MeshData; // existing roads outside the layout boundary
};

export const ROAD_WIDTHS_FT = { main: 60, internal: 30 } as const;

/** Road captions exactly where the source sheet prints them. dir = text direction on the sheet. */
export const roadLabels = labelsJson as unknown as {
  kind: '60' | '30' | 'existing';
  position: Vec2;
  dir: [number, number];
}[];
