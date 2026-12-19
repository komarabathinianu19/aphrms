import test from 'node:test';
import assert from 'node:assert/strict';
import { summarize } from '../src/hrms/dashboardData.js';

const days = ['2026-12-17', '2026-12-18'];
const input = {
  days,
  employees: [1, 2, 3, 4].map(id => ({
    id, employeeId: 'E' + id, deptId: 1, active: id !== 4, regStatus: 'APPROVED',
  })),
  attendance: ['E1', 'E1', 'E4', '-'].map(employeeId => ({ employeeId, late: true, date: days[1] })),
  leaves: [
    { userId: 1, status: 'Approved', dates: days },
    { userId: 2, status: 'Approved', dates: ['2026-12-17', '2026-12-19'] },
    { userId: 3, status: 'Approved', dates: days },
  ],
  tasks: [
    { assignedToType: 'USER', assignedTo: 1, status: 'PENDING', priority: 'HIGH' },
    { assignedToType: 'EMPLOYEE', assignedTo: 1, status: 'COMPLETED', priority: 'URGENT' },
    { assignedToType: 'EMPLOYEE', assignedTo: 2, status: 'IN_PROGRESS', priority: 'URGENT' },
  ],
  departments: [{ id: 1, name: 'Sales' }],
  payroll: [{ net: '500' }, { net: 350 }],
};

test('attendance uses active staff and distinct employees on exact leave dates', () => {
  const c = summarize(input);
  assert.deepEqual([c.staff, c.checkedIn, c.onLeave, c.missing], [3, 1, 1, 1]);
  assert.deepEqual(c.rates, [0, 33]);
  assert.equal(c.rows[0].attendance, 33);
});

test('completed tasks and matching admin IDs do not inflate department work', () => {
  const c = summarize(input);
  assert.deepEqual([c.open, c.urgent, c.rows[0].open], [2, 1, 1]);
  assert.equal(c.net, 850);
});

test('unavailable data is distinct from a real zero', () => {
  const c = summarize({ ...input, payroll: null, leaves: null, tasks: null });
  assert.equal(c.net, undefined);
  assert.equal(c.open, undefined);
  assert.equal(c.onLeave, null);
  assert.equal(c.checkedIn, 1);
});
