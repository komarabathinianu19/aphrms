
package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.service.NotificationService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService
        notificationService;

    public NotificationController(

        NotificationService notificationService

    ) {

        this.notificationService =
            notificationService;
    }

    // ==========================================
    // AUTHENTICATION VALIDATION
    // ==========================================

    private String getEmail(
        Authentication authentication
    ) {

        if (authentication == null

            || !authentication.isAuthenticated()

            || authentication.getAuthorities()

                .stream()

                .noneMatch(authority ->

                    "ROLE_ADMIN".equals(
                        authority.getAuthority()
                    )

                    || "ROLE_SUPERADMIN".equals(
                        authority.getAuthority()
                    )
                    || "ROLE_HOD".equals(authority.getAuthority())
                    || "ROLE_TEAM_LEADER".equals(authority.getAuthority())
                    || "ROLE_EMPLOYEE".equals(authority.getAuthority())
                )
        ) {

            throw new ResponseStatusException(

                HttpStatus.FORBIDDEN,

                "Notification access denied"
            );
        }

        return authentication.getName();
    }

    // ==========================================
    // GET ALL PERSONAL NOTIFICATIONS
    // ==========================================

    @GetMapping
    public ResponseEntity<?> getNotifications(

        Authentication authentication

    ) {

        return ResponseEntity.ok(

            notificationService.getNotifications(

                getEmail(authentication)
            )
        );
    }

    // ==========================================
    // GET RED BELL UNREAD COUNT
    // ==========================================

    @GetMapping("/unread-count")
    public ResponseEntity<?> getUnreadCount(

        Authentication authentication

    ) {

        return ResponseEntity.ok(

            notificationService.getUnreadCount(

                getEmail(authentication)
            )
        );
    }

    // ==========================================
    // MARK INDIVIDUAL NOTIFICATION AS READ
    // ==========================================

    @PatchMapping("/{id}/read")
    public ResponseEntity<?> markAsRead(

        @PathVariable Long id,

        Authentication authentication

    ) {

        return ResponseEntity.ok(

            notificationService.markAsRead(

                id,

                getEmail(authentication)
            )
        );
    }

    // ==========================================
    // MARK ALL NOTIFICATIONS AS READ
    // ==========================================

    @PatchMapping("/read-all")
    public ResponseEntity<?> markAllAsRead(

        Authentication authentication

    ) {

        return ResponseEntity.ok(

            notificationService.markAllAsRead(

                getEmail(authentication)
            )
        );
    }

    // ==========================================
    // VALIDATION ERROR HANDLING
    // ==========================================

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> handleValidationError(

        IllegalArgumentException exception

    ) {

        return ResponseEntity.badRequest().body(

            Map.of(

                "success", false,

                "error",

                exception.getMessage() == null

                    ? "Invalid notification request"

                    : exception.getMessage()
            )
        );
    }

    // ==========================================
    // ACCESS / NOT FOUND ERROR HANDLING
    // ==========================================

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> handleStatusError(

        ResponseStatusException exception

    ) {

        return ResponseEntity

            .status(exception.getStatusCode())

            .body(

                Map.of(

                    "success", false,

                    "error",

                    exception.getReason() == null

                        ? "Notification request failed"

                        : exception.getReason()
                )
            );
    }
}
