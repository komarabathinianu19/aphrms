package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.service.EmployeeAuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/employee")
public class EmployeeAuthController {

    private final EmployeeAuthService service;

    public EmployeeAuthController(EmployeeAuthService service) {
        this.service = service;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(service.login(body.get("login"), body.get("password")));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication auth) {
        return ResponseEntity.ok(service.profile(id(auth)));
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody Map<String, String> body, Authentication auth, @RequestAttribute("loginVersion") long version) {
        return ResponseEntity.ok(service.changePassword(
                id(auth), body.get("currentPassword"), body.get("newPassword"), body.get("confirmPassword"), version));
    }

    // JwtFilter names employee logins "emp:<database id>"
    private Long id(Authentication auth) {
        return Long.valueOf(auth.getName().substring(4));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> invalid(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(Map.of("success", false, "error", e.getMessage()));
    }
}
