package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import java.io.IOException;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class WorkLogService {
    public record Link(String title, String url) {}
    public record Request(String requestKey, LocalDate workDate, String title, String description, String completedWork,
            String pendingWork, String blockers, String nextSteps, String status, Long taskId, List<Link> links) {}
    private record Actor(String type, Long id, String name, int rank, Long deptId) {
        TaskPolicy.Person person() { return new TaskPolicy.Person("EMPLOYEE".equals(type), id, rank, deptId); }
    }
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    private final WorkLogRepository logs;
    private final WorkLogFileRepository files;
    private final EmployeeRepository employees;
    private final UserRepository users;
    private final UrgentTaskRepository tasks;
    private final NotificationService notifications;
    private final CalendarService calendar;

    @Value("${app.evidence.max-files:5}") private int maxFiles;
    @Value("${app.evidence.max-file-bytes:10485760}") private long maxBytes;
    @Value("${app.evidence.max-total-bytes:52428800}") private long maxTotal;

    public WorkLogService(WorkLogRepository logs, WorkLogFileRepository files, EmployeeRepository employees,
            UserRepository users, UrgentTaskRepository tasks, NotificationService notifications, CalendarService calendar) {
        this.logs = logs; this.files = files; this.employees = employees;
        this.users = users; this.tasks = tasks; this.notifications = notifications; this.calendar = calendar;
    }

    private static ResponseStatusException fail(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }

    private static boolean active(Employee e) {
        return e.isActive() && "APPROVED".equalsIgnoreCase(e.getRegStatus());
    }

    private Actor actor(String principal) {
        if (principal.startsWith("emp:")) {
            Employee e = employees.findById(Long.valueOf(principal.substring(4))).filter(WorkLogService::active)
                    .orElseThrow(() -> fail(HttpStatus.FORBIDDEN, "Account access denied."));
            return new Actor("EMPLOYEE", e.getId(), e.getName(), TaskPolicy.rankOf(e.getRole()), e.getDeptId());
        }
        User u = users.findByEmailIgnoreCase(principal).filter(User::isActive)
                .orElseThrow(() -> fail(HttpStatus.FORBIDDEN, "Account access denied."));
        String role = String.valueOf(u.getRole()).trim().toUpperCase(Locale.ROOT);
        if (!role.equals("ADMIN") && !role.equals("SUPERADMIN")) throw fail(HttpStatus.FORBIDDEN, "Account access denied.");
        return new Actor("USER", u.getId(), u.getName(), role.equals("ADMIN") ? 4 : 5, null);
    }

    private static String text(String v, int max, boolean required, String field) {
        String s = v == null ? "" : v.trim();
        if (required && s.isEmpty()) throw fail(HttpStatus.BAD_REQUEST, field + " is required.");
        if (s.length() > max) throw fail(HttpStatus.BAD_REQUEST, field + " is too long.");
        return s;
    }

    @Transactional
    public Map<String, Object> create(String principal, Request r, List<MultipartFile> uploads) {
        Actor me = actor(principal);
        String key = text(r.requestKey(), 64, true, "Request key");
        var existing = logs.findByOwnerTypeAndOwnerIdAndRequestKey(me.type(), me.id(), key);
        if (existing.isPresent()) return view(existing.get());

        LocalDate today = LocalDate.now(INDIA);
        WorkLog w = new WorkLog();
        w.ownerType = me.type(); w.ownerId = me.id(); w.ownerName = me.name();
        w.ownerRank = me.rank(); w.deptId = me.deptId(); w.requestKey = key;
        w.workDate = r.workDate() == null ? today : r.workDate();
        if (w.workDate.isAfter(today)) throw fail(HttpStatus.BAD_REQUEST, "Work date cannot be in the future.");
        w.title = text(r.title(), 200, true, "Title");
        w.description = text(r.description(), 5000, true, "Description");
        w.completedWork = text(r.completedWork(), 5000, false, "Completed work");
        w.pendingWork = text(r.pendingWork(), 5000, false, "Pending work");
        w.blockers = text(r.blockers(), 5000, false, "Blockers");
        w.nextSteps = text(r.nextSteps(), 5000, false, "Next steps");
        w.status = text(r.status(), 20, true, "Status");
        if (!Set.of("IN_PROGRESS", "COMPLETED", "BLOCKED").contains(w.status)) throw fail(HttpStatus.BAD_REQUEST, "Invalid status.");
        if (r.taskId() != null) {
            tasks.findById(r.taskId())
                    .filter(t -> me.id().equals(t.assignedTo) && me.type().equals(t.assignedToType == null ? "EMPLOYEE" : t.assignedToType))
                    .orElseThrow(() -> fail(HttpStatus.BAD_REQUEST, "You can only reference your own task."));
            w.taskId = r.taskId();
        }
        List<Link> links = r.links() == null ? List.of() : r.links();
        if (links.size() > 10) throw fail(HttpStatus.BAD_REQUEST, "Add at most 10 links.");
        StringBuilder stored = new StringBuilder();
        for (Link l : links) {
            String url = text(l.url(), 500, true, "Link URL");
            if (!EvidenceRules.isSheetUrl(url)) throw fail(HttpStatus.BAD_REQUEST, "Only https://docs.google.com/spreadsheets/d/ links are allowed.");
            stored.append(text(l.title(), 100, true, "Link title").replaceAll("\\s", " ")).append('\t').append(url).append('\n');
        }
        w.sheetLinks = stored.toString();
        w.createdAt = LocalDateTime.now(INDIA);
        logs.saveAndFlush(w);
        save(w.id, uploads);

        if (me.rank() == 1) {
            for (Employee e : employees.findAll()) {
                var manager = new TaskPolicy.Person(true, e.getId(), TaskPolicy.rankOf(e.getRole()), e.getDeptId());
                if (active(e) && TaskPolicy.oversees(manager, me.person())) {
                    notifications.notifyRecipient("EMPLOYEE", e.getId(), me.id(), "Daily work update",
                            me.name() + " submitted a work update for " + w.workDate, "WORK_UPDATE", w.id);
                }
            }
        }
        return view(w);
    }

    /** Any failure here rolls back the whole submission. */
    private void save(Long logId, List<MultipartFile> uploads) {
        if (uploads == null) return;
        if (uploads.size() > maxFiles) throw fail(HttpStatus.BAD_REQUEST, "Maximum " + maxFiles + " files.");
        long total = 0;
        for (MultipartFile m : uploads) {
            total += m.getSize();
            if (m.getSize() > maxBytes || total > maxTotal) throw fail(HttpStatus.PAYLOAD_TOO_LARGE, "Evidence size limit exceeded.");
            try {
                WorkLogFile f = new WorkLogFile();
                f.logId = logId;
                f.fileName = EvidenceRules.fileName(m.getOriginalFilename());
                f.fileData = m.getBytes();
                f.contentType = EvidenceRules.check(f.fileName, f.fileData);
                f.fileSize = f.fileData.length;
                files.save(f);
            } catch (IOException | IllegalArgumentException ex) {
                throw fail(HttpStatus.BAD_REQUEST, ex.getMessage());
            }
        }
    }

    private Map<String, Object> view(WorkLog w) {
        Map<String, Object> d = new LinkedHashMap<>();
        d.put("id", w.id); d.put("ownerId", w.ownerId); d.put("ownerName", w.ownerName);
        d.put("workDate", w.workDate); d.put("title", w.title); d.put("description", w.description);
        d.put("completedWork", w.completedWork); d.put("pendingWork", w.pendingWork);
        d.put("blockers", w.blockers); d.put("nextSteps", w.nextSteps);
        d.put("status", w.status); d.put("taskId", w.taskId); d.put("createdAt", w.createdAt);
        d.put("links", w.sheetLinks.lines().map(s -> s.split("\t", 2)).map(p -> new Link(p[0], p[1])).toList());
        d.put("files", files.info(w.id));
        return d;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> mine(String principal, LocalDate from, LocalDate to) {
        Actor me = actor(principal);
        return logs.findByOwnerTypeAndOwnerIdAndWorkDateBetweenOrderByWorkDateDescIdDesc(me.type(), me.id(), from, to)
                .stream().map(this::view).toList();
    }

    /** HOD / Team Leader: shared logs of the range, plus who submitted on the "to" date. */
    @Transactional(readOnly = true)
    public Map<String, Object> team(String principal, LocalDate from, LocalDate to) {
        Actor me = actor(principal);
        if (!"EMPLOYEE".equals(me.type()) || me.rank() < 2 || me.deptId() == null) {
            throw fail(HttpStatus.FORBIDDEN, "Department managers only.");
        }
        var list = logs.findByDeptIdAndOwnerRankAndWorkDateBetweenOrderByWorkDateDescIdDesc(me.deptId(), 1, from, to);
        Set<Long> sent = new HashSet<>();
        list.stream().filter(w -> to.equals(w.workDate)).forEach(w -> sent.add(w.ownerId));
        var staff = employees.findAll().stream().filter(e -> active(e) && me.deptId().equals(e.getDeptId())
                && TaskPolicy.rankOf(e.getRole()) == 1).toList();
        Set<Long> exempt = calendar.nonWorkingEmployees(to,staff);
        var missing = staff.stream().filter(e -> !sent.contains(e.getId()) && !exempt.contains(e.getId())).map(Employee::getName).toList();
        long submitted = staff.stream().filter(e -> sent.contains(e.getId())).count();
        long notRequired = staff.stream().filter(e -> !sent.contains(e.getId()) && exempt.contains(e.getId())).count();
        return Map.of("logs", list.stream().map(this::view).toList(),
                "submitted", submitted, "notSubmitted", missing, "notRequired", notRequired);
    }

    /** Counts only, for Admin / Super Admin (Phase 3 contract). */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> summary(String principal, LocalDate date) {
        if (actor(principal).rank() < 4) throw fail(HttpStatus.FORBIDDEN, "Admin only.");
        Set<Long> sent = new HashSet<>();
        logs.findByOwnerRankAndWorkDate(1, date).forEach(w -> sent.add(w.ownerId));
        Map<Long, int[]> depts = new TreeMap<>();
        List<Employee> staff = employees.findAll().stream().filter(e -> active(e) && e.getDeptId() != null && TaskPolicy.rankOf(e.getRole()) == 1).toList();
        Set<Long> exempt = calendar.nonWorkingEmployees(date, staff);
        for (Employee e : staff) {
            int[] c = depts.computeIfAbsent(e.getDeptId(), k -> new int[3]);
            c[0]++;
            if (sent.contains(e.getId())) c[1]++;
            else if(exempt.contains(e.getId())) c[2]++;
        }
        return depts.entrySet().stream().map(x -> Map.<String, Object>of("departmentId", x.getKey(),
                "employees", x.getValue()[0], "submitted", x.getValue()[1],
                "notSubmitted", x.getValue()[0] - x.getValue()[1] - x.getValue()[2], "notRequired", x.getValue()[2])).toList();
    }

    @Transactional(readOnly = true)
    public WorkLogFile download(String principal, Long logId, Long fileId) {
        Actor me = actor(principal);
        WorkLog w = logs.findById(logId)
                .filter(x -> TaskPolicy.canReadLog(me.person(),
                        me.type().equals(x.ownerType) && me.id().equals(x.ownerId), x.ownerRank, x.deptId))
                .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "File not found."));
        return files.findById(fileId).filter(f -> f.logId.equals(w.id))
                .orElseThrow(() -> fail(HttpStatus.NOT_FOUND, "File not found."));
    }
}
