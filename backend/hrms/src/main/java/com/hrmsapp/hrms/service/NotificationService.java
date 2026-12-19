
package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.entity.Notification;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.repository.EmployeeRepository;

import com.hrmsapp.hrms.repository.NotificationRepository;
import com.hrmsapp.hrms.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class NotificationService {

    private final NotificationRepository
        notificationRepository;

    private final UserRepository userRepository;

    private final EmployeeRepository employeeRepository;
    private final com.hrmsapp.hrms.repository.UrgentTaskRepository taskRepository;

    // SUPPORTED NOTIFICATION TYPES AND ROUTES

    private static final Map<String, String> ROUTES =
        Map.ofEntries(
            Map.entry("MEETING", "/meetings"),
            Map.entry("MEETING_REQUEST", "/meetings"),
            Map.entry("LEAVE", "/leaves"),
            Map.entry("ATTENDANCE", "/attendance"),
            Map.entry("TASK", "/tasks"),
            Map.entry("ANNOUNCEMENT", "/announcements"),
            Map.entry("CALENDAR", "/calendar"),
            Map.entry("EMPLOYEE", "/employees"),
            Map.entry("WORK_UPDATE", "/updates"),
            Map.entry("REPORT_RECEIVED", "/reports"),
            Map.entry("MISSED_CHECKOUT", "/attendance"),
            Map.entry("EARLY_CHECKOUT", "/attendance"),
            Map.entry("OUTDOOR_CHECKIN", "/attendance")
        );

    public NotificationService(

        NotificationRepository notificationRepository,

        UserRepository userRepository,
        EmployeeRepository employeeRepository,
        com.hrmsapp.hrms.repository.UrgentTaskRepository taskRepository
    ) {
        this.taskRepository = taskRepository;
        this.employeeRepository = employeeRepository;

        this.notificationRepository =
            notificationRepository;

        this.userRepository =
            userRepository;
    }

    // ==========================================
    // GET AUTHENTICATED USER
    // ==========================================

    private User getUser(String email) {

        return userRepository

            .findByEmailIgnoreCase(email)

            .filter(User::isActive)

            .orElseThrow(() ->

                new ResponseStatusException(

                    HttpStatus.FORBIDDEN,

                    "Account access denied"
                )
            );
    }

    // ==========================================
    // CREATE PERSONAL NOTIFICATION
    // ==========================================

    @Transactional
    public Notification createNotification(

        Long recipientId,

        Long senderId,

        String title,

        String message,

        String type,

        Long referenceId,

        String redirectPath

    ) {

        if (recipientId == null) {

            throw new IllegalArgumentException(
                "Notification recipient is required"
            );
        }

        if (title == null || title.isBlank()
                || title.length() > 200) {

            throw new IllegalArgumentException(
                "Invalid notification title"
            );
        }

        if (message == null || message.isBlank()
                || message.length() > 3000) {

            throw new IllegalArgumentException(
                "Invalid notification message"
            );
        }

        String normalizedType =

            type == null

                ? ""

                : type.trim()
                    .toUpperCase(Locale.ROOT);

        String expectedPath =
            ROUTES.get(normalizedType);

        if (expectedPath == null) {

            throw new IllegalArgumentException(
                "Invalid notification type"
            );
        }

        if (!expectedPath.equals(redirectPath)) {

            throw new IllegalArgumentException(
                "Invalid notification route"
            );
        }

        User recipient = userRepository

            .findById(recipientId)

            .filter(User::isActive)

            .orElseThrow(() ->

                new IllegalArgumentException(
                    "Notification recipient is unavailable"
                )
            );

        Notification notification =
            new Notification();

        notification.setRecipientId(
            recipient.getId()
        );
        notification.setRecipientType("USER");

        notification.setSenderId(senderId);

        notification.setTitle(title.trim());

        notification.setMessage(message.trim());

        notification.setType(normalizedType);

        notification.setReferenceId(referenceId);

        notification.setRedirectPath(expectedPath);

        notification.setRead(false);

        return notificationRepository.save(
            notification
        );
    }

    // ==========================================
    // CREATE NOTIFICATION FOR ALL ACTIVE ADMINS
    // ==========================================

    private record Recipient(String type, Long id) {
    }

    /** "emp:<id>" = employee login, otherwise an Admin / Super Admin email. */
    private Recipient recipient(String principal) {
        if (principal != null && principal.startsWith("emp:")) {
            Long id;
            try {
                id = Long.valueOf(principal.substring(4));
            } catch (NumberFormatException ex) {
                throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Account access denied");
            }
            Employee e = employeeRepository.findById(id)
                .filter(Employee::isActive)
                .filter(x -> "APPROVED".equalsIgnoreCase(x.getRegStatus()))
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Account access denied"));
            return new Recipient("EMPLOYEE", e.getId());
        }
        return new Recipient("USER", getUser(principal).getId());
    }

    /**
     * Sends one notification to an Admin/Super Admin ("USER") or an
     * Employee/Team Leader/Department Head ("EMPLOYEE").
     * Silently does nothing if the recipient no longer exists or is inactive,
     * so it can never break the action that triggered it.
     */
    @Transactional
    public boolean notifyRecipient(
        String recipientType,
        Long recipientId,
        Long senderId,
        String title,
        String message,
        String type,
        Long referenceId
    ) {
        if (recipientId == null) return false;
        String rt = "EMPLOYEE".equalsIgnoreCase(recipientType) ? "EMPLOYEE" : "USER";
        boolean exists = "EMPLOYEE".equals(rt)
            ? employeeRepository.findById(recipientId).filter(Employee::isActive).isPresent()
            : userRepository.findById(recipientId).filter(User::isActive).isPresent();
        if (!exists) return false;

        String normalizedType = type == null ? "" : type.trim().toUpperCase(Locale.ROOT);
        String path = ROUTES.get(normalizedType);
        if (path == null) return false;

        String t = title == null ? "" : title.trim();
        String m = message == null ? "" : message.trim();
        if (t.isEmpty() || m.isEmpty()) return false;
        if (t.length() > 200) t = t.substring(0, 197) + "...";
        if (m.length() > 3000) m = m.substring(0, 2997) + "...";

        Notification n = new Notification();
        n.setRecipientId(recipientId);
        n.setRecipientType(rt);
        n.setSenderId(senderId);
        n.setTitle(t);
        n.setMessage(m);
        n.setType(normalizedType);
        n.setReferenceId(referenceId);
        n.setRedirectPath(path);
        n.setRead(false);
        notificationRepository.save(n);
        return true;
    }

    @Transactional
    public void notifyAllActiveAdmins(

        Long senderId,

        String title,

        String message,

        String type,

        Long referenceId,

        String redirectPath

    ) {

        userRepository.findAll()

            .stream()

            .filter(user ->

                user.isActive()

                && "admin".equalsIgnoreCase(
                    user.getRole()
                )
            )

            .forEach(admin ->

                createNotification(

                    admin.getId(),

                    senderId,

                    title,

                    message,

                    type,

                    referenceId,

                    redirectPath
                )
            );
    }

    // ==========================================
    // GET PERSONAL NOTIFICATIONS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getNotifications(
        String email
    ) {

        Recipient who = recipient(email);

        return notificationRepository

            .findForRecipient(who.id(), who.type())

            .stream()

            .map(this::toResponse)

            .toList();
    }

    // ==========================================
    // GET UNREAD NOTIFICATION COUNT
    // ==========================================

    @Transactional(readOnly = true)
    public Map<String, Object> getUnreadCount(
        String email
    ) {

        Recipient who = recipient(email);

        long count = notificationRepository

            .countUnreadForRecipient(who.id(), who.type());

        return Map.of(

            "success", true,

            "count", count
        );
    }

    // ==========================================
    // MARK INDIVIDUAL NOTIFICATION AS READ
    // ==========================================

    @Transactional
    public Map<String, Object> markAsRead(

        Long notificationId,

        String email

    ) {

        Recipient who = recipient(email);

        Notification notification =
            notificationRepository

                .findOneForRecipient(notificationId, who.id(), who.type())

                .orElseThrow(() ->

                    new ResponseStatusException(

                        HttpStatus.NOT_FOUND,

                        "Notification not found"
                    )
                );

        if (!notification.isRead()) {

            notification.setRead(true);

            notification.setReadAt(
                Instant.now()
            );

            notificationRepository.save(
                notification
            );
        }

        return toResponse(notification);
    }

    // ==========================================
    // MARK ALL NOTIFICATIONS AS READ
    // ==========================================

    @Transactional
    public Map<String, Object> markAllAsRead(
        String email
    ) {

        Recipient who = recipient(email);

        int updated = notificationRepository

            .markAllReadForRecipient(who.id(), who.type(), Instant.now());

        return Map.of(

            "success", true,

            "message",
            "All notifications marked as read",

            "updated", updated,

            "count", 0
        );
    }

    // ==========================================
    // REMOVE UNREAD MEETING INVITATIONS
    // ==========================================

    @Transactional
    public void removeMeetingNotifications(

        Long recipientId,

        Long meetingId

    ) {

        notificationRepository

            .removeUnreadReference(

                recipientId,

                meetingId,

                "MEETING"
            );
    }

    // ==========================================
    // SAFE API RESPONSE
    // ==========================================

    /** Also sanitizes notifications stored before the privacy rules existed. */
    private String safeMessage(Notification n) {
        if (!"TASK".equals(n.getType()) || "New task assigned".equals(n.getTitle())) return n.getMessage();
        var task = n.getReferenceId() == null ? null
                : taskRepository.findById(n.getReferenceId()).orElse(null);
        if (task == null) return "Task details are unavailable.";
        boolean toUser = "USER".equals(task.assignedToType);
        var assignee = person(!toUser, task.assignedTo);
        var viewer = person("EMPLOYEE".equals(n.getRecipientType()), n.getRecipientId());
        if (TaskPolicy.seesDetail(viewer, assignee)) return n.getMessage();
        return task.employeeName + ": \"" + task.title + "\". Status: " + task.status
                + (task.completedAt == null ? "" : ", completed at " + task.completedAt);
    }

    private TaskPolicy.Person person(boolean employee, Long id) {
        if (!employee) return new TaskPolicy.Person(false, id, 4, null);
        Employee e = employeeRepository.findById(id).orElse(null);
        return new TaskPolicy.Person(true, id,
                e == null ? 1 : TaskPolicy.rankOf(e.getRole()), e == null ? null : e.getDeptId());
    }

    private Map<String, Object> toResponse(
        Notification notification
    ) {

        Map<String, Object> data =
            new LinkedHashMap<>();

        data.put(
            "id",
            notification.getId()
        );

        data.put(
            "title",
            notification.getTitle()
        );

        data.put(
            "message",
            safeMessage(notification)
        );

        data.put(
            "type",
            notification.getType()
        );

        data.put(
            "referenceId",
            notification.getReferenceId()
        );

        data.put(
            "redirectPath",
            notification.getRedirectPath()
        );

        data.put(
            "read",
            notification.isRead()
        );

        data.put(
            "createdAt",
            notification.getCreatedAt()
        );

        data.put(
            "readAt",
            notification.getReadAt()
        );

        return data;
    }
}
