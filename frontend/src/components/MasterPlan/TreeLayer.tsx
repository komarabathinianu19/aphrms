import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { TreeInstance, TreeKind } from '../../utils/sceneData';
import { mulberry32 } from '../../utils/geometry';

const GREENS = ['#4f8a3a', '#6aa04a', '#3f7a35', '#82ad52', '#5b9440', '#2f6b32', '#74a63f'].map((c) => new THREE.Color(c));

/** Lumpy, shaded blob (vertex colours: dark underside -> sunlit top, per-vertex speckle like leaf clumps). */
function blob(cx: number, cy: number, cz: number, r: number, seed: number, flatten = 0.85) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 1);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g);
  const rnd = mulberry32(seed), p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const k = r * (0.86 + rnd() * 0.28);
    p.setXYZ(i, p.getX(i) * k + cx, p.getY(i) * k * flatten + cy, p.getZ(i) * k + cz);
  }
  return g;
}
function shade(g: THREE.BufferGeometry, lo: number, hi: number, y0: number, y1: number, speckle = 0.14, seed = 5) {
  const rnd = mulberry32(seed), p = g.getAttribute('position') as THREE.BufferAttribute, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = THREE.MathUtils.clamp((p.getY(i) - y0) / (y1 - y0), 0, 1);
    const v = lo + (hi - lo) * t + (rnd() - 0.5) * speckle;
    c[i * 3] = v; c[i * 3 + 1] = v; c[i * 3 + 2] = v;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
function finish(geos: THREE.BufferGeometry[]) {
  const g = mergeGeometries(geos.map((x) => (x.index ? x : mergeVertices(x))), false)!;
  g.computeVertexNormals();
  return g;
}

function buildParts() {
  // broad-leaf canopy: 5 overlapping lobes, about 1 unit radius overall
  const lobes = [[0, 0, 0, 0.72], [0.5, -0.08, 0.18, 0.5], [-0.46, -0.05, -0.26, 0.52], [0.06, 0.1, -0.5, 0.46], [-0.1, 0.34, 0.12, 0.5]];
  const canopy = finish(lobes.map((l, i) => shade(blob(l[0], l[1], l[2], l[3], 11 + i), 0.6, 1.12, -0.5, 0.75, 0.16, 3 + i)));

  // conifer / ashoka: three stacked cones
  const cone = (r: number, h: number, y: number) => { const c = new THREE.ConeGeometry(r, h, 9, 1, true); c.translate(0, y + h / 2, 0); return c; };
  const conifer = finish([cone(1, 1.1, 0), cone(0.78, 1.0, 0.65), cone(0.5, 0.9, 1.25)].map((c, i) => { c.deleteAttribute('uv'); return shade(c, 0.55, 1.1, 0, 2.15, 0.1, 20 + i); }));

  // palm: 9 drooping fronds + crown knob
  const fr: THREE.BufferGeometry[] = [];
  const rnd = mulberry32(31);
  for (let i = 0; i < 9; i++) {
    let f: THREE.BufferGeometry = new THREE.ConeGeometry(0.26, 1.25, 4);
    f.deleteAttribute('uv');
    f.translate(0, 0.62, 0); f.scale(1, 1, 0.3);
    f.rotateZ(-(Math.PI / 2 - (0.42 - rnd() * 0.6)));
    f.rotateY((i / 9) * Math.PI * 2 + rnd() * 0.3);
    shade(f, 0.55, 1.15, -0.4, 0.5, 0.1, 40 + i);
    fr.push(f);
  }
  const knob = new THREE.IcosahedronGeometry(0.18, 0); knob.deleteAttribute('uv'); shade(knob, 0.5, 0.6, -1, 1, 0, 1);
  fr.push(knob);
  const palmCrown = finish(fr);

  const trunk = new THREE.CylinderGeometry(0.45, 0.75, 1, 6); trunk.translate(0, 0.5, 0);
  const bush = finish([shade(blob(0, 0, 0, 0.7, 77, 0.8), 0.62, 1.1, -0.5, 0.6, 0.2, 9), shade(blob(0.5, -0.1, 0.2, 0.5, 78, 0.8), 0.62, 1.1, -0.5, 0.6, 0.2, 10), shade(blob(-0.45, -0.1, -0.2, 0.5, 79, 0.8), 0.62, 1.1, -0.5, 0.6, 0.2, 11)]);
  const disc = new THREE.CircleGeometry(1, 14); disc.rotateX(-Math.PI / 2);
  return { canopy, conifer, palmCrown, trunk, bush, disc };
}

/** Fully instanced trees (broad-leaf, flowering, conifer, palm, shrubs, flowering bushes) — a handful of draw calls. */
export function TreeLayer({ trees }: { trees: TreeInstance[] }) {
  const parts = useMemo(buildParts, []);
  const by = (...k: TreeKind[]) => trees.filter((t) => k.includes(t.kind));
  const round = by('round'), bloom = by('bloom'), cone = by('cone'), palm = by('palm'), shrub = by('shrub'), bush = by('bush');

  return (
    <group>
      {/* soft lawn under every large tree -> organic, lush edge to the belt */}
      <Inst geo={parts.disc} items={[...round, ...bloom, ...cone, ...palm]} color="#6a9a48" noShadow fn={(t) => ({ p: [t.x, -0.38, t.z], s: [16 * t.s, 1, 16 * t.s] })} />
      <Inst geo={parts.trunk} items={[...round, ...bloom, ...cone]} color="#6b5138" fn={(t) => ({ p: [t.x, 0, t.z], s: [t.s, (t.kind === 'cone' ? 4 : 9) * t.s, t.s] })} />
      <Inst geo={parts.canopy} items={round} tint fn={(t) => ({ p: [t.x, 12.5 * t.s, t.z], s: [10.5 * t.s, 9 * t.s, 10.5 * t.s] })} />
      <Inst geo={parts.canopy} items={bloom} useColor fn={(t) => ({ p: [t.x, 12.5 * t.s, t.z], s: [10.5 * t.s, 8.8 * t.s, 10.5 * t.s] })} />
      <Inst geo={parts.conifer} items={cone} tint fn={(t) => ({ p: [t.x, 3.5 * t.s, t.z], s: [5.2 * t.s, 8.4 * t.s, 5.2 * t.s] })} />
      <Inst geo={parts.trunk} items={palm} color="#8a7654" fn={(t) => ({ p: [t.x, 0, t.z], s: [0.7 * t.s, 17 * t.s, 0.7 * t.s] })} />
      <Inst geo={parts.palmCrown} items={palm} tint fn={(t) => ({ p: [t.x, 17.2 * t.s, t.z], s: [8.5 * t.s, 8.5 * t.s, 8.5 * t.s] })} />
      <Inst geo={parts.bush} items={shrub} tint fn={(t) => ({ p: [t.x, 1.5 * t.s, t.z], s: [3.6 * t.s, 2.8 * t.s, 3.6 * t.s] })} />
      <Inst geo={parts.bush} items={bush} useColor fn={(t) => ({ p: [t.x, 1.5 * t.s, t.z], s: [3.6 * t.s, 2.8 * t.s, 3.6 * t.s] })} />
    </group>
  );
}

function Inst({ geo, items, color, tint, useColor, noShadow, fn }: { geo: THREE.BufferGeometry; items: TreeInstance[]; color?: string; tint?: boolean; useColor?: boolean; noShadow?: boolean; fn: (t: TreeInstance) => { p: number[]; s: number[] } }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
    items.forEach((t, i) => {
      const { p, s } = fn(t);
      q.setFromEuler(e.set(0, t.rot, 0));
      m.compose(pv.set(p[0], p[1], p[2]), q, sv.set(s[0], s[1], s[2]));
      im.setMatrixAt(i, m);
      if (useColor) { c.set(t.color ?? '#e8679f'); c.offsetHSL((t.tint - 0.5) * 0.02, 0, (t.tint - 0.5) * 0.1); im.setColorAt(i, c); }
      else if (tint) { c.copy(GREENS[Math.floor(t.tint * GREENS.length) % GREENS.length]); c.offsetHSL(0, 0, ((t.tint * 97) % 1 - 0.5) * 0.06); im.setColorAt(i, c); }
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);
  if (!items.length) return null;
  const vc = !!geo.getAttribute('color');
  return (
    <instancedMesh ref={ref} args={[geo, undefined, items.length]} castShadow={!noShadow} receiveShadow raycast={() => null} frustumCulled={false}>
      <meshStandardMaterial color={tint || useColor ? '#ffffff' : color} vertexColors={vc} roughness={0.92} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}
