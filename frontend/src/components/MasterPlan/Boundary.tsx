import { useMemo } from 'react';
import * as THREE from 'three';
import { boundaryRing } from '../../data/project';
import { ribbonGeometry } from '../../utils/geometry';
import type { Vec2 } from '../../data/types';

/** Dashed ribbon (dash/gap in feet) that restarts cleanly on every polyline edge. */
function dashedRibbon(ring: Vec2[], width: number, y: number, dash: number, gap: number) {
  const pos: number[] = [], idx: number[] = [];
  let phase = 0; // distance into the current dash/gap cycle, continuous around the ring
  const cycle = dash + gap;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 1e-6) continue;
    const ux = dx / l, uz = dz / l, nx = (-uz * width) / 2, nz = (ux * width) / 2;
    let t = 0;
    while (t < l) {
      const ph = phase % cycle;
      const inDash = ph < dash;
      const run = Math.min(l - t, inDash ? dash - ph : cycle - ph);
      if (inDash) {
        const x0 = a[0] + ux * t, z0 = a[1] + uz * t, x1 = a[0] + ux * (t + run), z1 = a[1] + uz * (t + run);
        const k = pos.length / 3;
        pos.push(x0 + nx, y, z0 + nz, x0 - nx, y, z0 - nz, x1 - nx, y, z1 - nz, x1 + nx, y, z1 + nz);
        idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
      }
      t += run; phase += run;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Layout boundary = red / white dashed line (as on the master-plan sheet). */
export function Boundary() {
  const white = useMemo(() => ribbonGeometry(boundaryRing, 5.6, 1.2), []);
  const red = useMemo(() => dashedRibbon(boundaryRing, 5.6, 1.3, 15, 9), []);
  return (
    <group>
      <mesh geometry={white} raycast={() => null}>
        <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={red} raycast={() => null} renderOrder={2}>
        <meshBasicMaterial color="#d62828" side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
    </group>
  );
}
