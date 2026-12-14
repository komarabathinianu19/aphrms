# Meeting Management — checkpoint handover

Base: AUROV_HRMS_Announcement_Checkpoint.zip; previous Calendar and Announcement updates retained. See MEETING_IMPLEMENTATION_REPORT.md for changes, APIs, role permissions, tests and limitations. This is a source checkpoint, not a production-tested release.

## Continue in this order

1. Extract separately; configure disposable MySQL. Run `.\mvnw.cmd clean test` in backend/hrms. Verify startup and additive JPA schema changes on copied data.
2. Run `npm ci` and `npm run build` in the frontend root, then launch backend and frontend locally. Test all five roles in two departments. HOD/TL use employee login. Confirm Team Leaders and ordinary employees cannot schedule, edit or manage meetings, and can respond only to their own invitations.
3. Verify standard Admin/Super Admin shared meeting management, confidential redaction and unauthorized download denial, drafts, RSVPs, recurrence, reminder timing and persistence after restart, and concurrent retries.
4. Verify Employee Request → HOD decision → conversion, attendance, draft/published minutes, existing task creation and task permission checks, uploads, and PDF/XLSX exports. Re-test Calendar, Announcement and unrelated existing modules.
5. Finish series-wide edits/cancellation, custom recurrence, multiple reminders, leave/work-hours warnings, structured minutes, actual joining/leaving time, attachment previews/malware scan, department aggregates/pagination, reporting-line directory and precise request notification navigation.

Do not rewrite working modules, change server ports or secrets, drop historical records or create fake attendance. Keep previous checkpoint as rollback. No live production changes were made.

Latest revision: Team Leader scheduling and manager request workflow removed. See final section of MEETING_IMPLEMENTATION_REPORT.md for legacy record handling and actual revision checks.
