import { useStore } from '../../state/store';
import { FOV } from '../../utils/cameraPresets';

/** North = top of the source sheet. Needle follows the camera azimuth. */
export function Compass() {
  const az = useStore((s) => s.azimuth);
  const dist = useStore((s) => s.distance);
  const rot = (az * 180) / Math.PI;
  // scale bar (feet) at the camera target: derived from the printed 30' plot frontage
  const pxPerFt = window.innerHeight / (2 * dist * Math.tan((FOV * Math.PI) / 360));
  const nice = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  const target = 64 / pxPerFt;
  const ft = nice.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a));
  return (
    <div className="compass ui">
      <button className="compass-dial" style={{ transform: `rotate(${rot}deg)` }} onClick={() => useStore.getState().command({ kind: 'preset', name: 'full' })} aria-label="Compass — north is up on the source drawing">
        <svg viewBox="0 0 48 48" width="44" height="44">
          <circle cx="24" cy="24" r="22" fill="rgba(0,24,68,.85)" stroke="#78df27" strokeWidth="1.5" />
          <path d="M24 7 29 24 24 21 19 24Z" fill="#78df27" />
          <path d="M24 41 19 24 24 27 29 24Z" fill="#ffffff" opacity=".85" />
          <text x="24" y="6.500" fontSize="7" textAnchor="middle" fill="#fff" fontWeight="700" style={{ display: 'none' }}>N</text>
        </svg>
        <b>N</b>
      </button>
      <div className="scalebar" title="Scale derived from printed plot dimensions">
        <i style={{ width: ft * pxPerFt }} />
        <span>{ft >= 1000 ? `${ft / 1000} k` : ft} ft</span>
      </div>
    </div>
  );
}
