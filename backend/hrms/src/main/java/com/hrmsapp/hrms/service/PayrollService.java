package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.entity.Payslip;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.AttendanceLite;
import com.hrmsapp.hrms.repository.AttendanceRecordRepository;
import com.hrmsapp.hrms.repository.EmployeeRepository;
import com.hrmsapp.hrms.repository.PayslipRepository;
import com.hrmsapp.hrms.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;

/**
 * Monthly payroll for every role.
 *
 *  - Salary is the fixed monthly salary stored on the person (Employee table, or the user table for
 *    Admin / Super Admin).
 *  - Late days come from the attendance records (see {@link AttendancePolicy}).
 *  - Months that are not paid yet are calculated live, so a salary edit or a corrected check-in shows
 *    straight away. Paying a month stores a locked copy that later edits cannot change.
 *  - Super Admin has no late rule, so nothing is ever cut from the Super Admin's salary.
 *
 * Who sees what: Super Admin sees everyone. Admin sees Employees, Team Leaders, Department Heads and
 * their own payslip. Everyone else only sees their own payslip.
 */
@Service
public class PayrollService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private static final BigDecimal MAX_SALARY = new BigDecimal("9999999999.99");
    private static final DateTimeFormatter HM = DateTimeFormatter.ofPattern("HH:mm");
    /** how many months "my payslips" goes back */
    private static final int HISTORY_MONTHS = 6;

    private final AttendanceRecordRepository records;
    private final EmployeeRepository employees;
    private final UserRepository users;
    private final PayslipRepository payslips;

    public PayrollService(AttendanceRecordRepository records, EmployeeRepository employees,
                          UserRepository users, PayslipRepository payslips) {
        this.records = records;
        this.employees = employees;
        this.users = users;
        this.payslips = payslips;
    }

    // ---------------- who is calling ----------------

    /** same rule as attendance: employee id, or minus the user id for Admin / Super Admin */
    @Transactional(readOnly = true)
    public Long actorId(String principal) {
        if (principal != null && principal.startsWith("emp:")) {
            return Long.valueOf(principal.substring(4));
        }
        User user = users.findByEmailIgnoreCase(principal == null ? "" : principal)
                .orElseThrow(() -> new IllegalArgumentException("Account not found"));
        return -user.getId();
    }

    // ---------------- internal model ----------------

    private record Person(Long actorId, String name, String code, String jobRole, BigDecimal salary,
                          boolean exempt, boolean adminAccount, Long deptId, LocalDate joined) {}

    private record LateDay(LocalDate date, String time, int minutes) {}

    private record Calc(BigDecimal salary, int daysInMonth, int presentDays, int lateCount, List<LateDay> lateDays,
                        BigDecimal deductionDays, BigDecimal perDay, BigDecimal deduction, BigDecimal net) {}

    private static boolean isSuper(String role) {
        return role != null && "SUPERADMIN".equalsIgnoreCase(role.trim());
    }

    private static boolean isAdminAccount(String role) {
        return role != null && ("ADMIN".equalsIgnoreCase(role.trim()) || isSuper(role));
    }

    private static Person person(Employee e) {
        return new Person(e.getId(), e.getName(), e.getEmployeeId(), e.getRole(),
                e.getMonthlySalary() == null ? BigDecimal.ZERO : e.getMonthlySalary(),
                false, false, e.getDeptId(), e.getJoiningDate());
    }

    private static Person person(User u) {
        LocalDate joined = u.getCreatedAt() == null ? null : u.getCreatedAt().atZone(ZONE).toLocalDate();
        return new Person(-u.getId(), u.getName(), "-", isSuper(u.getRole()) ? "Super Admin" : "Admin",
                u.getMonthlySalary(), isSuper(u.getRole()), true, null, joined);
    }

    private Person findPerson(Long actorId) {
        if (actorId < 0) {
            User u = users.findById(-actorId).orElseThrow(() -> new IllegalArgumentException("Account not found"));
            return person(u);
        }
        Employee e = employees.findById(actorId).orElseThrow(() -> new IllegalArgumentException("Employee not found"));
        return person(e);
    }

    private static YearMonth parse(String month) {
        YearMonth now = YearMonth.now(ZONE);
        if (month == null || month.isBlank()) {
            return now;
        }
        try {
            YearMonth ym = YearMonth.parse(month.trim());
            if (ym.isAfter(now)) {
                throw new IllegalArgumentException("Choose the current month or an earlier month.");
            }
            return ym;
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Invalid month. Use yyyy-MM.");
        }
    }

    // ---------------- calculation ----------------

    private Calc calc(Person p, BigDecimal salary, YearMonth ym, List<AttendanceLite> mine) {
        int days = ym.lengthOfMonth();
        List<LateDay> lates = new ArrayList<>();
        if (!p.exempt()) {
            mine.stream()
                    .sorted(Comparator.comparing(r -> r.getWorkDate()))
                    .filter(r -> AttendancePolicy.isLate(r.getCheckInAt()))
                    .forEach(r -> lates.add(new LateDay(r.getWorkDate(), r.getCheckInAt().toLocalTime().format(HM),
                            AttendancePolicy.minutesLate(r.getCheckInAt()))));
        }
        BigDecimal cutDays = AttendancePolicy.deductionDays(lates.size());
        BigDecimal perDay = AttendancePolicy.perDay(salary, days);
        BigDecimal cut = AttendancePolicy.deductionAmount(salary, days, cutDays);
        return new Calc(salary, days, mine.size(), lates.size(), lates, cutDays, perDay, cut, salary.subtract(cut));
    }

    private Map<String, Object> view(Person p, String month, Calc c, String status, LocalDateTime paidAt, String paidBy) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("actorId", p.actorId());
        m.put("name", p.name());
        m.put("employeeId", p.code());
        m.put("jobRole", p.jobRole());
        m.put("deptId", p.deptId());
        m.put("month", month);
        m.put("monthlySalary", c.salary());
        m.put("daysInMonth", c.daysInMonth());
        m.put("presentDays", c.presentDays());
        m.put("exempt", p.exempt());
        m.put("lateCount", c.lateCount());
        m.put("lateDays", c.lateDays().stream().map(d -> {
            Map<String, Object> x = new LinkedHashMap<>();
            x.put("date", d.date().toString());
            x.put("checkIn", d.time());
            x.put("minutesLate", d.minutes());
            return x;
        }).toList());
        m.put("deductionDays", c.deductionDays());
        m.put("perDaySalary", c.perDay());
        m.put("deduction", c.deduction());
        m.put("net", c.net());
        m.put("status", status);
        m.put("paidAt", paidAt == null ? null : paidAt.toString());
        m.put("paidBy", paidBy);
        // for the screen: "2 more late days and half a day is cut"
        m.put("latesLeftBeforeCut", p.exempt() ? null : AttendancePolicy.latesLeftBeforeCut(c.lateCount()));
        return m;
    }

    private Map<String, Object> fromSlip(Payslip s, boolean exempt) {
        List<LateDay> lates = new ArrayList<>();
        if (s.lateDetail != null && !s.lateDetail.isBlank()) {
            for (String part : s.lateDetail.split(";")) {
                String[] f = part.split(",");
                if (f.length == 3) {
                    lates.add(new LateDay(LocalDate.parse(f[0]), f[1], Integer.parseInt(f[2])));
                }
            }
        }
        Person p = new Person(s.actorId, s.name, s.employeeCode, s.jobRole, s.monthlySalary, exempt, s.actorId < 0, s.deptId, null);
        Calc c = new Calc(s.monthlySalary, s.daysInMonth, s.presentDays, s.lateCount, lates, s.deductionDays,
                s.perDaySalary, s.deductionAmount, s.netPay);
        return view(p, s.month, c, s.status, s.paidAt, s.paidBy);
    }

    private static String encode(List<LateDay> lates) {
        StringBuilder sb = new StringBuilder();
        for (LateDay d : lates) {
            if (sb.length() > 0) {
                sb.append(';');
            }
            sb.append(d.date()).append(',').append(d.time()).append(',').append(d.minutes());
        }
        return sb.toString();
    }

    // ---------------- who is in the sheet ----------------

    private List<Person> people(YearMonth ym, Long viewerId, boolean viewerIsSuper) {
        LocalDate end = ym.atEndOfMonth();
        List<Person> out = new ArrayList<>();
        for (Employee e : employees.findAll()) {
            boolean joinedByThen = e.getJoiningDate() == null || !e.getJoiningDate().isAfter(end);
            if (e.isActive() && "APPROVED".equals(e.getRegStatus()) && joinedByThen) {
                out.add(person(e));
            }
        }
        for (User u : users.findAll()) {
            if (u.isActive() && isAdminAccount(u.getRole()) && (viewerIsSuper || (viewerId != null && viewerId == -u.getId()))) {
                out.add(person(u));
            }
        }
        out.sort(Comparator.comparing(p -> p.name().toLowerCase(Locale.ROOT)));
        return out;
    }

    private Map<Long, List<AttendanceLite>> monthRecords(YearMonth ym) {
        Map<Long, List<AttendanceLite>> byActor = new HashMap<>();
        for (AttendanceLite r : records.findLiteByWorkDateBetween(ym.atDay(1), ym.atEndOfMonth())) {
            byActor.computeIfAbsent(r.getEmployeeId(), k -> new ArrayList<>()).add(r);
        }
        return byActor;
    }

    // ---------------- Admin / Super Admin: the payroll sheet ----------------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> sheet(String month, Long viewerId, boolean viewerIsSuper) {
        YearMonth ym = parse(month);
        String key = ym.toString();
        Map<Long, List<AttendanceLite>> byActor = monthRecords(ym);
        Map<Long, Payslip> paid = new HashMap<>();
        payslips.findByMonth(key).forEach(s -> paid.put(s.actorId, s));

        List<Map<String, Object>> out = new ArrayList<>();
        Set<Long> shown = new HashSet<>();
        for (Person p : people(ym, viewerId, viewerIsSuper)) {
            shown.add(p.actorId());
            Payslip s = paid.get(p.actorId());
            if (s != null) {
                out.add(fromSlip(s, p.exempt()));
            } else {
                Calc c = calc(p, p.salary(), ym, byActor.getOrDefault(p.actorId(), List.of()));
                out.add(view(p, key, c, "Pending", null, null));
            }
        }
        // people who were paid but are inactive now still belong in that month's sheet
        for (Payslip s : paid.values()) {
            boolean visible = s.actorId >= 0 || viewerIsSuper || (viewerId != null && viewerId.equals(s.actorId));
            if (!shown.contains(s.actorId) && visible) {
                out.add(fromSlip(s, false));
            }
        }
        return out;
    }

    /**
     * Pays the month: stores a locked copy of every selected Pending payslip.
     * ids == null or empty means everyone this person is allowed to see.
     */
    @Transactional
    public Map<String, Object> pay(String month, List<Long> ids, Long viewerId, boolean viewerIsSuper, String paidBy) {
        YearMonth ym = parse(month);
        String key = ym.toString();
        Map<Long, List<AttendanceLite>> byActor = monthRecords(ym);
        Set<Long> wanted = ids == null || ids.isEmpty() ? null : new HashSet<>(ids);

        int paid = 0;
        int noSalary = 0;
        for (Person p : people(ym, viewerId, viewerIsSuper)) {
            if (wanted != null && !wanted.contains(p.actorId())) {
                continue;
            }
            if (payslips.findByActorIdAndMonth(p.actorId(), key).isPresent()) {
                continue;
            }
            if (p.salary().signum() <= 0) {
                noSalary++;
                continue;
            }
            Calc c = calc(p, p.salary(), ym, byActor.getOrDefault(p.actorId(), List.of()));
            Payslip s = new Payslip();
            s.actorId = p.actorId();
            s.month = key;
            s.name = p.name();
            s.employeeCode = p.code();
            s.jobRole = p.jobRole();
            s.deptId = p.deptId();
            s.monthlySalary = c.salary();
            s.daysInMonth = c.daysInMonth();
            s.presentDays = c.presentDays();
            s.lateCount = c.lateCount();
            s.deductionDays = c.deductionDays();
            s.perDaySalary = c.perDay();
            s.deductionAmount = c.deduction();
            s.netPay = c.net();
            s.lateDetail = encode(c.lateDays());
            s.status = "Paid";
            s.paidAt = LocalDateTime.now(ZONE).withNano(0);
            s.paidBy = paidBy;
            payslips.save(s);
            paid++;
        }
        payslips.flush();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("success", true);
        m.put("paid", paid);
        m.put("skippedNoSalary", noSalary);
        return m;
    }

    /**
     * Changes a person's fixed monthly salary. Months already paid keep their old figure.
     * Only the Super Admin may change an Admin's or Super Admin's salary.
     */
    @Transactional
    public Map<String, Object> updateSalary(Long actorId, BigDecimal salary, boolean viewerIsSuper) {
        if (salary == null || salary.signum() <= 0 || salary.compareTo(MAX_SALARY) > 0) {
            throw new IllegalArgumentException("Enter a monthly salary above zero.");
        }
        BigDecimal value = salary.setScale(2, java.math.RoundingMode.HALF_UP);
        if (actorId < 0) {
            if (!viewerIsSuper) {
                throw new IllegalArgumentException("Only the Super Admin can change an Admin's salary.");
            }
            User u = users.findById(-actorId).orElseThrow(() -> new IllegalArgumentException("Account not found"));
            if (!isAdminAccount(u.getRole())) {
                throw new IllegalArgumentException("Account not found");
            }
            u.setMonthlySalary(value);
            users.save(u);
        } else {
            Employee e = employees.findById(actorId).orElseThrow(() -> new IllegalArgumentException("Employee not found"));
            e.setMonthlySalary(value);
            employees.save(e);
        }
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("success", true);
        m.put("monthlySalary", value);
        return m;
    }

    // ---------------- every role: my own payslips ----------------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> mine(Long actorId) {
        Person p = findPerson(actorId);
        YearMonth now = YearMonth.now(ZONE);
        YearMonth first = p.joined() == null ? now.minusMonths(HISTORY_MONTHS - 1) : YearMonth.from(p.joined());
        YearMonth floor = now.minusMonths(HISTORY_MONTHS - 1);
        if (first.isBefore(floor)) {
            first = floor;
        }
        Map<String, Payslip> paid = new HashMap<>();
        payslips.findByActorId(actorId).forEach(s -> paid.put(s.month, s));

        List<Map<String, Object>> out = new ArrayList<>();
        for (YearMonth ym = now; !ym.isBefore(first); ym = ym.minusMonths(1)) {
            Payslip s = paid.get(ym.toString());
            if (s != null) {
                out.add(fromSlip(s, p.exempt()));
                continue;
            }
            List<AttendanceLite> mine = records.findLiteByEmployeeIdAndWorkDateBetweenOrderByWorkDate(
                    actorId, ym.atDay(1), ym.atEndOfMonth());
            out.add(view(p, ym.toString(), calc(p, p.salary(), ym, mine), "Pending", null, null));
        }
        return out;
    }
}
