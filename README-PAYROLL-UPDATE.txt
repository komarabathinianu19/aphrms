AUROV HRMS — ATTENDANCE-BASED PAYROLL UPDATE
===========================================
Based on the user's "hrms app updated(5).zip".
This ZIP contains only the updated/new source files and regression test.
It does not contain node_modules, .git, target, any .env file, or DB data.

WHAT CHANGED
------------
1. For all roles, unpaid payroll now uses real hrms_attendance check-ins
   (one valid check-in per calendar day; checkout is not required for
   the day to earn salary). Approved attendance corrections count once
   they appear in the attendance table.
2. Calendar days classified as published holidays or weekly offs, for
   that employee/department/company, are paid even without a check-in.
   Existing special working day overrides are respected. An optional
   holiday is not automatically a company-wide holiday.
3. Approved paid leave within the existing allowance is paid (1 day for
   male employees / unset gender and 2 for female employees per month).
   Excess leave without a check-in is unpaid. No dates are double-paid.
4. A completed working day with no check-in or paid leave is absent and
   earns zero. Today, a working day without a check-in is awaiting
   check-in, not yet counted absent. Today earns once a valid check-in
   arrives (or if already a published off / approved paid leave).
   Future days and days before joining never earn salary.
5. Existing late rules are retained: 3 lates = 0.5 day; after 11:15,
   a half-day deduction applies from the existing policy effective date.
   Super Admin is exempt from lateness deductions but, like all roles,
   accrues salary using actual attendance, holidays and paid leave.
6. Per-day basis = full monthly salary / all calendar days in that month.
   Net earned = salary * payable days / calendar days, rounded once to
   two decimal places. Payable days = working days checked in + paid
   holidays/offs + approved paid leave - applicable late/half-day cuts.
   Net salary and deductions are calculated server-side. Absences are
   not double-subtracted; the gross accrual includes elapsed eligible
   dates, and deduction is gross accrual minus earned salary.
7. All unpaid months are recalculated from real data, including dates
   before Dec 18, 2026. Review older attendance data before marking any
   month paid. Missing historical check-ins earn zero on working days.
   Existing paid payslips are never rewritten. Legacy paid snapshots
   retain their original amounts and may not have a daily breakdown.
8. Month-to-date view remains live (refresh every 30 seconds or focus /
   Refresh button). Admin/Super Admin payroll, My Payslip, earnings chart,
   dashboard and CSV/PDF reports share the backend amount. Payment can
   only be finalized after the month ends (frontend AND backend guard).
   The existing access-control and salary-edit permissions are unchanged.

EXAMPLE (ILLUSTRATIVE, NOT THE USER'S DATABASE)
-----------------------------------------------
December 2026: monthly salary Rs. 31,000 / 31 = Rs. 1,000 per day.
As of December 19:
  12 working days checked in
   3 paid holidays / weekly offs
   1 approved paid leave
   3 absent days
   0 late deductions in this example
  16 payable days = Rs. 16,000 earned salary.
  Future days are excluded. Absence deduction = Rs. 3,000.
Actual results depend on the database, calendar and leave approvals.

INSTALL ON WINDOWS (USE EXISTING PROJECT ROOT)
----------------------------------------------
1. Back up the HRMS database and commit/copy your current source before
   installing. Do NOT drop/recreate the database and do not replace .env.
2. Stop the backend and frontend development processes.
3. Extract this ZIP into a temporary folder. Copy the included backend
   and frontend directories INTO your existing "hrms app updated"
   project root, merging folders and replacing matching source files.
   Keep all other project files. Do not copy the README into src.
4. Open PowerShell at the existing project root:
       cd backend\hrms
       .\mvnw.cmd test
       .\mvnw.cmd spring-boot:run
   Existing Spring configuration uses ddl-auto=update. Hibernate should
   automatically add the nullable gross_accrued (DECIMAL) and
   attendance_detail (TEXT) columns to hrms_payslips; check backend startup
   logs and table schema. If production disables schema update, arrange
   the equivalent migration with your DB administrator before deploying.
5. In a separate PowerShell at project root:
       cd frontend
       npm install
       npm run dev
   (If dependencies are already installed, npm run dev is sufficient.)
6. Log in and open Payrolls. Check My payslip and All payrolls.
   Confirm full monthly salary and earned salary are separate.
   Select December, compare 2-3 employees against attendance,
   published calendar/weekly off settings and approved leave.
   Check a current working day before and after attendance check-in.
   Confirm no salary is cut for holidays or week offs and that current
   month cannot be marked paid. Test a completed month and export.
   After checking data, only then mark a completed month's payroll paid.

VERIFICATION PERFORMED
----------------------
- Six Java accrual test scenarios passed using Java 21's compiler and
  a minimal standalone assertion harness for the included JUnit tests:
  month-to-date actual check-ins; awaiting check-in; overlap/de-duplication;
  late and half-day rules; full-month rounding/leap year; no attendance.
- PayrollService source was type-checked against the original project
  classes with minimal framework signatures, and a service smoke test
  using repository doubles passed (attendance dedup, paid off, approved
  leave quota, absence, snapshot lock, current month payment guard).
- Changed JS/JSX passed TypeScript transpile/syntax checks using the
  compiler from the uploaded file.
- Full Spring Boot/Maven test and full Vite build were not run here:
  Maven distribution downloading was blocked, and the uploaded
  node_modules native bundler is Windows-specific. Verify on your
  existing Windows development machine before production deployment.
