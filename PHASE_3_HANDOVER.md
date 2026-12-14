# Phase 3 handover: reports, export, send (CHECKPOINT)

## Files
New: `entity/Report`, `ReportRepository`, `ReportRules`, `ReportFiles`, `ReportService`, `ReportController`, `ReportTest`, `src/reports.jsx`.
Changed: `pom.xml` (openpdf 1.3.43, poi-ooxml 5.4.1), `SecurityConfig`, `NotificationService`, `WorkLogRepository`, `App.jsx`, `employee.jsx`, `notifications.jsx`.
Schema (additive): `hrms_reports`.

## API `/api/reports`
POST generate (saves a draft); GET `?box=drafts|sent|received`; GET `/{id}`; GET `/{id}/file/pdf|xlsx`; GET `/{id}/recipients`; POST `/{id}/send|acknowledge|revoke`.

## Semantics
- Asia/Kolkata, Monday-Sunday weeks, calendar quarters, inclusive dates, `app.reports.max-days` (366).
- "This" periods cover the whole calendar period, including future days.
- Updates count by work date; tasks by due date, with status at generation.
- Department/summary reports cover currently active Employee-role staff. No absences or working days are calculated.
- Sent copies are the draft's snapshot. Access is rechecked on open and download.
- Recipients: Employee > own TL/HOD; TL > own HOD; HOD > Admin/Super Admin (no department detail); Admin > Super Admin; Super Admin > Admin (summary only).
- Summary reports and anything sent to Admin allow only preset notes. Own reports shared upward contain whatever the author wrote.

## Tests run
- JUnit: 6 passed, 1 failed. The failure is the XLSX test: the system POI packages here are mismatched (missing XMLBeans class), so **Excel output is unverified**.
- PDF test (header only, using iText 2.1.7 in place of OpenPDF), period and recipient rules passed.
- `npm run build` succeeded.

## Not verified / limits
- Backend not compiled with its real dependencies or run (Maven Central unreachable). Run `./mvnw test` first.
- Not tested: API, MySQL, sharing flow, revoke, notifications, browser, PDF layout.
- PDF uses Helvetica: non-Latin text (e.g. Telugu, Hindi) will not render.
- No CSV. Department IDs shown instead of names; admin filter takes an ID. Drafts are never cleaned up.
- Phase 2 unfinished items (task-progress evidence and links, etc.) remain.

## Phase 4
Not started.
