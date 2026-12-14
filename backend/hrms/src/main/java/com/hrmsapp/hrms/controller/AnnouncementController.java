
package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.dto.AnnouncementRequest;
import com.hrmsapp.hrms.entity.Announcement;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.UserRepository;
import com.hrmsapp.hrms.service.AnnouncementService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/announcements")
public class AnnouncementController {

    private final AnnouncementService announcementService;

    private final UserRepository userRepository;

    public AnnouncementController(
            AnnouncementService announcementService,
            UserRepository userRepository
    ) {

        this.announcementService = announcementService;
        this.userRepository = userRepository;
    }

    // ==========================================
    // GET AUTHENTICATED USER
    // ==========================================

    private User getUser(Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required."
            );
        }

        return userRepository
                .findByEmailIgnoreCase(authentication.getName())
                .filter(User::isActive)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Account access denied."
                        )
                );
    }

    // ==========================================
    // GET ALL ANNOUNCEMENTS
    // ==========================================

    @GetMapping
    public ResponseEntity<List<Announcement>> getAnnouncements(
            Authentication authentication
    ) {

        getUser(authentication);

        return ResponseEntity.ok(
                announcementService.getAnnouncements()
        );
    }

    // ==========================================
    // GET ANNOUNCEMENT COUNT
    // ==========================================

    @GetMapping("/count")
    public ResponseEntity<?> getCount(
            Authentication authentication
    ) {

        getUser(authentication);

        return ResponseEntity.ok(
                Map.of(
                        "success", true,
                        "count",
                        announcementService.countAnnouncements()
                )
        );
    }

    // ==========================================
    // GET SINGLE ANNOUNCEMENT
    // ==========================================

    @GetMapping("/{id}")
    public ResponseEntity<Announcement> getAnnouncement(
            @PathVariable Long id,
            Authentication authentication
    ) {

        getUser(authentication);

        return ResponseEntity.ok(
                announcementService.getAnnouncement(id)
        );
    }

    // ==========================================
    // CREATE ANNOUNCEMENT
    // ==========================================

    @PostMapping
    public ResponseEntity<Announcement> createAnnouncement(
            @RequestBody AnnouncementRequest request,
            Authentication authentication
    ) {

        User user = getUser(authentication);

        Announcement saved =
                announcementService.createAnnouncement(
                        request,
                        user.getId(),
                        user.getName(),
                        user.getRole()
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(saved);
    }

    // ==========================================
    // UPDATE ANNOUNCEMENT
    // ==========================================

    @PutMapping("/{id}")
    public ResponseEntity<Announcement> updateAnnouncement(
            @PathVariable Long id,
            @RequestBody AnnouncementRequest request,
            Authentication authentication
    ) {

        User user = getUser(authentication);

        Announcement updated =
                announcementService.updateAnnouncement(
                        id,
                        request,
                        user.getId(),
                        user.getRole()
                );

        return ResponseEntity.ok(updated);
    }

    // ==========================================
    // DELETE ANNOUNCEMENT
    // ==========================================

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteAnnouncement(
            @PathVariable Long id,
            Authentication authentication
    ) {

        User user = getUser(authentication);

        announcementService.deleteAnnouncement(
                id,
                user.getId(),
                user.getRole()
        );

        return ResponseEntity.ok(
                Map.of(
                        "success", true,
                        "message",
                        "Announcement deleted successfully."
                )
        );
    }
}
