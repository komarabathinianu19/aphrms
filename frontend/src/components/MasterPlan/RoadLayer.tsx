import { useMemo } from 'react';
import * as THREE from 'three';
import { roadLabels } from '../../data/roads';
import { useStore } from '../../state/store';
import { ROAD_Y } from '../../utils/coordinates';
import { textTexture } from '../../utils/textures';
import type { SceneData } from '../../utils/sceneData';

const LABELS = [
  { kind: '60' as const, text: "60' WIDE ROAD", size: [64, 9] as const },
  { kind: '30' as const, text: "30' WIDE ROAD", size: [52, 7.5] as const },
  { kind: 'existing' as const, text: 'EXISTING ROAD', size: [80, 10] as const },
];

export function RoadLayer({ data }: { data: SceneData }) {
  const showLabels = useStore((s) => s.layers.roadLabels);

  const groups = useMemo(
    () =>
      LABELS.map((L) => {
        const tex = textTexture(L.text, { color: '#f4f1e8', font: '600 40px Inter, Arial, sans-serif', w: 512, h: 80, letterSpacing: '5px' });
        const items = roadLabels.filter((r) => r.kind === L.kind);
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(L.size[0], 1, L.size[1]);
        const mats = items.map((it) => {
          const dx = it.dir[0], dz = it.dir[1];
          q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(dz, dx));
          m.compose(new THREE.Vector3(it.position[0], ROAD_Y + 0.6, it.position[1]), q, s);
          return m.clone();
        });
        return { L, tex, mats };
      }),
    [],
  );

  return (
    <group>
      {/* All road meshes use meshBasicMaterial — unlit, exact colour at every angle */}
      <mesh geometry={data.roadNetwork}>
        <meshBasicMaterial color="#3a3a3e" polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <mesh geometry={data.roads60}>
        <meshBasicMaterial color="#4a4a50" polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
      </mesh>
      <mesh geometry={data.existing}>
        <meshBasicMaterial color="#2e2c28" polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <mesh geometry={data.curbs}>
        <meshBasicMaterial color="#2e2c28" polygonOffset polygonOffsetFactor={-5} polygonOffsetUnits={-5} />
      </mesh>
      {showLabels &&
        groups.map(({ L, tex, mats }) => <LabelInstances key={L.kind} tex={tex} mats={mats} />)}
    </group>
  );
}

function LabelInstances({ tex, mats }: { tex: THREE.Texture; mats: THREE.Matrix4[] }) {
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; }, []);
  return (
    <instancedMesh
      args={[geo, undefined, mats.length]}
      frustumCulled={false}
      renderOrder={5}
      ref={(im) => { if (im) { mats.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; } }}
    >
      <meshBasicMaterial map={tex} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-8} polygonOffsetUnits={-8} />
    </instancedMesh>
  );
}
