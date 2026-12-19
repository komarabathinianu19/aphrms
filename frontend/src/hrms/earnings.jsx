import { useEffect, useState } from 'react';
import { monthName } from './api/payrollApi';
import { split } from './payslipPdf';
import './earnings.css';

const inr = v => '₹' + Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const point = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return `${120 + r * Math.cos(a)} ${120 + r * Math.sin(a)}`; };

export default function Earnings({ r }) {
  const total = Number(r.daysInMonth);
  const final = Number(r.earnedSalary ?? r.net);
  const breakdownAvailable = !!r.dayStatuses;
  const [shown, setShown] = useState(0), [pick, setPick] = useState(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(final); return; }
    let frame, start;
    const tick = t => { start ??= t; const k = Math.min(1, (t - start) / 1400); setShown(final * (1 - (1 - k) ** 3)); if (k < 1) frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [final]);

  const date = d => `${r.month}-${String(d).padStart(2, '0')}`;
  const state = d => {
    const status = r.dayStatuses?.[date(d)];
    if (status === 'PRESENT') return r.lateDays?.some(l => l.date === date(d)) ? 'late' : 'earned';
    return ({ PAID_OFF: 'off', PAID_LEAVE: 'leave', ABSENT: 'absent',
      AWAITING_CHECK_IN: 'waiting', BEFORE_JOINING: 'before', FUTURE: 'ahead' })[status] || 'unknown';
  };
  const label = { absent: 'Absent · no salary', late: 'Checked in late', earned: 'Checked in',
    off: 'Paid holiday / weekly off', leave: 'Approved paid leave', waiting: 'Awaiting check-in',
    before: 'Before joining', ahead: 'Still to come', unknown: 'No stored daily breakdown' };
  const parts = split(r.grossAccrued ?? r.monthlySalary);

  return (
    <section className="earn">
      <div className="earn-ring">
        <svg viewBox="0 0 240 240" role="group" aria-label={`Day by day earnings for ${monthName(r.month)}`}>
          {Array.from({ length: total }, (_, i) => (
            <path key={i} tabIndex={0} className={state(i + 1)} style={{ animationDelay: `${i * 40}ms` }}
              d={`M ${point(i * 360 / total + 1.5, 108)} A 108 108 0 0 1 ${point((i + 1) * 360 / total - 1.5, 108)}`}
              aria-label={`Day ${i + 1}: ${label[state(i + 1)]}`}
              onMouseEnter={() => setPick(i + 1)} onFocus={() => setPick(i + 1)} onClick={() => setPick(i + 1)} />
          ))}
        </svg>
        <div><strong>{inr(shown)}</strong><span>earned in {monthName(r.month)}</span><small>{r.payableDays ?? "—"} of {total} payable days</small></div>
      </div>
      <div className="earn-info">
        <h3>{pick ? `Day ${pick}: ${label[state(pick)]}` : `You earn ${inr(r.perDaySalary)} a day`}</h3>
        <p>{Number(r.deduction) > 0 ? `${inr(r.deduction)} has been cut this month.` : 'Nothing has been cut this month.'} Earned salary is {inr(final)}.</p>
        {!breakdownAvailable && <p>Daily attendance breakdown was not stored for this older paid month.</p>}
        <dl>
          {[['Accrued basic (50%)', parts.basic], ['Accrued house rent allowance (25%)', parts.hra], ['Accrued other allowances (25%)', parts.other]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{inr(v)}</dd></div>)}
        </dl>
      </div>
    </section>
  );
}
