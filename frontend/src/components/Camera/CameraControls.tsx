import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { bounds } from '../../data/project';
import { plotsByNumber } from '../../data/plots';
import { useStore } from '../../state/store';
import { clamp, easeInOut, lerp, lerpAngle } from '../../utils/coordinates';
import { CamState, MAX_DIST, MAX_POLAR, MIN_DIST, TOP_POLAR, cloneState, plotState, presetState } from '../../utils/cameraPresets';
import { useReducedMotion } from '../../hooks/useMedia';
import { cameraApi } from './cameraApi';

interface Anim { from: CamState; to: CamState; t0: number; dur: number; onEnd?: () => void }

/**
 * Orbit controls tuned for phones:
 *   1 finger  = orbit (3D) / pan (2D)      2 fingers = pan + pinch-zoom
 * plus an animated "fly-to" used by presets, search, plot selection and the 2D/3D switch.
 */
export function CameraControls() {
  const ctl = useRef<OrbitControlsImpl>(null!);
  const { camera, size, invalidate } = useThree();
  const anim = useRef<Anim | null>(null);
  const saved3d = useRef<CamState | null>(null);
  const viewOffset = useRef(0);
  const userMoved = useRef(false);
  const reduced = useReducedMotion();
  const mode = useStore((s) => s.mode);
  const cam = useStore((s) => s.cam);
  const presenting = useStore((s) => s.presenting);
  const sheetOpen = useStore((s) => s.selectedId !== null);
  const aspect = size.width / size.height;
  const mobile = size.width < 900;

  const read = (): CamState => {
    const t = ctl.current.target;
    const off = camera.position.clone().sub(t);
    const dist = off.length();
    return { target: t.clone(), dist, polar: Math.acos(clamp(off.y / dist, -1, 1)), az: Math.atan2(off.x, off.z) };
  };
  const apply = (s: CamState) => {
    const sp = Math.sin(s.polar);
    ctl.current.target.copy(s.target);
    camera.position.set(s.target.x + s.dist * sp * Math.sin(s.az), s.target.y + s.dist * Math.cos(s.polar), s.target.z + s.dist * sp * Math.cos(s.az));
    camera.up.set(0, 1, 0);
    camera.lookAt(s.target);
    ctl.current.update();
    invalidate();
  };

  const flyTo = (to: CamState, dur = 1900, onEnd?: () => void) => {
    if (reduced) { apply(to); onEnd?.(); return; }
    anim.current = { from: read(), to: cloneState(to), t0: performance.now(), dur, onEnd };
    invalidate();
  };

  // expose to presentation director
  useEffect(() => {
    cameraApi.read = read;
    cameraApi.apply = apply;
    cameraApi.cancel = () => { anim.current = null; };
    cameraApi.setEnabled = (v) => { if (ctl.current) ctl.current.enabled = v; };
  });

  const lock2D = (on: boolean) => {
    const c = ctl.current;
    if (!c) return;
    if (on) {
      c.minPolarAngle = TOP_POLAR; c.maxPolarAngle = TOP_POLAR;
      c.enableRotate = false;
      c.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
      c.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    } else {
      c.minPolarAngle = 0; c.maxPolarAngle = MAX_POLAR;
      c.enableRotate = true;
      c.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
      c.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    }
  };

  // initial camera
  useEffect(() => {
    lock2D(false);
    (camera.userData as { target?: THREE.Vector3 }).target = ctl.current.target;
    apply(presetState('full', aspect, '3d'));
    // deep link  ?plot=125
    const q = new URLSearchParams(location.search).get('plot');
    if (q) setTimeout(() => {
      const st = useStore.getState();
      const p = plotsByNumber.get(q); if (p) st.select(p.id);
    }, 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the opening view perfectly framed: re-fit on every size change (and shortly after load)
  // until the user touches the camera.
  useEffect(() => {
    const refit = () => {
      const st = useStore.getState();
      if (userMoved.current || st.presenting || st.selectedId || anim.current || !size.width || !size.height) return;
      apply(presetState('full', size.width / size.height, st.mode));
    };
    refit();
    const t1 = setTimeout(refit, 400), t2 = setTimeout(refit, 1200), t3 = setTimeout(refit, 2500);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height]);

  // 2D <-> 3D
  const firstMode = useRef(true);
  useEffect(() => {
    if (firstMode.current) { firstMode.current = false; return; }
    const cur = read();
    if (mode === '2d') {
      saved3d.current = cur;
      flyTo(presetState('top', aspect, '2d'), 1500, () => lock2D(true));
    } else {
      lock2D(false);
      const back = saved3d.current ?? presetState('full', aspect, '3d');
      flyTo(back, 1500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // commands from UI
  useEffect(() => {
    if (!cam || useStore.getState().presenting) return;
    const m = useStore.getState().mode;
    const cur = read();
    userMoved.current = true;
    if (cam.kind === 'preset') {
      const s = presetState(cam.name, aspect, m);
      if (cam.name === 'top' && m === '3d') s.polar = TOP_POLAR;
      flyTo(s, cam.name === 'top' ? 1500 : 2200);
    } else if (cam.kind === 'plot') {
      flyTo(plotState(cam.id, cur, m, cam.close, aspect), cam.close ? 1500 : 1900);
    } else if (cam.kind === 'zoom') {
      flyTo({ ...cur, dist: clamp(cur.dist * cam.factor, MIN_DIST, MAX_DIST) }, 380);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cam?.nonce]);

  // presentation: hand the camera over
  useEffect(() => {
    if (presenting) { anim.current = null; ctl.current.enabled = false; }
    else { ctl.current.enabled = true; ctl.current.update(); }
  }, [presenting]);

  useFrame(() => {
    const c = ctl.current;
    // fly-to animation
    const a = anim.current;
    if (a) {
      const t = clamp((performance.now() - a.t0) / a.dur, 0, 1);
      const e = easeInOut(t);
      const s: CamState = {
        target: a.from.target.clone().lerp(a.to.target, e),
        az: lerpAngle(a.from.az, a.to.az, e),
        polar: lerp(a.from.polar, a.to.polar, e),
        dist: Math.exp(lerp(Math.log(a.from.dist), Math.log(a.to.dist), e)),
      };
      apply(s);
      if (t >= 1) { anim.current = null; a.onEnd?.(); }
      invalidate();
    }
    // keep the pan inside the site (+ margin)
    const t = c.target;
    const m = 700;
    const cx = clamp(t.x, bounds.minX - m, bounds.maxX + m), cz = clamp(t.z, bounds.minZ - m - 300, bounds.maxZ + m);
    if (cx !== t.x || cz !== t.z) { camera.position.x += cx - t.x; camera.position.z += cz - t.z; t.x = cx; t.z = cz; }
    t.y = 0;

    // adaptive near/far => stable depth precision from 35 ft to 15,000 ft
    const dist = camera.position.distanceTo(t);
    const persp = camera as THREE.PerspectiveCamera;
    const near = clamp(dist * 0.02, 1, 250), far = Math.max(40000, dist * 12);
    if (Math.abs(persp.near - near) / near > 0.05 || persp.far !== far) { persp.near = near; persp.far = far; persp.updateProjectionMatrix(); }

    // shift the projection centre so the selected plot stays visible above the mobile bottom sheet
    const target = sheetOpen && mobile ? size.height * 0.17 : 0;
    if (Math.abs(viewOffset.current - target) > 0.5) {
      viewOffset.current = lerp(viewOffset.current, target, 0.14);
      invalidate();
    } else viewOffset.current = target;
    if (viewOffset.current !== 0) persp.setViewOffset(size.width, size.height, 0, viewOffset.current, size.width, size.height);
    else if (persp.view?.enabled) persp.clearViewOffset();

    useStore.getState().telemetry(Math.atan2(camera.position.x - t.x, camera.position.z - t.z), dist);
  });

  return (
    <OrbitControls
      ref={ctl as never}
      makeDefault
      enableDamping
      dampingFactor={0.09}
      rotateSpeed={0.7}
      panSpeed={0.9}
      zoomSpeed={0.9}
      screenSpacePanning={false}
      zoomToCursor
      minDistance={MIN_DIST}
      maxDistance={MAX_DIST}
      onStart={() => { anim.current = null; userMoved.current = true; }}
    />
  );
}
