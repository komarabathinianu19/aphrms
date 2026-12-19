import { useEffect } from 'react';
import { project } from '../../data/project';
import { connectivity as C } from '../../data/connectivity';
import { useStore } from '../../state/store';
import { Icon } from '../UI/Icon';

/** Connectivity page = the same 3D master plan, with the approach road added and the camera framed on it. */
export function ConnectivityPage() {
  const setPage = useStore((s) => s.setPage);
  useEffect(() => { useStore.getState().command({ kind: 'preset', name: 'connect' }); return () => useStore.getState().command({ kind: 'preset', name: 'full' }); }, []);
  const km = (C.approachLengthFt * 0.0003048).toFixed(1);
  return (
    <>
      <header className="conn-top ui">
        <button className="icon-btn" aria-label="Back to master plan" onClick={() => setPage('plan')}><Icon name="back" /></button>
        <div className="title"><h1>CONNECTIVITY</h1><span>{project.name} · Approach road</span></div>
      </header>
      <aside className="conn-card card ui">
        <div className="conn-leg"><i className="rt" /><span>Connectivity road <em>(≈ {km} km, approx.)</em></span></div>
        <p className="note dim">Runs from the Main Entrance to the {C.roadName}. Route shape traced from the supplied route map; length is approximate.</p>
      </aside>
    </>
  );
}
