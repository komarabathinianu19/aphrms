import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { commonAreas } from '../../data/commonAreas';
import { useStore } from '../../state/store';
import type { SceneData } from '../../utils/sceneData';
import { flatPolygonGeometry } from '../../utils/geometry';
import { hatchTexture, lawnTexture } from '../../utils/textures';
import { TreeLayer } from './TreeLayer';
import { ParkGarden, ClubGardenDecor } from './Gardens';
import { useFlatten } from './useFlatten';

/** Park / club-house parcel / unlabelled common areas — positions and outlines straight from the CAD. */
export function LandscapeLayer({ data }: { data: SceneData }) {
  const landscape = useStore((s) => s.layers.landscape);
  const lawn = useMemo(() => lawnTexture(), []);
  const hatch = useMemo(() => hatchTexture('#c9cf9a', '#e58a2b'), []);
  const areas = useMemo(() => commonAreas.map((a) => ({ a, geo: flatPolygonGeometry(a.ring, 0.42, a.kind === 'club' ? 26 : 40) })), []);
  const treesRef = useFlatten(0.3); // trees stay visible (squashed canopies) in the 2D plan view
  const hidePins = useStore((s) => s.distance > 2800 && window.innerWidth < 900);
  const close = useStore((s) => s.distance < 650); // the labels would cover the club-house model

  return (
    <group>
      {areas.map(({ a, geo }) => (
        <mesh key={a.id} geometry={geo} receiveShadow>
          <meshStandardMaterial map={a.kind === 'club' && !landscape ? hatch : lawn} color={a.kind === 'club' && !landscape ? '#ffffff' : a.kind === 'park' ? '#d6f0c0' : a.kind === 'club' ? '#cfeab4' : '#c5d9a8'} roughness={1} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
        </mesh>
      ))}
      {landscape && <ParkGarden />}
      {landscape && <ClubGardenDecor />}
      {landscape && <group ref={treesRef}><TreeLayer trees={data.trees} /></group>}
      {areas.filter(({ a }) => a.kind !== 'common').map(({ a }) => (
        <Html key={a.id} position={[a.centroid[0], 26, a.centroid[1]]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="pin" data-kind={a.kind} style={{ display: hidePins || (close && a.kind === 'club') ? 'none' : undefined }}>
            <b>{a.label}</b>
            <span>{a.statedArea?.split(' (')[0]}</span>
          </div>
        </Html>
      ))}
    </group>
  );
}
