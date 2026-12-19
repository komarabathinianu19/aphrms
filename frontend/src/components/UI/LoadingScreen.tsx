import { disclaimer } from '../../data/project';

export function LoadingScreen({ progress, label, done }: { progress: number; label: string; done: boolean }) {
  return (
    <div className={'loading' + (done ? ' done' : '')} aria-live="polite">
      <div className="loading-inner">
        <img className="logo-img load" src={`${import.meta.env.BASE_URL}logo.png`} alt="The Celebrity Valley" />
        <p className="sub">Farm Layout</p>
        <p className="msg">Loading 3D Master Plan…</p>
        <div className="bar"><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>
        <p className="step">{label} · {Math.round(progress * 100)}%</p>
      </div>
      <p className="disc">{disclaimer}</p>
    </div>
  );
}
