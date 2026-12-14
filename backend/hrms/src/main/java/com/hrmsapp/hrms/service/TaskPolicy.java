package com.hrmsapp.hrms.service;

/** Pure task permission and privacy rules. Ranks: Super Admin 5, Admin 4, HOD 3, Team Leader 2, Employee 1. */
public final class TaskPolicy {

    public record Person(boolean employee, Long id, int rank, Long deptId) {}

    private TaskPolicy() {}

    public static int rankOf(String jobRole) {
        if ("Department Head".equalsIgnoreCase(jobRole)) return 3;
        if ("Team Leader".equalsIgnoreCase(jobRole)) return 2;
        return 1;
    }

    private static boolean same(Person a, Person b) {
        return a.employee() == b.employee() && a.id().equals(b.id());
    }

    private static boolean sameDept(Person a, Person b) {
        return a.deptId() != null && a.deptId().equals(b.deptId());
    }

    public static boolean mayAssign(Person from, Person to) {
        if (same(from, to)) return false;
        return switch (from.rank()) {
            case 5 -> true;
            case 4 -> to.rank() < 5;
            case 3, 2 -> to.employee() && to.rank() < from.rank() && sameDept(from, to);
            default -> false;
        };
    }

    /** HOD / Team Leader over a lower-ranked person of their own department. */
    public static boolean oversees(Person viewer, Person worker) {
        return viewer.employee() && worker.employee() && viewer.rank() >= 2
                && viewer.rank() > worker.rank() && sameDept(viewer, worker);
    }

    /** Only rank 1 (employee) logs are shared, with HOD / Team Leader of the department at submission. */
    public static boolean canReadLog(Person viewer, boolean owner, int ownerRank, Long logDeptId) {
        return owner || (ownerRank == 1 && viewer.employee() && viewer.rank() >= 2
                && viewer.deptId() != null && viewer.deptId().equals(logDeptId));
    }

    /** May the viewer read progress text and completion notes of the assignee's task? */
    public static boolean seesDetail(Person viewer, Person assignee) {
        return same(viewer, assignee) || oversees(viewer, assignee)
                || (!assignee.employee() && viewer.rank() >= 4);
    }
}
