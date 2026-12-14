# AUROV HRMS — Calendar implementation checkpoint

## Status
Calendar-focused source implementation delivered. Not production-certified: full Spring Boot compilation, MySQL schema migration, authenticated API integration, and Vite build could not be completed in this environment. The original archive remains unchanged. Test on a backup/staging database first. Do not replace the working deployment until the acceptance checks pass.

## Existing calendar audit
- The existing React calendar used the real `/api/calendar` Java/MySQL endpoints and was not purely a mock. `hrms_calendar` stored one date per event, two types (`Holiday` and `Event`), a note, creator and optimistic version. Existing entries are preserved; missing new fields are interpreted as published, company-wide, all-day, with the original start date as end date.
- Security configuration and CalendarService restricted writes to Admin only, even though Super Admin needs identical access. The employee portal had no calendar navigation or route. Employee principals use `emp:<id>` while administrator principals use email.
- Weekly off was hardcoded to Tuesday; Sunday was a working day. To avoid changing company policy without approval, that schedule is preserved as the fallback until the administrator publishes an effective-dated rule.
- No draft/publication lifecycle, scoped visibility, recurring weekly-off settings, multi-day events, cancellation history or annual exports were present in the original calendar.
- The backend attendance service records actual IN/OUT punches; no automatic absent-record generation was found in the audited service. There is no Spring Boot LeaveController/LeaveService/leave entity in the supplied backend; the frontend contains mock/fallback leave code. No fabricated personal leave integration has been added.
- WorkLogService had missing-submission counts without calendar-day exemption.

## Implemented in source
- Both Admin and Super Admin manage the same persisted calendar. Employees, HODs and Team Leaders access the same published calendar with read-only permissions and audience filtering, including by direct event ID. Admin-only history and schedule endpoints also validate the active authenticated identity.
- Event categories: public, festival, company and optional holidays; weekly off; special working day; company event, meeting and training. Optional holidays do not automatically exempt attendance/work updates. Meetings are calendar entries, not automatically created meeting-module records.
- Single/multi-day dates; all-day and timed events; description/location; company, department or selected employee audience; draft and published status; cancellation rather than physical deletion. Creator and modifier come from the authenticated identity. Version conflicts, request-key retries and duplicate-event constraints are handled.
- Weekly off schedules with effective dates, configurable weekdays, first/third, second/fourth or alternating Saturdays. Selected individual Saturdays can be represented as one-day Weekly Off entries. Alternating Saturdays use a fixed two-week cycle anchored at 3 January 1970. Schedules persist across calendar years. The next-year preparation button pre-fills the selected schedule and does not save until Publish Schedule is pressed. Special working days override recurring offs; an overlapping published holiday requires explicit confirmation. Adding a holiday overlapping a published special working day requires cancellation of that conflicting special day first.
- Calendar event creation, modification, cancellation and annual draft publication write audit snapshots. Relevant existing HRMS notifications are used for published changes (subject to event notification preference); changed-audience recipients receive an availability update without new restricted details. Cancelled event links can show an unavailable-event message for ordinary users.
- Annual holiday list and batch publishing of annual holiday drafts (drafts starting in the selected year), published PDF/XLSX exports using existing ReportFiles. Recurring weekly offs included in export. Festival dates are never guessed or automatically copied.
- Shared calendar UI for administrator and employee portals: month/week/agenda/year views, date/category/status controls, upcoming lists, responsive scrolling grid, colored categories, event editor and detail dialog, schedule/history dialogs and keyboard focus controls. Refresh on focus, changes and 15-second polling. Existing dashboard calendar uses published upcoming endpoint.
- Working-days API classifies dates by viewer; administrators see the company-wide classification, ordinary users their applicable classification. WorkLogService department/team counts exempt non-working employees who did not submit, while voluntary submissions continue to count. No historical attendance, payroll, leave or stored report records are modified.

## Role permissions
| Capability | Super Admin | Admin | HOD | Team Leader | Employee |
|---|---|---|---|---|---|
| View published authorized calendar / annual export | Yes | Yes | Yes | Yes | Yes |
| Create, edit, publish, cancel | Yes | Yes | No | No | No |
| Manage weekly schedule and annual publication | Yes | Yes | No | No | No |
| View all drafts, cancelled events, history | Yes | Yes | No | No | No |
| View scoped published event | All | All | Own audience | Own audience | Own audience |

## Files changed
Backend paths relative to `backend/hrms/src/main/java/com/hrmsapp/hrms/`:
- Updated: `config/SecurityConfig.java`, `controller/CalendarController.java`, `dto/CalendarRequest.java`, `entity/CalendarEntry.java`, `repository/CalendarRepository.java`, `service/CalendarService.java`, `service/WorkLogService.java`.
- Added: `entity/CalendarSchedule.java`, `entity/CalendarAudit.java`, `repository/CalendarScheduleRepository.java`, `repository/CalendarAuditRepository.java`, `service/CalendarRules.java`.
- Tests: new `CalendarRulesTest.java`, `CalendarServiceTest.java`; updated `WorkLogServiceTest.java` constructor and count contract.
Frontend paths relative to `hrms-admin-web/hrms-admin-web/`:
- Updated `src/calendar.jsx`, `src/api/calendarApi.js`, `src/employee.jsx`, `src/notifications.jsx`, `src/dashboards.jsx`, `src/pages2.jsx`, `src/styles.css`, `src/workLogs.jsx`.
- Added this report. No dependency manifests, ports, credentials, JWT secrets, face models or unrelated modules intentionally changed.

## Database changes
The original project uses `spring.jpa.hibernate.ddl-auto=update`, not Flyway. This implementation retains that mechanism. Backup first and verify Hibernate DDL on a staging copy. No drop/delete SQL is supplied.
- `hrms_calendar`: add nullable end date, category, status, all-day/time fields, location, audience scope and IDs, notification and override flags, modified-by, unique nullable request key and duplicate key. Existing date index and optimistic version retained.
- `hrms_calendar_schedule`: effective date primary key, weekday CSV, Saturday mode, optimistic version.
- `hrms_calendar_audit`: generated primary key, indexed nullable event ID, actor/action/timestamp and before/after snapshots. Audit identifiers remain usable even if an external administrative operation removes a record. No physical foreign keys for audience CSV or audit/event history; normalized audience join tables and controlled migration are a recommended future improvement.
- A full backup and actual MySQL migration verification are mandatory. No live database was accessed. Existing records with NULL new fields are read as legacy entries. Audit history begins with the new implementation; it cannot reconstruct previous edits.

## API reference
All routes under `/api/calendar` require JWT authentication. Mutation/history/schedule configuration/audience list require Admin or Super Admin. Dates are ISO `YYYY-MM-DD` and timed event times are local IST.
| Method | Route | Purpose |
|---|---|---|
| GET | `/` or `/events?from=...&to=...&includeDraft=false` | Authorized date-range events (default current year; max 371 days) |
| GET | `/events/{id}` or `/{id}` | Authorized detail |
| GET | `/month?year=2026&month=12` | Month events |
| GET | `/upcoming` | Published events overlapping next 90 days |
| GET | `/holidays?year=2026` | Published holiday records |
| GET | `/working-days?from=...&to=...` | Date -> working classification map |
| POST | `/events` | Create draft or publish (unique requestKey required) |
| PUT | `/events/{id}` | Update using current version |
| POST | `/events/{id}/publish` | Publish a draft; body `{ "version": 0 }` |
| POST | `/events/{id}/cancel` | Cancel with version; no hard delete |
| DELETE | `/events/{id}?version=0` | Equivalent cancellation |
| GET/PUT | `/weekly-offs` | Read/write effective-dated weekly schedule (admin only) |
| GET | `/history?page=0` | 50 audit records per page (admin only) |
| GET | `/audience` | Active approved employee IDs, names, department IDs (admin only) |
| POST | `/annual/{year}/publish` | Publish holiday drafts starting in year atomically |
| GET | `/export?year=2026&format=pdf` or `xlsx` | Authorized published annual holiday file |

Example POST `/api/calendar/events` body:
```json
{"title":"Company holiday","date":"2027-01-15","endDate":"2027-01-16","category":"COMPANY_HOLIDAY","status":"DRAFT","allDay":true,"scope":"ALL","targetIds":[],"notifyUsers":true,"holidayOverride":false,"note":"Administrator-configured dates","requestKey":"unique-client-generated-uuid"}
```
Example PUT `/api/calendar/weekly-offs` body:
```json
{"effectiveDate":"2027-01-01","days":["SUNDAY"],"saturdayMode":"SECOND_FOURTH","version":null}
```
The sample dates are illustrative, not a verified holiday list. For updates use the version returned by the backend. Scope options: ALL, DEPARTMENTS, USERS (employee database IDs). Errors: 400 invalid input, 401 unauthenticated, 403 insufficient permission, 404 unavailable detail, 409 duplicate/conflict.

## Verification actually executed
- Java 21 compiled `CalendarRules.java`; standalone Java harness executed 9 assertions successfully (original Tuesday, Sunday, second/fourth Saturday, special-day precedence and optional holiday).
- TypeScript JavaScript/JSX parser checked seven changed frontend JS/JSX files: zero syntax errors. This is not a Vite build or browser test.
- Maven wrapper test command attempted; Maven distribution download failed in this runtime. The new JUnit/Mockito tests are supplied but not executed. Java service/controller compilation and Spring context startup remain unverified.
- `npm ci` attempted; dependency installation failed; `npm run build` failed because Vite was not installed. No browser render, actual export, authentication or database runtime test was executed.
- No claims of passing the prior regression suite or the 30 end-to-end acceptance scenarios are made.

## Remaining limitations / next checks
1. Validate complete Maven build, npm build, database DDL/index creation and restart persistence on local Windows/staging MySQL. Confirm actual API date serialization and notifications. Run all 30 acceptance scenarios in supplied request.
2. Check concurrency for overlapping holiday and special-working-day operations across separate administrators; unique keys cover identical newly created events but arbitrary overlapping operations require further database integration testing. Verify legacy duplicate data handling before deployment.
3. Verify work-log counts with department-specific holidays and special working days; existing report exports/sending are unchanged. Personal leave cannot be safely displayed from the supplied mock/fallback leave module. Integrate only once the real authorized leave data source is available.
4. Weekly schedule publication is immediate on explicit save, not a separately persisted draft; annual preparation is a UI draft. No independent annual calendar entity/state; batch publication publishes eligible holiday drafts. No automated festival carry-forward. Schedule rules continue indefinitely until replaced. Department selections use IDs of active approved employee departments, not an independent department backend.
5. Actual attendance remains punch-based. No auto-absence scheduler was found, so there was no such process to patch. The working-days endpoint is available for any future absence/payroll calculation. Historical records are unchanged.
6. Annual exports use the published event list plus generated weekly offs; verify manual/recurring weekly-off overlap presentation and scoped export behavior. No separate calendar export permissions beyond the viewer's existing event visibility.
7. Audit is application-level and transactional; not a cryptographically tamper-evident audit store. Production hardening, indexes on additional query dimensions and foreign-key migration are not certified.

## Local execution (Windows PowerShell)
Extract into a separate folder, retain your existing `.env` / environment settings from the working version, and use the existing DB configuration. Never use the production DB for the first run. From the extracted `hrms app updated` folder:

```powershell
cd .\backend\hrms
.\mvnw.cmd clean test
.\mvnw.cmd spring-boot:run
```
Open another PowerShell terminal from the extracted root:
```powershell
cd .\hrms-admin-web\hrms-admin-web
npm.cmd ci
npm.cmd run build
npm.cmd run dev
```
Use the existing backend port (8085 default) and Vite configuration; use the original `.env.example` as a reference. Before deployment, verify Admin and Super Admin cross-edit, employee/HOD/TL view-only, direct API 403/404, draft privacy, holiday conflict, persistence on restart, scoped notification, annual export and prior modules.
