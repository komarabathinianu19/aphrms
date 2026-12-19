AUROV HRMS - Admin salary save and read-back fix

Root cause: the previous AdminController update saved User.monthlySalary,
but the GET /api/admins response omitted monthlySalary and gender. The old
frontend displayed a missing value as zero.

Replace all four source files, preserving their paths relative to the root of
your existing HRMS project. Stop and restart both applications.

Backend (PowerShell in backend/hrms):
    .\mvnw.cmd clean spring-boot:run

Frontend (PowerShell in frontend):
    npm run dev

Sign in as Super Admin, open Admins, edit an existing Admin, set salary to
60000, save, and refresh. Reopening Edit should still show the saved amount.
If it already shows 60000 before saving again, the previous update persisted.

Optional direct MySQL verification (read-only; use your actual HRMS database):
    USE hrms_db;
    SHOW COLUMNS FROM hrms_users LIKE 'monthly_salary';
    SELECT id, name, monthly_salary
    FROM hrms_users
    WHERE LOWER(role) = 'admin';

The target Admin should have monthly_salary = 60000.00.
Do not reset the database or create duplicate salary columns.
If the column is missing or the value is still wrong, share the backend
startup/save error and the output of the two read-only SQL statements;
do not include database credentials.

Only Super Admin may list or update Admins. No account creation/delete
endpoints are enabled. The existing payroll salary field is reused.
Paid payslips are not rewritten.

Test coverage performed here: extracted frontend validation and save/read-back
handler passed simulated API tests. Backend source review confirms the same
persisted field is returned by both API responses. Full Spring Boot
compilation, a running MySQL test, and browser testing were not possible here.
