
package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.repository.UserRepository;
import com.hrmsapp.hrms.entity.User;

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

                .map(this::adminDetails)

                .toList();

        return ResponseEntity.ok(admins);
    }

    // Return the same safe fields after saving and reading.
    // Never serialize the User entity (it also contains authentication secrets).
    private Map<String, Object> adminDetails(User user) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("id", user.getId());
        data.put("name", user.getName());
        data.put("email", user.getEmail());
        data.put("mobile", user.getMobile());
        data.put("gender", user.getGender());
        data.put("monthlySalary", user.getMonthlySalary());
        data.put("role", "admin");
        data.put("active", user.isActive());
        data.put("status", user.isActive() ? "Active" : "Inactive");
        data.put("createdAt", user.getCreatedAt());
        return data;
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

    public record AdminUpdate(String name, String email, String mobile,
                              String gender, java.math.BigDecimal monthlySalary, Boolean active) {}

    @PutMapping("/{id}")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> updateAdmin(@PathVariable Long id, @RequestBody AdminUpdate body,
                                         Authentication authentication) {
        if (!hasAccess(authentication)) return forbidden();
        var user = userRepository.findById(id).orElse(null);
        if (user == null || !"admin".equalsIgnoreCase(user.getRole()))
            return ResponseEntity.status(404).body(Map.of("error", "Admin not found"));
        if (body.name() == null || body.name().isBlank() || body.name().trim().length() > 255
                || body.email() == null || body.email().trim().length() > 255
                || !body.email().trim().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
                || body.mobile() == null || !body.mobile().matches("[0-9]{10}")
                || body.active() == null || body.monthlySalary() == null
                || body.monthlySalary().signum() < 0
                || body.monthlySalary().compareTo(new java.math.BigDecimal("9999999999.99")) > 0
                || body.monthlySalary().stripTrailingZeros().scale() > 2
                || (body.gender() != null && !List.of("", "Male", "Female", "Other").contains(body.gender())))
            return ResponseEntity.badRequest().body(Map.of("error", "Enter valid admin details and salary (up to two decimal places)."));
        String email = body.email().trim().toLowerCase(java.util.Locale.ROOT);
        if (userRepository.findByEmailIgnoreCase(email).filter(other -> !other.getId().equals(id)).isPresent())
            return ResponseEntity.status(409).body(Map.of("error", "Email already registered"));
        if (!email.equalsIgnoreCase(user.getEmail()) || user.isActive() != body.active()) {
            user.setTokenVersion(user.getTokenVersion() + 1);
            user.setResetTokenHash(null);
            user.setResetTokenExpiry(null);
            user.setOtpHash(null);
            user.setOtpExpiry(null);
        }
        user.setName(body.name().trim());
        user.setEmail(email);
        user.setMobile(body.mobile());
        user.setGender(body.gender());
        user.setMonthlySalary(body.monthlySalary());
        user.setActive(body.active());
        User saved = userRepository.saveAndFlush(user);
        return ResponseEntity.ok(Map.of("success", true, "admin", adminDetails(saved)));
    }
}
