
package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.dto.AnnouncementRequest;
import com.hrmsapp.hrms.entity.Announcement;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.AnnouncementRepository;
import com.hrmsapp.hrms.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

@Service
public class AnnouncementService {

    private final AnnouncementRepository announcementRepository;

    private final UserRepository userRepository;

    private final NotificationService notificationService;

    // ==========================================
    // ALLOWED PRIORITIES
    // ==========================================

    private static final Set<String> PRIORITIES = Set.of(
            "NORMAL",
            "IMPORTANT",
            "URGENT"
    );

    // ==========================================
    // ALLOWED AUDIENCES
    // ==========================================

    private static final Set<String> AUDIENCES = Set.of(
            "ALL",
            "SALES",
            "LEGAL",
            "ACCOUNTS",
            "DIGITAL",
            "IT"
    );

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public AnnouncementService(
            AnnouncementRepository announcementRepository,
            UserRepository userRepository,
            NotificationService notificationService
    ) {

        this.announcementRepository = announcementRepository;

        this.userRepository = userRepository;

        this.notificationService = notificationService;
    }

    // ==========================================
    // VALIDATE ROLE
    // ==========================================

    private void requireAdmin(String role) {

        if (role == null) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Access denied."
            );
        }

        String normalizedRole = role
                .trim()
                .toUpperCase(Locale.ROOT)
                .replace("ROLE_", "");

        if (!normalizedRole.equals("ADMIN")
                && !normalizedRole.equals("SUPERADMIN")) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Admin and Super Admin can manage announcements."
            );
        }
    }

    // ==========================================
    // VALIDATE ANNOUNCEMENT
    // ==========================================

    private void validate(AnnouncementRequest request) {

        if (request == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Announcement details are required."
            );
        }

        if (request.title() == null
                || request.title().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Announcement title is required."
            );
        }

        if (request.title().trim().length() > 200) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Title cannot exceed 200 characters."
            );
        }

        if (request.message() == null
                || request.message().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Announcement message is required."
            );
        }

        if (request.message().trim().length() > 5000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Message cannot exceed 5000 characters."
            );
        }

        // Validate priority

        normalizePriority(request.priority());

        // Validate selected department

        normalizeAudience(request.audience());
    }

    // ==========================================
    // NORMALIZE PRIORITY
    // ==========================================

    private String normalizePriority(String priority) {

        if (priority == null || priority.isBlank()) {

            return "NORMAL";
        }

        String value = priority
                .trim()
                .toUpperCase(Locale.ROOT);

        if (!PRIORITIES.contains(value)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid announcement priority."
            );
        }

        return value;
    }

    // ==========================================
    // NORMALIZE AUDIENCE
    // ==========================================

    private String normalizeAudience(String audience) {

        if (audience == null || audience.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please select an audience."
            );
        }

        String value = audience
                .trim()
                .toUpperCase(Locale.ROOT);

        // Convert frontend dropdown value

        if (value.equals("ALL DEPARTMENTS")) {

            value = "ALL";
        }

        if (!AUDIENCES.contains(value)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid announcement audience."
            );
        }

        return value;
    }

    // ==========================================
    // FORMAT AUDIENCE FOR NOTIFICATIONS
    // ==========================================

    private String formatAudience(String audience) {

        return switch (audience) {

            case "ALL" -> "All departments";

            case "SALES" -> "Sales";

            case "LEGAL" -> "Legal";

            case "ACCOUNTS" -> "Accounts";

            case "DIGITAL" -> "Digital";

            case "IT" -> "IT";

            default -> audience;
        };
    }

    // ==========================================
    // FIND ANNOUNCEMENT
    // ==========================================

    private Announcement findAnnouncement(Long id) {

        return announcementRepository
                .findByIdAndActiveTrue(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Announcement not found."
                        )
                );
    }

    // ==========================================
    // VERIFY EDIT / DELETE PERMISSION
    // ==========================================

    private void requireOwnership(
            Announcement announcement,
            Long userId,
            String role
    ) {

        requireAdmin(role);

        String normalizedRole = role
                .trim()
                .toUpperCase(Locale.ROOT)
                .replace("ROLE_", "");

        // Super Admin can manage all announcements

        if (normalizedRole.equals("SUPERADMIN")) {

            return;
        }

        // Admin can manage only own announcements

        if (!Objects.equals(
                announcement.getCreatedById(),
                userId
        ) || !"ADMIN".equals(
                announcement.getCreatedByRole()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can manage only your own announcements."
            );
        }
    }

    // ==========================================
    // GET ALL ACTIVE ANNOUNCEMENTS
    // ADMIN AND SUPER ADMIN
    // ==========================================

    @Transactional(readOnly = true)
    public List<Announcement> getAnnouncements() {

        return announcementRepository
                .findByActiveTrueOrderByCreatedAtDescIdDesc();
    }

    // ==========================================
    // GET SINGLE ANNOUNCEMENT
    // ==========================================

    @Transactional(readOnly = true)
    public Announcement getAnnouncement(Long id) {

        return findAnnouncement(id);
    }

    // ==========================================
    // SEND WEB ANNOUNCEMENT NOTIFICATIONS
    // ==========================================

    private void notifyWebUsers(
            Announcement announcement,
            Long senderId
    ) {

        List<User> users = userRepository.findAll();

        for (User user : users) {

            // Ignore inactive accounts

            if (!user.isActive()) {

                continue;
            }

            // Do not notify the announcement creator

            if (Objects.equals(
                    user.getId(),
                    senderId
            )) {

                continue;
            }

            String role = user.getRole() == null
                    ? ""
                    : user.getRole()
                            .trim()
                            .toUpperCase(Locale.ROOT)
                            .replace("ROLE_", "");

            // Notify active Admins and Super Admins

            if (!role.equals("ADMIN")
                    && !role.equals("SUPERADMIN")) {

                continue;
            }

            String notificationMessage =
                    announcement.getTitle()

                    + " | Audience: "

                    + formatAudience(
                            announcement.getAudience()
                    )

                    + " | Published by "

                    + announcement.getCreatedBy();

            notificationService.createNotification(

                    user.getId(),

                    senderId,

                    "New Company Announcement",

                    notificationMessage,

                    "ANNOUNCEMENT",

                    announcement.getId(),

                    "/announcements"

            );
        }
    }

    // ==========================================
    // CREATE ANNOUNCEMENT
    // ==========================================

    @Transactional
    public Announcement createAnnouncement(
            AnnouncementRequest request,
            Long userId,
            String userName,
            String role
    ) {

        requireAdmin(role);

        validate(request);

        if (userId == null
                || userName == null
                || userName.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid authenticated user."
            );
        }

        Announcement announcement =
                new Announcement();

        // Announcement title

        announcement.setTitle(
                request.title().trim()
        );

        // Announcement message

        announcement.setMessage(
                request.message().trim()
        );

        // Save selected audience

        announcement.setAudience(
                normalizeAudience(request.audience())
        );

        // Save priority

        announcement.setPriority(
                normalizePriority(request.priority())
        );

        // Save creator details

        announcement.setCreatedById(userId);

        announcement.setCreatedBy(userName);

        announcement.setCreatedByRole(
                role.trim()
                        .toUpperCase(Locale.ROOT)
                        .replace("ROLE_", "")
        );

        announcement.setActive(true);

        // Save announcement in MySQL

        Announcement saved = announcementRepository
                .saveAndFlush(announcement);

        // Notify active Admins and Super Admins

        notifyWebUsers(saved, userId);

        return saved;
    }

    // ==========================================
    // UPDATE ANNOUNCEMENT
    // ==========================================

    @Transactional
    public Announcement updateAnnouncement(
            Long id,
            AnnouncementRequest request,
            Long userId,
            String role
    ) {

        requireAdmin(role);

        validate(request);

        Announcement announcement =
                findAnnouncement(id);

        requireOwnership(
                announcement,
                userId,
                role
        );

        // Prevent conflicting updates

        if (request.version() == null
                || !Objects.equals(
                        request.version(),
                        announcement.getVersion()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Announcement was modified. Refresh and try again."
            );
        }

        // Update title

        announcement.setTitle(
                request.title().trim()
        );

        // Update message

        announcement.setMessage(
                request.message().trim()
        );

        // Update priority

        announcement.setPriority(
                normalizePriority(request.priority())
        );

        // Update selected department

        announcement.setAudience(
                normalizeAudience(request.audience())
        );

        // Save updated announcement

        return announcementRepository
                .saveAndFlush(announcement);
    }

    // ==========================================
    // DELETE ANNOUNCEMENT - SOFT DELETE
    // ==========================================

    @Transactional
    public void deleteAnnouncement(
            Long id,
            Long userId,
            String role
    ) {

        requireAdmin(role);

        Announcement announcement =
                findAnnouncement(id);

        requireOwnership(
                announcement,
                userId,
                role
        );

        // Mark inactive instead of permanent deletion

        announcement.setActive(false);

        announcementRepository
                .saveAndFlush(announcement);
    }

    // ==========================================
    // COUNT ACTIVE ANNOUNCEMENTS
    // ==========================================

    @Transactional(readOnly = true)
    public long countAnnouncements() {

        return announcementRepository
                .countByActiveTrue();
    }
}
