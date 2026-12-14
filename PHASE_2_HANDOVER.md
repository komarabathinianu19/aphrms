# Phase 2 handover: work updates and evidence (CHECKPOINT, not complete)

## Files
New: entity `WorkLog`, `WorkLogFile`; repositories for both; `EvidenceRules`, `WorkLogService`, `WorkLogController`, `EvidenceRulesTest`, `src/workLogs.jsx`.
Changed: `TaskPolicy`, `SecurityConfig`, `App.jsx`, `employee.jsx`, `notifications.jsx`.

## Schema (additive, created by ddl-auto=update)
`hrms_work_logs`, `hrms_work_log_files` (LONGBLOB).

## API `/api/work-logs`
- `POST` multipart: JSON part `log` (with `requestKey`), optional `files`. A repeated key returns the first record.
- `GET /mine?from&to`; `GET /team?from&to` (HOD/TL); `GET /summary?date` (Admin counts only, for Phase 3)
- `GET /{logId}/files/{fileId}`
No edit or delete: submissions are immutable.
Limits: `app.evidence.max-files`, `max-file-bytes`, `max-total-bytes` (the UI hardcodes 5 and 10 MB).

## Rules
Only Employee-role logs are shared, with the HOD/TL of the department at submission. HOD, TL, Admin and Super Admin logs are owner-only.

## Tests actually run
- 4 JUnit tests passed (assignment/privacy policy, log access, file rejection, link validation).
- `npm run build` succeeded.

## Not verified
- Backend not compiled or run (Maven Central unreachable). Run `./mvnw test` first.
- Not run: API, MySQL persistence, rollback, duplicate, notification and browser tests.
- Valid XLS/XLSX/image samples not tested. File checks are not antivirus: PDF scripts in compressed streams and Excel 4.0 macros in .xls can pass.
- Check MySQL `max_allowed_packet` is at least 16 MB.

## Unfinished in Phase 2
- [ ] Evidence and Sheets links on assigned-task progress updates
- [ ] Task picker (currently a task ID field), employee-wise history view, pagination
- [ ] PDF preview before upload (images only now)
- [ ] Optional manager feedback

## Phase 3 (not started)
Export and send reports.
