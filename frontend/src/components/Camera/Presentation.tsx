import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useStore } from '../../state/store';
import { CamState, presentationKeys, presetState } from '../../utils/cameraPresets';
import { lerp, smooth } from '../../utils/coordinates';
import { useReducedMotion } from '../../hooks/useMedia';
import { cameraApi } from './cameraApi';

/**
 * Cinematic aerial tour. Runs inside the Canvas, drives the camera through cameraApi.
 * With `prefers-reduced-motion` the tour becomes a slideshow of still camera positions (no continuous movement).
 */
export function Presentation() {
  const presenting = useStore((s) => s.presenting);
  const reduced = useReducedMotion();
  const { size, invalidate } = useThree();
  const aspect = size.width / size.height;
  const keys = useMemo(() => presentationKeys(aspect), [aspect]);
  const clock = useRef({ t: 0, start: null as CamState | null, lastCaption: -1, slide: 0, slideT: 0 });

  useEffect(() => {
    if (!presenting) return;
    cameraApi.cancel();
    const c = clock.current;
    c.t = 0; c.lastCaption = -1; c.slide = 0; c.slideT = 0;
    try { c.start = cameraApi.read(); } catch { c.start = presetState('full', aspect, '3d'); }
    invalidate();
    return () => { cameraApi.setEnabled(true); };
  }, [presenting]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, dt) => {
    if (!presenting) return;
    const c = clock.current;
    dt = Math.min(dt, 0.1);

    if (reduced) {
      c.slideT += dt;
      if (c.slideT === dt || c.slideT > 6) {
        if (c.slideT > 6) { c.slide = (c.slide + 1) % keys.length; c.slideT = 0; }
        cameraApi.apply(keys[c.slide].state);
        useStore.getState().setCaption(keys[c.slide].caption);
      }
      invalidate();
      return;
    }

    c.t += dt;
    // locate segment
    const total = keys.reduce((a, k) => a + k.dur + k.hold, 0);
    let t = c.t % total;
    let from = c.start ?? keys[keys.length - 1].state;
    if (c.t >= total) from = keys[keys.length - 1].state; // loop starts from the overview we ended on
    let idx = 0;
    for (; idx < keys.length; idx++) {
      const k = keys[idx];
      if (t < k.dur + k.hold) break;
      t -= k.dur + k.hold;
      from = k.state;
    }
    idx = Math.min(idx, keys.length - 1);
    const k = keys[idx];
    const u = Math.min(1, t / k.dur);
    const e = smooth(u);
    cameraApi.apply({
      target: from.target.clone().lerp(k.state.target, e),
      az: lerp(from.az, k.state.az, e), // az values are authored unwrapped (no shortest-path snapping)
      polar: lerp(from.polar, k.state.polar, e),
      dist: Math.exp(lerp(Math.log(from.dist), Math.log(k.state.dist), e)),
    });
    if (c.lastCaption !== idx) { c.lastCaption = idx; useStore.getState().setCaption(k.caption); }
    invalidate();
  });
  return null;
}
