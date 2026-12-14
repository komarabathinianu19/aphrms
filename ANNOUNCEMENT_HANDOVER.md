# Announcement Management — handover

## Checkpoint

The main announcement source implementation is in place on top of the previous Calendar Checkpoint. The 23 dependency-free rules checks and 24 service-logic checks using in-memory repositories passed; 7 changed frontend files parsed with zero syntax diagnostics. Real Maven and npm setup was blocked by unavailable downloads/cache, so no full build, real MySQL migration, end-to-end workflow or production verification is claimed.

## Continue in this order

1. Extract the source into a fresh directory. Configure `.env` locally, create/import a disposable MySQL test database, and override `SPRING_DATASOURCE_URL` for that test database. Run `./mvnw.cmd clean test` and resolve any real Spring/JPA compilation or schema issues. Verify generated indexes, foreign keys, typed recipient unique constraint and acknowledgement unique constraint.
2. Run `npm.cmd ci`, `npm.cmd run build`, and `npm.cmd run dev`. Resolve any dependency/bundle errors. Confirm both admin and staff shells render the shared AnnouncementPage.
3. Follow the manual acceptance checklist in `ANNOUNCEMENT_IMPLEMENTATION_REPORT.md` with real accounts across at least two departments, including JWT authorization and restricted attachments, duplicate publication, scheduling recovery and notifications. Check all existing modules for regressions before deployment.
4. Review legacy notices explicitly. Do not automatically broadcast old notices. The department administration source is still a frontend mock; the announcement audience uses actual staff department IDs and the existing names. Add a canonical database department catalog in a separate agreed phase if required.
5. Before production, add full malicious-document scanning, investigate transactional multi-file edit handling, and consider server-side pagination. Verify scheduled publisher deactivation/no-recipient behavior with HR. Review all limitations in the implementation report.

Do not repeat prior HRMS implementation phases. Do not change secrets, server ports or existing database records unnecessarily.
