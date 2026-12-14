# Phase 1 handover: tasks, permissions, notifications (14 Dec 2026)

## Changed files (backend/hrms, hrms-admin-web)
- `service/TaskPolicy.java` (new): assignment, oversight and privacy rules.
- `service/TaskService.java`: rules enforced; summary-only monitoring; HOD + Team Leader notifications; duplicate check; start required before completion.
- `service/NotificationService.java`: old TASK notifications are sanitised when read (stored rows unchanged).
- `test/.../TaskPolicyTest.java` (new)
- `src/tasks.jsx`: summary-view notice, "Mark completed" only when in progress, monitoring caption.

## API changes (no schema changes)
- HOD assignment is now own department, Team Leaders and Employees only (was cross-department, including HODs).
- Task responses add `detailVisible`; `completionNote` is omitted when false, and `updates` is empty.
- `GET /api/tasks/{id}/updates` returns 403 to monitoring-only viewers.
- Creating an identical open task returns 409; PENDING -> COMPLETED returns 400.
- Team Leaders no longer see their HOD's tasks in the department view.

## Tests actually run
- TaskPolicyTest (JUnit, two departments): 2 passed. It covers the policy class only.
- `npm run build`: succeeded (large-chunk warning).

## Not verified / blockers
- Backend did NOT compile or run here: Maven Central is unreachable. Run `./mvnw test` first.
- Not run: API, ID-tampering, notification routing, browser/responsive and regression tests.
- Duplicate check is not safe against truly simultaneous requests (would need a DB constraint).
- JWT/security config, taskApi.js and role navigation were not re-audited in depth.
- No UI redesign was done.

## Setup
Real `.env` files are excluded. Restore your own, using the `.env*.example` files as a guide.

## Manual checks
1. Each role's recipient dropdown, plus a forged `assignedTo` in another department.
2. Employee update: HOD and TL notified, Admin not. Completion: only the assigning Admin also notified, without the note.
3. Admin opens an employee task and an old task notification: no progress text.

## Phase 2
Not started.
