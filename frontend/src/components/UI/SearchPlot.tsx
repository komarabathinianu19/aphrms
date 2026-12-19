import { useMemo, useRef, useState, useEffect } from 'react';
import { plots, plotsByNumber } from '../../data/plots';
import { useStore } from '../../state/store';
import { Icon } from './Icon';

export function SearchPlot() {
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  const select = useStore((s) => s.select);
  const setPanel = useStore((s) => s.setPanel);
  useEffect(() => { ref.current?.focus(); }, []);

  const matches = useMemo(() => {
    const t = q.trim();
    if (!t) return [];
    return plots.filter((p) => p.number.startsWith(t)).slice(0, 8);
  }, [q]);

  const go = (num: string) => {
    const p = plotsByNumber.get(num.trim());
    if (!p) { setErr(`Plot ${num.trim() || ''} not found (valid: 1–${plots.length})`); return; }
    setErr(''); setQ(''); ref.current?.blur();
    useStore.setState({ panel: 'none' });
    select(p.id);
  };

  return (
    <div className="card search ui" role="search">
      <form onSubmit={(e) => { e.preventDefault(); go(q); }}>
        <label htmlFor="plotq">SEARCH PLOT</label>
        <div className="row">
          <input id="plotq" ref={ref} inputMode="numeric" pattern="[0-9]*" autoComplete="off" placeholder="Enter Plot Number" value={q}
            onChange={(e) => { setQ(e.target.value.replace(/[^0-9]/g, '')); setErr(''); }} />
          <button type="submit" className="btn gold">GO</button>
          <button type="button" className="icon-btn sm" aria-label="Close search" onClick={() => setPanel('search')}><Icon name="close" size={16} /></button>
        </div>
      </form>
      {err && <p className="err">{err}</p>}
      {matches.length > 0 && (
        <ul className="sugg">
          {matches.map((p) => (
            <li key={p.id}><button onClick={() => go(p.number)}>
              <b>Plot {p.number}</b>
              <span>{p.areaSqYards != null ? `≈ ${Math.round(p.areaSqYards)} Sq. Yds` : ''}</span>
            </button></li>
          ))}
        </ul>
      )}
    </div>
  );
}
