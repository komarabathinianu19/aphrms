
package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.dto.TaskRequest;
import com.hrmsapp.hrms.dto.TaskStatusRequest;
import com.hrmsapp.hrms.dto.TaskUpdateRequest;
import com.hrmsapp.hrms.entity.TaskUpdate;
import com.hrmsapp.hrms.entity.TaskUpdateFile;
import com.hrmsapp.hrms.repository.TaskUpdateFileRepository;
import com.hrmsapp.hrms.repository.TaskUpdateRepository;

import com.hrmsapp.hrms.entity.UrgentTask;
import com.hrmsapp.hrms.entity.TaskAttachment;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.entity.Employee;

import com.hrmsapp.hrms.repository.UrgentTaskRepository;
import com.hrmsapp.hrms.repository.TaskAttachmentRepository;
import com.hrmsapp.hrms.repository.UserRepository;
import com.hrmsapp.hrms.repository.EmployeeRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.util.LinkedHashMap;
import java.util.Set;

@Service
public class TaskService {

    private final UrgentTaskRepository taskRepository;

    private final TaskAttachmentRepository attachmentRepository;

    private final UserRepository userRepository;

    private final EmployeeRepository employeeRepository;

    private final TaskUpdateRepository updateRepository;

    private final NotificationService notificationService;

    private final TaskUpdateFileRepository updateFileRepository;

    private static final ZoneId INDIA_ZONE =
            ZoneId.of("Asia/Kolkata");

    private static final long MAX_FILE_SIZE =
            10L * 1024 * 1024;

    private static final int MAX_FILES = 5;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public TaskService(
            UrgentTaskRepository taskRepository,
            TaskAttachmentRepository attachmentRepository,
            UserRepository userRepository,
            EmployeeRepository employeeRepository,
            TaskUpdateRepository updateRepository,
            NotificationService notificationService,
            TaskUpdateFileRepository updateFileRepository
    ) {
        this.updateFileRepository = updateFileRepository;
        this.updateRepository = updateRepository;
        this.notificationService = notificationService;

        this.taskRepository = taskRepository;

        this.attachmentRepository = attachmentRepository;

        this.userRepository = userRepository;

        this.employeeRepository = employeeRepository;
    }

    // ==========================================
    // AUTHENTICATED ADMIN / SUPER ADMIN
    // ==========================================

    private void validate(TaskRequest request) {

        if (request == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Task details are required."
            );
        }

        if (request.title() == null
                || request.title().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Task title is required."
            );
        }

        if (request.title().trim().length() > 200) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Task title cannot exceed 200 characters."
            );
        }

        if (request.description() == null
                || request.description().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Task instructions are required."
            );
        }

        if (request.description().trim().length() > 5000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Task instructions cannot exceed 5000 characters."
            );
        }

        if (request.assignedTo() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please select an employee."
            );
        }

        if (request.dueDate() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Due date is required."
            );
        }

        if (request.dueDate().isBefore(
                LocalDate.now(INDIA_ZONE)
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Due date cannot be in the past."
            );
        }

        normalizePriority(request.priority());
    }

    // ==========================================
    // NORMALIZE TASK PRIORITY
    // ==========================================

    private String normalizePriority(String priority) {

        if (priority == null || priority.isBlank()) {

            return "URGENT";
        }

        String value = priority
                .trim()
                .toUpperCase(Locale.ROOT);

        if (!Set.of(
                "HIGH",
                "URGENT"
        ).contains(value)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Priority must be High or Urgent."
            );
        }

        return value;
    }

    // ==========================================
    // VALIDATE PDF ATTACHMENT
    // ==========================================

    private byte[] validatePdf(MultipartFile file) {

        if (file == null || file.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Empty PDF file is not allowed."
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Each PDF cannot exceed 10 MB."
            );
        }

        String name = file.getOriginalFilename();

        if (name == null
                || !name.toLowerCase(Locale.ROOT)
                        .endsWith(".pdf")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only PDF files are allowed."
            );
        }

        try {

            byte[] bytes = file.getBytes();

            if (bytes.length < 5
                    || !"%PDF-".equals(
                        new String(
                            bytes,
                            0,
                            5,
                            StandardCharsets.US_ASCII
                        )
                    )) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid PDF document."
                );
            }

            try {
                EvidenceRules.check(file.getOriginalFilename(), bytes);
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "PDF contains active content (scripts or launch actions) and is not allowed."
                );
            }

            return bytes;

        } catch (IOException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to read PDF document."
            );
        }
    }

    // ==========================================
    // SANITIZE PDF FILE NAME
    // ==========================================

    private String sanitizeFileName(String name) {

        if (name == null || name.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid PDF file name."
            );
        }

        String fileName = name
                .replace('\\', '/');

        fileName = fileName.substring(
                fileName.lastIndexOf('/') + 1
        );

        fileName = fileName.replaceAll(
                "[\\p{Cntrl}]",
                "_"
        );

        if (fileName.isBlank()
                || fileName.length() > 255) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid PDF file name."
            );
        }

        return fileName;
    }

    // ==========================================
    // SAVE PDF ATTACHMENTS
    // ==========================================

    private void saveAttachments(
            Long taskId,
            List<MultipartFile> files
    ) {

        if (files == null || files.isEmpty()) {

            return;
        }

        if (files.size() > MAX_FILES) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Maximum 5 PDF attachments are allowed."
            );
        }

        for (MultipartFile file : files) {

            byte[] bytes = validatePdf(file);

            TaskAttachment attachment =
                    new TaskAttachment();

            attachment.taskId = taskId;

            attachment.fileName =
                    sanitizeFileName(
                            file.getOriginalFilename()
                    );

            attachment.contentType =
                    "application/pdf";

            attachment.fileSize =
                    (long) bytes.length;

            attachment.fileData = bytes;

            attachmentRepository.save(attachment);
        }

        attachmentRepository.flush();
    }

    // ==========================================
    // CONVERT TASK TO API RESPONSE
    // ==========================================

    private Map<String, Object> toResponse(
            UrgentTask task
    ) {

        Map<String, Object> data =
                new LinkedHashMap<>();

        data.put("id", task.id);

        data.put("title", task.title);

        data.put("description", task.description);

        data.put("assignedTo", task.assignedTo);

        data.put("employeeName", task.employeeName);

        data.put("assignedById", task.assignedById);

        data.put("assignedByName", task.assignedByName);

        data.put("assignedByRole", task.assignedByRole);
        data.put("assignedByType", task.assignedByType == null ? "USER" : task.assignedByType);
        data.put("assignedToType", task.assignedToType == null ? "EMPLOYEE" : task.assignedToType);

        data.put("priority", task.priority);

        data.put("dueDate", task.dueDate);

        data.put("status", task.status);

        data.put("createdAt", task.createdAt);

        data.put("updatedAt", task.updatedAt);

        data.put("startedAt", task.startedAt);

        data.put("completedAt", task.completedAt);

        data.put(
                "completionNote",
                task.completionNote
        );

        data.put(
                "employeeNotificationPending",
                task.employeeNotificationPending
        );

        data.put("version", task.version);

        // Due date indicator

        boolean overdue =
                task.dueDate != null

                && task.dueDate.isBefore(
                        LocalDate.now(INDIA_ZONE)
                )

                && !"COMPLETED".equals(task.status);

        data.put("overdue", overdue);

        // Only attachment information.
        // PDF binary data is not included.

        data.put(
                "attachments",
                attachmentRepository
                        .findAttachmentInfo(task.id)
        );

        return data;
    }

    // ==========================================
    // GET ACTIVE EMPLOYEES FOR DROPDOWN
    // ==========================================

    // ==========================================
    // HIERARCHY
    //   SUPERADMIN(5) > ADMIN(4) > DEPARTMENT_HEAD(3)
    //   > TEAM_LEADER(2) > EMPLOYEE(1)
    // A person can assign work only to someone with a LOWER rank.
    // Department Head and Team Leader are limited to Employees
    // (and Team Leaders, for a Department Head) of their own department.
    // ==========================================

    private static final String T_USER = "USER";
    private static final String T_EMPLOYEE = "EMPLOYEE";

    private record Actor(
            String type,
            Long id,
            String name,
            String roleLabel,
            int rank,
            Long deptId
    ) {
    }

    private static int employeeRank(String role) {
        if ("Department Head".equalsIgnoreCase(role)) return 3;
        if ("Team Leader".equalsIgnoreCase(role)) return 2;
        return 1;
    }

    private static String employeeRoleLabel(String role) {
        if ("Department Head".equalsIgnoreCase(role)) return "DEPARTMENT_HEAD";
        if ("Team Leader".equalsIgnoreCase(role)) return "TEAM_LEADER";
        return "EMPLOYEE";
    }

    private Actor actorOf(User u) {
        String role = u.getRole() == null ? "" : u.getRole().trim().toUpperCase(Locale.ROOT);
        int rank = switch (role) {
            case "SUPERADMIN" -> 5;
            case "ADMIN" -> 4;
            default -> 0;
        };
        if (rank == 0) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account access denied.");
        }
        return new Actor(T_USER, u.getId(), u.getName(), role, rank, null);
    }

    private Actor actorOf(Employee e) {
        return new Actor(
                T_EMPLOYEE, e.getId(), e.getName(),
                employeeRoleLabel(e.getRole()), employeeRank(e.getRole()), e.getDeptId());
    }

    /** Resolves the logged-in person: "emp:<id>" = employee token, otherwise an Admin/Super Admin email. */
    private Actor requireActor(String principal) {
        if (principal == null || principal.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        if (principal.startsWith("emp:")) {
            Long id;
            try {
                id = Long.valueOf(principal.substring(4));
            } catch (NumberFormatException ex) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
            }
            Employee e = employeeRepository.findById(id)
                    .filter(Employee::isActive)
                    .filter(x -> "APPROVED".equalsIgnoreCase(x.getRegStatus()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Account access denied."));
            return actorOf(e);
        }
        User u = userRepository.findByEmailIgnoreCase(principal)
                .filter(User::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Account access denied."));
        return actorOf(u);
    }

    /**
     * Who can assign to whom:
     *  - Super Admin     : anyone (Admins, Dept Heads, Team Leaders, Employees)
     *  - Admin           : anyone except Super Admin
     *  - Department Head : any Department Head / Team Leader / Employee (never Admin / Super Admin)
     *  - Team Leader     : Employees of their OWN department only (never Admin / Super Admin / Dept Head / other Team Leaders)
     *  - Employee        : nobody
     * Nobody can assign a task to themselves.
     */
    private TaskPolicy.Person person(Actor a) {
        return new TaskPolicy.Person(T_EMPLOYEE.equals(a.type()), a.id(), a.rank(), a.deptId());
    }

    private TaskPolicy.Person assigneeOf(UrgentTask t) {
        if (T_USER.equals(t.assignedToType)) {
            User u = userRepository.findById(t.assignedTo).orElse(null);
            int rank = u != null && "SUPERADMIN".equalsIgnoreCase(String.valueOf(u.getRole()).trim()) ? 5 : 4;
            return new TaskPolicy.Person(false, t.assignedTo, rank, null);
        }
        Employee e = employeeRepository.findById(t.assignedTo).orElse(null);
        return new TaskPolicy.Person(true, t.assignedTo,
                e == null ? 1 : TaskPolicy.rankOf(e.getRole()), e == null ? null : e.getDeptId());
    }

    private boolean mayAssign(Actor from, Actor to) {
        return TaskPolicy.mayAssign(person(from), person(to));
    }

    private Actor resolveTarget(Long id, String type) {
        if (id == null || id <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a person to assign the task to.");
        }
        boolean user = type != null && (type.equalsIgnoreCase(T_USER) || type.equalsIgnoreCase("ADMIN"));
        if (user) {
            User u = userRepository.findById(id)
                    .filter(User::isActive)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected person is not active."));
            return actorOf(u);
        }
        Employee e = employeeRepository.findById(id)
                .filter(Employee::isActive)
                .filter(x -> "APPROVED".equalsIgnoreCase(x.getRegStatus()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected employee is not active or approved."));
        return actorOf(e);
    }

    private boolean isAssigner(Actor a, UrgentTask t) {
        return a.id().equals(t.assignedById)
                && a.type().equals(t.assignedByType == null ? T_USER : t.assignedByType);
    }

    private boolean isAssignee(Actor a, UrgentTask t) {
        return a.id().equals(t.assignedTo)
                && a.type().equals(t.assignedToType == null ? T_EMPLOYEE : t.assignedToType);
    }

    private Set<Long> employeeIdsInDepartment(Long deptId) {
        Set<Long> ids = new java.util.HashSet<>();
        if (deptId == null) return ids;
        for (Employee e : employeeRepository.findAll()) {
            if (deptId.equals(e.getDeptId())) ids.add(e.getId());
        }
        return ids;
    }

    private boolean canView(Actor a, UrgentTask t) {
        return a.rank() >= 4 || isAssigner(a, t) || isAssignee(a, t)
                || TaskPolicy.oversees(person(a), assigneeOf(t));
    }

    private boolean seesDetail(Actor a, UrgentTask t) {
        return TaskPolicy.seesDetail(person(a), assigneeOf(t));
    }

    /** Response for one viewer: monitoring-only viewers never receive completion notes. */
    private Map<String, Object> view(Actor a, UrgentTask t) {
        Map<String, Object> data = toResponse(t);
        boolean detail = seesDetail(a, t);
        data.put("detailVisible", detail);
        if (!detail) data.remove("completionNote");
        return data;
    }

    private UrgentTask requireViewableTask(String principal, Long taskId) {
        Actor a = requireActor(principal);
        UrgentTask t = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));
        if (!canView(a, t)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found.");
        }
        return t;
    }

    // ==========================================
    // WHO CAN I ASSIGN TO
    // ==========================================

    private List<Map<String, Object>> assignableFor(Actor me, boolean includeUsers) {
        List<Map<String, Object>> out = new java.util.ArrayList<>();

        for (Employee e : employeeRepository.findAll()) {
            if (!e.isActive() || !"APPROVED".equalsIgnoreCase(e.getRegStatus())) continue;
            Actor target = actorOf(e);
            if (!mayAssign(me, target)) continue;
            Map<String, Object> d = new LinkedHashMap<>();
            d.put("id", e.getId());
            d.put("type", T_EMPLOYEE);
            d.put("name", e.getName());
            d.put("employeeId", e.getEmployeeId());
            d.put("departmentId", e.getDeptId());
            d.put("role", e.getRole());
            d.put("level", target.roleLabel());
            out.add(d);
        }

        if (includeUsers && me.rank() >= 4) {                     // Super Admin and Admin can assign to Admin accounts
            for (User u : userRepository.findAll()) {
                if (!u.isActive()) continue;
                Actor target;
                try {
                    target = actorOf(u);
                } catch (ResponseStatusException ex) {
                    continue;
                }
                if (!mayAssign(me, target)) continue;
                Map<String, Object> d = new LinkedHashMap<>();
                d.put("id", u.getId());
                d.put("type", T_USER);
                d.put("name", u.getName());
                d.put("employeeId", u.getEmail());
                d.put("departmentId", null);
                d.put("role", "Admin");
                d.put("level", target.roleLabel());
                out.add(d);
            }
        }
        return out;
    }

    /** People the caller may assign work to (employees only - keeps the old admin screen working). */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getEmployees(String principal) {
        Actor me = requireActor(principal);
        return assignableFor(me, false);
    }

    /** People the caller may assign work to, including Admins for a Super Admin. Each row has a "type". */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAssignable(String principal) {
        Actor me = requireActor(principal);
        return assignableFor(me, true);
    }

    // ==========================================
    // CREATE TASK
    // ==========================================

    @Transactional
    public Map<String, Object> createTask(
            String principal,
            TaskRequest request,
            List<MultipartFile> files
    ) {
        Actor me = requireActor(principal);
        if (me.rank() <= 1) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Employees cannot assign tasks.");
        }

        validate(request);
        Actor target = resolveTarget(request.assignedTo(), request.assignedToType());

        if (!mayAssign(me, target)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    switch (me.rank()) {
                        case 4 -> "Admins can assign tasks to anyone except the Super Admin.";
                        case 3 -> "Department Heads can assign tasks only to Team Leaders and Employees of their own department.";
                        case 2 -> "Team Leaders can assign tasks only to Employees of their own department.";
                        default -> "You are not allowed to assign a task to this person.";
                    });
        }

        if (files != null && files.size() > MAX_FILES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Maximum 5 PDF attachments are allowed.");
        }

        boolean duplicate = taskRepository.findAssignedBy(me.id(), me.type()).stream().anyMatch(t ->
                target.id().equals(t.assignedTo) && target.type().equals(t.assignedToType)
                && !"COMPLETED".equals(t.status)
                && request.title().trim().equalsIgnoreCase(t.title)
                && request.description().trim().equals(t.description)
                && request.dueDate().equals(t.dueDate));
        if (duplicate) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This task is already assigned and still open.");
        }

        UrgentTask task = new UrgentTask();
        task.title = request.title().trim();
        task.description = request.description().trim();
        task.assignedTo = target.id();
        task.assignedToType = target.type();
        task.employeeName = target.name();
        task.assignedById = me.id();
        task.assignedByType = me.type();
        task.assignedByName = me.name();
        task.assignedByRole = me.roleLabel();
        task.priority = normalizePriority(request.priority());
        task.dueDate = request.dueDate();
        task.status = "PENDING";
        task.startedAt = null;
        task.completedAt = null;
        task.completionNote = null;
        task.employeeNotificationPending = true;

        UrgentTask saved = taskRepository.saveAndFlush(task);
        saveAttachments(saved.id, files);

        // the person receiving the work is always told
        String shortTitle = saved.title.length() > 100 ? saved.title.substring(0, 97) + "..." : saved.title;
        notificationService.notifyRecipient(
                target.type(), target.id(), me.id(),
                "New task assigned",
                me.name() + " assigned you a " + saved.priority.toLowerCase(Locale.ROOT)
                        + " priority task: \"" + shortTitle + "\" (due " + saved.dueDate + ")",
                "TASK", saved.id);

        return view(me, saved);
    }

    // ==========================================
    // LISTS
    // ==========================================

    /** Tasks I assigned to others. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getTasks(String principal) {
        Actor me = requireActor(principal);
        return taskRepository.findAssignedBy(me.id(), me.type())
                .stream().map(t -> view(me, t)).toList();
    }

    /** Tasks assigned to me. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMyTasks(String principal) {
        Actor me = requireActor(principal);
        return taskRepository.findAssignedTo(me.id(), me.type())
                .stream().map(t -> view(me, t)).toList();
    }

    /** Oversight: Admin / Super Admin see everything, Department Head sees own department. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getTeamTasks(String principal) {
        Actor me = requireActor(principal);
        if (me.rank() >= 4) {
            return taskRepository.findAllByOrderByCreatedAtDesc()
                    .stream().map(t -> view(me, t)).toList();
        }
        if (me.rank() >= 2) {
            Set<Long> ids = employeeIdsInDepartment(me.deptId());
            if (ids.isEmpty()) return List.of();
            return taskRepository.findInvolvingEmployees(ids)
                    .stream().filter(t -> canView(me, t)).map(t -> view(me, t)).toList();
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                "Employees cannot view team tasks.");
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTask(String principal, Long taskId) {
        UrgentTask task = requireViewableTask(principal, taskId);
        Actor me = requireActor(principal);
        Map<String, Object> data = view(me, task);
        data.put("updates", seesDetail(me, task) ? updatesOf(task.id) : List.of());
        return data;
    }

    /** Full progress log of a task - same for everyone who is allowed to see the task. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getUpdates(String principal, Long taskId) {
        UrgentTask task = requireViewableTask(principal, taskId);
        if (!seesDetail(requireActor(principal), task)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Progress details are not available to you.");
        }
        return updatesOf(taskId);
    }

    private List<Map<String, Object>> updatesOf(Long taskId) {
        return updateRepository.findByTaskIdOrderByCreatedAtAscIdAsc(taskId)
                .stream()
                .map(u -> {
                    Map<String, Object> d = new LinkedHashMap<>();
                    d.put("id", u.id);
                    d.put("taskId", u.taskId);
                    d.put("authorName", u.authorName);
                    d.put("authorRole", u.authorRole);
                    d.put("message", u.message);
                    d.put("statusAfter", u.statusAfter);
                    d.put("createdAt", u.createdAt);
                    d.put("links", parseLinks(u.sheetLinks));
                    d.put("files", updateFileRepository.info(u.id));
                    return d;
                })
                .toList();
    }

    private static List<Map<String, String>> parseLinks(String stored) {
        if (stored == null || stored.isBlank()) return List.of();
        return stored.lines().map(l -> l.split("\t", 2)).filter(p -> p.length == 2)
                .map(p -> Map.of("title", p[0], "url", p[1])).toList();
    }

    /** Evidence of a progress update: only people who may read the progress text may download it. */
    @Transactional(readOnly = true)
    public TaskUpdateFile downloadUpdateFile(String principal, Long taskId, Long updateId, Long fileId) {
        UrgentTask task = requireViewableTask(principal, taskId);
        if (!seesDetail(requireActor(principal), task)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found.");
        }
        updateRepository.findById(updateId).filter(u -> taskId.equals(u.taskId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found."));
        return updateFileRepository.findById(fileId).filter(f -> updateId.equals(f.updateId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found."));
    }

    private Map<String, Object> summarize(List<UrgentTask> tasks) {
        LocalDate today = LocalDate.now(INDIA_ZONE);
        long pending = tasks.stream().filter(t -> "PENDING".equals(t.status)).count();
        long inProgress = tasks.stream().filter(t -> "IN_PROGRESS".equals(t.status)).count();
        long completed = tasks.stream().filter(t -> "COMPLETED".equals(t.status)).count();
        long overdue = tasks.stream()
                .filter(t -> t.dueDate != null && t.dueDate.isBefore(today) && !"COMPLETED".equals(t.status))
                .count();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("total", tasks.size());
        m.put("pending", pending);
        m.put("inProgress", inProgress);
        m.put("completed", completed);
        m.put("overdue", overdue);
        return m;
    }

    /** Summary of tasks I assigned. */
    @Transactional(readOnly = true)
    public Map<String, Object> getTaskSummary(String principal) {
        Actor me = requireActor(principal);
        return summarize(taskRepository.findAssignedBy(me.id(), me.type()));
    }

    /** Summary of tasks assigned to me. */
    @Transactional(readOnly = true)
    public Map<String, Object> getMyTaskSummary(String principal) {
        Actor me = requireActor(principal);
        return summarize(taskRepository.findAssignedTo(me.id(), me.type()));
    }

    // ==========================================
    // WORK UPDATES (ONLY THE PERSON IT IS ASSIGNED TO CAN POST)
    //  - every update is saved in the task's progress log
    //  - everyone allowed to view the task sees the log
    //  - notifications: Department Head of the worker's department, plus
    //    an Admin / Super Admin only if they assigned the task
    // ==========================================

    /** Post a progress update (optionally also changing the status). */
    @Transactional
    public Map<String, Object> addUpdate(
            String principal,
            Long taskId,
            TaskUpdateRequest request
    ) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Update details are required.");
        }
        return applyUpdate(principal, taskId, request.status(), request.message(), false, request.links(), null);
    }

    /** Progress update with optional evidence files and Google Sheets links (one transaction). */
    @Transactional
    public Map<String, Object> addUpdate(
            String principal,
            Long taskId,
            TaskUpdateRequest request,
            List<MultipartFile> files
    ) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Update details are required.");
        }
        return applyUpdate(principal, taskId, request.status(), request.message(), false, request.links(), files);
    }

    /** Status-only change (kept for the existing endpoint). */
    @Transactional
    public Map<String, Object> updateStatus(
            String principal,
            Long taskId,
            TaskStatusRequest request
    ) {
        if (request == null || request.status() == null || request.status().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status is required.");
        }
        return applyUpdate(principal, taskId, request.status(), request.completionNote(), true, null, null);
    }

    private Map<String, Object> applyUpdate(
            String principal,
            Long taskId,
            String requestedStatus,
            String rawMessage,
            boolean statusRequired,
            List<TaskUpdateRequest.Link> links,
            List<MultipartFile> uploads
    ) {
        Actor me = requireActor(principal);
        UrgentTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found."));

        if (!isAssignee(me, task)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only the person this task is assigned to can post updates.");
        }
        if ("COMPLETED".equals(task.status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This task is already completed.");
        }

        String storedLinks;
        try {
            storedLinks = EvidenceRules.sheetLines(links == null ? List.of()
                    : links.stream().map(l -> l == null ? new String[] {null, null}
                            : new String[] {l.title(), l.url()}).toList());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage());
        }
        List<TaskUpdateFile> evidence = checkEvidence(uploads);

        String message = rawMessage == null ? "" : rawMessage.trim();
        if (message.length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Update message cannot exceed 2000 characters.");
        }

        String next = requestedStatus == null || requestedStatus.isBlank()
                ? null
                : requestedStatus.trim().toUpperCase(Locale.ROOT);
        if (next != null && !next.equals("IN_PROGRESS") && !next.equals("COMPLETED")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Status must be IN_PROGRESS or COMPLETED.");
        }
        if (next == null) {
            if (statusRequired) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status is required.");
            }
            if (message.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Write an update message.");
            }
            // a plain progress note on a pending task means work has started
            next = "PENDING".equals(task.status) ? "IN_PROGRESS" : task.status;
        }
        if (next.equals("IN_PROGRESS") && !"PENDING".equals(task.status)
                && statusRequired) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only a pending task can be started.");
        }

        if (next.equals("COMPLETED") && "PENDING".equals(task.status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start the task before completing it.");
        }

        LocalDateTime now = LocalDateTime.now(INDIA_ZONE);
        boolean started = "PENDING".equals(task.status) && next.equals("IN_PROGRESS");
        boolean completed = next.equals("COMPLETED");

        if (started) {
            task.status = "IN_PROGRESS";
            task.startedAt = now;
        }
        if (completed) {
            task.status = "COMPLETED";
            if (task.startedAt == null) task.startedAt = now;
            task.completedAt = now;
            task.completionNote = message.isEmpty() ? null : message;
        }
        task.employeeNotificationPending = false;
        UrgentTask saved = taskRepository.saveAndFlush(task);

        String logText = !message.isEmpty() ? message
                : completed ? "Marked the task as completed."
                : "Started working on the task.";

        TaskUpdate entry = new TaskUpdate();
        entry.taskId = saved.id;
        entry.authorType = me.type();
        entry.authorId = me.id();
        entry.authorName = me.name();
        entry.authorRole = me.roleLabel();
        entry.message = logText;
        entry.statusAfter = saved.status;
        entry.sheetLinks = storedLinks;
        updateRepository.saveAndFlush(entry);
        for (TaskUpdateFile f : evidence) {
            f.updateId = entry.id;
            updateFileRepository.save(f);
        }

        notifyAssigner(me, saved, completed, started, logText);

        Map<String, Object> data = view(me, saved);
        data.put("updates", updatesOf(saved.id));
        return data;
    }

    private List<TaskUpdateFile> checkEvidence(List<MultipartFile> uploads) {
        if (uploads == null || uploads.isEmpty()) return List.of();
        if (uploads.size() > MAX_FILES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Maximum " + MAX_FILES + " files.");
        }
        long total = 0;
        List<TaskUpdateFile> out = new java.util.ArrayList<>();
        for (MultipartFile m : uploads) {
            total += m.getSize();
            if (m.isEmpty() || m.getSize() > MAX_FILE_SIZE || total > MAX_FILES * MAX_FILE_SIZE) {
                throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Evidence file is empty or too large.");
            }
            try {
                TaskUpdateFile f = new TaskUpdateFile();
                f.fileName = EvidenceRules.fileName(m.getOriginalFilename());
                f.fileData = m.getBytes();
                f.contentType = EvidenceRules.check(f.fileName, f.fileData);
                f.fileSize = f.fileData.length;
                out.add(f);
            } catch (IOException | IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage());
            }
        }
        return out;
    }

    /**
     * Who gets a work-update notification:
     *  - the Department Head(s) of the department of the person doing the work
     *  - the person who ASSIGNED the task (Super Admin, Admin, Department Head or Team Leader)
     * Nobody else is notified - Admins / Super Admins / Team Leaders who did not assign
     * the task can still open it and read the progress log, but get no notification.
     * The person who posted the update is never notified about their own update.
     */
    private void notifyAssigner(Actor me, UrgentTask task, boolean completed, boolean started, String text) {
        String verb = completed ? "completed" : started ? "started" : "posted an update on";
        String taskTitle = task.title.length() > 100 ? task.title.substring(0, 97) + "..." : task.title;
        String snippet = text.length() > 300 ? text.substring(0, 297) + "..." : text;
        String title = completed ? "Task completed" : "Task update";
        String body = me.name() + " " + verb + " \"" + taskTitle + "\": " + snippet;

        Set<String> sent = new java.util.HashSet<>();
        sent.add(me.type() + ":" + me.id());   // never notify the author

        TaskPolicy.Person worker = person(me);

        // 1) HOD and Team Leader(s) above the worker in the same department
        for (Employee e : employeeRepository.findAll()) {
            if (!e.isActive() || !"APPROVED".equalsIgnoreCase(e.getRegStatus())) continue;
            if (!TaskPolicy.oversees(person(actorOf(e)), worker)) continue;
            if (sent.add(T_EMPLOYEE + ":" + e.getId())) {
                notificationService.notifyRecipient(
                        T_EMPLOYEE, e.getId(), me.id(), title, body, "TASK", task.id);
            }
        }

        // 2) The original assigner: full text only if allowed, otherwise a completion summary
        String assignerType = task.assignedByType == null ? T_USER : task.assignedByType;
        if (!sent.add(assignerType + ":" + task.assignedById)) return;
        boolean full = !worker.employee();
        if (!full && !completed) return;
        String safe = me.name() + " completed \"" + taskTitle + "\". Status: COMPLETED, at "
                + task.completedAt.truncatedTo(java.time.temporal.ChronoUnit.MINUTES) + " IST";
        notificationService.notifyRecipient(
                assignerType, task.assignedById, me.id(), title, full ? body : safe, "TASK", task.id);
    }

    // ==========================================
    // ATTACHMENTS (ASSIGNER, ASSIGNEE AND OVERSIGHT ROLES)
    // ==========================================

    @Transactional(readOnly = true)
    public List<TaskAttachmentRepository.AttachmentInfo> getAttachments(
            String principal,
            Long taskId
    ) {
        requireViewableTask(principal, taskId);
        return attachmentRepository.findAttachmentInfo(taskId);
    }

    @Transactional(readOnly = true)
    public TaskAttachment downloadAttachment(
            String principal,
            Long taskId,
            Long attachmentId
    ) {
        requireViewableTask(principal, taskId);
        return attachmentRepository
                .findByIdAndTaskId(attachmentId, taskId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "PDF attachment not found."));
    }
}
