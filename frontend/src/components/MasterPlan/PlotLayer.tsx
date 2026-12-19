import { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { plots, plotsById } from '../../data/plots';
import type { PlotStatus } from '../../data/types';
import { useStore } from '../../state/store';
import { PLOT_H } from '../../utils/coordinates';
import { flatPolygonGeometry, insetPolygon, prismGeometry } from '../../utils/geometry';
import { noiseTexture, lushGrassTexture, richSoilTexture } from '../../utils/textures';
import { plotBaseColor, SceneData } from '../../utils/sceneData';

export const STATUS_COLORS: Record<PlotStatus, string> = { available: '#3f9ce0', reserved: '#e0a23a', sold: '#c5554a' };

/**
 * ONE merged mesh for all plots (exact CAD polygons, extruded). Selection uses a ground-plane hit test +
 * spatial grid instead of raycasting thousands of triangles => cheap on phones.
 */
export function PlotLayer({ data }: { data: SceneData }) {
  const { invalidate } = useThree();
  const { geometry, outline, ranges, grid } = data.plotMesh;
  const filter = useStore((s) => s.filter);
  const selectedId = useStore((s) => s.selectedId);
  const hoverId = useStore((s) => s.hoverId);
  const overlay = useStore((s) => s.layers.overlay);
  const mode = useStore((s) => s.mode);
  const meshRef = useRef<THREE.Mesh>(null!);
  const lineRef = useRef<THREE.LineSegments>(null);

  // recolour (status / filter)
  useEffect(() => {
    const col = geometry.getAttribute('color') as THREE.BufferAttribute;
    const c = new THREE.Color(), side = new THREE.Color();
    plots.forEach((p, i) => {
      const dim = filter !== 'all' && p.status !== filter;
      if (p.status) c.set(STATUS_COLORS[p.status]).offsetHSL(0, 0, ((+p.number % 7) - 3) * 0.004);
      else c.copy(plotBaseColor(p.number));
      if (dim) c.lerp(new THREE.Color('#c8c0aa'), 0.55);
      // Side: same hue darkened by ×0.78 for natural 3D depth on cream plots
      side.copy(c).multiplyScalar(0.78);
      const { start, count } = ranges[i];
      // first n vertices of each block are the top face (n = polygon length), the rest are sides
      const n = plots[i].polygon.length;
      for (let v = 0; v < count; v++) {
        const o = start + v, k = v < n ? c : side;
        col.setXYZ(o, k.r, k.g, k.b);
      }
    });
    col.needsUpdate = true;
    invalidate();
  }, [filter, geometry, ranges, invalidate]);

  // flatten plots in 2D (they stay pickable)
  useFrame(() => {
    // fade plot outlines with distance (avoids moire on far views)
    const lm = lineRef.current?.material as THREE.LineBasicMaterial | undefined;
    if (lm) { const d = useStore.getState().distance; const o = THREE.MathUtils.clamp((4200 - d) / 2600, 0, 0.55); if (Math.abs(lm.opacity - o) > 0.01) { lm.opacity = o; lm.visible = o > 0.02; } }
    const m = meshRef.current; if (!m) return;
    const target = mode === '2d' ? 0.12 : 1;
    if (Math.abs(m.scale.y - target) > 0.005) { m.scale.y += (target - m.scale.y) * 0.18; invalidate(); } else m.scale.y = target;
  });

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType !== 'mouse') return;
    const p = grid.query(e.point.x, e.point.z);
    useStore.getState().hover(p ? p.id : null);
    document.body.style.cursor = p ? 'pointer' : '';
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8) return; // it was a drag / orbit, not a tap
    const p = grid.query(e.point.x, e.point.z);
    const st = useStore.getState();
    if (p) st.select(p.id); else if (st.selectedId) st.select(null);
    e.stopPropagation();
  };

  return (
    <group>
      <mesh ref={meshRef} geometry={geometry} castShadow receiveShadow visible={!overlay}>
        <meshBasicMaterial vertexColors side={THREE.DoubleSide} />
      </mesh>
      {!overlay && (
        <lineSegments geometry={outline} raycast={() => null} ref={lineRef}>
          <lineBasicMaterial color="#b8a060" transparent opacity={0.5} />
        </lineSegments>
      )}
      {/* invisible pick plane */}
      <mesh rotation-x={-Math.PI / 2} position-y={PLOT_H} onClick={onClick} onPointerMove={onMove} onPointerOut={() => useStore.getState().hover(null)}>
        <planeGeometry args={[14000, 14000]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      <Highlight id={selectedId} kind="selected" />
      {hoverId && hoverId !== selectedId && <Highlight id={hoverId} kind="hover" />}
    </group>
  );
}


// ─── Cached textures for selected-plot popup (created once, reused) ─────────
let _lushTex: THREE.Texture | null = null;
let _soilTex: THREE.Texture | null = null;
const getLushTex = () => (_lushTex ??= lushGrassTexture(512, 42));
const getSoilTex = () => (_soilTex ??= richSoilTexture(256, 77));

// Keep the old fieldTex for background plots / hover (unchanged visual)
let fieldTex: THREE.Texture | null = null;
const getFieldTex = () => (fieldTex ??= noiseTexture('#7fcb45', 0.42, 256, 21, true));

/**
 * Selected plot: pops up as a lush real-grass field (springy rise, photo-realistic
 * grass top texture, rich soil sides, smooth green top, no 3D blades).
 * Hover: subtle white ghost.
 */
function Highlight({ id, kind }: { id: string | null; kind: 'selected' | 'hover' }) {
  const { invalidate } = useThree();
  const ref = useRef<THREE.Group>(null!);
  const sel = kind === 'selected';
  const H = sel ? 6 : 0.8;

  const geo = useMemo(() => {
    if (!id) return null;
    const p = plotsById.get(id)!;
    const poly = insetPolygon(p.polygon, 0.3);

    // edge outline points
    const edge = new THREE.BufferGeometry();
    const pts: number[] = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      pts.push(a[0], PLOT_H + H + 0.15, a[1], b[0], PLOT_H + H + 0.15, b[1]);
    }
    edge.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));

    const top = sel ? flatPolygonGeometry(poly, PLOT_H + H + 0.05, 7) : null;

    return { prism: prismGeometry(poly, PLOT_H, PLOT_H + H), edge, top };
  }, [id, sel, H]);

  const t0 = useRef(0);
  useEffect(() => { t0.current = performance.now(); invalidate(); }, [id, kind, invalidate]);

  useFrame(() => {
    if (!ref.current) return;
    const u = Math.min(1, (performance.now() - t0.current) / (sel ? 700 : 200));
    // easeOutBack — springy overshoot on selection
    const c1 = 1.9, c3 = c1 + 1;
    const e = sel ? 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2) : u;
    ref.current.scale.y = Math.max(0.01, e);
    if (u < 1) invalidate();
  });

  // Materials
  const soilMat = useMemo(() => new THREE.MeshStandardMaterial({
    map: getSoilTex(),
    roughness: 1,
    metalness: 0,
  }), []);

  if (!geo) return null;

  return (
    <group ref={ref} position-y={PLOT_H}>
      <group position-y={-PLOT_H}>
        {/* Soil sides */}
        <mesh geometry={geo.prism} castShadow raycast={() => null} material={sel ? soilMat : undefined}>
          {!sel && <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.2} roughness={0.5} transparent opacity={0.5} />}
        </mesh>

        {/* Lush grass top surface */}
        {geo.top && (
          <mesh geometry={geo.top} receiveShadow raycast={() => null}>
            {sel
              ? <meshStandardMaterial map={getLushTex()} color="#d8ffa0" roughness={0.88} metalness={0} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
              : <meshStandardMaterial map={getFieldTex()} color="#c8ff9a" roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />}
          </mesh>
        )}

        {/* Edge highlight ring */}
        <lineSegments geometry={geo.edge} raycast={() => null}>
          <lineBasicMaterial color={sel ? '#c8ffaa' : '#ffffff'} />
        </lineSegments>
      </group>
    </group>
  );
}
