# Meeting dashboard HTTP 403 — corrective checkpoint

## Evidence and findings
The screenshot shows `Meeting request failed (403)` on the Upcoming meetings dashboard card. The card uses GET `/api/meetings`. The previous source already listed all five roles in its meeting-route fallback, so the screenshot alone does not establish that Team Leader scheduling restrictions caused the failure. No browser network trace or running backend log was supplied.

A concrete configuration mismatch was found: the meeting client defaulted to direct HTTP localhost:8085, while Vite serves HTTPS and already proxies `/api` to that backend. The backend CORS configuration allows the configured frontend origin (default HTTP localhost:5173). Direct browser requests can therefore fail with 403, even with a valid token. A stale backend, expired token or another backend error could also explain the screenshot.

## Changes
- `hrms-admin-web/hrms-admin-web/src/api/meetingApi.js`: defaults to the same-origin `/api` path; local HTTP localhost/127.0.0.1:8085 development settings also use the existing Vite proxy. Nonlocal explicit API configuration remains respected. GET calls no longer send a needless Content-Type header. Authentication/authorization and unexpected non-JSON responses are reported clearly instead of silently returning an invalid response.
- `backend/hrms/src/main/java/com/hrmsapp/hrms/config/SecurityConfig.java`: separates authenticated meeting reads and RSVP from organizer-only operations, rejects unmatched meeting methods, distinguishes missing/invalid authentication (401) from authorization denial (403) on meeting routes, and permits internal ERROR dispatches so actual failures are not masked by the admin-only default. Direct `/error` requests do not gain public access. Other route rules and default security responses are retained.
- `backend/hrms/src/test/java/com/hrmsapp/hrms/config/MeetingHttpSecurityTest.java`: adds real HTTP security chain regression tests with mocked account lookup/meeting service for five-role reads, Team Leader RSVP and denied management, and unauthenticated 401.

## Preserved policy
Admin, Super Admin and HOD can organize authorized meetings. Team Leader and Employee cannot create, edit, cancel or manage official meetings. All five roles can view authorized meetings and respond to invitations; existing service-level participant, department and confidentiality checks remain unchanged. Employee requests remain directed to their own HOD. No database schema, password, JWT secret, port or meeting record changes were made.

## Verification
- Node executed mocked frontend API checks: passed (proxy URL, token forwarding, GET headers, RSVP body, 401/403 responses, error JSON, non-JSON response, configured production URL, unset environment, loopback IP and missing token).
- Maven wrapper test command attempted: `./mvnw -B -Dtest=MeetingHttpSecurityTest test`. Wrapper failed downloading Maven distribution; Java integration tests and full application builds were not executed.
- Live browser, backend and MySQL verification remains pending. The actual live 403 cause cannot be confirmed without the network response/backend logs.

## Local verification
1. Extract the new ZIP in a separate folder. Retain your existing backend `.env` (do not publish secrets) and existing DB configuration. Use a test DB if performing write tests.
2. Stop the old backend and frontend processes in their own terminals with Ctrl+C. From `backend/hrms`, run `./mvnw.cmd -Dtest=MeetingHttpSecurityTest test` and then `./mvnw.cmd spring-boot:run` (Windows PowerShell).
3. From `hrms-admin-web/hrms-admin-web`, set `VITE_API_URL=/api` in `.env` for local Vite development. Run `npm.cmd ci` if dependencies are absent, then `npm.cmd run dev`.
4. Open the Vite URL printed by the terminal. Sign out and sign back in. Verify the Upcoming meetings card as Team Leader and Employee. The list should show only permitted meetings or an empty state. Verify no scheduling/management controls for these roles.
5. If the issue persists, collect the browser Network entry for GET `/api/meetings` (status and response, without bearer token) and backend log lines for the request. Do not share credentials or JWTs.
