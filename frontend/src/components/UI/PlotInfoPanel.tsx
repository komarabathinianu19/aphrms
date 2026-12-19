import { plotsById } from '../../data/plots';
import { useState } from 'react';
import { BookingModal } from './BookingModal';
import { plotPrice } from '../../data/pricing';
import { useStore } from '../../state/store';
import { STATUS_COLORS } from '../MasterPlan/PlotLayer';
import { feetInches, fmt, inr } from '../../utils/format';
import { Icon } from './Icon';

export function PlotDetails({ id, compact }: { id: string; compact?: boolean }) {
  const p = plotsById.get(id)!;
  const command = useStore((s) => s.command);
  const select = useStore((s) => s.select);
  const showToast = useStore((s) => s.showToast);

  const rows: [string, string, boolean?][] = compact ? [] : [['Plot Number', p.number]];
  if (p.areaSqYards != null) rows.push(['Area', `${p.derived.area ? '≈ ' : ''}${fmt(p.areaSqYards, 0)} Sq. Yds (${fmt(p.areaSqFt ?? 0, 0)} Sq. Ft)`, p.derived.area]);
  if (p.dimensionsFt) rows.push(['Dimensions', `${feetInches(p.dimensionsFt[0])} × ${feetInches(p.dimensionsFt[1])}`, p.derived.dimensions]);
  if (!p.isRectangular && p.pdfDimensionLabels.length) rows.push(['PDF-labelled sides', p.pdfDimensionLabels.join(' · ')]);
  if (!p.isRectangular && !p.pdfDimensionLabels.length) rows.push(['Dimensions', 'Not individually labelled in layout PDF']);
  rows.push(['Status', p.status ? p.status[0].toUpperCase() + p.status.slice(1) : 'Not specified in source']);
  if (p.roadWidthFt) rows.push(['Road', `${p.roadWidthFt} ft${p.roadWidthsFt.length > 1 ? ` (also ${p.roadWidthsFt.filter((w) => w !== p.roadWidthFt).join(', ')} ft)` : ''}`, p.derived.road]);
  if (p.facing) rows.push(['Facing', p.facing, p.derived.facing]);
  if (p.customerName) rows.push(['Customer', p.customerName]);
  if (p.bookingStatus) rows.push(['Booking', p.bookingStatus]);
  if (p.villaModel) rows.push(['Villa model', p.villaModel]);
  if (p.notes) rows.push(['Notes', p.notes]);
  const [booking, setBooking] = useState(false);
  const price = plotPrice(p);

  // Book Now is offered for every plot except ones explicitly marked sold / reserved.
  const canBook = p.status !== 'sold' && p.status !== 'reserved';

  const handleBookNow = () => {
    // Fire a custom event so the main site's booking modal picks it up
    window.dispatchEvent(
      new CustomEvent('open3dBooking', {
        detail: { plotNumber: p.number, area: p.areaSqYards }
      })
    );
  };

  return (
    <div className="plot-details">
      <div className="ph">
        <div>
          <small>PLOT</small>
          <h2>{p.number}</h2>
        </div>
        {p.status && <span className="badge" style={{ background: STATUS_COLORS[p.status] }}>{p.status}</span>}
      </div>
      <dl>
        {rows.map(([k, v, d]) => (<div key={k}><dt>{k}</dt><dd>{v}{d && <sup title="Derived from the layout geometry">◆</sup>}</dd></div>))}
      </dl>
      {price.extras.length > 0 && (
        <div className="price-box">
          <p className="price-note-h">Note: extra cost</p>
          <ul className="price-notes">{price.extras.map((e) => <li key={e.note}>{e.note}</li>)}</ul>
        </div>
      )}
      {/* Row 1: VIEW PLOT | CLOSE  (middle copy-link button removed) */}
      <div className="actions">
        <button className="btn gold" onClick={() => command({ kind: 'plot', id, close: true })}>VIEW PLOT</button>
        <button className="btn ghost" onClick={() => select(null)}>CLOSE</button>
      </div>
      {/* Row 2: BOOK NOW full width */}
      {canBook && (
        <div className="actions">
          <button className="btn gold book-now" onClick={handleBookNow}>BOOK NOW</button>
        </div>
      )}
      <p className="plot-visual-disclaimer">
        *Visual representation only (not 100% accurate). Dimensions &amp; boundaries must be verified with sanctioned layout documents.
      </p>
      {booking && <BookingModal plotNumber={p.number} onClose={() => setBooking(false)} />}
    </div>
  );
}
