import { create } from 'zustand';

export type ViewMode = '2d' | '3d';
export type StatusFilter = 'all' | 'available' | 'reserved' | 'sold';
export type Page = 'plan' | 'connectivity';
export type PresetName = 'full' | 'top' | 'entrance' | 'park' | 'club' | 'connect';

export type CamCmdBody =
  | { kind: 'preset'; name: PresetName }
  | { kind: 'plot'; id: string; close: boolean }
  | { kind: 'zoom'; factor: number };
export type CamCmd = CamCmdBody & { nonce: number };

export interface Layers {
  numbers: boolean;
  landscape: boolean;
  overlay: boolean; // original drawing (2D reference)
  roadLabels: boolean;
  shadows: boolean;
  clubhouse: boolean; // illustrative club-house model
}

interface Store {
  mode: ViewMode;
  selectedId: string | null;
  hoverId: string | null;
  filter: StatusFilter;
  presenting: boolean;
  caption: string;
  layers: Layers;
  cam: CamCmd | null;
  azimuth: number; // rad, camera azimuth (compass)
  distance: number; // ft, camera distance to target (scale bar / LOD)
  panel: 'none' | 'search' | 'layers' | 'info' | 'legend';
  toast: string | null;
  page: Page;

  setMode(m: ViewMode): void;
  select(id: string | null, opts?: { fly?: boolean }): void;
  hover(id: string | null): void;
  setFilter(f: StatusFilter): void;
  setPresenting(v: boolean): void;
  setCaption(c: string): void;
  toggleLayer(k: keyof Layers): void;
  command(c: CamCmdBody): void;
  telemetry(az: number, dist: number): void;
  setPanel(p: Store['panel']): void;
  showToast(t: string | null): void;
  setPage(p: Page): void;
}

let nonce = 0;

export const useStore = create<Store>((set, get) => ({
  mode: '3d',
  selectedId: null,
  hoverId: null,
  filter: 'all',
  presenting: false,
  caption: '',
  layers: { numbers: true, landscape: true, overlay: false, roadLabels: true, shadows: true, clubhouse: true },
  cam: null,
  azimuth: 0,
  distance: 9000,
  panel: 'none',
  toast: null,
  page: typeof window !== 'undefined' && window.location.hash === '#connectivity' ? 'connectivity' : 'plan',

  setMode: (mode) => set({ mode, layers: { ...get().layers, overlay: mode === '2d' ? get().layers.overlay : false } }),
  select: (id, opts) => {
    set({ selectedId: id, panel: id ? 'none' : get().panel });
    if (id && opts?.fly !== false) get().command({ kind: 'plot', id, close: false });
  },
  hover: (hoverId) => { if (get().hoverId !== hoverId) set({ hoverId }); },
  setFilter: (filter) => set({ filter }),
  setPresenting: (presenting) => set({ presenting, selectedId: presenting ? null : get().selectedId, panel: 'none', mode: presenting ? '3d' : get().mode }),
  setCaption: (caption) => set({ caption }),
  toggleLayer: (k) => set({ layers: { ...get().layers, [k]: !get().layers[k] } }),
  command: (c) => set({ cam: { ...c, nonce: ++nonce } }),
  telemetry: (azimuth, distance) => {
    const s = get();
    if (Math.abs(s.azimuth - azimuth) > 0.004 || Math.abs(s.distance - distance) / s.distance > 0.01) set({ azimuth, distance });
  },
  setPanel: (panel) => set({ panel: get().panel === panel ? 'none' : panel }),
  showToast: (toast) => set({ toast }),
  setPage: (page) => {
    set({ page, panel: 'none' });
    try { history.replaceState(null, '', page === 'connectivity' ? '#connectivity' : window.location.pathname + window.location.search); } catch { /* ignore */ }
  },
}));
