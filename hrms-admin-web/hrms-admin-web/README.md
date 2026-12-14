# HRMS Admin Web (Admin + Superadmin)
Run: `npm install && npm run dev`. Demo logins: admin@demo.com / admin123, super@demo.com / super123 (data kept in browser localStorage).

## Connect the backend
All data access is in `src/api.js`. Set `USE_MOCK = false` and `VITE_API_URL` in `.env`. Auth: `Authorization: Bearer <JWT>`; errors as `{ "error": "message" }`.
| Call | Method + path | Roles |
|---|---|---|
| login | POST /auth/login `{email,password}` -> `{token,user:{id,name,email,role}}` | all |
| employees / saveEmployee | GET /employees; POST /employees; PUT /employees/:id | admin, superadmin |
| departments | GET/POST /departments; PUT /departments/:id | admin, superadmin |
| attendance | GET /attendance (fields: id,userId,date,in,out,status,lat,lng,selfie URL) | admin, superadmin |
| leaves | GET /leaves; PATCH /leaves/:id/status `{id,status}` | admin, superadmin |
| work updates | GET /work-updates | admin, superadmin |
| settings | GET/PUT /settings (officeLat,officeLng,radius,shiftStart,shiftEnd,grace) | admin, superadmin |
| admins | GET/POST /admins; PUT /admins/:id | superadmin only |
The backend must enforce roles itself; hiding menus here is only cosmetic. Dashboard numbers are computed in `pages.jsx` from these lists; swap in a `/dashboard/stats` endpoint later if lists get large.

## Vocabulary shared with the mobile app (checked against AurovApp)
- Roles: `Employee`, `Team Leader`, `Department Head` (mobile exact strings); web-only: `admin`, `superadmin`. Departments: Sales, Legal, Accounts, Digital, IT.
- Employee fields: employeeId, name, email, mobile, designation, department, joiningDate, monthlySalary, status/regStatus PENDING|APPROVED|REJECTED. Mobile uses employeeId as the id; the backend should return one stable id plus employeeId.
- Leave: leaveType (Casual/Sick/Earned Leave), fromDate, toDate, totalDays, reason; status Pending|Approved|Rejected.
- Attendance: office policy lives in the mobile app today (lat 17.4474, lng 78.3855, 200 m, start 10:00, on time until 10:15, cut-off 10:30, auto check-out 18:30). It must move to GET/PUT /settings so web and mobile read one source. Verification: VERIFIED_LOCAL (inside office), PENDING_HOD_REVIEW (outside), then APPROVED or REJECTED by the HOD. Mobile tracks check-in and check-out separately; this web screen shows one combined value.
- Salary: the mobile salary screen reads `monthlySalary` per employee and prorates by attendance; set it on the Employees form. The Payrolls page shows the same figure.
- Registration: the mobile app auto-approves Department Heads in dev. In production Admin approves Department Heads here (Registrations); each HOD approves Employees and Team Leaders of their department.
- Endpoints: see the table above plus GET /payroll, POST /payroll/run, GET /activity, GET /system/health.

## v6 changes
Audit logs removed (page, route, dashboard panel). Meetings: only Super Admin schedules; `participants` is a list of "Name · Department Head" / "Name · Admin" strings (POST/PUT /meetings `{title,date,time,participants[]}`). Payrolls: Download PDF (jsPDF) for Admin and Super Admin; salaries are demo values, edited per employee via PUT /employees/:id `monthlySalary`. Run `npm install` again (jspdf, jspdf-autotable added).

## v7 changes
Registrations removed (sidebar, route, page, dashboard panel and quick action). New **Calendar** page: company week is Sunday working, Tuesday weekly off. Only `admin` can add/edit/delete holidays and events; `superadmin` is view only. Entries: `{id,date,title,type:'Holiday'|'Event',note}` via GET/POST /calendar, PUT/DELETE /calendar/:id. Mobile roles (Employee, Team Leader, Department Head) should read GET /calendar (read-only); enforce write access for `admin` only on the backend.

## v7.1 changes
Login redesigned (`src/login.jsx`): Sign in, Forgot password (POST /auth/forgot-password `{email}`; always return the same reply) and Register (POST /auth/register `{name,email,mobile,note}`; stored as an access request for the Super Admin, it does NOT create a working account). Background: `public/login-office.jpg` is used if present, else the bundled `public/login-office.svg`. Calendar page is now a fixed-width month grid with a side panel listing the month's holidays/events and what is coming up.

## v8 login
Login now follows the AUROV design mockup: building artwork (`public/login-bg-wide.jpg`), glass card with the real logo (`public/aurov-logo-login.png`), Admin / Super Admin tabs, Log In, Login with OTP, Forgot Password and Register. The selected tab must match the account's role. OTP: POST /auth/otp/send `{email}` then POST /auth/otp/verify `{email,code}` -> same response as /auth/login (mock OTP is 123456). Login accepts email or username.

## v9 approvals (Head -> Admin escalation)
Leaves and outside-office check-ins go to the employee's Department Head first; unanswered after `settings.escalationMinutes` (30, editable in Settings) they escalate to the Admin. **Only `admin` decides escalated items; `superadmin` is view only.** Leaves page tabs: Escalated, With Head, Approved, Rejected; every row shows who handles it or who decided it (name, role, time), so the Admin sees what each Head did. Attendance shows DIGIPIN + video link for outside check-ins. Fields and the required scheduled escalation job are documented in `hrms-mobile/README.md`. Leave decisions by Heads arrive from the mobile app via PATCH /leaves/:id/status and PATCH /attendance/:id/verification with `actionBy/actionRole/actionAt` stored by the backend.
