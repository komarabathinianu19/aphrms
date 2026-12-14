# AUROV HRMS — Meeting Management implementation report

**Delivery:** Integrated source-code checkpoint based on `AUROV_HRMS_Announcement_Checkpoint.zip`. Previous Calendar, Announcement, Task, Work Update, Report and other modules are retained. Full dependency-backed builds and live integration testing remain required. No production database or server was modified.

## Existing module audit

The previous meeting module restricted scheduling to Super Admin, offered Admin and HOD participant selection, notified only Admin participants, lacked an employee portal meeting route, and computed all past meetings as held even without explicit completion. It lacked independent RSVP, attendance, withdrawal, recurrence, reminders and confidentiality. Two old frontend implementations were replaced with exports of a shared meeting page. Existing account, task, notification, calendar and report infrastructure is reused.

## Implemented source changes

- Shared five-role meeting UI: explicit audience selection, automatic count and conflict preview, draft/scheduling, search, filters and responsive cards. Company, employee, single/multiple department, role and individual audiences are supported where permitted.
- Existing meeting and participant entities extended without destructive changes. Distinguishes USER and EMPLOYEE IDs, recognizes historical ADMIN/HOD participant types, retains legacy rows. Organizer is excluded from self-invitations and has access as owner.
- Lifecycle DRAFT, SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED. Explicit start/complete; elapsed meetings display pending closure. Locked management operations, optimistic edit versions, idempotency keys, cancellation and revision history.
- Online, in-person, hybrid, type, agenda, priority, location and validated HTTPS links. RSVP deadline, optional RSVP, confidentiality, IST same-day start/end.
- Individual Accepted/Declined/Tentative RSVP; separate meeting attendance. Significant time changes reset applicable RSVP. Participant changes retain withdrawn records and revoke access. Logistics changes notify applicable invitees.
- Existing notification service reused for invitations, updates, rescheduling, withdrawal, cancellation, reminders, request workflow and minutes. Confidential previews are generic; meeting notification opens matching ID. Uses MEETING and MEETING_REQUEST notification categories with event-specific titles.
- Bounded recurrence: daily, weekly, biweekly, monthly, quarterly; 2–52 occurrences, maximum two years. Separate RSVP, attendance and reminder state per occurrence. Series retry keys prevent repeat creation. Single-occurrence editing/cancellation is supported.
- Persisted per-participant reminder marker, periodic scheduler and row locking. Declined, withdrawn or ineligible recipients excluded. One configurable reminder interval per occurrence, default 15 minutes.
- Employee meeting requests to eligible same-department HOD only, manager decision, alternative proposal, employee cancellation/acceptance, and idempotent conversion to a confidential official meeting. Conversion does not occur until manager scheduling.
- Meeting attendance statuses, free-text draft/published minutes, notification and revision history. No change to office attendance/payroll.
- Meeting action items call existing TaskService and TaskPolicy to create a linked task with existing task notification. Assignee must be an eligible participant and authorized task target. Linked task status is displayed; no duplicate task infrastructure.
- Private database BLOB attachments, authenticated download, five-file/10 MB each/50 MB total limits; PDF, Excel, Word, PowerPoint, JPEG, PNG and WEBP structural validation, multi-select/drop upload, draft removal. Structural validation is not antivirus scanning.
- Confidential nonparticipant Admin/Super Admin schedule metadata redacted. Detail, join link, minutes, files and audit remain restricted. Confidentiality cannot be changed after publication, to protect historical content.
- Company calendar frontend overlays linked authorized backend meetings; cancelled/draft/restricted metadata omitted. No duplicate company calendar records or new company calendar write permissions. Overlay failure does not block company calendar data.
- Dashboard upcoming widgets; period-based PDF/XLSX schedule and participation exports through existing ReportFiles. Reports exclude confidential discussion details and titles.

## Final permission matrix (implemented in source)

| Organizer | Super Admin | Admin | HOD | TL | Employee |
|---|---|---|---|---|---|
| Super Admin | Other eligible accounts | All | All | All | All |
| Admin | Invitation allowed | Other eligible accounts | All | All | All |
| HOD | No | No | No | Own department | Own department |
| Team Leader | No | No | No | No | No |
| Employee | No | No | Request own department | No | No |

Both administrative roles manage standard meetings. Confidential management is owner-only; invited participants have access to authorized content and their own RSVP. HOD manages their own meetings within original department scope. Team Leaders and Employees cannot schedule or manage meetings. Team Leaders retain participant access and their separate Task Management permissions. Task assignment remains separately authorized; Admin cannot assign a task to Super Admin. Employee login uses jobRole to distinguish HOD, Team Leader and Employee UI capabilities; backend derives actual role and identity from JWT/database. Direct manager mapping is not available, so requests are same-department rather than named reporting-line restricted.

## Source changes

Backend path `backend/hrms/src/main/java/com/hrmsapp/hrms`:
- Modified: `config/SecurityConfig.java`, `controller/MeetingController.java`, `dto/MeetingRequest.java`, `entity/Meeting.java`, `entity/MeetingParticipant.java`, `repository/MeetingRepository.java`, `service/MeetingService.java`, `service/NotificationService.java`.
- Added: `entity/MeetingRevision.java`, `entity/EmployeeMeetingRequest.java`, `entity/MeetingAttachment.java`, `entity/MeetingActionItem.java` and their four corresponding repository classes; `service/MeetingRules.java`, `service/MeetingFileRules.java`, `service/MeetingScheduler.java`, `service/EmployeeMeetingRequestService.java`.
- Added `src/test/java/com/hrmsapp/hrms/service/MeetingRulesTest.java`.

Frontend path `hrms-admin-web/hrms-admin-web/src`:
- Added `meetings.jsx`, `meetings.css`.
- Modified `api/meetingApi.js`, `App.jsx`, `employee.jsx`, `calendar.jsx`, `dashboards.jsx`, `notifications.jsx`, `pages2.jsx`, `pages.jsx`.

## Database changes

Retained existing Hibernate `ddl-auto=update` approach. No destructive migration or production schema execution. Test generated DDL on a database copy first. Existing `hrms_meetings` gains nullable organizer, lifecycle, meeting type/mode/link/location/agenda, priority/confidentiality, RSVP, reminder, request/series key, occurrence number, revision, start/cancel timestamps and minutes fields. `hrms_meeting_participants` gains withdrawal, RSVP/timestamp/reason, attendance/remarks and reminder revision. Existing typed participant uniqueness is retained. New JPA tables: `hrms_meeting_revisions`, `hrms_employee_meeting_requests`, `hrms_meeting_attachments`, `hrms_meeting_action_items`. Unique request keys and linked task ID support idempotency; revision, attachment and action item reference meeting IDs. Verify schema generation and add formal versioned migrations before production if required by deployment standards.

## REST API contract

All paths relative to `/api/meetings`, requiring existing JWT. Server checks role, active/approved account, ownership and scope.

| Method and path | Purpose |
|---|---|
| GET `/` (`from`, `to` optional) | Authorized meetings / redacted admin schedule |
| GET `/participants` (`meetingId` optional) | Organizer-scoped directory |
| POST `/preview` (`exclude` optional) | Audience count and conflict preview |
| POST `/` | Draft or schedule; requestKey required |
| PUT `/{id}` | Edit/reschedule or publish draft; latest version required |
| GET `/{id}` | Authorized meeting details |
| POST `/series/preview`, `/series` | `{meeting,repeat,count}` |
| POST `/{id}/rsvp` | `{response,reason}` own RSVP |
| PATCH `/{id}/start`, `/complete`, `/cancel` | Lifecycle; optional cancellation reason |
| PUT `/{id}/attendance` | `{participantKey,status,remarks}` |
| PUT `/{id}/minutes` | `{content,publish}` |
| GET `/{id}/history` | Manager-only audit |
| GET, POST `/{id}/attachments` | List/upload multipart file |
| GET, DELETE `/{id}/attachments/{fileId}` | Authorized download/draft removal |
| GET, POST `/{id}/actions` | View/add action items |
| POST `/{id}/actions/{actionId}/task` | Link task through TaskService |
| GET `/requests`, `/requests/managers` | Request list and eligible managers |
| POST `/requests` | Employee request creation |
| PUT `/requests/{id}` | Decision/cancel/alternative; latest version |
| POST `/requests/{id}/convert` | Schedule accepted request |
| GET `/report?from=YYYY-MM-DD&to=YYYY-MM-DD&format=pdf|xlsx` | Authorized schedule export |

Meeting request body fields: `title,date,startTime,endTime,description,version,audience,departmentIds,roles,individualKeys,meetingType,mode,location,platform,joinLink,agenda,priority,confidential,rsvpRequired,rsvpDeadline,reminderMinutes,draft,requestKey,confirmConflicts`. Audience enum: ALL, EMPLOYEES, DEPARTMENT, DEPARTMENTS, ROLES, INDIVIDUALS. Individual keys USER:1 / EMPLOYEE:1. Mode enum IN_PERSON, ONLINE, HYBRID. Reminder values -1 none, 0,5,15,30,60,1440 minutes. Recurrence enum DAILY, WEEKLY, BIWEEKLY, MONTHLY, QUARTERLY. Request body for employee request: managerId,title,purpose,preferredAt,alternativeAt,priority,requestKey; decision: status,response,alternativeAt,version. Action item body: title,description,assigneeKey,priority,dueDate,requestKey.

## Actual verification

- Java 21 compiled independent meeting rules and ran **31 standalone assertions**, all passed. Covers organizer matrix, typed IDs, department scope, HTTPS, overlaps, recurrence bounds. Equivalent JUnit tests included; JUnit itself not run.
- Java meeting source compiled against lightweight local API stubs and existing account/entity classes, not actual dependency-backed Spring/Hibernate build.
- **24 simulated service assertions** passed using actual MeetingService logic, in-memory repository proxies, stub calendar/notification/framework services. Covers audience eligibility, permissions, draft privacy, notifications captured, individual RSVP, attendance separation, withdrawal access denial, admin redaction, idempotency, cancellation, recurrence and audits. Does not prove actual transactions, locking, notification delivery or MySQL persistence.
- Nine changed JS/JSX files parsed/transpiled without errors using TypeScript transpileModule. Not equivalent to Vite bundling or browser tests.
- Attempted Maven test: failed before project build because Maven wrapper distribution could not be downloaded. Attempted npm ci offline: missing cached yallist package. Complete Spring Boot compile, JUnit tests, Vite build and live MySQL/JWT/browser workflow verification remain unexecuted.
- No production deployment or database modification. Existing unrelated modules remain in source; full regression tests not executed.

## Remaining limitations and priorities

1. Series-wide edit/cancel, custom weekdays, interval and end-date selectors not implemented. Bounded simple recurrence and single-occurrence management are available.
2. Conflict checks cover overlap and organizer's calendar classification; participant-specific holidays, approved leave and working hours still need verified integration. Concurrent scheduling warnings are not guaranteed exclusion locks.
3. One reminder per occurrence, generic notification categories, no live reminder/restart/concurrency test or separate aggregated RSVP alerts.
4. Attendance statuses and backend remarks available; joining/leaving timestamps and remarks editor pending. No designated alternate manager or actual external attendance integration. Joining never marks attendance.
5. Minutes use free-text draft/publish; structured sections, separate minutes-only attachments and image previews pending. Upload after draft save or scheduling; not an atomic multi-file pre-publication operation. Malware scanning not implemented.
6. Reports provide authorized period-filtered schedule/participation summary, not advanced department/attendance/RSVP aggregate reports. Server pagination pending. List default is one year before/after now; calendar and custom report support wider bounded range. Company calendar supplies linked calendar view; meeting module is list/card based.
7. Request notification opens request list, not highlighted individual detail. Direct reporting-line mapping and request supporting attachments pending. HOD reporting limited to organized/invited meetings.
8. Department IDs are resolved from actual employee records, labels still use existing frontend mapping. Calendar integration is frontend overlay, not merged calendar API/holiday export. Task target selector may display invited users who fail task permission checks; backend enforces existing restrictions. Actual task conversion, attachment handling, report rendering and scheduler require live verification.
9. Test real JWT, Hibernate/JPA DDL and query behavior, MySQL locking, transaction rollback, notification privacy, API error handling, browser accessibility/layout and regression before production. No full production readiness claim.

## Local execution instructions (Windows)

Extract into a new folder and retain the prior checkpoint. Back up MySQL and configure the existing `.env.example`/settings for a disposable database. Preserve ports and secrets.

In `hrms app updated/backend/hrms` run:

```powershell
.\mvnw.cmd clean test
.\mvnw.cmd spring-boot:run
```

In `hrms app updated/hrms-admin-web/hrms-admin-web` run:

```powershell
npm ci
npm run build
npm run dev
```

Test five roles across two departments: audience counts, invitation visibility, direct API denial, draft/privacy, RSVP, reminder and restart, recurrence, meeting requests, attendance/minutes, attachments, action-item conversion, exports, and existing Calendar/Announcement/Task/Work Update/Attendance/Leave/Report regression. Use disposable data first. Do not deploy to production until successful verification.

## Latest role revision — Team Leader scheduling removed

This revision supersedes the original Team Leader organizer requirements and the original checkpoint's test results wherever they relate to Team Leader scheduling. Admin, Super Admin and HOD remain organizers. Team Leaders can receive invitations, respond to their own RSVP, join, view authorized minutes, download files and export authorized history. They cannot create or edit a draft, schedule a single meeting or series, reschedule, cancel, manage participants, record attendance/minutes, upload or remove meeting attachments, or create meeting action items. Existing ordinary task assignment is unchanged. Employees can request meetings only with an eligible HOD in their own department; the TL manager/request conversion flow was removed because it depended on TL scheduling.

Changed files: `config/SecurityConfig.java`, `service/MeetingRules.java`, `service/MeetingService.java`, `service/EmployeeMeetingRequestService.java`, `src/test/java/com/hrmsapp/hrms/service/MeetingRulesTest.java`, and frontend `src/meetings.jsx`. Added HTTP-method-specific Spring Security restrictions plus the database-derived service permission check. No schema changes, no deletion of records.

Legacy handling: Published non-draft meetings formerly organized by a TL remain visible to that owner within the original department, without management rights. Admins can still cancel/close non-confidential legacy TL meetings; participant editing/rescheduling of these meetings is blocked because their original organizer no longer has scheduling rights. Schedule a replacement meeting through an authorized organizer if necessary. Confidential legacy meetings remain protected; no automatic ownership transfer. Existing employee requests to TLs are preserved; employees can cancel and submit a replacement request to their HOD.

Revision verification: compiled real `MeetingRules.java`, `AnnouncementRules.java` and updated `MeetingRulesTest.java` with JDK and temporary lightweight JUnit assertion shim, then ran six test methods (41 assertions passed). Actual frontend `canOrganize` helper passed five role checks; `meetings.jsx` JSX transpilation passed using TypeScript. These are isolated checks, not full Maven/JUnit or Vite builds. Live Spring Security HTTP checks, MySQL, browser and regression tests remain unexecuted.
