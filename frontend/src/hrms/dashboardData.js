// Employee codes identify attendance rows. Leave and task rows use numeric IDs.
export function summarize({ employees, attendance, leaves, tasks, payroll, departments, days }) {
  const today = days.at(-1);
  const staff = employees.filter(e => e.active && e.regStatus === 'APPROVED');
  const byCode = new Map(staff.map(e => [e.employeeId, e.id]));
  const checkedIn = new Map(days.map(date => [date, new Map()]));
  for (const record of attendance) {
    const id = byCode.get(record.employeeId);
    if (id != null && record.employeeId && record.employeeId !== '-') checkedIn.get(record.date)?.set(id, record);
  }
  const present = checkedIn.get(today);
  const late = [...present.values()].filter(r => r.late).length;
  const leaveIds = new Set(leaves?.filter(row =>
    row.status === 'Approved' && row.dates.includes(today)
  ).map(row => row.userId));
  const onLeave = leaves && staff.filter(e => !present.has(e.id) && leaveIds.has(e.id)).length;
  const pending = leaves?.filter(row => row.status === 'Pending') || [];
  const open = tasks?.filter(task => task.status === 'PENDING' || task.status === 'IN_PROGRESS');
  const percentage = (value, total) => total ? Math.round(100 * value / total) : 0;
  const names = new Map(departments.map(d => [d.id, d.name]));
  const ids = [...new Set(staff.map(e => e.deptId))];
  const rows = ids.map(id => {
    const members = staff.filter(e => e.deptId === id);
    const memberIds = new Set(members.map(e => e.id));
    const count = members.filter(e => present.has(e.id)).length;
    return {
      id, name: names.get(id) || (id == null ? 'Unassigned' : 'Department ' + id),
      size: members.length, count, attendance: percentage(count, members.length),
      share: percentage(members.length, staff.length),
      open: open?.filter(t => t.assignedToType === 'EMPLOYEE' && memberIds.has(t.assignedTo)).length,
    };
  });
  return {
    staff: staff.length, rows, checkedIn: present.size, late, onTime: present.size - late,
    onLeave, missing: staff.length - present.size - (onLeave || 0),
    waitingAdmin: pending.filter(x => x.level === 'admin').length,
    waitingHead: pending.filter(x => x.level === 'head').length,
    rates: days.map(d => percentage(checkedIn.get(d).size, staff.length)),
    open: open?.length, urgent: open?.filter(t => t.priority === 'URGENT').length,
    net: payroll?.reduce((total, row) => total + Number(row.net), 0),
  };
}
