import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../../state/store';

/** Warm late-morning sun. The shadow frustum follows the camera target so shadows stay sharp near the camera. */
export function Lighting({ mobile }: { mobile: boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null!);
  const shadows = useStore((s) => s.layers.shadows);
  const mode = useStore((s) => s.mode);
  const { scene, invalidate } = useThree();
  const on = shadows && mode === '3d';
  const dir = useRef(new THREE.Vector3(-0.55, 0.75, 0.4).normalize());

  useEffect(() => {
    const target = sun.current?.target;
    if (target) scene.add(target);
    return () => {
      if (target) scene.remove(target);
    };
  }, [scene]);
  useEffect(() => { invalidate(); }, [on, invalidate]);

  useFrame(({ camera }) => {
    const l = sun.current;
    const tgt = useStore.getState().distance;
    const ctlTarget = (camera as THREE.PerspectiveCamera & { userData: { target?: THREE.Vector3 } }).userData.target;
    const c = ctlTarget ?? new THREE.Vector3(0, 0, 0);
    const half = THREE.MathUtils.clamp(tgt * 0.9, 200, 3800);
    const sh = l.shadow.camera as THREE.OrthographicCamera;
    if (Math.abs(sh.right - half) > half * 0.05) { sh.left = -half; sh.right = half; sh.top = half; sh.bottom = -half; sh.updateProjectionMatrix(); }
    // far away the shadow map is too coarse (acne) and shadows are invisible anyway -> fade them out
    const inten = THREE.MathUtils.clamp((2600 - tgt) / 1200, 0, 1);
    (l.shadow as THREE.LightShadow & { intensity: number }).intensity = inten;
    l.shadow.normalBias = 0.4 + half * 0.0006;
    l.target.position.copy(c);
    l.position.copy(c).addScaledVector(dir.current, 5000);
    l.target.updateMatrixWorld();
  });

  return (
    <>
      <hemisphereLight args={['#dfe9f5', '#7d7a58', 0.75]} />
      <directionalLight
        ref={sun}
        color="#fff1d6"
        intensity={2.3}
        castShadow={on}
        shadow-mapSize={mobile ? [1024, 1024] : [2048, 2048]}
        shadow-camera-near={100}
        shadow-camera-far={11000}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
        shadow-radius={3}
      />
    </>
  );
}
