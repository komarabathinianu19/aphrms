package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.entity.LeaveRequest;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.CalendarRepository;
import com.hrmsapp.hrms.repository.EmployeeRepository;
import com.hrmsapp.hrms.repository.LeaveRequestRepository;
import com.hrmsapp.hrms.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Leave flow:
 *   Employee / Team Leader -> Department Head -> (no answer in 30 minutes) -> Admin
 *   Department Head        -> Admin
 *   Admin                  -> Super Admin
 */
@Service
public class LeaveService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("d MMM", Locale.ENGLISH);
    private static final int MAX_DATES = 31;
    private static final int MAX_DAYS_AHEAD = 90;

    private static final String HEAD = "head";
    private static final String ADMIN = "admin";
    private static final String SUPER = "superadmin";

    private final LeaveRequestRepository leaves;
    private final EmployeeRepository employees;
    private final UserRepository users;
    private final CalendarRepository calendar;
    private final NotificationService notifications;
    private final long escalationMinutes;

    public LeaveService(LeaveRequestRepository leaves, EmployeeRepository employees, UserRepository users,
                        CalendarRepository calendar, NotificationService notifications,
                        @Value("${app.leave.escalation-minutes:30}") long escalationMinutes) {
        this.leaves = leaves;
        this.employees = employees;
        this.users = users;
        this.calendar = calendar;
        this.notifications = notifications;
        this.escalationMinutes = escalationMinutes;
    }

    // ---------------- who is calling ----------------

    /** role is Employee, Team Leader, Department Head, Admin or Super Admin */
    private record Actor(Long actorId, String name, String role, Long deptId, String gender, BigDecimal salary) {
        String type() { return actorId < 0 ? "USER" : "EMPLOYEE"; }
        Long accountId() { return Math.abs(actorId); }
    }

    private static Actor actor(Employee e) {
        return new Actor(e.getId(), e.getName(), e.getRole(), e.getDeptId(), e.getGender(), e.getMonthlySalary());
    }

    private static Actor actor(User u) {
        String role = "superadmin".equalsIgnoreCase(u.getRole()) ? "Super Admin" : "Admin";
        return new Actor(-u.getId(), u.getName(), role, null, u.getGender(), u.getMonthlySalary());
    }

    private Actor actor(String principal) {
        if (principal != null && principal.startsWith("emp:")) {
            return actor(employees.findById(Long.valueOf(principal.substring(4)))
                    .orElseThrow(() -> new IllegalArgumentException("Employee not found")));
        }
        return actor(users.findByEmailIgnoreCase(principal == null ? "" : principal)
                .orElseThrow(() -> new IllegalArgumentException("Account not found")));
    }

    private List<Employee> staff(Long deptId, String role) {
        return employees.findAll().stream()
                .filter(e -> e.isActive() && "APPROVED".equals(e.getRegStatus()))
                .filter(e -> role.equals(e.getRole()) && Objects.equals(deptId, e.getDeptId()))
                .toList();
    }

    private List<User> accounts(String role) {
        return users.findAll().stream()
                .filter(u -> u.isActive() && role.equalsIgnoreCase(u.getRole()))
                .toList();
    }

    // ---------------- dates and balance ----------------

    private Set<LocalDate> holidays(LocalDate from, LocalDate to) {
        return calendar.overlapping(from, to).stream()
                .filter(c -> "Holiday".equalsIgnoreCase(c.getType()))
                .flatMap(c -> {
                    LocalDate start = c.getDate().isBefore(from) ? from : c.getDate();
                    LocalDate end = c.getEndDate() == null ? c.getDate() : c.getEndDate();
                    if (end.isAfter(to)) end = to;
                    return start.isAfter(end)
                            ? java.util.stream.Stream.<LocalDate>empty()
                            : start.datesUntil(end.plusDays(1));
                })
                .collect(Collectors.toSet());
    }

    private List<LocalDate> checkDates(List<LocalDate> raw) {
        if (raw == null || raw.isEmpty() || raw.stream().anyMatch(Objects::isNull)) {
            throw new IllegalArgumentException("Choose at least one leave date.");
        }
        List<LocalDate> dates = raw.stream().distinct().sorted().toList();
        if (dates.size() > MAX_DATES) {
            throw new IllegalArgumentException("Apply for at most " + MAX_DATES + " days at a time.");
        }
        LocalDate today = LocalDate.now(ZONE);
        LocalDate first = dates.get(0);
        LocalDate last = dates.get(dates.size() - 1);
        if (first.isBefore(today)) {
            throw new IllegalArgumentException("Leave dates cannot be in the past.");
        }
        if (last.isAfter(today.plusDays(MAX_DAYS_AHEAD))) {
            throw new IllegalArgumentException("Leave can be applied up to " + MAX_DAYS_AHEAD + " days ahead.");
        }
        Set<LocalDate> off = holidays(first, last);
        for (LocalDate d : dates) {
            if (d.getDayOfWeek() == LeavePolicy.WEEKLY_OFF) {
                throw new IllegalArgumentException(d.format(DAY) + " is a Tuesday (weekly off). Remove it.");
            }
            if (off.contains(d)) {
                throw new IllegalArgumentException(d.format(DAY) + " is a company holiday. Remove it.");
            }
        }
        return dates;
    }

    private static int taken(List<LeaveRequest> mine, YearMonth ym, String status) {
        return mine.stream().filter(l -> status.equals(l.status))
                .mapToInt(l -> LeavePolicy.daysIn(l.dateList(), ym)).sum();
    }

    private Map<String, Object> balance(Actor a, List<LeaveRequest> mine, YearMonth ym, int requested) {
        int quota = LeavePolicy.monthlyQuota(a.gender());
        int approved = taken(mine, ym, "Approved");
        int pending = taken(mine, ym, "Pending");
        int unpaid = LeavePolicy.unpaid(approved + pending, requested, quota);
        BigDecimal salary = a.salary() == null ? BigDecimal.ZERO : a.salary();
        BigDecimal cut = AttendancePolicy.deductionAmount(salary, ym.lengthOfMonth(), BigDecimal.valueOf(unpaid));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("month", ym.toString());
        m.put("quota", quota);
        m.put("approved", approved);
        m.put("pending", pending);
        m.put("remaining", Math.max(0, quota - approved - pending));
        m.put("requested", requested);
        m.put("unpaid", unpaid);
        m.put("salaryCut", cut);
        return m;
    }

    /** unpaid days in one request: earlier requests use the month's allowance first */
    private static int unpaidDays(LeaveRequest target, List<LeaveRequest> sameActor, int quota) {
        List<LocalDate> dates = target.dateList();
        int unpaid = 0;
        for (YearMonth ym : dates.stream().map(YearMonth::from).distinct().toList()) {
            int before = sameActor.stream()
                    .filter(l -> !"Rejected".equals(l.status) && l.id < target.id)
                    .mapToInt(l -> LeavePolicy.daysIn(l.dateList(), ym)).sum();
            unpaid += LeavePolicy.unpaid(before, LeavePolicy.daysIn(dates, ym), quota);
        }
        return unpaid;
    }

    private static List<Map<String, Object>> perMonth(List<LocalDate> dates,
            java.util.function.BiFunction<YearMonth, Integer, Map<String, Object>> fn) {
        return dates.stream().map(YearMonth::from).distinct()
                .map(ym -> fn.apply(ym, LeavePolicy.daysIn(dates, ym))).toList();
    }

    // ---------------- my leaves ----------------

    @Transactional(readOnly = true)
    public Map<String, Object> mine(String principal) {
        Actor a = actor(principal);
        List<LeaveRequest> mine = leaves.findByActorIdOrderByIdDesc(a.actorId());
        YearMonth now = YearMonth.now(ZONE);
        int quota = LeavePolicy.monthlyQuota(a.gender());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("gender", a.gender());
        m.put("quota", quota);
        m.put("months", List.of(balance(a, mine, now, 0), balance(a, mine, now.plusMonths(1), 0)));
        m.put("requests", mine.stream().map(l -> view(l, unpaidDays(l, mine, quota), false)).toList());
        return m;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> preview(String principal, List<LocalDate> raw) {
        Actor a = actor(principal);
        List<LocalDate> dates = checkDates(raw);
        List<LeaveRequest> mine = leaves.findByActorIdOrderByIdDesc(a.actorId());
        List<Map<String, Object>> months = perMonth(dates, (ym, n) -> balance(a, mine, ym, n));
        return Map.of(
                "months", months,
                "days", dates.size(),
                "unpaid", months.stream().mapToInt(x -> (int) x.get("unpaid")).sum(),
                "salaryCut", months.stream().map(x -> (BigDecimal) x.get("salaryCut"))
                        .reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    @Transactional
    public Map<String, Object> apply(String principal, List<LocalDate> raw, String reason, boolean emergency) {
        Actor a = actor(principal);
        if ("Super Admin".equals(a.role())) {
            throw new IllegalArgumentException("The Super Admin does not need to apply for leave.");
        }
        List<LocalDate> dates = checkDates(raw);
        String why = reason == null ? "" : reason.trim();
        if (why.length() < 3 || why.length() > 500) {
            throw new IllegalArgumentException("Mention the reason for leave (3 to 500 characters).");
        }
        List<LeaveRequest> mine = leaves.findByActorIdOrderByIdDesc(a.actorId());
        for (LeaveRequest old : mine) {
            if (!"Rejected".equals(old.status) && old.dateList().stream().anyMatch(dates::contains)) {
                throw new IllegalArgumentException("You already have a leave request for one of these dates.");
            }
        }
        int unpaid = perMonth(dates, (ym, n) -> balance(a, mine, ym, n)).stream()
                .mapToInt(x -> (int) x.get("unpaid")).sum();
        if (unpaid > 0 && !emergency) {
            throw new IllegalArgumentException("Your monthly leaves are not enough. Tick Emergency leave to apply; "
                    + unpaid + " day(s) will be cut from salary.");
        }

        LeaveRequest l = new LeaveRequest();
        l.actorId = a.actorId();
        l.name = a.name();
        l.jobRole = a.role();
        l.deptId = a.deptId();
        l.setDateList(dates);
        l.reason = why;
        l.emergency = unpaid > 0;

        List<Employee> heads = List.of();
        if ("Admin".equals(a.role())) {
            l.level = SUPER;
        } else if ("Department Head".equals(a.role())) {
            l.level = ADMIN;
        } else {
            heads = staff(a.deptId(), "Department Head");
            l.level = heads.isEmpty() ? ADMIN : HEAD;
        }
        if (HEAD.equals(l.level)) {
            l.escalateAt = Instant.now().plusSeconds(escalationMinutes * 60);
        }
        leaves.saveAndFlush(l);

        String title = (l.emergency ? "Emergency leave request: " : "Leave request: ") + a.name();
        String message = a.name() + " (" + a.role() + ") asked for leave on " + label(dates) + ". Reason: " + why
                + (unpaid > 0 ? " (" + unpaid + " unpaid day(s))" : "");
        if (HEAD.equals(l.level)) {
            for (Employee h : heads) {
                send("EMPLOYEE", h.getId(), a, title, message, l);
            }
        } else {
            for (User u : accounts(l.level)) {
                send("USER", u.getId(), a, title, message, l);
            }
        }
        return view(l, unpaid, false);
    }

    // ---------------- approvals ----------------

    private boolean canDecide(Actor a, LeaveRequest l) {
        if (!"Pending".equals(l.status) || Objects.equals(a.actorId(), l.actorId)) {
            return false;
        }
        return switch (l.level) {
            case HEAD -> "Department Head".equals(a.role()) && Objects.equals(a.deptId(), l.deptId);
            case ADMIN -> "Admin".equals(a.role());
            case SUPER -> "Super Admin".equals(a.role());
            default -> false;
        };
    }

    /**
     * What this person may look at: Admin / Super Admin all requests, Department Head their department,
     * Team Leader only the approved, not yet finished leaves of their department.
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> list(String principal) {
        Actor a = actor(principal);
        if ("Team Leader".equals(a.role())) {
            return teamOnLeave(a);
        }
        List<LeaveRequest> rows;
        if (a.actorId() < 0) {
            rows = leaves.findAllByOrderByIdDesc();
        } else if ("Department Head".equals(a.role())) {
            rows = leaves.findByDeptIdOrderByIdDesc(a.deptId()).stream()
                    .filter(l -> !l.actorId.equals(a.actorId())).toList();
        } else {
            throw new IllegalArgumentException("You cannot see other people's leave requests.");
        }
        Map<Long, List<LeaveRequest>> history = new HashMap<>();
        Map<Long, Integer> quotas = new HashMap<>();
        return rows.stream().map(l -> {
            List<LeaveRequest> same = history.computeIfAbsent(l.actorId, leaves::findByActorIdOrderByIdDesc);
            int quota = quotas.computeIfAbsent(l.actorId, id -> LeavePolicy.monthlyQuota(gender(id)));
            return view(l, unpaidDays(l, same, quota), canDecide(a, l));
        }).toList();
    }

    /** who is away and when; the reason and any salary cut stay private */
    private List<Map<String, Object>> teamOnLeave(Actor a) {
        LocalDate today = LocalDate.now(ZONE);
        return leaves.findByDeptIdOrderByIdDesc(a.deptId()).stream()
                .filter(l -> "Approved".equals(l.status) && !l.actorId.equals(a.actorId()))
                .filter(l -> l.dateList().stream().anyMatch(d -> !d.isBefore(today)))
                .sorted(Comparator.comparing((LeaveRequest l) -> l.dateList().get(0)))
                .map(l -> {
                    Map<String, Object> m = view(l, 0, false);
                    m.remove("reason");
                    m.put("emergency", false);
                    return m;
                })
                .toList();
    }

    @Transactional
    public Map<String, Object> decide(String principal, Long id, String status) {
        if (!"Approved".equals(status) && !"Rejected".equals(status)) {
            throw new IllegalArgumentException("Choose Approved or Rejected.");
        }
        Actor a = actor(principal);
        LeaveRequest l = leaves.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Leave request not found"));
        // the 30 minutes may have run out before the scheduled job got to it
        if (isDue(l)) {
            throw new IllegalArgumentException("The time to respond is over. This request has gone to the Admin.");
        }
        if (!canDecide(a, l)) {
            throw new IllegalArgumentException("Pending".equals(l.status)
                    ? "This request is not waiting for your decision."
                    : "This request was already decided.");
        }
        l.status = status;
        l.actionBy = a.name();
        l.actionRole = a.role();
        l.actionAt = Instant.now();
        leaves.saveAndFlush(l);

        String word = status.toLowerCase(Locale.ROOT);
        String when = label(l.dateList());
        String type = l.actorId < 0 ? "USER" : "EMPLOYEE";
        send(type, Math.abs(l.actorId), a, "Your leave is " + word,
                "Your leave on " + when + " was " + word + " by " + a.name() + " (" + a.role() + ").", l);
        if ("Approved".equals(status) && l.deptId != null) {
            for (Employee leader : staff(l.deptId, "Team Leader")) {
                if (!leader.getId().equals(l.actorId) && !leader.getId().equals(a.actorId())) {
                    send("EMPLOYEE", leader.getId(), a, l.name + " will be on leave",
                            "Leave of " + l.name + " on " + when + " was approved by " + a.name() + ".", l);
                }
            }
        }
        return view(l, 0, false);
    }

    private static boolean isDue(LeaveRequest l) {
        return "Pending".equals(l.status) && HEAD.equals(l.level) && !l.escalateAt.isAfter(Instant.now());
    }

    /** Head did not respond in time: hand the request to the Admin. */
    @Transactional
    public int escalateDue() {
        List<LeaveRequest> due = leaves.findByStatusAndLevelAndEscalateAtLessThanEqual("Pending", HEAD, Instant.now());
        for (LeaveRequest l : due) {
            l.level = ADMIN;
            l.escalatedAt = Instant.now();
            for (User u : accounts(ADMIN)) {
                notifications.notifyRecipient("USER", u.getId(), null, "Leave escalated: " + l.name,
                        "The Department Head did not respond. " + l.name + " asked for leave on "
                                + label(l.dateList()) + ". Reason: " + l.reason, "LEAVE", l.id);
            }
            notifications.notifyRecipient("EMPLOYEE", l.actorId, null, "Your leave request went to the Admin",
                    "Your Department Head did not respond in time, so the Admin will decide your leave on "
                            + label(l.dateList()) + ".", "LEAVE", l.id);
        }
        return due.size();
    }

    // ---------------- Super Admin records an Admin's gender ----------------

    @Transactional
    public void setAdminGender(String principal, Long userId, String gender) {
        if (!"Super Admin".equals(actor(principal).role())) {
            throw new IllegalArgumentException("Only the Super Admin can change this.");
        }
        if (!LeavePolicy.isGender(gender)) {
            throw new IllegalArgumentException("Select Male or Female.");
        }
        User u = users.findById(userId).filter(x -> "admin".equalsIgnoreCase(x.getRole()))
                .orElseThrow(() -> new IllegalArgumentException("Admin not found"));
        u.setGender(gender);
        users.save(u);
    }

    // ---------------- helpers ----------------

    private String gender(Long actorId) {
        return actorId < 0
                ? users.findById(-actorId).map(User::getGender).orElse(null)
                : employees.findById(actorId).map(Employee::getGender).orElse(null);
    }

    private void send(String type, Long to, Actor from, String title, String message, LeaveRequest l) {
        notifications.notifyRecipient(type, to, from.accountId(), title, message, "LEAVE", l.id);
    }

    private static String label(List<LocalDate> dates) {
        return dates.stream().map(d -> d.format(DAY)).collect(Collectors.joining(", "));
    }

    private static Map<String, Object> view(LeaveRequest l, int unpaid, boolean canDecide) {
        List<LocalDate> dates = l.dateList();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", l.id);
        m.put("userId", l.actorId);
        m.put("name", l.name);
        m.put("jobRole", l.jobRole);
        m.put("deptId", l.deptId);
        m.put("dates", dates.stream().map(LocalDate::toString).toList());
        m.put("from", dates.get(0).toString());
        m.put("to", dates.get(dates.size() - 1).toString());
        m.put("days", dates.size());
        m.put("unpaidDays", unpaid);
        m.put("emergency", l.emergency);
        m.put("reason", l.reason);
        m.put("status", l.status);
        m.put("level", l.level);
        m.put("escalateAt", l.escalateAt == null ? null : l.escalateAt.toString());
        m.put("escalatedAt", l.escalatedAt == null ? null : l.escalatedAt.toString());
        m.put("actionBy", l.actionBy);
        m.put("actionRole", l.actionRole);
        m.put("actionAt", l.actionAt == null ? null : l.actionAt.toString());
        m.put("createdAt", l.createdAt.toString());
        m.put("canDecide", canDecide);
        return m;
    }
}
