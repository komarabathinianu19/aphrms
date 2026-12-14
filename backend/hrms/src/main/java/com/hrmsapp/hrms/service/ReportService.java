package com.hrmsapp.hrms.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import com.hrmsapp.hrms.service.TaskPolicy.Person;
import java.io.IOException;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class ReportService {
    public record Generate(String period, LocalDate from, LocalDate to, String scope, Long departmentId) {}
    public record Send(String recipientType, Long recipientId, String note) {}
    private record Actor(Person p, String name) {
        String type() { return p.employee() ? "EMPLOYEE" : "USER"; }
    }
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    /** The only notes allowed on summary reports and on anything sent to Admin / Super Admin. */
    private static final List<String> SAFE_NOTES = List.of("", "For your review", "Period report attached", "Please acknowledge");

    private final ReportRepository reports;
    private final WorkLogRepository logs;
    private final WorkLogFileRepository files;
    private final UrgentTaskRepository tasks;
    private final EmployeeRepository employees;
    private final UserRepository users;
    private final NotificationService notifications;
    private final ObjectMapper json = new ObjectMapper();

    @Value("${app.reports.max-days:366}") private int maxDays;

    public ReportService(ReportRepository reports, WorkLogRepository logs, WorkLogFileRepository files,
            UrgentTaskRepository tasks, EmployeeRepository employees, UserRepository users, NotificationService notifications) {
        this.reports = reports; this.logs = logs; this.files = files; this.tasks = tasks;
        this.employees = employees; this.users = users; this.notifications = notifications;
    }

    private static ResponseStatusException fail(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }

    private static boolean active(Employee e) {
        return e.isActive() && "APPROVED".equalsIgnoreCase(e.getRegStatus());
    }

    private static Actor of(Employee e) {
        return new Actor(new Person(true, e.getId(), TaskPolicy.rankOf(e.getRole()), e.getDeptId()), e.getName());
    }

    private static Optional<Actor> of(User u) {
        String role = String.valueOf(u.getRole()).trim().toUpperCase(Locale.ROOT);
        if (!u.isActive() || !(role.equals("ADMIN") || role.equals("SUPERADMIN"))) return Optional.empty();
        return Optional.of(new Actor(new Person(false, u.getId(), role.equals("ADMIN") ? 4 : 5, null), u.getName()));
    }

    private Actor actor(String principal) {
        Optional<Actor> a = principal.startsWith("emp:")
                ? employees.findById(Long.valueOf(principal.substring(4))).filter(ReportService::active).map(ReportService::of)
                : users.findByEmailIgnoreCase(principal).flatMap(ReportService::of);
        return a.orElseThrow(() -> fail(HttpStatus.FORBIDDEN, "Account access denied."));
    }

    // ---------- generate ----------

    public Map<String, Object> generate(String principal, Generate g) {
        Actor me = actor(principal);
        if (g == null) throw fail(HttpStatus.BAD_REQUEST, "Report details are required.");
        String scope = String.valueOf(g.scope());
        if (!ReportRules.canGenerate(me.p(), scope)) throw fail(HttpStatus.FORBIDDEN, "Report scope not allowed.");
        ReportRules.Range range;
        try {
            range = ReportRules.period(g.period(), LocalDate.now(INDIA), g.from(), g.to(), maxDays);
        } catch (IllegalArgumentException ex) {
            throw fail(HttpStatus.BAD_REQUEST, ex.getMessage());
        }
        Report r = new Report();
        r.senderType = me.type(); r.senderId = me.p().id(); r.senderName = me.name();
        r.senderRank = me.p().rank(); r.deptId = me.p().deptId(); r.scope = scope;
        r.periodFrom = range.from(); r.periodTo = range.to(); r.generatedAt = LocalDateTime.now(INDIA);
        Long dept = me.p().employee() ? me.p().deptId() : g.departmentId();
        try {
            r.snapshot = json.writeValueAsString(build(me, scope, dept, range));
        } catch (IOException ex) {
            throw new IllegalStateException(ex);
        }
        return view(reports.save(r), true);
    }

    private ReportFiles.Snapshot build(Actor me, String scope, Long dept, ReportRules.Range range) {
        boolean mine = scope.equals("MINE"), summary = scope.equals("SUMMARY");
        Map<String, String> people = new LinkedHashMap<>();   // "TYPE:id" -> name
        List<Employee> staff = new ArrayList<>();
        if (mine) {
            people.put(me.type() + ":" + me.p().id(), me.name());
        } else {
            for (Employee e : employees.findAll()) {
                if (active(e) && TaskPolicy.rankOf(e.getRole()) == 1 && (dept == null || dept.equals(e.getDeptId()))) {
                    staff.add(e);
                    people.put("EMPLOYEE:" + e.getId(), e.getName());
                }
            }
        }
        List<WorkLog> work = (mine
                ? logs.findByOwnerTypeAndOwnerIdAndWorkDateBetweenOrderByWorkDateDescIdDesc(me.type(), me.p().id(), range.from(), range.to())
                : logs.findByOwnerRankAndWorkDateBetween(1, range.from(), range.to())).stream()
                .filter(w -> people.containsKey(w.ownerType + ":" + w.ownerId))
                .filter(w -> mine || dept == null || dept.equals(w.deptId))
                .toList();
        List<UrgentTask> due = tasks.findAllByOrderByCreatedAtDesc().stream()
                .filter(t -> people.containsKey(taskOwner(t)))
                .filter(t -> t.dueDate != null && !t.dueDate.isBefore(range.from()) && !t.dueDate.isAfter(range.to()))
                .toList();
        LocalDate today = LocalDate.now(INDIA);

        List<List<String>> head = new ArrayList<>();
        add(head, "Period", range.from() + " to " + range.to() + " (inclusive, Asia/Kolkata)");
        add(head, "Generated by", me.name());
        add(head, "Generated at", LocalDateTime.now(INDIA).withNano(0) + " IST");
        add(head, "Updates counted by", "work date");
        add(head, "Tasks counted by", "due date; status as at generation");
        long submitted = work.stream().map(w -> w.ownerType + ":" + w.ownerId).distinct().count();
        add(head, "Employees who submitted", mine ? String.valueOf(submitted) : submitted + " of " + staff.size());
        add(head, "Submissions", work.size());
        for (String s : List.of("COMPLETED", "IN_PROGRESS", "BLOCKED")) add(head, "Updates " + s, work.stream().filter(w -> s.equals(w.status)).count());
        for (String s : List.of("PENDING", "IN_PROGRESS", "COMPLETED")) add(head, "Tasks " + s, due.stream().filter(t -> s.equals(t.status)).count());
        add(head, "Tasks overdue", due.stream().filter(t -> overdue(t, today)).count());

        List<List<String>> rows = new ArrayList<>();
        List<String> columns;
        if (summary) {
            columns = List.of("ID", "Name", "Department", "Updates", "Completed", "In progress", "Blocked", "Tasks", "Overdue", "Latest update");
            for (Employee e : staff) {
                var w = work.stream().filter(x -> e.getId().equals(x.ownerId)).toList();
                var t = due.stream().filter(x -> e.getId().equals(x.assignedTo)).toList();
                rows.add(List.of(String.valueOf(e.getEmployeeId()), e.getName(), "Department " + e.getDeptId(),
                        String.valueOf(w.size()), count(w, "COMPLETED"), count(w, "IN_PROGRESS"), count(w, "BLOCKED"),
                        String.valueOf(t.size()), String.valueOf(t.stream().filter(x -> overdue(x, today)).count()),
                        w.stream().map(x -> x.createdAt).max(Comparator.naturalOrder()).map(x -> x.withNano(0).toString()).orElse("-")));
            }
        } else {
            columns = List.of("Type", "Employee", "Date", "Title", "Status", "Details");
            for (WorkLog w : work) {
                StringBuilder d = new StringBuilder();
                part(d, "Description", w.description); part(d, "Completed", w.completedWork); part(d, "Pending", w.pendingWork);
                part(d, "Blockers", w.blockers); part(d, "Next", w.nextSteps); part(d, "Sheets", w.sheetLinks);
                files.info(w.id).forEach(f -> part(d, "Evidence", f.getFileName()));
                rows.add(List.of("Update", w.ownerName, w.workDate.toString(), w.title, w.status, d.toString()));
            }
            for (UrgentTask t : due) {
                StringBuilder d = new StringBuilder();
                part(d, "Instructions", t.description); part(d, "Completion note", t.completionNote);
                rows.add(List.of("Task", people.get(taskOwner(t)), t.dueDate.toString(), t.title,
                        t.status + (overdue(t, today) ? " (overdue)" : ""), d.toString()));
            }
        }
        String title = mine ? "My work report" : summary ? "Employee summary report" : "Department work report";
        return new ReportFiles.Snapshot(title, head, columns, rows);
    }

    private static String taskOwner(UrgentTask t) {
        return ("USER".equals(t.assignedToType) ? "USER:" : "EMPLOYEE:") + t.assignedTo;
    }
    private static boolean overdue(UrgentTask t, LocalDate today) {
        return t.dueDate.isBefore(today) && !"COMPLETED".equals(t.status);
    }
    private static String count(List<WorkLog> w, String status) {
        return String.valueOf(w.stream().filter(x -> status.equals(x.status)).count());
    }
    private static void add(List<List<String>> head, String key, Object value) {
        head.add(List.of(key, String.valueOf(value)));
    }
    private static void part(StringBuilder d, String label, String value) {
        if (value != null && !value.isBlank()) d.append(label).append(": ").append(value.trim()).append('\n');
    }

    // ---------- access ----------

    /** Rechecked on every open and download. */
    private Report open(Actor me, Long id) {
        Report r = reports.findById(id).orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "Report not found."));
        boolean sender = me.type().equals(r.senderType) && me.p().id().equals(r.senderId)
                && ReportRules.canGenerate(me.p(), r.scope)
                && (r.scope.equals("MINE") || Objects.equals(me.p().deptId(), r.deptId));
        boolean recipient = me.type().equals(r.recipientType) && me.p().id().equals(r.recipientId) && r.revokedAt == null
                && ReportRules.canReceive(r.scope, r.senderRank, r.deptId, me.p());
        if (!sender && !recipient) throw fail(HttpStatus.NOT_FOUND, "Report not found.");
        if (recipient && r.viewedAt == null) r.viewedAt = LocalDateTime.now(INDIA);
        return r;
    }

    private Map<String, Object> view(Report r, boolean full) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.id); m.put("scope", r.scope); m.put("from", r.periodFrom); m.put("to", r.periodTo);
        m.put("senderName", r.senderName); m.put("recipientName", r.recipientName); m.put("note", r.note);
        m.put("generatedAt", r.generatedAt); m.put("sentAt", r.sentAt); m.put("viewedAt", r.viewedAt);
        m.put("acknowledgedAt", r.acknowledgedAt);
        m.put("state", r.revokedAt != null ? "REVOKED" : r.recipientId == null ? "DRAFT"
                : r.acknowledgedAt != null ? "ACKNOWLEDGED" : r.viewedAt != null ? "VIEWED" : "SENT");
        if (full) m.put("snapshot", snapshot(r));
        return m;
    }

    private ReportFiles.Snapshot snapshot(Report r) {
        try {
            return json.readValue(r.snapshot, ReportFiles.Snapshot.class);
        } catch (IOException ex) {
            throw new IllegalStateException(ex);
        }
    }

    public Map<String, Object> get(String principal, Long id) {
        Actor me = actor(principal);
        Report r = open(me, id);
        Map<String, Object> m = view(r, true);
        m.put("received", me.type().equals(r.recipientType) && me.p().id().equals(r.recipientId));
        return m;
    }

    public byte[] file(String principal, Long id, boolean pdf) {
        var s = snapshot(open(actor(principal), id));
        return pdf ? ReportFiles.pdf(s) : ReportFiles.xlsx(s);
    }

    public List<Map<String, Object>> list(String principal, String box) {
        Actor me = actor(principal);
        if (!List.of("received", "sent", "drafts").contains(box)) throw fail(HttpStatus.BAD_REQUEST, "Unknown box.");
        var found = box.equals("received")
                ? reports.findByRecipientTypeAndRecipientIdOrderByIdDesc(me.type(), me.p().id()).stream()
                        .filter(r -> r.revokedAt == null && ReportRules.canReceive(r.scope, r.senderRank, r.deptId, me.p()))
                : reports.findBySenderTypeAndSenderIdOrderByIdDesc(me.type(), me.p().id()).stream()
                        .filter(r -> (r.recipientId == null) == box.equals("drafts"));
        return found.map(r -> view(r, false)).toList();
    }

    // ---------- share ----------

    private Report draft(Actor me, Long id) {
        Report r = open(me, id);
        if (r.recipientId != null || !me.type().equals(r.senderType) || !me.p().id().equals(r.senderId)) {
            throw fail(HttpStatus.BAD_REQUEST, "Only your own draft can be sent.");
        }
        if (me.p().rank() != r.senderRank || !Objects.equals(me.p().deptId(), r.deptId)) {
            throw fail(HttpStatus.CONFLICT, "Your role or department changed. Generate the report again.");
        }
        return r;
    }

    private List<Actor> allowed(Report r) {
        List<Actor> out = new ArrayList<>();
        employees.findAll().stream().filter(ReportService::active).map(ReportService::of).forEach(out::add);
        users.findAll().forEach(u -> of(u).ifPresent(out::add));
        out.removeIf(a -> (a.type().equals(r.senderType) && a.p().id().equals(r.senderId))
                || !ReportRules.canReceive(r.scope, r.senderRank, r.deptId, a.p()));
        return out;
    }

    public Map<String, Object> recipients(String principal, Long id) {
        Report r = draft(actor(principal), id);
        var list = allowed(r).stream().map(a -> Map.of("type", a.type(), "id", a.p().id(), "name", a.name())).toList();
        boolean restricted = r.scope.equals("SUMMARY") || r.senderRank >= 3;
        return Map.of("recipients", list, "notes", restricted ? SAFE_NOTES : List.of());
    }

    public Map<String, Object> send(String principal, Long id, Send s) {
        if (s == null) throw fail(HttpStatus.BAD_REQUEST, "Recipient is required.");
        Report d = draft(actor(principal), id);
        Actor to = allowed(d).stream()
                .filter(a -> a.type().equals(s.recipientType()) && a.p().id().equals(s.recipientId()))
                .findFirst().orElseThrow(() -> fail(HttpStatus.FORBIDDEN, "You cannot send this report to that person."));
        String note = s.note() == null ? "" : s.note().trim();
        if (note.length() > 500 || ((d.scope.equals("SUMMARY") || !to.p().employee()) && !SAFE_NOTES.contains(note))) {
            throw fail(HttpStatus.BAD_REQUEST, "Choose one of the standard notes.");
        }
        Report r = reports.findBySourceIdAndRecipientTypeAndRecipientId(d.id, to.type(), to.p().id()).orElse(null);
        if (r != null && r.revokedAt == null) return view(r, false);
        if (r == null) {
            r = new Report();
            r.sourceId = d.id; r.senderType = d.senderType; r.senderId = d.senderId; r.senderName = d.senderName;
            r.senderRank = d.senderRank; r.deptId = d.deptId; r.scope = d.scope; r.periodFrom = d.periodFrom;
            r.periodTo = d.periodTo; r.snapshot = d.snapshot; r.generatedAt = d.generatedAt;
            r.recipientType = to.type(); r.recipientId = to.p().id(); r.recipientName = to.name();
        }
        r.note = note; r.sentAt = LocalDateTime.now(INDIA);
        r.revokedAt = null; r.viewedAt = null; r.acknowledgedAt = null;
        reports.saveAndFlush(r);
        notifications.notifyRecipient(to.type(), to.p().id(), d.senderId, "Report received",
                d.senderName + " sent you a report for " + d.periodFrom + " to " + d.periodTo, "REPORT_RECEIVED", r.id);
        return view(r, false);
    }

    public Map<String, Object> acknowledge(String principal, Long id) {
        Actor me = actor(principal);
        Report r = open(me, id);
        if (!me.type().equals(r.recipientType) || !me.p().id().equals(r.recipientId)) throw fail(HttpStatus.FORBIDDEN, "Recipient only.");
        if (r.acknowledgedAt == null) r.acknowledgedAt = LocalDateTime.now(INDIA);
        return view(r, false);
    }

    public Map<String, Object> revoke(String principal, Long id) {
        Actor me = actor(principal);
        Report r = reports.findById(id)
                .filter(x -> x.recipientId != null && me.type().equals(x.senderType) && me.p().id().equals(x.senderId))
                .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "Report not found."));
        r.revokedAt = LocalDateTime.now(INDIA);
        return view(r, false);
    }
}
