// package com.hrmsapp.hrms.controller;

// import com.hrmsapp.hrms.service.AuthService;

// import org.springframework.http.HttpStatus;
// import org.springframework.http.ResponseEntity;

// import org.springframework.mail.MailException;

// import org.springframework.dao.DataIntegrityViolationException;

// import org.springframework.web.bind.annotation.*;

// import java.util.Map;

// @RestController
// @RequestMapping("/api/auth")
// public class AuthController {

//     private final AuthService authService;

//     public AuthController(AuthService authService) {

//         this.authService = authService;
//     }

//     // ==========================================
//     // USER REGISTRATION
//     // ==========================================

//     @PostMapping("/register")
//     public ResponseEntity<?> register(

//             @RequestBody Map<String, String> request

//     ) {

//         return ResponseEntity

//                 .status(HttpStatus.CREATED)

//                 .body(

//                     authService.register(

//                         request.get("name"),

//                         request.get("email"),

//                         request.get("mobile")
//                     )
//                 );
//     }

//     // ==========================================
//     // NORMAL LOGIN
//     // ==========================================

//     @PostMapping("/login")
//     public ResponseEntity<?> login(

//             @RequestBody Map<String, String> request

//     ) {

//         return ResponseEntity.ok(

//                 authService.login(

//                         request.get("email"),

//                         request.get("password"),

//                         request.get("role")
//                 )
//         );
//     }

//     // ==========================================
//     // SEND REAL EMAIL OTP
//     // ==========================================

//     @PostMapping("/otp/send")
//     public ResponseEntity<?> sendOtp(

//             @RequestBody Map<String, String> request

//     ) {

//         return ResponseEntity.ok(

//                 authService.sendOtp(

//                         request.get("email"),

//                         request.get("role")
//                 )
//         );
//     }

//     // ==========================================
//     // VERIFY OTP
//     // ==========================================

//     @PostMapping("/otp/verify")
//     public ResponseEntity<?> verifyOtp(

//             @RequestBody Map<String, String> request

//     ) {

//         return ResponseEntity.ok(

//                 authService.verifyOtp(

//                         request.get("email"),

//                         request.get("code"),

//                         request.get("role")
//                 )
//         );
//     }

//     // ==========================================
//     // FORGOT PASSWORD
//     // ==========================================

//     @PostMapping("/forgot-password")
//     public ResponseEntity<?> forgotPassword(

//             @RequestBody Map<String, String> request

//     ) {

//         return ResponseEntity.ok(

//                 authService.forgotPassword(

//                         request.get("email")
//                 )
//         );
//     }

//     // ==========================================
//     // RESET PASSWORD
//     // ==========================================

//     @PostMapping("/reset-password")
//     public ResponseEntity<?> resetPassword(

//             @RequestBody Map<String, String> request

//     ) {

//         return ResponseEntity.ok(

//                 authService.resetPassword(

//                         request.get("token"),

//                         request.get("newPassword")
//                 )
//         );
//     }

//     // ==========================================
//     // VALIDATION ERRORS
//     // ==========================================

//     @ExceptionHandler(IllegalArgumentException.class)
//     public ResponseEntity<?> handleValidationError(

//             IllegalArgumentException exception

//     ) {

//         return ResponseEntity.badRequest().body(

//                 Map.of(

//                         "success", false,

//                         "error", exception.getMessage()
//                 )
//         );
//     }

//     // ==========================================
//     // SMTP EMAIL ERRORS
//     // ==========================================

//     @ExceptionHandler(MailException.class)
//     public ResponseEntity<?> handleEmailError(

//             MailException exception

//     ) {

//         return ResponseEntity.status(503).body(

//                 Map.of(

//                         "success", false,

//                         "error",

//                         "Unable to send email. "
//                         + "Check Gmail SMTP configuration."
//                 )
//         );
//     }

//     // ==========================================
//     // DUPLICATE REGISTRATION
//     // ==========================================

//     @ExceptionHandler(DataIntegrityViolationException.class)
//     public ResponseEntity<?> handleDatabaseError(

//             DataIntegrityViolationException exception

//     ) {

//         return ResponseEntity.status(409).body(

//                 Map.of(

//                         "success", false,

//                         "error",

//                         "Account already exists or data conflict."
//                 )
//         );
//     }
// }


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

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(

            @RequestBody Map<String, String> request

    ) {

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
