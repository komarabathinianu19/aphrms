# AUROV HRMS: final implementation report (Phases 1-4B)

## Read this first
- **No backend test, no Spring boot and no database run has been executed in this environment** (Maven Central and MySQL are unavailable). Every JUnit/Mockito test written in Phases 1-4B is **unexecuted**. The release is a code-complete checkpoint, **not a verified release**. First step on your machine: `cd backend/hrms && ./mvnw test`.
- Executed and passed: frontend `npm ci && npm run build` (every phase, last on 4B); plain-Java harnesses running the real `TaskPolicy`, `EvidenceRules` and `ReportRules` (all periods, custom ranges, generate/receive matrix, unsafe-URL and file rules).
- Blocked by environment: JUnit/Mockito suites, Spring context, MySQL persistence, API and browser tests, XLSX/PDF output (POI/OpenPDF missing offline), and all smoke checks of login, registration/approval, employee management, attendance, face recognition, geolocation, leave, meetings, calendar, announcements, payroll, departments and existing notifications. These modules were not changed by Phases 1-4; no regression was found by reading, but none was tested.

## Workflow summary
Tasks: assign downwards only -> assignee posts progress (optional evidence + Sheets links) -> HOD/TL notified -> completion. Work updates: independent daily logs with optional own-task reference and evidence. Reports: generate a draft snapshot (preview/export never notify) -> explicit "Confirm send" to an allowed recipient -> recipient opens (viewed), acknowledges; sender can revoke.

## Matrices
**Task assignment**: Super Admin -> anyone but self; Admin -> anyone except Super Admin; HOD -> own-department TLs and employees; TL -> own-department employees; Employee -> none. No self, inactive, unapproved or unknown targets; identity is always (type, id).

**Progress/evidence visibility**: assignee; own-department HOD/TL (over lower ranks). Admin/Super Admin: summary only for employee tasks (no notes, updates, evidence, Sheets URLs), full only for their own tasks.

**Notifications**: new task -> assignee. Employee progress/daily update -> all active HOD and TL of the department. Completion of an Admin/Super Admin-assigned task -> HOD/TL plus that assigner (summary text only). Report sent -> recipient only (sender name + period). Preview, export, acknowledge: none. Old stored task notifications are sanitised on read.

**Reports**
| Role | Can generate | Can send to |
|---|---|---|
| Employee | My work | own-department TL/HOD |
| Team Leader | My work, Department (detailed) | own HOD |
| HOD | My work, Department, Summary | Summary and My work: Admin, Super Admin (Department: nobody) |
| Admin | My work, Summary (all or one department ID) | Super Admin |
| Super Admin | My work, Summary | Admin (Summary only) |
Summary reports hold counts/names only (no descriptions, notes, evidence names, Sheets URLs). Notes on summaries and on anything sent to Admin/Super Admin are preset phrases only. A HOD's own "My work" report sent upward contains what the HOD wrote (approved Phase 3 rule).

## Changes in 4B
`ReportService` (unknown `box` -> 400; null body guards), `ReportController` (correct content types, `nosniff`, 409 on duplicate-send race), `reports.jsx` (list loading/error state, revoke confirmation). New `ReportServiceTest` (all roles, two departments: scope, counts, empty range, invalid ranges, recipient matrix, forged recipients/notes, no notification on preview/export, one notification per send, privacy of snapshot/XLSX/stored data, altered IDs, immutable snapshot, role/department change and revoke). Review found no leak in summary generation: summary rows are built from counts only.

## Changed files across handovers
- P1: `TaskPolicy`, `TaskService`, `NotificationService`, `TaskPolicyTest`, `tasks.jsx`.
- P2: `WorkLog`, `WorkLogFile`, repositories, `EvidenceRules`, `WorkLogService`, `WorkLogController`, `EvidenceRulesTest`, `workLogs.jsx`, `SecurityConfig`, `App.jsx`, `employee.jsx`, `notifications.jsx`.
- P3: `Report`, `ReportRepository`, `ReportRules`, `ReportFiles`, `ReportService`, `ReportController`, `ReportTest`, `reports.jsx`, `pom.xml` (OpenPDF 1.3.43, POI 5.4.1), `WorkLogRepository`.
- P4A: `TaskService`, `TaskController`, `WorkLogController`, `EvidenceRules`, `TaskUpdate`, `TaskUpdateRequest`, `TaskUpdateFile`, `TaskUpdateFileRepository`, `TaskServiceTest`, `WorkLogServiceTest`, `EvidenceRulesPhase4Test`, `TaskPolicyTest`, `tasks.jsx`, `workLogs.jsx`, `api/taskApi.js`.
- P4B: listed above, plus `ReportServiceTest`.

## Database (additive only; `ddl-auto=update`)
New tables: `hrms_work_logs`, `hrms_work_log_files`, `hrms_reports`, `hrms_task_update_files`. New nullable column: `hrms_task_updates.sheet_links`. No drops, no data changes. Database name and credentials untouched.
**Upgrade safely**: (1) `mysqldump --single-transaction hrms_db > backup.sql` and keep it off the server; (2) test the new build against a restored copy first; (3) set `max_allowed_packet` to at least 64M (evidence is stored as LONGBLOB, requests up to 55 MB); (4) deploy, check startup log for schema creation; (5) rollback = redeploy old build (new tables/column are ignored by it) or restore `backup.sql`.

## API (all under `/api`, JWT bearer)
- Tasks: `GET /tasks/assignable`, `/tasks/mine`, `/tasks`, `/tasks/team`, `/tasks/{id}`, `/tasks/{id}/updates`; `POST /tasks` (multipart `task` + `files` PDFs); `POST /tasks/{id}/updates` (JSON, or multipart `update` + `files`, with `links`); `PATCH /tasks/{id}/status`; `GET /tasks/{id}/attachments[/{aid}/download]`; `GET /tasks/{tid}/updates/{uid}/files/{fid}`.
- Work logs: `POST /work-logs` (multipart `log` + `files`, `requestKey` idempotent); `GET /work-logs/mine|team?from&to`; `/work-logs/summary?date` (Admin counts); `/work-logs/{id}/files/{fid}`.
- Reports: `POST /reports` `{scope,period,from,to,departmentId}`; `GET /reports?box=drafts|sent|received`; `GET /reports/{id}`, `/{id}/recipients`, `/{id}/file/pdf|xlsx`; `POST /reports/{id}/send|acknowledge|revoke`.
- Notifications: `GET /notifications`, `/notifications/unread-count`; `PATCH /notifications/{id}/read`, `/read-all`.

## Run locally
Backend: `cd backend/hrms`, copy `.env.example` to `.env` with your own values, `./mvnw test` then `./mvnw spring-boot:run` (port 8085). Frontend: `cd hrms-admin-web/hrms-admin-web && npm ci && npm run dev` (set `VITE_API_URL`); build with `npm run build`. If `mvnw` is not executable: `chmod +x mvnw`.

## Security findings / limitations (honest list)
- Evidence checks are structural, not antivirus: PDF scripts inside compressed streams and Excel 4.0 macros in `.xls` can pass. Evidence is stored in the database.
- PDF uses Helvetica: Telugu/Hindi text will not render in PDF (XLSX is fine). XLSX text cells are string-typed, so `=...` is never evaluated; values are not altered.
- No CSV export exists (none was ever present). Department IDs, not names, appear in reports and the admin filter.
- No working-day, leave or holiday calculation; absences are not reported. "This" periods cover the whole calendar period including future days. Reports cover currently active Employee-role staff, so staff who left or changed department mid-period are counted by current state; logs belong to the department at submission.
- Sent report copies remain readable by the recipient after the *sender* changes role; recipient role/department changes revoke access immediately.
- Drafts are never cleaned up; no pagination on task/report/work lists; no employee-wise history view; no PDF preview before upload; task-progress evidence cannot be attached via `PATCH /status`.
- Duplicate open-task check is not safe against truly simultaneous requests (no DB constraint).
- The legacy `README.md` in the web folder describes a demo-data setup and is outdated.
- Responsive layout and accessibility were reviewed in code only (labels, roles, scroll containers); no browser or screen-reader test was done.
