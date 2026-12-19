import { Layers, useStore } from '../../state/store';
import { Legend } from './Legend';

const ITEMS: [keyof Layers, string][] = [
  ['numbers', 'Plot numbers'], ['roadLabels', 'Road captions'], ['landscape', 'Trees & landscaping (illustrative)'], ['clubhouse', 'Club house model (illustrative)'], ['shadows', 'Sun shadows'], ['overlay', 'Original drawing overlay (2D)'],
];
export function LayersMenu() {
  const layers = useStore((s) => s.layers);
  const toggle = useStore((s) => s.toggleLayer);
  const mode = useStore((s) => s.mode);
  const setMode = useStore((s) => s.setMode);
  return (
    <div className="card layers ui">
      <h3>LAYERS</h3>
      {ITEMS.map(([k, l]) => (
        <label key={k} className="switch">
          <input type="checkbox" checked={layers[k]} onChange={() => {
            if (k === 'overlay' && !layers.overlay && mode !== '2d') setMode('2d');
            toggle(k);
          }} />
          <span>{l}</span>
        </label>
      ))}
      <Legend />
    </div>
  );
}
