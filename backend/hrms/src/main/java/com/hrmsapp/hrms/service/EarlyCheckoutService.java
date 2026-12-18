package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.entity.EarlyCheckoutRequest;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.*;

/**
 * Leaving before office closing time needs permission: employee / team leader -> Department Head,
 * head -> Admin, Admin -> Super Admin, moving up every 30 minutes without an answer.
 */
@Service
public class EarlyCheckoutService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private static final String HEAD = "head";
    private static final String ADMIN = "admin";
    private static final String SUPER = "superadmin";

    private final EarlyCheckoutRequestRepository requests;
    private final AttendanceRecordRepository records;
    private final EmployeeRepository employees;
    private final UserRepository users;
    private final NotificationService notifications;
    private final long minutes;
    private final CalendarService calendar;

    public EarlyCheckoutService(EarlyCheckoutRequestRepository requests, AttendanceRecordRepository records,
                                 EmployeeRepository employees, UserRepository users, NotificationService notifications, CalendarService calendar,
                                 @Value("${app.attendance.escalation-minutes:30}") long minutes) {
        this.requests = requests;
        this.records = records;
        this.employees = employees;
        this.users = users;
        this.notifications = notifications;
        this.minutes = minutes;
        this.calendar = calendar;
    }

    private record Actor(Long id, String name, String role, Long deptId) {}

    private Actor actor(Long actorId) {
        if (actorId < 0) {
            User u = users.findById(-actorId).orElseThrow(() -> new IllegalArgumentException("Account not found"));
            return new Actor(actorId, u.getName(),
                    "SUPERADMIN".equalsIgnoreCase(u.getRole().trim()) ? "Super Admin" : "Admin", null);
        }
        Employee e = employees.findById(actorId).orElseThrow(() -> new IllegalArgumentException("Employee not found"));
        return new Actor(actorId, e.getName(), e.getRole(), e.getDeptId());
    }

    private boolean beforeClosing() {
        return LocalTime.now(ZONE).isBefore(AttendancePolicy.OFFICE_END);
    }

    /** today's check-in, if leaving now is early and not yet approved */
    private Optional<AttendanceLite> openDay(Actor a) {
        LocalDate today = LocalDate.now(ZONE);
        if ("Super Admin".equals(a.role()) || !beforeClosing()
                || !calendar.daysOff(a.id(), a.deptId(), today, today).isEmpty()) {
            return Optional.empty();
        }
        return records.findFirstLiteByEmployeeIdAndWorkDateBeforeOrderByWorkDateDesc(a.id(), today.plusDays(1))
                .filter(r -> today.equals(r.getWorkDate()) && r.getCheckOutAt() == null)
                .filter(r -> requests.findByAttendanceId(r.getId())
                        .map(q -> !"Approved".equals(q.status)).orElse(true));
    }

    /** null when check-out needs no permission */
    @Transactional(readOnly = true)
    public Map<String, Object> blocked(Long actorId) {
        return openDay(actor(actorId)).map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("date", r.getWorkDate().toString());
            m.put("request", requests.findByAttendanceId(r.getId()).map(q -> view(q, false)).orElse(null));
            return m;
        }).orElse(null);
    }

    @Transactional
    public Map<String, Object> explain(Long actorId, String reason) {
        Actor a = actor(actorId);
        AttendanceLite day = openDay(a).orElseThrow(() -> new IllegalArgumentException("No permission needed. You can check out."));
        String why = reason == null ? "" : reason.trim();
        if (why.length() < 5 || why.length() > 500) {
            throw new IllegalArgumentException("Write the reason (5 to 500 characters).");
        }
        EarlyCheckoutRequest q = requests.findByAttendanceId(day.getId()).orElseGet(EarlyCheckoutRequest::new);
        if ("Pending".equals(q.status)) {
            throw new IllegalArgumentException("Your request is already waiting for approval.");
        }
        q.attendanceId = day.getId();
        q.actorId = a.id();
        q.name = a.name();
        q.jobRole = a.role();
        q.deptId = a.deptId();
        q.workDate = day.getWorkDate();
        q.reason = why;
        q.status = "Pending";
        q.createdAt = Instant.now();
        q.actionBy = null;
        q.actionRole = null;
        q.actionAt = null;
        if ("Admin".equals(a.role())) {
            q.level = SUPER;
        } else if ("Department Head".equals(a.role()) || heads(a.deptId()).isEmpty()) {
            q.level = accounts(ADMIN).isEmpty() ? SUPER : ADMIN;
        } else {
            q.level = HEAD;
        }
        q.escalateAt = SUPER.equals(q.level) ? null : Instant.now().plusSeconds(minutes * 60);
        requests.saveAndFlush(q);
        tellApprovers(q);
        return view(q, false);
    }

    /** what this person has to decide or has already decided; Admin and Super Admin see everything */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> list(Long actorId) {
        Actor a = actor(actorId);
        return requests.findTop200ByOrderByIdDesc().stream()
                .filter(q -> a.id() < 0
                        || ("Department Head".equals(a.role()) && Objects.equals(a.deptId(), q.deptId) && !a.id().equals(q.actorId)))
                .map(q -> view(q, canDecide(a, q)))
                .toList();
    }

    @Transactional
    public Map<String, Object> decide(Long actorId, Long id, String status) {
        if (!"Approved".equals(status) && !"Rejected".equals(status)) {
            throw new IllegalArgumentException("Choose Approved or Rejected.");
        }
        Actor a = actor(actorId);
        EarlyCheckoutRequest q = requests.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Request not found"));
        if (q.escalateAt != null && !q.escalateAt.isAfter(Instant.now()) && "Pending".equals(q.status)) {
            throw new IllegalArgumentException("The time to respond is over. This request is moving to the next level.");
        }
        if (!canDecide(a, q)) {
            throw new IllegalArgumentException("This request is not waiting for your decision.");
        }
        q.status = status;
        q.actionBy = a.name();
        q.actionRole = a.role();
        q.actionAt = Instant.now();
        q.escalateAt = null;
        requests.saveAndFlush(q);
        send(q.actorId, a.id(), "Early check-out " + status.toLowerCase(Locale.ROOT),
                "Approved".equals(status)
                        ? a.name() + " approved your early check-out. You can check out now."
                        : a.name() + " rejected your early check-out request.", q.id);
        return view(q, false);
    }

    /** Nobody answered in time: head -> admin -> super admin. */
    @Transactional
    public void escalateDue() {
        for (EarlyCheckoutRequest q : requests.findByStatusAndEscalateAtLessThanEqual("Pending", Instant.now())) {
            // closing time or the day has passed: permission is no longer needed
            if (!beforeClosing() || q.workDate.isBefore(LocalDate.now(ZONE))) {
                q.status = "Closed";
                q.escalateAt = null;
                continue;
            }
            q.level = HEAD.equals(q.level) && !accounts(ADMIN).isEmpty() ? ADMIN : SUPER;
            q.escalateAt = SUPER.equals(q.level) ? null : Instant.now().plusSeconds(minutes * 60);
            tellApprovers(q);
        }
    }

    private boolean canDecide(Actor a, EarlyCheckoutRequest q) {
        if (!"Pending".equals(q.status) || a.id().equals(q.actorId)) {
            return false;
        }
        return switch (q.level) {
            case HEAD -> "Department Head".equals(a.role()) && Objects.equals(a.deptId(), q.deptId);
            case ADMIN -> "Admin".equals(a.role());
            case SUPER -> "Super Admin".equals(a.role());
            default -> false;
        };
    }

    private List<Employee> heads(Long deptId) {
        return employees.findAll().stream()
                .filter(e -> e.isActive() && "APPROVED".equals(e.getRegStatus()))
                .filter(e -> "Department Head".equals(e.getRole()) && Objects.equals(deptId, e.getDeptId()))
                .toList();
    }

    private List<User> accounts(String role) {
        return users.findAll().stream().filter(u -> u.isActive() && role.equalsIgnoreCase(u.getRole())).toList();
    }

    private void tellApprovers(EarlyCheckoutRequest q) {
        List<Long> ids = HEAD.equals(q.level)
                ? heads(q.deptId).stream().map(Employee::getId).toList()
                : accounts(q.level).stream().map(u -> -u.getId()).toList();
        for (Long to : ids) {
            send(to, q.actorId, "Early check-out: " + q.name,
                    q.name + " wants to check out early on " + q.workDate + ". Reason: " + q.reason, q.id);
        }
    }

    private void send(Long to, Long from, String title, String message, Long requestId) {
        notifications.notifyRecipient(to < 0 ? "USER" : "EMPLOYEE", Math.abs(to), Math.abs(from),
                title, message, "EARLY_CHECKOUT", requestId);
    }

    private static Map<String, Object> view(EarlyCheckoutRequest q, boolean canDecide) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", q.id);
        m.put("name", q.name);
        m.put("jobRole", q.jobRole);
        m.put("date", q.workDate.toString());
        m.put("reason", q.reason);
        m.put("status", q.status);
        m.put("level", q.level);
        m.put("createdAt", q.createdAt.toString());
        m.put("actionBy", q.actionBy);
        m.put("canDecide", canDecide);
        return m;
    }
}
