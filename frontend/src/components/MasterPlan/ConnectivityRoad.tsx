import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { connectivity as C } from '../../data/connectivity';
import { useStore } from '../../state/store';
import { GROUND_Y } from '../../utils/coordinates';
import { asphaltTexture, textTexture } from '../../utils/textures';

/** smooth the traced polyline and extrude it into a flat road ribbon (same asphalt as the layout roads) */
function ribbon(points: [number, number][], width: number, y: number) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const n = Math.max(40, Math.round(curve.getLength() / 25));
  const pts = curve.getSpacedPoints(n);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)];
    const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1;
    const nx = -tz / l, nz = tx / l;
    pos.push(p.x + (nx * width) / 2, y, p.z + (nz * width) / 2, p.x - (nx * width) / 2, y, p.z - (nz * width) / 2);
    uv.push((p.x + (nx * width) / 2) / 50, (p.z + (nz * width) / 2) / 50, (p.x - (nx * width) / 2) / 50, (p.z - (nz * width) / 2) / 50); // same world-space texture mapping as the layout's existing roads
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // winding: first triangle's geometric normal must point up (+y), else flip every triangle
  const P = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const up = new THREE.Vector3().subVectors(P(idx[1]), P(idx[0])).cross(new THREE.Vector3().subVectors(P(idx[2]), P(idx[0]))).y > 0;
  g.setIndex(up ? idx : idx.map((v, i) => (i % 3 === 1 ? idx[i + 1] : i % 3 === 2 ? idx[i - 1] : v)));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return { geo: g, curve, length: curve.getLength() };
}

function Caption({ curve, text, t, size }: { curve: THREE.CatmullRomCurve3; text: string; t: number; size: [number, number] }) {
  const tex = useMemo(() => textTexture(text, { color: '#f4f1e8', font: '600 40px Inter, Arial, sans-serif', w: 1024, h: 80, letterSpacing: '5px' }), [text]);
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; }, []);
  const p = curve.getPointAt(t), d = curve.getTangentAt(t);
  return (
    <mesh geometry={geo} position={[p.x, GROUND_Y + 1.4, p.z]} rotation-y={-Math.atan2(d.z, d.x)} scale={[size[0], 1, size[1]]} renderOrder={5}>
      <meshBasicMaterial map={tex} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-8} polygonOffsetUnits={-8} />
    </mesh>
  );
}

/** The connectivity road: the sheet's existing road continued to the Shankarpalli-Mominpet Rd, with the identical width, level and surface. Shown on the Connectivity page. */
export function ConnectivityRoad() {
  const asphalt = useMemo(() => asphaltTexture(), []);
  const approach = useMemo(() => ribbon(C.approach, C.widthFt, GROUND_Y + 0.5), []);
  const highway = useMemo(() => ribbon(C.highway, C.widthFt, GROUND_Y + 0.5), []);
  const labels = useMemo(() => Array.from({ length: Math.floor(approach.length / 700) }, (_, i) => (i + 0.5) / Math.floor(approach.length / 700)), [approach]);
  const mat = <meshStandardMaterial map={asphalt} color="#cfcabd" roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />;
  return (
    <group>
      <mesh geometry={approach.geo} receiveShadow>{mat}</mesh>
      <mesh geometry={highway.geo} receiveShadow>{mat}</mesh>
      {labels.map((t) => <Caption key={t} curve={approach.curve} t={t} text="EXISTING ROAD" size={[80, 10]} />)}
      <Caption curve={highway.curve} t={0.12} text="EXISTING ROAD" size={[80, 10]} />
      <Caption curve={highway.curve} t={0.88} text="EXISTING ROAD" size={[80, 10]} />
      <Html position={[C.junction[0], 40, C.junction[1]]} center zIndexRange={[20, 0]}>
        <div className="pin" data-kind="entrance"><b>{C.roadName}</b><span>junction</span></div>
      </Html>
    </group>
  );
}
