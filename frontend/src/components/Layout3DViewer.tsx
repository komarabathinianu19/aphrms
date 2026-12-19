/**
 * Layout3DViewer.tsx
 * 
 * Wraps the full 3D interactive layout viewer (Three.js / React Three Fiber)
 * inside a fixed-size container so it can be embedded inside the existing
 * Aurov Projects marketing website without touching any other section.
 *
 * The parent site shows this component in place of the old static layout
 * image card.  A "Close 3D Viewer" button lets the user collapse it back.
 */

import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { MasterPlan } from './MasterPlan/MasterPlan';
import { LoadingScreen } from './UI/LoadingScreen';
import { TopBar } from './UI/TopBar';
import { SearchPlot } from './UI/SearchPlot';
import { ViewControls } from './UI/ViewControls';
import { LayersMenu } from './UI/LayersMenu';
import { Compass } from './UI/Compass';
import { PlotDetails } from './UI/PlotInfoPanel';
import { MobileBottomSheet } from './UI/MobileBottomSheet';
import { ProjectInfo } from './UI/ProjectInfo';
import { PresentationOverlay } from './UI/PresentationOverlay';
import { ConnectivityPage } from './Connectivity/ConnectivityPage';
import { useStore } from '../state/store';
import { FOV } from '../utils/cameraPresets';
import { buildSceneData, SceneData } from '../utils/sceneData';

// Detect desktop so UI adapts
function useIsDesktop() {
  const [desktop, setDesktop] = useState(window.innerWidth >= 768);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const h = (e: MediaQueryListEvent) => setDesktop(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return desktop;
}

export function Layout3DViewer() {
  const [data, setData] = useState<SceneData | null>(null);
  const [progress, setProgress] = useState(0);
  const [label, setLabel] = useState('Starting');
  const [rendered, setRendered] = useState(false);
  const desktop = useIsDesktop();

  const selectedId = useStore((s) => s.selectedId);
  const panel      = useStore((s) => s.panel);
  const presenting = useStore((s) => s.presenting);
  const toast      = useStore((s) => s.toast);
  const mode       = useStore((s) => s.mode);
  const page       = useStore((s) => s.page);

  useEffect(() => {
    let alive = true;
    buildSceneData((p, l) => {
      if (alive) { setProgress(p); setLabel(l); }
    }).then((d) => { if (alive) setData(d); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => useStore.getState().showToast(null), 1800);
      return () => clearTimeout(t);
    }
  }, [toast]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const s = useStore.getState();
        if (s.page === 'connectivity') s.setPage('plan');
        else if (s.presenting) s.setPresenting(false);
        else if (s.selectedId) s.select(null);
        else if (s.panel !== 'none') useStore.setState({ panel: 'none' });
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const p = rendered ? 1 : Math.min(0.99, data ? 0.97 : progress);

  const appClass = [
    'app',
    selectedId  ? 'has-sheet' : '',
    presenting  ? 'presenting' : '',
    desktop     ? 'desktop' : 'mobile',
    mode === '2d' ? 'is2d' : '',
  ].join(' ');

  return (
    <div className="layout3d-viewer-wrap">
      <div className={appClass}>
        {data && (
          <Canvas
            className="scene"
            frameloop="demand"
            shadows
            dpr={[1, desktop ? 2 : 1.75]}
            camera={{ fov: FOV, near: 5, far: 60000, position: [0, 4000, 4000] }}
            gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
            onCreated={() =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => setRendered(true))
              )
            }
          >
            <MasterPlan data={data} mobile={!desktop} />
          </Canvas>
        )}

        {!presenting && (
          <>
            {page === 'plan' && <TopBar />}
            {page === 'plan' && panel === 'search' && <SearchPlot />}
            {page === 'plan' && panel === 'layers' && <LayersMenu />}
            {page === 'plan' && panel === 'info'   && <ProjectInfo />}
            <Compass />
            <ViewControls />
            {/* Mobile: bottom sheet stays inside canvas */}
            {selectedId && !desktop && <MobileBottomSheet id={selectedId} />}
            {/* Desktop: floating glass card inside canvas, exactly like full screen */}
            {selectedId && desktop && (
              <aside className="card side ui" role="dialog" aria-label="Plot details">
                <PlotDetails id={selectedId} />
              </aside>
            )}
            {desktop && (
              <p className="foot ui">
                Visual representation for illustration only (not 100% accurate). Verify actual boundaries &amp; survey records with project documents.
              </p>
            )}
          </>
        )}

        {presenting && <PresentationOverlay />}
        {page === 'connectivity' && !presenting && data && <ConnectivityPage />}
        {toast && <div className="toast">{toast}</div>}
        <LoadingScreen progress={p} label={label} done={rendered} />
      </div>
    </div>
  );
}
