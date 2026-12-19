import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { MasterPlan } from './components/MasterPlan/MasterPlan';
import { LoadingScreen } from './components/UI/LoadingScreen';
import { TopBar } from './components/UI/TopBar';
import { SearchPlot } from './components/UI/SearchPlot';
import { ViewControls } from './components/UI/ViewControls';
import { LayersMenu } from './components/UI/LayersMenu';
import { Compass } from './components/UI/Compass';
import { PlotDetails } from './components/UI/PlotInfoPanel';
import { MobileBottomSheet } from './components/UI/MobileBottomSheet';
import { ProjectInfo } from './components/UI/ProjectInfo';
import { PresentationOverlay } from './components/UI/PresentationOverlay';
import { ConnectivityPage } from './components/Connectivity/ConnectivityPage';
import { useIsDesktop } from './hooks/useMedia';
import { useStore } from './state/store';
import { FOV } from './utils/cameraPresets';
import { buildSceneData, SceneData } from './utils/sceneData';
import { disclaimer } from './data/project';

export function App() {
  const [data, setData] = useState<SceneData | null>(null);
  const [progress, setProgress] = useState(0);
  const [label, setLabel] = useState('Starting');
  const [rendered, setRendered] = useState(false);
  const desktop = useIsDesktop();
  const selectedId = useStore((s) => s.selectedId);
  const panel = useStore((s) => s.panel);
  const presenting = useStore((s) => s.presenting);
  const toast = useStore((s) => s.toast);
  const mode = useStore((s) => s.mode);
  const page = useStore((s) => s.page);

  useEffect(() => {
    let alive = true;
    buildSceneData((p, l) => { if (alive) { setProgress(p); setLabel(l); } }).then((d) => { if (alive) setData(d); });
    return () => { alive = false; };
  }, []);

  useEffect(() => { if (toast) { const t = setTimeout(() => useStore.getState().showToast(null), 1800); return () => clearTimeout(t); } }, [toast]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { const s = useStore.getState(); if (s.page === 'connectivity') s.setPage('plan'); else if (s.presenting) s.setPresenting(false); else if (s.selectedId) s.select(null); else if (s.panel !== 'none') useStore.setState({ panel: 'none' }); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const p = rendered ? 1 : Math.min(0.99, data ? 0.97 : progress);

  return (
    <div className={['app', selectedId ? 'has-sheet' : '', presenting ? 'presenting' : '', desktop ? 'desktop' : 'mobile', mode === '2d' ? 'is2d' : ''].join(' ')}>
      {data && (
        <Canvas
          className="scene"
          frameloop="demand"
          shadows
          dpr={[1, desktop ? 2 : 1.75]}
          camera={{ fov: FOV, near: 5, far: 60000, position: [0, 4000, 4000] }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={() => requestAnimationFrame(() => requestAnimationFrame(() => setRendered(true)))}
        >
          <MasterPlan data={data} mobile={!desktop} />
        </Canvas>
      )}

      {!presenting && (
        <>
          {page === 'plan' && <TopBar />}
          {page === 'plan' && panel === 'search' && <SearchPlot />}
          {page === 'plan' && panel === 'layers' && <LayersMenu />}
          {page === 'plan' && panel === 'info' && <ProjectInfo />}
          <Compass />
          <ViewControls />
          {selectedId && (desktop ? <aside className="side ui"><PlotDetails id={selectedId} /></aside> : <MobileBottomSheet id={selectedId} />)}
          {desktop && <p className="foot ui">{disclaimer}</p>}
        </>
      )}
      {presenting && <PresentationOverlay />}
      {page === 'connectivity' && !presenting && data && <ConnectivityPage />}
      {toast && <div className="toast">{toast}</div>}
      <LoadingScreen progress={p} label={label} done={rendered} />
    </div>
  );
}
