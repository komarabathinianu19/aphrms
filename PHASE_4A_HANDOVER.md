# Phase 4A handover: tasks, work updates, notifications, security (CHECKPOINT)

## Result in one line
Code reviewed and fixed, frontend builds. **No backend test has been executed**: no Maven/Spring/JUnit is available offline here. Run `./mvnw test` first.

## Defects fixed
1. **Task progress had no evidence or Sheets links** (Phase 2 gap). Added: `POST /api/tasks/{id}/updates` multipart (parts `update` JSON + `files`; JSON-only form still works), `GET /api/tasks/{taskId}/updates/{updateId}/files/{fileId}`. Same rules as work logs (PDF/XLS/XLSX/PNG/JPG/WEBP, macro-free, 5 files, 10 MB each, only `https://docs.google.com/spreadsheets/d/` links, max 10). Validation runs before any write; one transaction. Download needs task access **and** progress-detail access, so Admin/Super Admin get 404 even with direct IDs; mismatched update/file IDs give 404.
2. **Assignment PDFs** only checked the `%PDF-` header; PDFs with `/JavaScript` or `/Launch` are now rejected (same check as evidence).
3. **Super Admin as assignee was ranked as Admin**, so an Admin could read progress detail of a Super Admin's task. Real rank is now looked up.
4. **Concurrent completion / double submit returned 500**: optimistic-lock and unique-key violations now return 409 with a message (TaskController, WorkLogController).
5. Frontend: task detail now has evidence upload (image thumbnails), Sheets links, and shows/download evidence per update; work-update form uses a task picker (open tasks of the caller) instead of a raw ID; task page shows a loading state; download requests no longer send `Accept: application/pdf` (broke non-PDF evidence).

## Verified by reading code (not executed)
- Assignment matrix for 5 roles/2 departments, self/inactive/unapproved/unknown targets, overlapping USER/EMPLOYEE IDs (type is always part of identity); `/assignable` and create use the same `TaskPolicy`.
- Only assignee can update; completed tasks reject a second completion; PENDING cannot jump to COMPLETED; overdue flag; history log.
- Notifications: new task -> assignee; employee progress -> every active HOD and TL of the worker's department, independent of assigner; no Admin notice for progress; completion of an Admin/Super Admin task -> managers + that assigner with a summary-only text; missing TL/HOD is harmless; author never self-notified; old TASK notifications are re-sanitised when read; unread count / mark-read are recipient-type aware; links `/tasks?taskId=`, `/updates?id=`.
- Work logs: independent of tasks, many per day, own history for all roles, optional own-task reference, idempotent `requestKey`, HOD/TL read only own-department employee logs (department at submission), Admin/Super Admin get counts only (`/summary`), own logs always readable.

## Tests added (written, NOT run)
- `TaskServiceTest` (Mockito): role/department/self/inactive rejections, overlapping IDs, assignable lists, assignee-only updates, single completion, notification recipients and summary-only text, missing TL, evidence rejection with nothing saved, privacy for Admin/Super Admin/other departments, altered file/update IDs, role/department change, active-content PDF.
- `WorkLogServiceTest`: notifications to HOD+TL only, duplicate key, foreign task reference, team/summary access, file download access.
- `EvidenceRulesPhase4Test`, extra cases in `TaskPolicyTest`.

## Tests actually run
- `npm ci && npm run build`: succeeded.
- A plain-Java harness executing the real `EvidenceRules` and `TaskPolicy` (unsafe Sheets URLs incl. userinfo/subdomain/port/path traversal, PDF script/launch, disguised files, overlapping IDs, log access): **passed**.
- JUnit/Mockito tests, Spring wiring, MySQL, API and browser: **not run**. The changed Spring classes were only syntax-scanned with javac (no syntax errors; Spring symbols unresolved offline). The new test classes are uncompiled and may need small fixes (e.g. Mockito mocking of `Employee`/`User`).

## Schema (additive, ddl-auto=update)
New table `hrms_task_update_files`; new nullable column `hrms_task_updates.sheet_links`. No drops. MySQL `max_allowed_packet` should be at least 16 MB.

## Changed files
Backend: `TaskService`, `TaskController`, `WorkLogController`, `EvidenceRules`, `TaskUpdate`, `TaskUpdateRequest`; new `TaskUpdateFile`, `TaskUpdateFileRepository`. Tests: `TaskServiceTest`, `WorkLogServiceTest`, `EvidenceRulesPhase4Test` (new), `TaskPolicyTest`. Frontend: `tasks.jsx`, `workLogs.jsx`, `api/taskApi.js`.

## Known gaps / remaining for 4B
- [ ] Run `./mvnw test`; fix compile or test failures; then boot with a throw-away MySQL and exercise: assign with PDF, progress with evidence, completion notifications, downloads as each role.
- [ ] Browser check: task modal evidence flow, `/tasks?taskId=` and `/updates?id=` deep links for every role, Admin/Super Admin dashboards (`dashboards.jsx` not reviewed here: confirm it only uses `/work-logs/summary` and task counts).
- [ ] Not done: no cross-request locking beyond `@Version`; no pagination; no employee-wise history view; no PDF preview before upload; evidence files are not virus-scanned (PDF scripts inside compressed streams and Excel 4.0 macros in `.xls` can still pass).
- [ ] Task-progress evidence cannot be attached through the status-only `PATCH /{id}/status`.
- [ ] Work-log visibility is keyed to the department at submission; an employee who changes department keeps old logs visible to the old managers.
- [ ] Phase 3 items untouched: report export/sharing verification, XLSX output, report notifications, final regression and release.
