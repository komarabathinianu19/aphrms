import { useRef } from 'react';
import { useStore } from '../../state/store';
import { PlotDetails } from './PlotInfoPanel';

/** Slide-up sheet; the 3D scene stays visible above it (camera view-offset keeps the plot in sight). Swipe down to close. */
export function MobileBottomSheet({ id }: { id: string }) {
  const select = useStore((s) => s.select);
  const y0 = useRef<number | null>(null);
  const el = useRef<HTMLDivElement>(null);
  return (
    <div ref={el} className="sheet ui" role="dialog" aria-label="Plot information"
      onTouchStart={(e) => { y0.current = e.touches[0].clientY; }}
      onTouchMove={(e) => { if (y0.current != null && el.current) { const d = Math.max(0, e.touches[0].clientY - y0.current); el.current.style.transform = `translateY(${d}px)`; } }}
      onTouchEnd={(e) => {
        if (el.current) { const d = e.changedTouches[0].clientY - (y0.current ?? 0); el.current.style.transform = ''; if (d > 90) select(null); }
        y0.current = null;
      }}>
      <div className="grab" />
      <PlotDetails id={id} compact />
    </div>
  );
}
