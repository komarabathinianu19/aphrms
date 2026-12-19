import jsPDF from 'jspdf';
import { monthName, thisMonth } from './api/payrollApi';

export const COMPANY = { name: 'AUROV PROJECTS', address: '1st Floor, Sanvi Yamuna Pride, Madhapur, Hyderabad - 500081', logo: '/hrms/aurov-logo.png' };

/** Basic 50%, HRA 25%, other allowances the rest (25%), so the three always add up to the salary */
export function split(salary) {
  const p = Math.round(Number(salary || 0) * 100), basic = Math.round(p * 0.5), hra = Math.round(p * 0.25);
  return { basic: basic / 100, hra: hra / 100, other: (p - basic - hra) / 100 };
}

const money = v => '₹' + Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ONES = 'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' ');
const TENS = ' . Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety'.split(' ').filter(Boolean);
const two = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10) - 1] + (n % 10 ? '-' + ONES[n % 10] : '');
function words(n) {
  for (const [size, label] of [[1e7, 'Crore'], [1e5, 'Lakh'], [1e3, 'Thousand'], [100, 'Hundred']]) {
    if (n >= size) return `${words(Math.floor(n / size))} ${label}${n % size ? ' ' + words(n % size) : ''}`;
  }
  return two(n);
}
const inWords = v => { const p = Math.round(Number(v) * 100), paise = p % 100; return `Indian Rupee ${words(Math.floor(p / 100))}${paise ? ` and ${two(paise)} Paise` : ''} Only`; };

const dataUrl = async url => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url);
  const blob = await res.blob();
  return new Promise(done => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(blob); });
};

export async function payslipPdf(r) {
  if (r.month >= thisMonth()) return; // payslips exist only for completed months
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  for (const [file, style] of [['pay-regular.ttf', 'normal'], ['pay-bold.ttf', 'bold']]) {
    doc.addFileToVFS(file, (await dataUrl('/hrms/' + file)).split(',')[1]);
    doc.addFont(file, 'pay', style);
  }
  const text = (s, x, y, size = 9.5, color = 30, bold = false, align = 'left') => {
    doc.setFont('pay', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(color);
    doc.text(String(s ?? '-'), x, y, { align });
  };
  const line = (x1, y, x2, dash) => { doc.setDrawColor(200).setLineDashPattern(dash ? [1, 1] : [], 0).line(x1, y, x2, y); doc.setLineDashPattern([], 0); };
  const box = (x, y, w, h) => doc.setDrawColor(215).roundedRect(x, y, w, h, 2.5, 2.5, 'S');

  try { doc.addImage(await dataUrl(COMPANY.logo), 'PNG', 14, 11.5, 24.4, 17.0); } catch { /* logo is optional */ }
  text(COMPANY.name, 42, 18, 14, 30, true);
  text(COMPANY.address, 42, 23.5, 8, 110);
  text('Payslip For the Month', 196, 16, 9, 110, false, 'right');
  text(monthName(r.month), 196, 22, 12, 20, true, 'right');
  line(14, 30, 196);

  text('EMPLOYEE SUMMARY', 16, 40, 9, 90, true);
  [['Employee Name', r.name], ['Employee ID', r.employeeId], ['Pay Period', monthName(r.month)],
    ['Pay Date', r.paidAt ? r.paidAt.slice(0, 10).split('-').reverse().join('/') : 'Not paid yet']]
    .forEach(([k, v], i) => { const y = 48 + i * 7.5; text(k, 16, y, 9.5, 120); text(':', 52, y); text(v, 56, y); });

  const lop = Number(r.deductionDays || 0);
  const gross = Number(r.grossAccrued ?? r.monthlySalary);
  doc.setFillColor(236, 252, 241).roundedRect(130, 36, 66, 22, 2.5, 2.5, 'F');
  doc.setFillColor(92, 200, 110).rect(135, 41, 1, 12, 'F');
  box(130, 36, 66, 40);
  text(money(r.net), 139, 47, 17);
  text('Total Net Pay', 139, 53, 9, 110);
  line(135, 60, 191, true);
  [['Paid Days', r.payableDays ?? Number(r.daysInMonth) - lop], ['LOP Days', lop]].forEach(([k, v], i) => { const y = 66 + i * 6.5; text(k, 136, y, 9.5, 120); text(':', 168, y); text(v, 172, y); });

  const a = split(gross);
  const earn = [['Basic', a.basic], ['House Rent Allowance', a.hra], ['Other Allowances', a.other]];
  const cut = [['Income Tax', 0], ['Provident Fund', 0], ['Loss of Pay', r.deduction]];
  doc.setFillColor(248, 248, 249).rect(14.3, 123, 181.4, 9.7, 'F');
  box(14, 87, 182, 46);
  [[18, 101, 'EARNINGS', earn, 'Gross Earnings', gross], [109, 192, 'DEDUCTIONS', cut, 'Total Deductions', r.deduction]]
    .forEach(([x, right, title, rows, total, sum]) => {
      text(title, x, 94, 9, 40, true); text('AMOUNT', right, 94, 9, 40, true, 'right'); line(x, 97.5, right, true);
      rows.forEach(([k, v], i) => { const y = 104 + i * 7.5; text(k, x, y); text(money(v), right, y, 9.5, 20, true, 'right'); });
      text(total, x, 129, 9.5, 30, true); text(money(sum), right, 129, 9.5, 20, true, 'right');
    });

  doc.setFillColor(236, 252, 241).rect(155, 141.3, 40.7, 13.4, 'F');
  box(14, 141, 182, 14);
  text('TOTAL NET PAYABLE', 18, 147, 9.5, 20, true);
  text('Gross Earnings - Total Deductions', 18, 152, 8.5, 110);
  text(money(r.net), 175.5, 149.5, 11, 20, true, 'center');
  text(`Amount In Words : ${inWords(r.net)}`, 196, 164, 8.5, 60, false, 'right');
  line(14, 170, 196);
  text('-- This is a system-generated document. --', 105, 180, 8, 120, false, 'center');
  doc.save(`payslip-${String(r.employeeId).replace(/[^\w-]/g, '') || 'staff'}-${r.month}.pdf`);
}