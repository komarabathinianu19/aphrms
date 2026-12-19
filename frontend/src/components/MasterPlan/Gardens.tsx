import { useMemo } from 'react';
import * as THREE from 'three';
import { clubGarden, parkLayout } from '../../utils/landscape';
import { ribbonGeometry } from '../../utils/geometry';
import { useFlatten } from './useFlatten';
import type { Vec2 } from '../../data/types';

const off = { polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 } as const;
const noRay = () => null;

function Paths({ lines, closed, width, y, color }: { lines: Vec2[][]; closed: boolean[]; width: number; y: number; color: string }) {
  const geos = useMemo(() => lines.map((l, i) => ribbonGeometry(l, width, y, closed[i])), [lines, closed, width, y]);
  return (
    <>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} receiveShadow raycast={noRay}>
          <meshStandardMaterial color={color} roughness={1} side={THREE.DoubleSide} {...off} />
        </mesh>
      ))}
    </>
  );
}

function Disc({ c, r, y, color }: { c: Vec2; r: number; y: number; color: string }) {
  return (
    <mesh position={[c[0], y, c[1]]} rotation-x={-Math.PI / 2} receiveShadow raycast={noRay}>
      <circleGeometry args={[r, 40]} />
      <meshStandardMaterial color={color} roughness={1} {...off} polygonOffsetFactor={-10} polygonOffsetUnits={-10} />
    </mesh>
  );
}

const M = ({ color, rough = 0.8 }: { color: string; rough?: number }) => <meshStandardMaterial color={color} roughness={rough} />;

/** Open park: ochre jogging loop + spurs, paved plaza with gazebo, children's play area. */
export function ParkGarden() {
  const L = useMemo(parkLayout, []);
  const flat = useFlatten(0.12);
  const lines = useMemo(() => [L.loop, ...L.spurs], [L]);
  const closed = useMemo(() => [true, false, false], []);
  const [px, pz] = L.plaza.c, [qx, qz] = L.play.c;
  return (
    <group>
      <Paths lines={lines} closed={closed} width={7} y={0.62} color="#dcbf8e" />
      <Disc c={L.plaza.c} r={L.plaza.r} y={0.66} color="#e8dcc0" />
      <Disc c={L.plaza.c} r={L.plaza.r * 0.62} y={0.7} color="#cdbf9a" />
      <Disc c={L.play.c} r={L.play.r + 3} y={0.66} color="#e7c98f" />
      <group ref={flat}>
        {/* gazebo */}
        <group position={[px, 0.7, pz]}>
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return <mesh key={i} position={[Math.cos(a) * 8, 5, Math.sin(a) * 8]} castShadow raycast={noRay}><cylinderGeometry args={[0.55, 0.55, 10, 8]} /><M color="#f1ead7" /></mesh>;
          })}
          <mesh position-y={10.3} castShadow raycast={noRay}><cylinderGeometry args={[9.5, 9.5, 0.7, 6]} /><M color="#b8452f" /></mesh>
          <mesh position-y={13.4} castShadow raycast={noRay}><coneGeometry args={[10.5, 5.6, 6]} /><M color="#c8553a" /></mesh>
          <mesh position-y={16.6} raycast={noRay}><sphereGeometry args={[0.9, 8, 6]} /><M color="#e9c46a" /></mesh>
        </group>
        {/* play area */}
        <group position={[qx, 0.7, qz]}>
          <group position={[-6, 0, 0]}>
            <mesh position-y={3.5} castShadow raycast={noRay}><boxGeometry args={[4, 7, 4]} /><M color="#e8b030" /></mesh>
            <mesh position={[0, 4.2, 2.4]} rotation-x={-0.9} castShadow raycast={noRay}><boxGeometry args={[3, 0.5, 10]} /><M color="#d94a4a" /></mesh>
          </group>
          <group position={[6, 0, -5]}>
            <mesh position-y={7.6} castShadow raycast={noRay}><boxGeometry args={[14, 0.7, 0.7]} /><M color="#3b82c4" /></mesh>
            {[-6.5, 6.5].map((x) => [-1.4, 1.4].map((zz) => <mesh key={`${x}${zz}`} position={[x, 3.8, zz]} rotation-z={0} castShadow raycast={noRay}><boxGeometry args={[0.5, 7.6, 0.5]} /><M color="#3b82c4" /></mesh>))}
            {[-2.5, 2.5].map((x) => <mesh key={x} position={[x, 2.2, 0]} castShadow raycast={noRay}><boxGeometry args={[1.8, 0.4, 1.4]} /><M color="#e8b030" /></mesh>)}
          </group>
          <group position={[4, 0, 6]}>
            <mesh position-y={0.6} castShadow raycast={noRay}><cylinderGeometry args={[4.2, 4.2, 0.6, 16]} /><M color="#2f9e6b" /></mesh>
            <mesh position-y={2} raycast={noRay}><cylinderGeometry args={[0.4, 0.4, 3, 8]} /><M color="#d94a4a" /></mesh>
          </group>
          <mesh position={[-8, 1.4, 8]} rotation-z={0.14} castShadow raycast={noRay}><boxGeometry args={[12, 0.5, 1.4]} /><M color="#d96a2b" /></mesh>
        </group>
      </group>
    </group>
  );
}

/** Club-house garden: fountain plaza (as on the master plan), garden paths. Sits in the free part of the 2-acre parcel. */
export function ClubGardenDecor() {
  const G = useMemo(clubGarden, []);
  const flat = useFlatten(0.15);
  const [fx, fz] = G.fountain.c;
  return (
    <group>
      <Paths lines={G.paths} closed={[false, false]} width={7} y={0.62} color="#dccfae" />
      <Disc c={G.fountain.c} r={G.fountain.plazaR} y={0.66} color="#e9dfc6" />
      <Disc c={G.fountain.c} r={G.fountain.plazaR * 0.74} y={0.7} color="#d2c6a6" />
      <group ref={flat} position={[fx, 0.7, fz]}>
        <mesh position-y={1.2} castShadow raycast={noRay}><cylinderGeometry args={[G.fountain.r, G.fountain.r + 0.6, 2.4, 36]} /><M color="#c3bdb0" /></mesh>
        <mesh position-y={2.35} raycast={noRay}><cylinderGeometry args={[G.fountain.r - 1.3, G.fountain.r - 1.3, 0.12, 36]} /><meshStandardMaterial color="#35a8e0" roughness={0.15} metalness={0.1} /></mesh>
        <mesh position-y={3.2} castShadow raycast={noRay}><cylinderGeometry args={[4.6, 5.2, 1.8, 20]} /><M color="#c3bdb0" /></mesh>
        <mesh position-y={5.6} castShadow raycast={noRay}><cylinderGeometry args={[1.1, 1.4, 5, 12]} /><M color="#c3bdb0" /></mesh>
        <mesh position-y={8.6} castShadow raycast={noRay}><cylinderGeometry args={[3, 1.2, 1, 20]} /><M color="#c3bdb0" /></mesh>
        <mesh position-y={11} raycast={noRay}><coneGeometry args={[1.6, 5, 10, 1, true]} /><meshStandardMaterial color="#bfe9fb" transparent opacity={0.6} roughness={0.1} side={THREE.DoubleSide} /></mesh>
      </group>
    </group>
  );
}
