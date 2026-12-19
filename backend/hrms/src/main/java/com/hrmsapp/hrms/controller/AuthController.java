package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.service.AuthService;
import com.hrmsapp.hrms.service.EmployeeAuthService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.mail.MailException;
import org.springframework.dao.DataIntegrityViolationException;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    private final EmployeeAuthService employeeAuthService;

    public AuthController(AuthService authService, EmployeeAuthService employeeAuthService) {
        this.authService = authService;
        this.employeeAuthService = employeeAuthService;
    }

    // ==========================================
    // ADMIN / SUPER ADMIN REGISTRATION
    // ==========================================

    @PostMapping("/register")
    public ResponseEntity<?> register(

            @RequestBody Map<String, String> request

    ) {

        String role = request.getOrDefault(
                "role",
                "superadmin"
        );

        return ResponseEntity

                .status(HttpStatus.CREATED)

                .body(

                    authService.register(

                        request.get("name"),

                        request.get("email"),

                        request.get("mobile"),

                        role
                    )
                );
    }

    // ==========================================
    // ADMIN / SUPER ADMIN NORMAL LOGIN
    // ==========================================

    @PostMapping("/login")
    public ResponseEntity<?> login(

            @RequestBody Map<String, String> request

    ) {

        String login = request.get("email");
        String password = request.get("password");

        // one login for everyone: Admin / Super Admin first, then employees
        try {
            return ResponseEntity.ok(authService.login(login, password, null));
        } catch (IllegalArgumentException notAnAdmin) {
            return ResponseEntity.ok(employeeAuthService.login(login, password));
        }
    }

    // ==========================================
    // SEND REAL EMAIL OTP
    // ADMIN AND SUPER ADMIN
    // ==========================================

    @PostMapping("/otp/send")
    public ResponseEntity<?> sendOtp(

            @RequestBody Map<String, String> request

    ) {

        return ResponseEntity.ok(

                authService.sendOtp(

                        request.get("email"),

                        request.get("role")
                )
        );
    }

    // ==========================================
    // VERIFY OTP AND LOGIN
    // ==========================================

    @PostMapping("/otp/verify")
    public ResponseEntity<?> verifyOtp(

            @RequestBody Map<String, String> request

    ) {

        return ResponseEntity.ok(

                authService.verifyOtp(

                        request.get("email"),

                        request.get("code"),

                        request.get("role")
                )
        );
    }

    // ==========================================
    // FORGOT PASSWORD
    // ADMIN AND SUPER ADMIN
    // ==========================================

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(

            @RequestBody Map<String, String> request

    ) {

        return ResponseEntity.ok(

                authService.forgotPassword(

                        request.get("email")
                )
        );
    }

    // ==========================================
    // RESET PASSWORD
    // ==========================================

    @GetMapping("/session")
    public Map<String, Boolean> session(@RequestAttribute("passwordSetup") boolean setup) {
        return Map.of("passwordSetupRequired", setup);
    }

    @PostMapping("/logout")
    public void logout(@RequestHeader("Authorization") String bearer) {
        authService.logout(bearer);
    }

    @PostMapping("/change-password")
    public Map<String, Object> changePassword(java.security.Principal principal,
            @RequestBody Map<String, String> body, @RequestAttribute("loginVersion") long version) {
        return authService.changePassword(principal.getName(), body.get("currentPassword"),
                body.get("newPassword"), body.get("confirmPassword"), version);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(

            @RequestBody Map<String, String> request

    ) {

        if (request.get("newPassword") == null || !request.get("newPassword").equals(request.get("confirmPassword")))
            throw new IllegalArgumentException("Passwords do not match");
        return ResponseEntity.ok(

                authService.resetPassword(

                        request.get("token"),

                        request.get("newPassword")
                )
        );
    }

    // ==========================================
    // VALIDATION ERRORS
    // ==========================================

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> handleValidationError(

            IllegalArgumentException exception

    ) {

        return ResponseEntity.badRequest().body(

                Map.of(

                        "success", false,

                        "error",

                        exception.getMessage() != null
                                ? exception.getMessage()
                                : "Invalid request"
                )
        );
    }

    // ==========================================
    // SMTP EMAIL ERRORS
    // ==========================================

    @ExceptionHandler(MailException.class)
    public ResponseEntity<?> handleEmailError(

            MailException exception

    ) {

        return ResponseEntity.status(
                HttpStatus.SERVICE_UNAVAILABLE
        ).body(

                Map.of(

                        "success", false,

                        "error",

                        "Unable to send email. "
                        + "Please check the email service "
                        + "configuration and try again."
                )
        );
    }

    // ==========================================
    // DUPLICATE REGISTRATION / DATABASE CONFLICT
    // ==========================================

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<?> handleDatabaseError(

            DataIntegrityViolationException exception

    ) {

        return ResponseEntity.status(
                HttpStatus.CONFLICT
        ).body(

                Map.of(

                        "success", false,

                        "error",

                        "Account already exists or data conflict."
                )
        );
    }

}
