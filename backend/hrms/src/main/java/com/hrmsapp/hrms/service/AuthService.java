
// package com.hrmsapp.hrms.service;

// import com.hrmsapp.hrms.entity.User;
// import com.hrmsapp.hrms.repository.UserRepository;
// import com.hrmsapp.hrms.security.JwtService;

// import org.springframework.beans.factory.annotation.Value;
// import org.springframework.security.crypto.password.PasswordEncoder;
// import org.springframework.stereotype.Service;
// import org.springframework.transaction.annotation.Transactional;

// import java.security.SecureRandom;
// import java.security.MessageDigest;

// import java.nio.charset.StandardCharsets;

// import java.time.Instant;

// import java.util.HexFormat;
// import java.util.Locale;
// import java.util.Map;

// @Service
// public class AuthService {

//     private final UserRepository userRepository;

//     private final EmailService emailService;

//     private final PasswordEncoder passwordEncoder;

//     private final JwtService jwtService;

//     private final SecureRandom random =
//             new SecureRandom();

//     @Value("${app.superadmin.email}")
//     private String authorizedEmail;

//     public AuthService(

//             UserRepository userRepository,

//             EmailService emailService,

//             PasswordEncoder passwordEncoder,

//             JwtService jwtService

//     ) {

//         this.userRepository = userRepository;

//         this.emailService = emailService;

//         this.passwordEncoder = passwordEncoder;

//         this.jwtService = jwtService;
//     }

//     // ==============================================
//     // EMAIL NORMALIZATION
//     // ==============================================

//     private String normalizeEmail(String email) {

//         if (email == null || email.isBlank()) {

//             throw new IllegalArgumentException(
//                     "Email address is required"
//             );
//         }

//         email = email.trim().toLowerCase(Locale.ROOT);

//         if (email.length() > 254
//                 || !email.matches(
//                         "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"
//                 )) {

//             throw new IllegalArgumentException(
//                     "Enter a valid email address"
//             );
//         }

//         return email;
//     }

//     // ==============================================
//     // GENERATE SECURE LOGIN PASSWORD
//     // ==============================================

//     private String generatePassword() {

//         String characters =

//                 "ABCDEFGHJKLMNPQRSTUVWXYZ"

//                 + "abcdefghijkmnopqrstuvwxyz"

//                 + "23456789@#$!";

//         StringBuilder password =
//                 new StringBuilder();

//         for (int i = 0; i < 16; i++) {

//             password.append(

//                     characters.charAt(

//                             random.nextInt(
//                                     characters.length()
//                             )
//                     )
//             );
//         }

//         return password.toString();
//     }

//     // ==============================================
//     // GENERATE RANDOM TOKEN
//     // ==============================================

//     private String generateResetToken() {

//         byte[] bytes = new byte[32];

//         random.nextBytes(bytes);

//         return HexFormat.of().formatHex(bytes);
//     }

//     private String hashToken(String token) {

//         try {

//             return HexFormat.of().formatHex(

//                     MessageDigest

//                             .getInstance("SHA-256")

//                             .digest(
//                                     token.getBytes(
//                                             StandardCharsets.UTF_8
//                                     )
//                             )
//             );

//         } catch (Exception e) {

//             throw new IllegalStateException(
//                     "Token generation failed"
//             );
//         }
//     }

//     // ==============================================
//     // LOGIN RESPONSE
//     // ==============================================

//     private Map<String, Object> loginResponse(User user) {

//         return Map.of(

//                 "success", true,

//                 "message", "Login successful",

//                 "token", jwtService.generateToken(user),

//                 "user", Map.of(

//                         "id", user.getId(),

//                         "name", user.getName(),

//                         "email", user.getEmail(),

//                         "mobile", user.getMobile(),

//                         "role", user.getRole()
//                 )
//         );
//     }

//     // ==============================================
//     // REGISTER USER / SUPER ADMIN
//     // ==============================================

//     @Transactional
//     public Map<String, Object> register(

//             String name,

//             String email,

//             String mobile

//     ) {

//         email = normalizeEmail(email);

//         // Only the configured company email can
//         // create the initial Super Admin account.

//         if (!email.equalsIgnoreCase(
//                 authorizedEmail.trim()
//         )) {

//             throw new IllegalArgumentException(
//                     "This email is not authorized for registration"
//             );
//         }

//         if (name == null
//                 || name.trim().length() < 2
//                 || name.trim().length() > 150) {

//             throw new IllegalArgumentException(
//                     "Enter a valid full name"
//             );
//         }

//         if (mobile == null
//                 || !mobile.matches("[6-9][0-9]{9}")) {

//             throw new IllegalArgumentException(
//                     "Enter a valid 10-digit mobile number"
//             );
//         }

//         if (userRepository.existsByEmailIgnoreCase(email)) {

//             throw new IllegalArgumentException(
//                     "This email is already registered. Please log in."
//             );
//         }

//         // Generate actual login password

//         String generatedPassword =
//                 generatePassword();

//         User user = new User();

//         user.setName(name.trim());

//         user.setEmail(email);

//         user.setMobile(mobile);

//         user.setRole("superadmin");

//         user.setActive(true);

//         user.setCreatedAt(Instant.now());

//         // Save only encrypted password

//         user.setPassword(

//                 passwordEncoder.encode(
//                         generatedPassword
//                 )
//         );

//         // Save user to MySQL

//         userRepository.saveAndFlush(user);

//         // Send real password to registered email

//         emailService.sendRegistrationEmail(

//                 email,

//                 user.getName(),

//                 generatedPassword
//         );

//         // Never return password in API response

//         return Map.of(

//                 "success", true,

//                 "message",

//                 "Registration successful. Login credentials "
//                 + "have been sent to your email."
//         );
//     }

//     // ==============================================
//     // EMAIL + PASSWORD LOGIN
//     // ==============================================

//     public Map<String, Object> login(

//             String email,

//             String password,

//             String role

//     ) {

//         email = normalizeEmail(email);

//         User user = userRepository

//                 .findByEmailIgnoreCase(email)

//                 .filter(User::isActive)

//                 .orElseThrow(() ->

//                         new IllegalArgumentException(
//                                 "Invalid email or password"
//                         )
//                 );

//         if (password == null

//                 || password.getBytes(
//                         StandardCharsets.UTF_8
//                    ).length > 72

//                 || !passwordEncoder.matches(

//                         password,

//                         user.getPassword()
//                 )

//                 || !user.getRole().equals(role)

//         ) {

//             throw new IllegalArgumentException(
//                     "Invalid email, password or selected role"
//             );
//         }

//         return loginResponse(user);
//     }

//     // ==============================================
//     // SEND REAL EMAIL OTP
//     // ==============================================

//     @Transactional
//     public Map<String, Object> sendOtp(

//             String email,

//             String role

//     ) {

//         email = normalizeEmail(email);

//         User user = userRepository

//                 .findForUpdate(email)

//                 .orElse(null);

//         // Generic response prevents account discovery.

//         if (user == null

//                 || !user.isActive()

//                 || !user.getRole().equals(role)) {

//             return Map.of(

//                     "success", true,

//                     "message",

//                     "If this account exists, an OTP will be sent."
//             );
//         }

//         Instant now = Instant.now();

//         // Resend protection - 60 seconds

//         if (user.getOtpLastSentAt() != null

//                 && user.getOtpLastSentAt()

//                        .plusSeconds(60)

//                        .isAfter(now)) {

//             return Map.of(

//                     "success", true,

//                     "message",

//                     "If this account exists, an OTP will be sent."
//             );
//         }

//         // Generate random 6-digit OTP

//         String otp = String.format(

//                 Locale.ROOT,

//                 "%06d",

//                 random.nextInt(1000000)
//         );

//         // Save hashed OTP in database

//         user.setOtpHash(

//                 passwordEncoder.encode(otp)
//         );

//         // OTP expires after 5 minutes

//         user.setOtpExpiry(

//                 now.plusSeconds(300)
//         );

//         user.setOtpLastSentAt(now);

//         user.setOtpAttempts(0);

//         userRepository.save(user);

//         // Send actual OTP to registered email

//         emailService.sendOtpEmail(

//                 user.getEmail(),

//                 user.getName(),

//                 otp
//         );

//         return Map.of(

//                 "success", true,

//                 "message",

//                 "If this account exists, an OTP will be sent."
//         );
//     }

//     // ==============================================
//     // VERIFY EMAIL OTP AND LOGIN
//     // ==============================================

//     @Transactional(
//             noRollbackFor = IllegalArgumentException.class
//     )
//     public Map<String, Object> verifyOtp(

//             String email,

//             String code,

//             String role

//     ) {

//         email = normalizeEmail(email);

//         User user = userRepository

//                 .findForUpdate(email)

//                 .orElseThrow(() ->

//                         new IllegalArgumentException(
//                                 "Invalid or expired OTP"
//                         )
//                 );

//         if (!user.isActive()

//                 || !user.getRole().equals(role)

//                 || user.getOtpHash() == null

//                 || user.getOtpExpiry() == null

//                 || user.getOtpExpiry().isBefore(
//                         Instant.now()
//                 )) {

//             throw new IllegalArgumentException(
//                     "Invalid or expired OTP"
//             );
//         }

//         if (user.getOtpAttempts() >= 5) {

//             throw new IllegalArgumentException(
//                     "Too many attempts. Request a new OTP."
//             );
//         }

//         user.setOtpAttempts(

//                 user.getOtpAttempts() + 1
//         );

//         if (code == null

//                 || !code.matches("[0-9]{6}")

//                 || !passwordEncoder.matches(

//                         code,

//                         user.getOtpHash()
//                 )) {

//             userRepository.save(user);

//             throw new IllegalArgumentException(
//                     "Invalid OTP"
//             );
//         }

//         // Delete OTP after successful verification

//         user.setOtpHash(null);

//         user.setOtpExpiry(null);

//         user.setOtpAttempts(0);

//         userRepository.save(user);

//         // Generate JWT and open dashboard

//         return loginResponse(user);
//     }

//     // ==============================================
//     // FORGOT PASSWORD
//     // ==============================================

//     @Transactional
//     public Map<String, Object> forgotPassword(

//             String email

//     ) {

//         email = normalizeEmail(email);

//         User user = userRepository

//                 .findForUpdate(email)

//                 .orElse(null);

//         if (user != null && user.isActive()) {

//             Instant now = Instant.now();

//             boolean recentlySent =

//                     user.getResetTokenExpiry() != null

//                     && user.getResetTokenExpiry()

//                            .isAfter(
//                                    now.plusSeconds(840)
//                            );

//             if (!recentlySent) {

//                 String token = generateResetToken();

//                 user.setResetTokenHash(

//                         hashToken(token)
//                 );

//                 user.setResetTokenExpiry(

//                         now.plusSeconds(900)
//                 );

//                 userRepository.save(user);

//                 emailService.sendResetEmail(

//                         user.getEmail(),

//                         token
//                 );
//             }
//         }

//         return Map.of(

//                 "success", true,

//                 "message",

//                 "If the account exists, a reset link has been sent."
//         );
//     }

//     // ==============================================
//     // RESET PASSWORD
//     // ==============================================

//     @Transactional
//     public Map<String, Object> resetPassword(

//             String token,

//             String newPassword

//     ) {

//         if (token == null
//                 || !token.matches("[a-f0-9]{64}")) {

//             throw new IllegalArgumentException(
//                     "Invalid reset token"
//             );
//         }

//         if (newPassword == null

//                 || newPassword.length() < 12

//                 || newPassword.getBytes(

//                         StandardCharsets.UTF_8

//                 ).length > 72) {

//             throw new IllegalArgumentException(

//                     "Password must contain at least "
//                     + "12 characters and no more than 72 bytes"
//             );
//         }

//         String tokenHash = hashToken(token);

//         User candidate = userRepository

//                 .findByResetTokenHash(tokenHash)

//                 .orElseThrow(() ->

//                         new IllegalArgumentException(
//                                 "Invalid or expired reset link"
//                         )
//                 );

//         User user = userRepository

//                 .findForUpdate(candidate.getEmail())

//                 .orElseThrow();

//         if (!user.isActive()

//                 || !tokenHash.equals(
//                         user.getResetTokenHash()
//                 )

//                 || user.getResetTokenExpiry() == null

//                 || user.getResetTokenExpiry().isBefore(
//                         Instant.now()
//                 )) {

//             throw new IllegalArgumentException(
//                     "Reset link expired"
//             );
//         }

//         user.setPassword(

//                 passwordEncoder.encode(newPassword)
//         );

//         user.setResetTokenHash(null);

//         user.setResetTokenExpiry(null);

//         user.setOtpHash(null);

//         user.setOtpExpiry(null);

//         user.setOtpAttempts(0);

//         // Invalidate old login tokens

//         user.setTokenVersion(

//                 user.getTokenVersion() + 1
//         );

//         userRepository.save(user);

//         return Map.of(

//                 "success", true,

//                 "message", "Password reset successful"
//         );
//     }
// }



package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.UserRepository;
import com.hrmsapp.hrms.security.JwtService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    private final SecureRandom random = new SecureRandom();

    // ==============================================
    // AUTHORIZED REGISTRATION EMAILS
    // ==============================================

    @Value("${app.superadmin.email}")
    private String authorizedSuperAdminEmail;

    @Value("${app.admin.email:}")
    private String authorizedAdminEmail;

    public AuthService(
            UserRepository userRepository,
            EmailService emailService,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {

        this.userRepository = userRepository;
        this.emailService = emailService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // ==============================================
    // EMAIL NORMALIZATION
    // ==============================================

    private String normalizeEmail(String email) {

        if (email == null || email.isBlank()) {

            throw new IllegalArgumentException(
                    "Email address is required"
            );
        }

        email = email.trim().toLowerCase(Locale.ROOT);

        if (email.length() > 254
                || !email.matches(
                        "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"
                )) {

            throw new IllegalArgumentException(
                    "Enter a valid email address"
            );
        }

        return email;
    }

    // ==============================================
    // ROLE NORMALIZATION
    // ==============================================

    private String normalizeRole(String role) {

        if (role == null || role.isBlank()) {

            throw new IllegalArgumentException(
                    "Please select Admin or Super Admin"
            );
        }

        role = role.trim().toLowerCase(Locale.ROOT);

        if (!role.equals("admin")
                && !role.equals("superadmin")) {

            throw new IllegalArgumentException(
                    "Invalid account role"
            );
        }

        return role;
    }

    // ==============================================
    // AUTHORIZED EMAIL VALIDATION
    // ==============================================

    private void validateRegistrationEmail(
            String email,
            String role
    ) {

        String allowedEmail;

        if ("superadmin".equals(role)) {

            allowedEmail = authorizedSuperAdminEmail;

        } else {

            allowedEmail = authorizedAdminEmail;
        }

        if (allowedEmail == null
                || allowedEmail.isBlank()) {

            throw new IllegalArgumentException(
                    "Registration is not enabled for this role"
            );
        }

        if (!email.equalsIgnoreCase(
                allowedEmail.trim()
        )) {

            throw new IllegalArgumentException(
                    "This email is not authorized for registration"
            );
        }
    }

    // ==============================================
    // GENERATE SECURE LOGIN PASSWORD
    // ==============================================

    private String generatePassword() {

        String characters =
                "ABCDEFGHJKLMNPQRSTUVWXYZ"
                + "abcdefghijkmnopqrstuvwxyz"
                + "23456789@#$!";

        StringBuilder password =
                new StringBuilder();

        for (int i = 0; i < 16; i++) {

            password.append(
                    characters.charAt(
                            random.nextInt(
                                    characters.length()
                            )
                    )
            );
        }

        return password.toString();
    }

    // ==============================================
    // GENERATE SECURE RESET TOKEN
    // ==============================================

    private String generateResetToken() {

        byte[] bytes = new byte[32];

        random.nextBytes(bytes);

        return HexFormat.of().formatHex(bytes);
    }

    private String hashToken(String token) {

        try {

            return HexFormat.of().formatHex(

                    MessageDigest
                            .getInstance("SHA-256")
                            .digest(
                                    token.getBytes(
                                            StandardCharsets.UTF_8
                                    )
                            )
            );

        } catch (Exception e) {

            throw new IllegalStateException(
                    "Token generation failed"
            );
        }
    }

    // ==============================================
    // LOGIN RESPONSE
    // ==============================================

    private Map<String, Object> loginResponse(
            User user
    ) {

        return Map.of(

                "success", true,

                "message", "Login successful",

                "token", jwtService.generateToken(user),

                "user", Map.of(

                        "id", user.getId(),

                        "name", user.getName(),

                        "email", user.getEmail(),

                        "mobile", user.getMobile(),

                        "role", user.getRole()
                )
        );
    }

    // ==============================================
    // EXISTING SUPER ADMIN REGISTRATION
    // BACKWARD COMPATIBILITY
    // ==============================================

    @Transactional
    public Map<String, Object> register(

            String name,

            String email,

            String mobile

    ) {

        return register(
                name,
                email,
                mobile,
                "superadmin"
        );
    }

    // ==============================================
    // REGISTER ADMIN / SUPER ADMIN
    // ==============================================

    @Transactional
    public Map<String, Object> register(

            String name,

            String email,

            String mobile,

            String role

    ) {

        email = normalizeEmail(email);

        role = normalizeRole(role);

        // Validate authorized email for selected role

        validateRegistrationEmail(email, role);

        // Validate full name

        if (name == null
                || name.trim().length() < 2
                || name.trim().length() > 150) {

            throw new IllegalArgumentException(
                    "Enter a valid full name"
            );
        }

        // Validate mobile number

        if (mobile == null
                || !mobile.matches("[6-9][0-9]{9}")) {

            throw new IllegalArgumentException(
                    "Enter a valid 10-digit mobile number"
            );
        }

        // Prevent duplicate registrations

        if (userRepository.existsByEmailIgnoreCase(email)) {

            throw new IllegalArgumentException(
                    "This email is already registered. "
                    + "Please log in."
            );
        }

        // Generate actual login password

        String generatedPassword =
                generatePassword();

        // Create account

        User user = new User();

        user.setName(name.trim());

        user.setEmail(email);

        user.setMobile(mobile);

        // Dynamic role based on authorized registration

        user.setRole(role);

        user.setActive(true);

        user.setCreatedAt(Instant.now());

        // Store BCrypt password hash only

        user.setPassword(

                passwordEncoder.encode(
                        generatedPassword
                )
        );

        // Save account to MySQL

        userRepository.saveAndFlush(user);

        // Send professional HTML welcome email

        emailService.sendRegistrationEmail(

                user.getEmail(),

                user.getName(),

                generatedPassword,

                user.getRole()
        );

        // Display role in registration response

        String roleName =
                "superadmin".equals(role)
                        ? "Super Admin"
                        : "Admin";

        // Never return generated password in API

        return Map.of(

                "success", true,

                "message",

                roleName + " registration successful. "
                + "Login credentials have been sent "
                + "to your registered email.",

                "role", role
        );
    }

    // ==============================================
    // EMAIL AND PASSWORD LOGIN
    // ==============================================

    public Map<String, Object> login(

            String email,

            String password,

            String role

    ) {

        email = normalizeEmail(email);

        if (role != null) {
            role = normalizeRole(role);
        }

        User user = userRepository

                .findByEmailIgnoreCase(email)

                .filter(User::isActive)

                .orElseThrow(() ->

                        new IllegalArgumentException(
                                "Invalid email or password"
                        )
                );

        if (password == null

                || password.getBytes(
                        StandardCharsets.UTF_8
                ).length > 72

                || !passwordEncoder.matches(
                        password,
                        user.getPassword()
                )

                || (role != null && !user.getRole().equals(role))

        ) {

            throw new IllegalArgumentException(

                    "Invalid email, password "
                    + "or selected role"
            );
        }

        return loginResponse(user);
    }

    // ==============================================
    // SEND REAL EMAIL OTP
    // ==============================================

    @Transactional
    public Map<String, Object> sendOtp(

            String email,

            String role

    ) {

        email = normalizeEmail(email);

        if (role != null) {
            role = normalizeRole(role);
        }

        User user = userRepository

                .findForUpdate(email)

                .orElse(null);

        // Generic response prevents account discovery

        if (user == null

                || !user.isActive()

                || (role != null && !user.getRole().equals(role))) {

            return Map.of(

                    "success", true,

                    "message",

                    "If this account exists, "
                    + "an OTP will be sent."
            );
        }

        Instant now = Instant.now();

        // Resend protection - 60 seconds

        if (user.getOtpLastSentAt() != null

                && user.getOtpLastSentAt()

                        .plusSeconds(60)

                        .isAfter(now)) {

            return Map.of(

                    "success", true,

                    "message",

                    "If this account exists, "
                    + "an OTP will be sent."
            );
        }

        // Generate random six-digit OTP

        String otp = String.format(

                Locale.ROOT,

                "%06d",

                random.nextInt(1000000)
        );

        // Save hashed OTP

        user.setOtpHash(

                passwordEncoder.encode(otp)
        );

        // Expiry - 5 minutes

        user.setOtpExpiry(

                now.plusSeconds(300)
        );

        user.setOtpLastSentAt(now);

        user.setOtpAttempts(0);

        userRepository.save(user);

        // Send professional HTML OTP email

        emailService.sendOtpEmail(

                user.getEmail(),

                user.getName(),

                otp
        );

        return Map.of(

                "success", true,

                "message",

                "If this account exists, "
                + "an OTP will be sent."
        );
    }

    // ==============================================
    // VERIFY OTP AND LOGIN
    // ==============================================

    @Transactional(
            noRollbackFor = IllegalArgumentException.class
    )
    public Map<String, Object> verifyOtp(

            String email,

            String code,

            String role

    ) {

        email = normalizeEmail(email);

        if (role != null) {
            role = normalizeRole(role);
        }

        User user = userRepository

                .findForUpdate(email)

                .orElseThrow(() ->

                        new IllegalArgumentException(
                                "Invalid or expired OTP"
                        )
                );

        if (!user.isActive()

                || (role != null && !user.getRole().equals(role))

                || user.getOtpHash() == null

                || user.getOtpExpiry() == null

                || user.getOtpExpiry().isBefore(
                        Instant.now()
                )) {

            throw new IllegalArgumentException(
                    "Invalid or expired OTP"
            );
        }

        // Maximum 5 attempts

        if (user.getOtpAttempts() >= 5) {

            throw new IllegalArgumentException(

                    "Too many attempts. "
                    + "Request a new OTP."
            );
        }

        user.setOtpAttempts(

                user.getOtpAttempts() + 1
        );

        // Validate OTP

        if (code == null

                || !code.matches("[0-9]{6}")

                || !passwordEncoder.matches(

                        code,

                        user.getOtpHash()
                )) {

            userRepository.save(user);

            throw new IllegalArgumentException(
                    "Invalid OTP"
            );
        }

        // Clear used OTP

        user.setOtpHash(null);

        user.setOtpExpiry(null);

        user.setOtpAttempts(0);

        userRepository.save(user);

        // Generate JWT and return user role

        return loginResponse(user);
    }

    // ==============================================
    // FORGOT PASSWORD
    // ==============================================

    @Transactional
    public Map<String, Object> forgotPassword(

            String email

    ) {

        email = normalizeEmail(email);

        User user = userRepository

                .findForUpdate(email)

                .orElse(null);

        if (user != null && user.isActive()) {

            Instant now = Instant.now();

            boolean recentlySent =

                    user.getResetTokenExpiry() != null

                    && user.getResetTokenExpiry()

                            .isAfter(
                                    now.plusSeconds(840)
                            );

            if (!recentlySent) {

                String token =
                        generateResetToken();

                user.setResetTokenHash(

                        hashToken(token)
                );

                // Reset link valid for 15 minutes

                user.setResetTokenExpiry(

                        now.plusSeconds(900)
                );

                userRepository.save(user);

                // Send professional reset email

                emailService.sendResetEmail(

                        user.getEmail(),

                        token
                );
            }
        }

        return Map.of(

                "success", true,

                "message",

                "If the account exists, "
                + "a reset link has been sent."
        );
    }

    // ==============================================
    // RESET PASSWORD
    // ==============================================

    @Transactional
    public Map<String, Object> resetPassword(

            String token,

            String newPassword

    ) {

        // Validate reset token

        if (token == null

                || !token.matches("[a-f0-9]{64}")) {

            throw new IllegalArgumentException(
                    "Invalid reset token"
            );
        }

        // Validate new password

        if (newPassword == null

                || newPassword.length() < 12

                || newPassword.getBytes(

                        StandardCharsets.UTF_8

                ).length > 72) {

            throw new IllegalArgumentException(

                    "Password must contain at least "
                    + "12 characters and no more than 72 bytes"
            );
        }

        String tokenHash = hashToken(token);

        User candidate = userRepository

                .findByResetTokenHash(tokenHash)

                .orElseThrow(() ->

                        new IllegalArgumentException(

                                "Invalid or expired reset link"
                        )
                );

        User user = userRepository

                .findForUpdate(candidate.getEmail())

                .orElseThrow();

        // Verify account and reset link validity

        if (!user.isActive()

                || !tokenHash.equals(
                        user.getResetTokenHash()
                )

                || user.getResetTokenExpiry() == null

                || user.getResetTokenExpiry().isBefore(
                        Instant.now()
                )) {

            throw new IllegalArgumentException(
                    "Reset link expired"
            );
        }

        // Save new password hash

        user.setPassword(

                passwordEncoder.encode(newPassword)
        );

        // Clear used reset token

        user.setResetTokenHash(null);

        user.setResetTokenExpiry(null);

        // Clear old OTP

        user.setOtpHash(null);

        user.setOtpExpiry(null);

        user.setOtpAttempts(0);

        // Invalidate previous JWT sessions

        user.setTokenVersion(

                user.getTokenVersion() + 1
        );

        userRepository.save(user);

        return Map.of(

                "success", true,

                "message", "Password reset successful"
        );
    }
}
