/** 36.25 ft -> 36'-3" */
export function feetInches(ft: number) {
  let f = Math.floor(ft + 1e-6);
  let i = Math.round((ft - f) * 12);
  if (i === 12) { f += 1; i = 0; }
  return i === 0 ? `${f}'` : `${f}'-${i}"`;
}
export const fmt = (n: number, d = 0) => n.toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d });
export const inr = (n: number) => '₹ ' + n.toLocaleString('en-IN');
