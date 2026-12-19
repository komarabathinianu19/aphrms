import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useStore } from '../../state/store';
import { BASE, CLUB, buildClub } from '../../utils/clubModel';
import { useFlatten } from './useFlatten';

export function ClubHouse() {
  const show = useStore((s) => s.layers.clubhouse);
  const flat = useFlatten();
  const { boxes, cones, pool } = useMemo(buildClub, []);
  const boxRef = useRef<THREE.InstancedMesh>(null!);
  const coneRef = useRef<THREE.InstancedMesh>(null!);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    const im = boxRef.current;
    boxes.forEach((k, i) => {
      // local (x east, y NORTH, z up) -> world (x, y up, z south)
      p.set(CLUB.X0 + k.x + k.w / 2, BASE + k.z + k.h / 2, CLUB.Z0 - (k.y + k.d / 2));
      s.set(k.w, k.h, k.d);
      im.setMatrixAt(i, m.compose(p, q, s));
      im.setColorAt(i, col.set(k.c));
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere();
    const ic = coneRef.current;
    cones.forEach((k, i) => {
      p.set(CLUB.X0 + k.x, BASE + k.z, CLUB.Z0 - k.y);
      s.set(k.r, k.h, k.r);
      ic.setMatrixAt(i, m.compose(p, q, s));
      ic.setColorAt(i, col.set(k.c));
    });
    ic.instanceMatrix.needsUpdate = true; if (ic.instanceColor) ic.instanceColor.needsUpdate = true; ic.computeBoundingSphere();
  }, [boxes, cones]);

  const coneGeo = useMemo(() => { const g = new THREE.ConeGeometry(1, 1, 12); return g; }, []);
  const wx = CLUB.X0 + pool.x + pool.w / 2, wz = CLUB.Z0 - (pool.y + pool.d / 2);

  return (
    <group ref={flat} visible={show}>
      <instancedMesh ref={boxRef} args={[undefined, undefined, boxes.length]} castShadow receiveShadow raycast={() => null}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={coneRef} args={[coneGeo, undefined, cones.length]} castShadow raycast={() => null}>
        <meshStandardMaterial color="#ffffff" roughness={0.8} />
      </instancedMesh>
      {/* pool: pale basin + water just below the coping rim */}
      <mesh position={[wx, BASE + 1.4 + 0.25, wz]} raycast={() => null}>
        <boxGeometry args={[pool.w, 0.5, pool.d]} />
        <meshStandardMaterial color="#bfe6f5" roughness={0.6} />
      </mesh>
      <mesh position={[wx, BASE + 1.4 + 0.55, wz]} raycast={() => null}>
        <boxGeometry args={[pool.w, 0.1, pool.d]} />
        <meshStandardMaterial color="#2fa0dc" roughness={0.1} metalness={0.2} transparent opacity={0.93} />
      </mesh>
    </group>
  );
}
