import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { entrances } from '../../data/project';
import { project } from '../../data/project';
import { useStore } from '../../state/store';
import { textTexture } from '../../utils/textures';
import { useFlatten } from './useFlatten';

/**
 * Entrance gate at the point where the proposed 60' road meets an existing road.
 * The SOURCE SHEET DOES NOT DRAW a gate — pillars + sign are presentation elements placed at the inferred junction.
 */
export function Entrance() {
  const hidePins = useStore((s) => s.distance > 2800 && window.innerWidth < 900);
  const sign = useMemo(() => textTexture(project.name, { color: '#f3e4bd', bg: '#173a2f', w: 1024, h: 160, font: '600 74px "Cormorant Garamond", Georgia, serif', letterSpacing: '10px' }), []);
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8cbb0', roughness: 0.9 }), []);
  const cap = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2c4a3d', roughness: 0.7 }), []);
  return (
    <group>
      {entrances.map((e) => {
        const ang = Math.atan2(e.outward[0], e.outward[1]); // gate faces outward (towards the existing road)
        const half = e.roadWidthFt / 2 + 3.2;
        return (
          <group key={e.id} position={[e.position[0], 0, e.position[1]]} rotation-y={ang}>
            <Flat>
              {[-1, 1].map((s) => (
                <group key={s} position={[s * half, 0, 0]}>
                  <mesh position-y={7} castShadow material={stone}><boxGeometry args={[4, 14, 4]} /></mesh>
                  <mesh position-y={14.6} castShadow material={cap}><boxGeometry args={[5, 1.2, 5]} /></mesh>
                  <mesh position-y={15.8} castShadow material={cap}><coneGeometry args={[2.2, 2.2, 4]} /></mesh>
                  {/* low boundary wall running outwards along the boundary line */}
                  <mesh position={[s * 22, 2, 0]} castShadow material={stone}><boxGeometry args={[40, 4, 1.6]} /></mesh>
                </group>
              ))}
              <mesh position={[0, 17.5, 0]} castShadow>
                <boxGeometry args={[half * 2 + 4, 4.2, 1.4]} />
                <meshStandardMaterial color="#173a2f" roughness={0.6} />
              </mesh>
              {[1, -1].map((f) => (
                <mesh key={f} position={[0, 17.5, f * 0.75]} rotation-y={f === 1 ? 0 : Math.PI}>
                  <planeGeometry args={[half * 2 + 3, 3.6]} />
                  <meshBasicMaterial map={sign} toneMapped={false} />
                </mesh>
              ))}
            </Flat>
          </group>
        );
      })}
      {entrances.map((e) => (
        <Html key={e.id + 'l'} position={[e.position[0] + e.outward[0] * 30, 34, e.position[1] + e.outward[1] * 30]} center zIndexRange={[20, 0]}>
          <button className="pin pin-btn" data-kind="entrance" style={{ display: hidePins ? 'none' : undefined }} onClick={() => useStore.getState().command({ kind: 'preset', name: 'entrance' })}>
            <b>{e.name}</b>
            <span>inferred junction</span>
          </button>
        </Html>
      ))}
    </group>
  );
}

function Flat({ children }: { children: React.ReactNode }) {
  const ref = useFlatten();
  return <group ref={ref}>{children}</group>;
}
