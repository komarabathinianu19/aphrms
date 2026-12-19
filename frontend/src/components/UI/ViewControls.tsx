import { useStore, PresetName } from '../../state/store';
import { Icon } from './Icon';

const VIEWS: { k: PresetName; l: string }[] = [
  { k: 'full', l: 'Full view' }, { k: 'top', l: 'Top view' }, { k: 'entrance', l: 'Entrance' }, { k: 'park', l: 'Park' }, { k: 'club', l: 'Club House' },
];

export function ViewControls() {
  const mode = useStore((s) => s.mode);
  const setMode = useStore((s) => s.setMode);
  const command = useStore((s) => s.command);
  const setPresenting = useStore((s) => s.setPresenting);
  return (
    <>
      <nav className="views ui" aria-label="Camera views">
        {VIEWS.map((v) => <button key={v.k} className="chip" onClick={() => command({ kind: 'preset', name: v.k })}>{v.l}</button>)}
        <button className="chip present" onClick={() => setPresenting(true)}><Icon name="play" size={14} /> Presentation</button>
      </nav>
      <div className="zoomstack ui">
        <button className="round" aria-label="Zoom in" onClick={() => command({ kind: 'zoom', factor: 0.6 })}><Icon name="plus" /></button>
        <button className="round" aria-label="Zoom out" onClick={() => command({ kind: 'zoom', factor: 1.65 })}><Icon name="minus" /></button>
        <button className="round txt" aria-label="Top view" onClick={() => command({ kind: 'preset', name: 'top' })}>TOP</button>
      </div>
      <div className="dock ui">
        <div className="seg" role="group" aria-label="View mode">
          <button className={mode === '2d' ? 'on' : ''} onClick={() => setMode('2d')}>2D</button>
          <button className={mode === '3d' ? 'on' : ''} onClick={() => setMode('3d')}>3D</button>
        </div>
        <button className="btn reset" onClick={() => command({ kind: 'preset', name: 'full' })}>RESET</button>
      </div>
    </>
  );
}
