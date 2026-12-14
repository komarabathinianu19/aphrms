
package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.repository.UserRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;

@RestController
@RequestMapping("/api/admins")
public class AdminController {

    private final UserRepository userRepository;

    public AdminController(
            UserRepository userRepository
    ) {
        this.userRepository = userRepository;
    }

    // ==========================================
    // SUPER ADMIN PERMISSION VALIDATION
    // ==========================================

    private boolean hasAccess(
            Authentication authentication
    ) {

        return authentication != null

                && authentication.isAuthenticated()

                && authentication.getAuthorities()
                    .stream()
                    .anyMatch(authority ->

                        "ROLE_SUPERADMIN".equalsIgnoreCase(
                            authority.getAuthority()
                        )
                    );
    }

    // ==========================================
    // ACCESS DENIED
    // ==========================================

    private ResponseEntity<?> forbidden() {

        return ResponseEntity.status(
                HttpStatus.FORBIDDEN
        ).body(

                Map.of(

                    "success", false,

                    "error",
                    "Only Super Admin can manage admins"
                )
        );
    }

    // ==========================================
    // GET ALL REAL ADMIN ACCOUNTS
    // ==========================================

    @GetMapping
    public ResponseEntity<?> getAdmins(
            Authentication authentication
    ) {

        if (!hasAccess(authentication)) {

            return forbidden();
        }

        List<Map<String, Object>> admins =

            userRepository.findAll()

                .stream()

                .filter(user ->

                    "admin".equalsIgnoreCase(
                        user.getRole()
                    )
                )

                .map(user -> {

                    Map<String, Object> data =
                        new LinkedHashMap<>();

                    data.put(
                        "id",
                        user.getId()
                    );

                    data.put(
                        "name",
                        user.getName()
                    );

                    data.put(
                        "email",
                        user.getEmail()
                    );

                    data.put(
                        "mobile",
                        user.getMobile()
                    );

                    data.put(
                        "role",
                        "admin"
                    );

                    data.put(
                        "active",
                        user.isActive()
                    );

                    data.put(
                        "status",
                        user.isActive()
                            ? "Active"
                            : "Inactive"
                    );

                    data.put(
                        "createdAt",
                        user.getCreatedAt()
                    );

                    return data;

                })

                .toList();

        return ResponseEntity.ok(admins);
    }

    // ==========================================
    // REAL ADMIN DASHBOARD COUNTS
    // ==========================================

    @GetMapping("/summary")
    public ResponseEntity<?> getAdminSummary(
            Authentication authentication
    ) {

        if (!hasAccess(authentication)) {

            return forbidden();
        }

        var admins = userRepository.findAll()

            .stream()

            .filter(user ->

                "admin".equalsIgnoreCase(
                    user.getRole()
                )
            )

            .toList();

        long total = admins.size();

        long active = admins.stream()

            .filter(user -> user.isActive())

            .count();

        long inactive = total - active;

        return ResponseEntity.ok(

            Map.of(

                "success", true,

                "total", total,

                "active", active,

                "inactive", inactive
            )
        );
    }
}
