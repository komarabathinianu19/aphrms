import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { useStore } from '../../state/store';
import { SHEET } from '../../utils/coordinates';

/** 2D reference: the ORIGINAL drawing rendered at true position/scale under the 3D model (toggle in Layers). */
export function SourceOverlay() {
  const on = useStore((s) => s.layers.overlay);
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const { invalidate, gl } = useThree();
  useEffect(() => {
    if (!on || tex) return;
    new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'source/plan.jpg', (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = gl.capabilities.getMaxAnisotropy();
      setTex(t); invalidate();
    });
  }, [on, tex, gl, invalidate]);
  if (!on || !tex) return null;
  return (
    <mesh rotation-x={-Math.PI / 2} position={[SHEET.centerX, 1.0, SHEET.centerZ]} renderOrder={3}>
      <planeGeometry args={[SHEET.widthFt, SHEET.heightFt]} />
      <meshBasicMaterial map={tex} toneMapped={false} polygonOffset polygonOffsetFactor={-10} polygonOffsetUnits={-10} />
    </mesh>
  );
}
