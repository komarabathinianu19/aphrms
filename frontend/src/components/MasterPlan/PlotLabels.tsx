import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { plots } from '../../data/plots';
import { useStore } from '../../state/store';
import { PLOT_H } from '../../utils/coordinates';
import { LABEL_CELL, numberAtlas } from '../../utils/textures';
import { cameraApi } from '../Camera/cameraApi';

const MAX = 1100;
const VERT = /* glsl */ `
attribute vec2 uvOffset;
varying vec2 vUv;
void main(){
  vUv = uv * vec2(1.0/${LABEL_CELL.cols}.0, 1.0/ROWS) + uvOffset;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}`;
const FRAG = /* glsl */ `
uniform sampler2D map; varying vec2 vUv;
void main(){
  vec4 c = texture2D(map, vUv);
  if (c.a < 0.04) discard;
  gl_FragColor = c;
  #include <colorspace_fragment>
}`;

/** Plot numbers: one instanced quad mesh + one texture atlas; only plots near the camera target get an instance. */
export function PlotLabels() {
  const { invalidate } = useThree();
  const enabled = useStore((s) => s.layers.numbers);
  const selectedId = useStore((s) => s.selectedId);
  const ref = useRef<THREE.InstancedMesh>(null!);
  const last = useRef({ x: 1e9, z: 1e9, d: 0, n: -1 });

  const { atlas, geo, mat } = useMemo(() => {
    const { texture, rows } = numberAtlas(plots.map((p) => p.number));
    const g = new THREE.PlaneGeometry(1, 1);
    g.rotateX(-Math.PI / 2);
    g.setAttribute('uvOffset', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2));
    const m = new THREE.ShaderMaterial({
      uniforms: { map: { value: texture } },
      vertexShader: VERT.replace(/ROWS/g, rows.toFixed(1)),
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
    });
    return { atlas: rows, geo: g, mat: m };
  }, []);

  useEffect(() => { last.current.n = -1; invalidate(); }, [enabled, selectedId, invalidate]);

  useFrame(() => {
    const im = ref.current;
    if (!im) return;
    const st = useStore.getState();
    let cx = 0, cz = 0, dist = st.distance;
    try { const t = cameraApi.read().target; cx = t.x; cz = t.z; } catch { /* not ready */ }
    const show = enabled && dist < (st.mode === '2d' ? 900 : 1300);
    const l = last.current;
    if (!show) { if (im.count !== 0) { im.count = 0; invalidate(); } l.n = -1; return; }
    if (Math.abs(l.x - cx) + Math.abs(l.z - cz) < dist * 0.04 && Math.abs(l.d - dist) < dist * 0.05 && l.n >= 0) return;
    l.x = cx; l.z = cz; l.d = dist;

    const R = Math.min(1100, dist * 1.0 + 120);
    const R2 = R * R;
    const attr = geo.getAttribute('uvOffset') as THREE.InstancedBufferAttribute;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(19, 1, 9.5), p = new THREE.Vector3();
    // candidates sorted by distance so the nearest MAX win
    const cand: { i: number; d: number }[] = [];
    for (let i = 0; i < plots.length; i++) {
      const c = plots[i].centroid, dx = c[0] - cx, dz = c[1] - cz, d = dx * dx + dz * dz;
      if (d < R2) cand.push({ i, d });
    }
    cand.sort((a, b) => a.d - b.d);
    const n = Math.min(MAX, cand.length);
    for (let k = 0; k < n; k++) {
      const i = cand[k].i, c = plots[i].centroid;
      p.set(c[0], PLOT_H * (st.mode === '2d' ? 0.15 : 1) + 0.25 + (plots[i].id === selectedId ? 5.6 : 0), c[1]);
      m.compose(p, q, s);
      im.setMatrixAt(k, m);
      attr.setXY(k, (i % LABEL_CELL.cols) / LABEL_CELL.cols, 1 - (Math.floor(i / LABEL_CELL.cols) + 1) / atlas);
    }
    im.count = n; l.n = n;
    im.instanceMatrix.needsUpdate = true;
    attr.needsUpdate = true;
    invalidate();
  });

  return <instancedMesh ref={ref} args={[geo, mat, MAX]} frustumCulled={false} renderOrder={6} raycast={() => null} />;
}
