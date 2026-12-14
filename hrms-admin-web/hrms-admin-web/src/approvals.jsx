// Shared helpers for the Head -> Admin approval trail (leaves and outside-office check-ins).
export const hm = iso => (iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '');
export const when = iso => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

// Who is handling it now, or who decided it.
// x: leave or attendance record. pending/level describe its state; headName is the employee's Department Head.
export function Trail({ x, pending, level, headName }) {
  if (pending) return level === 'admin'
    ? <span><b className="esc">{x.escalatedAt ? 'Escalated to Admin' : 'Sent to Admin'}</b><small className="sub">{x.escalatedAt ? `Head did not respond by ${hm(x.escalatedAt)}` : 'Department Head\u2019s own request'}</small></span>
    : <span><b>With {headName || 'Department Head'}</b><small className="sub">Escalates to Admin at {hm(x.escalateAt)}</small></span>;
  if (x.actionBy) return <span><b>{x.actionBy}</b><small className="sub">{x.actionRole} · {when(x.actionAt)}</small></span>;
  return <span className="muted">-</span>;
}
