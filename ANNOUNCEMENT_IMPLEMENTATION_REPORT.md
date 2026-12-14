# AUROV HRMS — Announcement Management implementation report

**Delivery:** source implementation checkpoint, December 14, 2026. **Not a verified production release.**

## 1. Scope and starting point

The starting source is `AUROV_HRMS_Calendar_Checkpoint.zip`, the latest project delivered in the preceding turn. The calendar, tasks, work updates, reports, authentication, attendance and other application sources are retained. Only announcement-specific code, the shared notification return value, the announcement security rules, announcement routes/widgets and obsolete announcement UI implementations were changed. No credentials, JWT secret, server port, package version or deployment setting was changed. No real database was accessed or modified.

### Existing implementation audit

- The old Spring Security rules allowed GET announcements only for Admin/Super Admin; the controller resolved only web-user email identities, not `emp:<id>` staff identities.
- Announcement content was stored in `hrms_announcements`, but there were no individual recipient mappings, draft/publish schedule state, read/acknowledgement tracking, or authenticated supporting attachments.
- Audience selection used fixed department strings; the notification service was called only for active web administrators, not eligible department staff.
- The original service applied an ownership restriction that conflicted with shared administration by both management roles.
- The employee shell (used by Employee, Team Leader and Department Head) did not provide an Announcements route or sidebar entry.
- A generic notification click opened the section instead of the referenced announcement.
- The existing department administration screen is still backed by a temporary front-end configuration. The database holds staff department IDs, but no Department entity, authoritative department-name table or Department API was present.

## 2. Implemented source changes

- One shared administrative list and one recipient inbox backed by Spring Boot and MySQL/JPA. Entire Company is the default, with five additional audience modes. Recipients are resolved server-side from active administrative users and active, approved staff, using typed `USER:<id>` / `EMPLOYEE:<id>` identities. Publication repeats resolve at publication time, not from a client-supplied all-company employee list.
- Shared Admin/Super Admin create, edit, publish, schedule, cancel, archive, pin/unpin, preview, statistics and history. Drafts and schedules are private; cancellation/archive retain historical records. The scheduler uses persisted state, per-record write locks and a default 60-second poll. Future-eligible notices require an expiry date.
- One recipient mapping per announcement and typed account identity; sender self-notification is suppressed without suppressing a different employee with the same numeric ID. The existing notification service reports whether it created a notification; announcement statistics increment accordingly. An announcement click routes to `/announcements?id=<id>` and opens details. Read tracking is separate from notification read tracking.
- Individual read timestamp and acknowledgement history keyed by recipient and content revision, 24-hour reminder cooldown, active and historical recipient statistics. Updated title/message/acknowledgement requirement and important update flags increment content revision. Attachment changes also increment it. The application does not imply delivery confirmation equals reading.
- Secure attachment upload/download routes: max 5 files, 10 MB each, 50 MB combined; supported PDF, XLS, XLSX, DOCX, JPEG, PNG, WEBP. Signature and bounded Office ZIP structure checks; authenticated attachment download, attachment response disposition, `nosniff`, no-store and no public file URLs. The browser supports drag/drop, file selection, file metadata, authenticated image previews and download.
- Responsive shared React page with management tabs, cards, filters, search, client-side pagination, form preview/confirmation, live audience count, read/unread and pinned/urgent badges, acknowledgement and reminder actions, statistics and audit details. Both staff and admin dashboards have a latest-announcements widget. The employee shell includes the same read-only page for all three staff roles.
- Administrative mutations use JWT-derived principal, role checks in SecurityConfig and service, typed account identity, pessimistic record locking for publication/edit/read/acknowledgement, optimistic versions on content/status changes, unique create request key, unique recipient and acknowledgement constraints and transactional persistence. Restricted detail and download requests use recipient authorization and current audience matching.

## 3. Role and audience matrix

| Capability | Super Admin | Admin | HOD | Team Leader | Employee |
|---|---|---|---|---|---|
| Management / create / publish / edit / schedule / cancel / archive | Yes | Yes | No | No | No |
| Choose audience and upload/remove attachments | Yes | Yes | No | No | No |
| Pin, stats, revision history, reminders | Yes | Yes | No | No | No |
| Receive targeted notifications and view addressed announcements | Yes | Yes | Yes | Yes | Yes |
| Read / acknowledge / download authorized files | Yes | Yes | Yes | Yes | Yes |

| Audience | Eligibility |
|---|---|
| Entire Company (`ALL`) | All active Admin/Super Admin accounts and active, approved HOD/Team Leader/Employee staff |
| All Employees (`EMPLOYEES`) | Active approved staff whose role is Employee only |
| Specific Department (`DEPARTMENT`) | Active approved HODs, Team Leaders and Employees matching one database department ID |
| Multiple Departments (`DEPARTMENTS`) | Matching staff in any selected department ID, one mapping per typed identity |
| Specific Roles (`ROLES`) | Selected roles; optional department filter excludes accounts without matching department membership |
| Selected Individuals (`INDIVIDUALS`) | Selected eligible typed account identities, not raw numeric IDs |

Department choices use actual IDs discovered from the existing employee database. Display names for IDs 1–5 use the existing project mapping (Sales, Legal, Accounts, Digital, IT); other discovered IDs display `Department #<id>`. Empty departments with no staff rows do not appear. This is a deliberate compatibility approach rather than adding a separate authoritative department directory. Connecting the existing mocked department-management module to a real catalog remains outside this checkpoint.

## 4. Database changes

The existing project uses `spring.jpa.hibernate.ddl-auto=update`, not Flyway. JPA additions are designed to extend the existing schema without dropping existing tables. Verify the generated schema on a disposable copy before production; schema creation/migration was not executed here.

- `hrms_announcements` — retains existing data and columns; nullable additions for status/category, department/role/individual scope, schedule/publication/expiry/deadline, pin/ack/future settings, content revision, publisher/modifier/cancellation data and unique request key. Schedule and expiry indexes.
- `hrms_announcement_recipients` — typed account identity, enabled membership, delivered/read/acknowledgement timestamps, acknowledged revision, notification count, reminder timestamp, historical name/role/department; unique `(announcement_id, account_type, account_id)`; inbox index.
- `hrms_announcement_attachments` — private BLOB content, filename, content type, size; indexed by announcement.
- `hrms_announcement_audit` — actor/action/time and before/after JSON snapshots; indexed by announcement.
- `hrms_announcement_acknowledgements` — immutable acknowledgement events by recipient and content revision; unique `(recipient_id, content_revision)`; indexed by announcement.
- JPA foreign key associations are defined for new dependent tables. Typed user/staff references are intentionally polymorphic and checked in the service rather than mapped to one incorrectly shared foreign key.

### Existing data handling

Pre-existing active rows with null new status are shown to administrators as `LEGACY`, not broadcast to employees automatically. An administrator must review the old audience, edit it into a draft and explicitly publish it; older unsupported scope strings require an explicit choice. Inactive legacy records remain cancelled history. This avoids unintentionally distributing an old official or department-specific notice to everyone. No announcement is physically deleted by cancellation/archive.

## 5. API reference

Base: `/api/announcements`. All requests require the existing JWT. Administrative access requires Admin/Super Admin; recipient endpoints enforce typed identity and membership. `POST` action body is `{version, reason, notifyUsers, revision}` as applicable. All local date/time values use IST.

| Method / path | Purpose | Authorization |
|---|---|---|
| GET `/` or `/inbox` | Recipient inbox | All five roles |
| GET `/count` | Active, unread and pending acknowledgement counts | All five roles |
| GET `/management` | Shared management list and aggregate statistics | Admin/Super Admin |
| GET `/audience` | Eligible account list and department options | Admin/Super Admin |
| POST `/audience/preview` | Resolve audience and estimated count | Admin/Super Admin |
| GET `/{id}` | Authorized recipient detail | Addressed recipient |
| GET `/{id}?management=true` | Full administrative detail | Admin/Super Admin |
| POST `/` | Create draft; requires client requestKey | Admin/Super Admin |
| PUT `/{id}` | Edit draft/scheduled/published item (requires version) | Admin/Super Admin |
| POST `/{id}/publish` | Publish now, idempotent once published | Admin/Super Admin |
| POST `/{id}/schedule` | Schedule draft | Admin/Super Admin |
| POST `/{id}/cancel` | Cancel, optional reason and notifications | Admin/Super Admin |
| POST `/{id}/archive` | Archive historical notice | Admin/Super Admin |
| DELETE `/{id}?version=...` | Compatibility soft-cancel | Admin/Super Admin |
| POST `/{id}/read` | Mark individual read and return full detail | Addressed recipient |
| POST `/{id}/acknowledge` | Acknowledge current revision | Addressed recipient |
| GET `/{id}/statistics` | Aggregate, individual and historical acknowledgement data | Admin/Super Admin |
| GET `/{id}/history` | Revision/audit history | Admin/Super Admin |
| POST `/{id}/remind` | Remind only eligible pending recipients (cooldown) | Admin/Super Admin |
| POST `/{id}/attachments` | Multipart `file` | Admin/Super Admin |
| DELETE `/{id}/attachments/{fileId}` | Remove attachment from editable record | Admin/Super Admin |
| GET `/{id}/attachments/{fileId}` | Authenticated binary download | Addressed recipient or administrator |

Create/edit payload: `title`, `message`, `audience`, `priority`, `category`, `departmentIds`, `roles`, `individualKeys`, `scheduledAt`, `expiresAt`, `pinned`, `acknowledgementRequired`, `acknowledgementDeadline`, `futureEligible`, `notifyUpdate`, `requestKey`, and `version` for existing rows. Dates are ISO local date-times (e.g. `2026-12-15T09:00`). Pin/unpin uses edit with `pinned` true/false. Invalid ranges, input, roles and audience selections are rejected. Unauthorized management requests return 403, inaccessible recipient objects return 404, and stale or conflicting mutations return 409.

## 6. Verification results — what was actually run

| Test | Result | Scope |
|---|---|---|
| Java 21 dependency-free `AnnouncementRulesSmoke` | **PASS: 23 checks** | Audience, account-type collision, role normalization, expiry, acknowledgement revision, signature/OOXML structure checks |
| In-memory service logic smoke harness | **PASS: 24 checks** | Actual new `AnnouncementService` with temporary framework stubs and in-memory repository proxies; draft privacy, role enforcement, audience resolution, duplicate create/publish, notification invocation, read/ack, revocation, history and cancellation |
| Changed backend Java type-check against temporary framework stubs | **PASS** | New entity, repository, DTO, scheduler, rules, controller and service sources; not real Spring/JPA compatibility |
| Static JS/JSX TypeScript transpilation | **PASS: 7 files, 0 syntax diagnostics** | Changed JavaScript/JSX source, not the Vite bundle or browser execution |
| Maven wrapper `bash ./mvnw -q test` | **BLOCKED** | Maven distribution download failed (`wget: Failed to fetch ...apache-maven/3.10.2/apache-maven-3.10.2-bin.zip`) |
| npm install `npm ci --offline --no-audit --no-fund` | **BLOCKED** | npm cache missing `yallist-3.1.1.tgz` (`ENOTCACHED`); dependencies not installed |
| Real Vite production build | **NOT RUN** | Requires successful dependency installation |
| New JUnit/Mockito tests | **ADDED, NOT RUN** | `AnnouncementRulesTest`, `AnnouncementServiceTest` |
| Live MySQL, Hibernate schema, real JWT/security matcher tests, actual notification rows, scheduler recovery and browser end-to-end | **NOT RUN** | Requires a configured test environment |
| Prior application regression suite | **NOT RUN** | Source retained; no claim that all prior workflows were reverified |

The in-memory harness is an additional developer check, not a real Spring integration test. Its temporary framework stubs were not packaged in the application. The portable Java rules smoke source and the two normal JUnit test classes are included.

## 7. Limitations and deliberate choices

1. Full build, live schema update and all 40 requested acceptance scenarios still need real environment verification. No production deployment should be made before that.
2. Department names/catalog are not authoritative database records in the source application. The compatibility approach in section 3 uses real staff department IDs and the existing display-name mapping. A future real department directory should replace the mapping; empty departments are not selectable yet.
3. Existing announcement data is deliberately not auto-published. Administrators must review legacy audience and content first. Historical pre-module read/delivery state cannot be reconstructed reliably.
4. Schedule processing is polling, normally within 60 seconds, not exact-to-the-second delivery. If the scheduled publisher is deactivated or no recipient is eligible, publication is not performed and remains scheduled for authorized administrator review/retry. Expired scheduled notices with an active scheduling actor are expired without delivery. New eligible users are added by the same poll when explicitly enabled.
5. Attachment signature/structure screening rejects known disallowed extensions and visible active markers/macros, but is not antivirus or complete malicious-document detection. Production needs malware scanning, secure backup retention, and content policy review. Attachment changes are individual requests, so published-content edits and uploads are not one atomic multi-file transaction; retry after partial upload failures using the saved record. Removing a file revokes future downloads but cannot revoke copies a recipient previously downloaded.
6. The management list and recipient statistics currently load complete matching collections, with client-side search/pagination. Use server-side pagination and query optimization for large organizations. Current recipient count is the currently eligible addressed population; historical mappings and cumulative notification count are separate.
7. Notification creation counts are database-notification creation counters, not proof of device delivery or reading. No SMS/email/push provider was introduced.
8. The implementation preserves previous calendar checkpoint source, not an independently verified calendar release. Authentication, attendance, leave, payroll, meetings, tasks, reports and other modules have not been rebuilt.

## 8. Local verification procedure (Windows PowerShell)

Extract to a new directory. Do not replace the current working application or reuse a production database until a backup and the migration are verified. Use your working local `.env` with the existing placeholders/credentials, but point Spring at a **test database** by setting the environment override below. Create/import a disposable MySQL copy first. The existing `application.properties` requires a `.env` file in the backend working directory. Do not commit this file.

```powershell
cd "<extracted path>\hrms app updated\backend\hrms"
# Configure .env locally from your working configuration or .env.example.
# Create/import hrms_announcement_test in MySQL first.
$env:SPRING_DATASOURCE_URL = 'jdbc:mysql://localhost:3306/hrms_announcement_test'
.\mvnw.cmd clean test
.\mvnw.cmd spring-boot:run
```

In a separate PowerShell terminal:

```powershell
cd "<extracted path>\hrms app updated\hrms-admin-web\hrms-admin-web"
# Use existing Vite local environment configuration. The dev example uses localhost:8085/api.
npm.cmd ci
npm.cmd run build
npm.cmd run dev
```

If backend tests fail, stop and investigate before continuing. Confirm the existing backend port remains 8085 and frontend uses its existing dev API configuration. Check the actual database schema and startup log, then log in as Super Admin and Admin. Test with separate accounts and at least two departments.

## 9. Manual acceptance checklist (pending)

1. Create as Super Admin; create as Admin; cross-edit each other's record.
2. Verify default Entire Company; publish without selecting employees. Verify All Employees, single and multiple departments, roles with optional department filter, and individuals. Compare preview and actual count; include inactive/unapproved cases and typed-ID collisions.
3. Log in as each of HOD, Team Leader and Employee. Confirm only applicable inbox records and exactly one initial notification (except publishing actor); click notification and confirm correct detail. Attempt direct management POST/PUT/DELETE and GET stats/history with staff JWT; expect rejection. Try restricted announcement IDs and attachment IDs.
4. Upload PDF, XLS/XLSX, DOCX and images; verify allowed downloads, image preview, invalid file rejection and size limits. Confirm draft uploads remain private.
5. Verify draft privacy, no draft notifications, schedule for a near-future IST time, restart backend before due time, confirm publication and no duplicate. Repeat publish with same version/key and test concurrent requests.
6. Read as one recipient and confirm other recipient stays unread. Acknowledge, repeat acknowledgement, edit important content and verify revision history. Test reminder only to pending recipients, no repeated reminder within 24 hours.
7. Edit and pin/unpin, change audience, verify newly included recipients and removed recipient detail/download denial. Cancel and archive; confirm history retained and active highlights removed. Verify expiry and future-eligible onboarding. Restart and confirm database persistence.
8. Run actual frontend build and Maven tests. Recheck login, employee management, attendance, face recognition, leave, calendar, task assignment, work updates, attachments, PDF/Excel reports, report sending, meetings, notifications and payroll. Verify existing data remains intact.

## 10. Modified and added source files

Backend paths relative to `backend/hrms/src/main/java/com/hrmsapp/hrms`:
- Modified: `config/SecurityConfig.java`, `controller/AnnouncementController.java`, `dto/AnnouncementRequest.java`, `entity/Announcement.java`, `repository/AnnouncementRepository.java`, `service/AnnouncementService.java`, `service/NotificationService.java`.
- Added: `entity/AnnouncementRecipient.java`, `entity/AnnouncementAttachment.java`, `entity/AnnouncementAudit.java`, `entity/AnnouncementAcknowledgement.java`, corresponding four repositories, `service/AnnouncementRules.java`, `service/AnnouncementFileRules.java`, `service/AnnouncementScheduler.java`.
- Tests added: `src/test/java/com/hrmsapp/hrms/service/AnnouncementRulesTest.java`, `AnnouncementServiceTest.java`; portable verification: `verification/AnnouncementRulesSmoke.java`.

Frontend paths relative to `hrms-admin-web/hrms-admin-web/src`:
- Added: `announcements.jsx`, `announcements.css`.
- Modified: `api/announcementApi.js`, `App.jsx`, `employee.jsx`, `notifications.jsx`, `pages.jsx`, `pages2.jsx` (remove obsolete duplicate announcement UI).

No unrelated application source file was deleted. Complete source package includes previous implementation and calendar reports, package manifests, Maven wrapper and required assets/models. It excludes generated dependencies and build outputs.
