import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import { useStore } from '../../state/store';

/**
 * Squashes 3D-only objects (trees, gate) while in 2D mode, with a smooth transition.
 * `flatTo` = final y-scale in 2D (0.02 = effectively hidden; trees use ~0.3 so they still read as canopies from above).
 */
export function useFlatten(flatTo = 0.02) {
  const ref = useRef<THREE.Group>(null!);
  const { invalidate } = useThree();
  useFrame(() => {
    const g = ref.current; if (!g) return;
    const target = useStore.getState().mode === '2d' ? flatTo : 1;
    if (Math.abs(g.scale.y - target) > 0.004) { g.scale.y += (target - g.scale.y) * 0.16; invalidate(); } else g.scale.y = target;
    g.visible = g.scale.y > 0.03 || flatTo > 0.03;
  });
  return ref;
}
