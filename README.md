# AUROV HRMS

The backend is in `backend/hrms`. The frontend is in `hrms-admin-web/hrms-admin-web`. See the [startup instructions](hrms-admin-web/hrms-admin-web/README.md).

Extract this version into a fresh folder and retain your own environment files. Copying over an old source tree may leave retired files behind. Keep the previous folder until you finish verification.

## What changed

- Settings holds the office coordinates and radius. Attendance links to that form. Timing and escalation follow backend policies.
- Calendar hides Location for holidays and weekly offs. Existing locations remain in saved records.
- Work Updates keeps optional fields in an expandable section. Blocked work shows Blockers immediately.
- The dashboards use current records. Estimated payroll history, browser-only activity and unverified health or backup panels have been removed. Department names and head assignments remain browser-local.
- Meetings use the single-meeting form. Announcements support Save Draft, Preview and Publish Now. Existing publication and expiry dates remain effective.

No cleanup SQL is needed for these interface changes. The historical meeting repair script is for databases affected by the earlier minutes column issue only.

## Verification

Use a disposable MySQL instance. The three dedicated database tests are enabled only when SPRING_DATASOURCE_URL matches `jdbc:mysql://127.0.0.1:33379/hrms_test`. Use test credentials, disable seeding and run the Maven test suite against a fresh test schema. The tests create temporary accounts and records.
