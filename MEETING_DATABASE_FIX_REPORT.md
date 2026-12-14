# Meeting schema / misleading HTTP 403 fix

## Confirmed diagnosis
The supplied logs show JWT SUCCESS for ROLE_SUPERADMIN and Secured GET /api/meetings, followed by MySQL error 1054 / SQLState 42S22: Unknown column `m1_0.minutes_draft`. An internal `/error` dispatch then returns 403. Authentication of the original request worked. The missing database column is the confirmed cause of the failed list query.

## Changes
- `Meeting.java`: map both minutes fields to nullable MySQL LONGTEXT LOBs rather than VARCHAR(10000). With utf8mb4, two VARCHAR(10000) columns alone can require up to 80,000 bytes of declared row length, exceeding MySQL's 65,535-byte row limit. This is a likely explanation for the failed schema update, not proven without startup DDL logs. The existing 10,000-character service validation remains unchanged.
- `MeetingController.java`: return a sanitized HTTP 500 for database failures and log the original exception, retaining existing 409 handling for conflicts and existing authorization rules.
- `MeetingHttpSecurityTest.java`: added a regression test that injects a missing-column database failure after successful authentication and expects HTTP 500, not 403. Existing five-role and Team Leader restriction tests are retained.
- `database/repair_meeting_minutes.sql`: optional, repeatable repair for the configured hrms_db database; adds missing minutes columns or widens existing non-LONGTEXT minutes columns without dropping rows or tables. Review/backup the database before running. If you use a different database, change the USE statement. Hibernate ddl-auto remains update.

## Run locally
1. Stop the backend. Back up the existing HRMS database. Extract into a fresh folder and copy your existing local .env (do not commit it).
2. In backend/hrms run `./mvnw.cmd clean spring-boot:run` on Windows. Hibernate should add the missing columns using the corrected mapping. If schema migration still fails, stop the backend, execute `database/repair_meeting_minutes.sql` in MySQL Workbench using a user allowed to ALTER the table, then restart the backend.
3. Verify `SHOW COLUMNS FROM hrms_db.hrms_meetings LIKE 'minutes%';` and check that both minutes columns are LONGTEXT. Inspect startup logs for any other DDL error.
4. Reload Meetings and the dashboard. Verify the GET /api/meetings response is HTTP 200, then schedule as Super Admin/Admin/HOD and verify Team Leader can view invitations but cannot schedule. Run `./mvnw.cmd -Dtest=MeetingHttpSecurityTest test` separately.

## Verification and limitations
- Source inspected and patched; archive integrity verified.
- Maven wrapper test attempted, but Maven distribution download failed in this environment. No full build, automated Spring test, or live MySQL migration was executed. The script has not been executed against the user's database. Actual schema update and runtime result must be verified locally.
- No frontend, credentials, unrelated modules or security permission changes in this patch. The prior internal ERROR-dispatch permission and meeting security rules are retained.
