import { useEffect, useState } from 'react';
import { monthName } from './api/payrollApi';
import { split } from './payslipPdf';
import './earnings.css';

const inr = v => '₹' + Math.round(Number(v || 0)).toLocaleString('en-IN');
const point = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return `${120 + r * Math.cos(a)} ${120 + r * Math.sin(a)}`; };

export default function Earnings({ r }) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const total = Number(r.daysInMonth), done = r.month === today.slice(0, 7) ? Number(today.slice(8)) - 1 : total;
  const earned = Math.max(0, Math.min(Number(r.net), Number(r.perDaySalary) * done - Number(r.deduction)));
  const final = done === total ? Number(r.net) : earned;
  const [shown, setShown] = useState(0), [pick, setPick] = useState(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(final); return; }
    let frame, start;
    const tick = t => { start ??= t; const k = Math.min(1, (t - start) / 1400); setShown(final * (1 - (1 - k) ** 3)); if (k < 1) frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [final]);

  const date = d => `${r.month}-${String(d).padStart(2, '0')}`;
  const state = d => r.absentDays?.includes(date(d)) ? 'absent' : r.lateDays?.some(l => l.date === date(d)) ? 'late' : d <= done ? 'earned' : 'ahead';
  const label = { absent: 'Absent, one day cut', late: 'Came in late', earned: 'Earned', ahead: 'Still to come' };
  const parts = split(r.monthlySalary);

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
        <div><strong>{inr(shown)}</strong><span>earned in {monthName(r.month)}</span><small>{done} of {total} days</small></div>
      </div>
      <div className="earn-info">
        <h3>{pick ? `Day ${pick}: ${label[state(pick)]}` : `You earn ${inr(r.perDaySalary)} a day`}</h3>
        <p>{Number(r.deduction) > 0 ? `${inr(r.deduction)} has been cut this month.` : 'Nothing has been cut this month.'} Expected net pay is {inr(r.net)}.</p>
        <dl>
          {[['Basic (50%)', parts.basic], ['House rent allowance (25%)', parts.hra], ['Other allowances (25%)', parts.other]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{inr(v)}</dd></div>)}
        </dl>
      </div>
    </section>
  );
}
