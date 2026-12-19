package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.entity.MissedCheckoutRequest;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.*;

/**
 * Forgot to check out: the next check-in stays locked until the explanation is approved.
 * Department Head, then Admin, then Super Admin, 30 minutes each. Super Admin is exempt.
 */
@Service
public class MissedCheckoutService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private static final java.time.format.DateTimeFormatter HM =
            java.time.format.DateTimeFormatter.ofPattern("hh:mm a", Locale.ENGLISH);
    private static final String HEAD = "head";
    private static final String ADMIN = "admin";
    private static final String SUPER = "superadmin";

    private final MissedCheckoutRequestRepository requests;
    private final AttendanceRecordRepository records;
    private final EmployeeRepository employees;
    private final UserRepository users;
    private final NotificationService notifications;
    private final long minutes;

    public MissedCheckoutService(MissedCheckoutRequestRepository requests, AttendanceRecordRepository records,
                                 EmployeeRepository employees, UserRepository users, NotificationService notifications,
                                 @Value("${app.attendance.escalation-minutes:30}") long minutes) {
        this.requests = requests;
        this.records = records;
        this.employees = employees;
        this.users = users;
        this.notifications = notifications;
        this.minutes = minutes;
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

    /** the last earlier day, if it has no check-out and is not yet approved */
    private Optional<AttendanceLite> openDay(Actor a) {
        if ("Super Admin".equals(a.role())) {
            return Optional.empty();
        }
        return records.findFirstLiteByEmployeeIdAndWorkDateBeforeOrderByWorkDateDesc(a.id(), LocalDate.now(ZONE))
                .filter(r -> r.getCheckOutAt() == null)
                .filter(r -> requests.findByAttendanceId(r.getId())
                        .map(q -> !"Approved".equals(q.status)).orElse(true));
    }

    /** null when check-in is allowed */
    @Transactional(readOnly = true)
    public Map<String, Object> blocked(Long actorId) {
        return openDay(actor(actorId)).map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("date", r.getWorkDate().toString());
            m.put("request", requests.findByAttendanceId(r.getId()).map(q -> view(q, false)).orElse(null));
            return m;
        }).orElse(null);
    }

    /**
     * The time this person's check-in must be recorded at: the moment they sent the approved
     * explanation, so the wait for approval never makes them late. Only for an explanation sent today
     * while check-in was open; otherwise empty and the check-in uses the time of the check-in itself.
     */
    @Transactional(readOnly = true)
    public Optional<LocalDateTime> approvedCheckInTime(Long actorId) {
        LocalDate today = LocalDate.now(ZONE);
        return requests.findFirstByActorIdAndStatusOrderByIdDesc(actorId, "Approved")
                .filter(q -> q.createdAt != null)
                .map(q -> LocalDateTime.ofInstant(q.createdAt, ZONE).withNano(0))
                .filter(t -> t.toLocalDate().equals(today) && AttendancePolicy.canBeCheckInTime(t));
    }

    @Transactional
    public Map<String, Object> explain(Long actorId, String reason) {
        Actor a = actor(actorId);
        AttendanceLite day = openDay(a).orElseThrow(() -> new IllegalArgumentException("Nothing to explain. You can check in."));
        String why = reason == null ? "" : reason.trim();
        if (why.length() < 5 || why.length() > 500) {
            throw new IllegalArgumentException("Write the explanation (5 to 500 characters).");
        }
        MissedCheckoutRequest q = requests.findByAttendanceId(day.getId()).orElseGet(MissedCheckoutRequest::new);
        if ("Pending".equals(q.status)) {
            throw new IllegalArgumentException("Your explanation is already waiting for approval.");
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
        MissedCheckoutRequest q = requests.findById(id)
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
        LocalDateTime sent = LocalDateTime.ofInstant(q.createdAt, ZONE).withNano(0);
        boolean backdated = sent.toLocalDate().equals(LocalDate.now(ZONE)) && AttendancePolicy.canBeCheckInTime(sent);
        send(q.actorId, a.id(), "Missed check-out " + status.toLowerCase(Locale.ROOT),
                "Approved".equals(status)
                        ? a.name() + " approved your explanation. You can check in now."
                                + (backdated ? " Your check-in will be recorded at " + sent.format(HM)
                                        + ", the time you sent your request." : "")
                        : a.name() + " rejected your explanation. Send a new one to check in.", q.id);
        return view(q, false);
    }

    /** Nobody answered in time: head -> admin -> super admin. */
    @Transactional
    public void escalateDue() {
        for (MissedCheckoutRequest q : requests.findByStatusAndEscalateAtLessThanEqual("Pending", Instant.now())) {
            q.level = HEAD.equals(q.level) && !accounts(ADMIN).isEmpty() ? ADMIN : SUPER;
            q.escalateAt = SUPER.equals(q.level) ? null : Instant.now().plusSeconds(minutes * 60);
            tellApprovers(q);
        }
    }

    private boolean canDecide(Actor a, MissedCheckoutRequest q) {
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

    private void tellApprovers(MissedCheckoutRequest q) {
        List<Long> ids = HEAD.equals(q.level)
                ? heads(q.deptId).stream().map(Employee::getId).toList()
                : accounts(q.level).stream().map(u -> -u.getId()).toList();
        for (Long to : ids) {
            LocalDateTime sent = LocalDateTime.ofInstant(q.createdAt, ZONE);
            send(to, q.actorId, "Missed check-out: " + q.name,
                    q.name + " did not check out on " + q.workDate + ". Explanation: " + q.reason
                            + " (sent at " + sent.format(HM) + "). If approved, the check-in is recorded at "
                            + (AttendancePolicy.canBeCheckInTime(sent) ? "that time." : "the time of check-in."), q.id);
        }
    }

    private void send(Long to, Long from, String title, String message, Long requestId) {
        notifications.notifyRecipient(to < 0 ? "USER" : "EMPLOYEE", Math.abs(to), Math.abs(from),
                title, message, "MISSED_CHECKOUT", requestId);
    }

    private static Map<String, Object> view(MissedCheckoutRequest q, boolean canDecide) {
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
