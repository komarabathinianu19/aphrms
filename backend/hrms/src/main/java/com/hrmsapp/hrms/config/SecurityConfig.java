package com.hrmsapp.hrms.config;

import com.hrmsapp.hrms.security.JwtFilter;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.http.HttpMethod;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;

import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;

import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.web.SecurityFilterChain;

import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    public SecurityConfig(JwtFilter jwtFilter) {

        this.jwtFilter = jwtFilter;
    }

    // ==========================================
    // PASSWORD ENCODER
    // ==========================================

    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder(12);
    }

    // ==========================================
    // SECURITY FILTER CHAIN
    // ==========================================

    @Bean
    public SecurityFilterChain securityFilterChain(

        HttpSecurity http

    ) throws Exception {

        http

            .csrf(
                AbstractHttpConfigurer::disable
            )

            .cors(cors ->

                cors.configurationSource(
                    corsConfigurationSource()
                )
            )

            .sessionManagement(session ->

                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            .authorizeHttpRequests(auth -> auth

                // ==================================
                // 1. PUBLIC AUTHENTICATION APIs
                // ==================================

                .requestMatchers(

                    "/api/employee/login",
                    "/api/auth/register",

                    "/api/auth/login",

                    "/api/auth/otp/send",

                    "/api/auth/otp/verify",

                    "/api/auth/forgot-password",

                    "/api/auth/reset-password"

                ).permitAll()

                // ==================================
                // 2. EMPLOYEE MANAGEMENT
                // ==================================

                .requestMatchers(

                    "/api/employees",

                    "/api/employees/**"

                ).hasAnyRole(

                    "ADMIN",

                    "SUPERADMIN"
                )

                // ==================================
                // 3. ADMIN MANAGEMENT
                // ==================================

                .requestMatchers(

                    "/api/admins",

                    "/api/admins/**"

                ).hasRole("SUPERADMIN")

                // ==================================
                // 4. MEETING MANAGEMENT
                // ==================================

                .requestMatchers(

                    HttpMethod.GET,

                    "/api/meetings/participants"

                ).hasRole("SUPERADMIN")

                .requestMatchers(

                    HttpMethod.GET,

                    "/api/meetings"

                ).hasAnyRole(

                    "ADMIN",

                    "SUPERADMIN"
                )

                .requestMatchers(

                    HttpMethod.POST,

                    "/api/meetings"

                ).hasRole("SUPERADMIN")

                .requestMatchers(

                    HttpMethod.PUT,

                    "/api/meetings/**"

                ).hasRole("SUPERADMIN")

                .requestMatchers(

                    HttpMethod.PATCH,

                    "/api/meetings/**"

                ).hasRole("SUPERADMIN")

                .requestMatchers(

                    "/api/meetings",

                    "/api/meetings/**"

                ).denyAll()

                // ==================================
                // 5. NOTIFICATION MANAGEMENT
                // NEWLY ADDED
                // ==================================

                // Both roles can view notifications

                .requestMatchers(

                    HttpMethod.GET,

                    "/api/notifications",

                    "/api/notifications/unread-count"

                ).hasAnyRole("ADMIN", "SUPERADMIN", "HOD", "TEAM_LEADER", "EMPLOYEE")

                // Both roles can mark their
                // notifications as read

                .requestMatchers(

                    HttpMethod.PATCH,

                    "/api/notifications/*/read",

                    "/api/notifications/read-all"

                ).hasAnyRole("ADMIN", "SUPERADMIN", "HOD", "TEAM_LEADER", "EMPLOYEE")

                // Prevent unauthorized notification
                // creation, deletion and modification

                .requestMatchers(

                    "/api/notifications",

                    "/api/notifications/**"

                ).denyAll()

// ==========================================
// CALENDAR MANAGEMENT
// ==========================================

// ALL AUTHORIZED ROLES CAN VIEW CALENDAR

.requestMatchers(

    HttpMethod.GET,

    "/api/calendar",

    "/api/calendar/**"

).hasAnyRole(

    "ADMIN",

    "SUPERADMIN",

    "HOD",

    "TEAM_LEADER",

    "EMPLOYEE"
)

// ONLY ADMIN CAN CREATE HOLIDAY OR EVENT

.requestMatchers(

    HttpMethod.POST,

    "/api/calendar"

).hasRole("ADMIN")

// ONLY ADMIN CAN EDIT

.requestMatchers(

    HttpMethod.PUT,

    "/api/calendar/*"

).hasRole("ADMIN")

// ONLY ADMIN CAN DELETE

.requestMatchers(

    HttpMethod.DELETE,

    "/api/calendar/*"

).hasRole("ADMIN")

// DENY OTHER CALENDAR OPERATIONS

.requestMatchers(

    "/api/calendar",

    "/api/calendar/**"

).denyAll()

// ==========================================
// ANNOUNCEMENT API PERMISSIONS
// ==========================================

.requestMatchers(
        HttpMethod.GET,
        "/api/announcements",
        "/api/announcements/**"
).hasAnyRole("ADMIN", "SUPERADMIN")

.requestMatchers(
        HttpMethod.POST,
        "/api/announcements"
).hasAnyRole("ADMIN", "SUPERADMIN")

.requestMatchers(
        HttpMethod.PUT,
        "/api/announcements/**"
).hasAnyRole("ADMIN", "SUPERADMIN")

.requestMatchers(
        HttpMethod.DELETE,
        "/api/announcements/**"
).hasAnyRole("ADMIN", "SUPERADMIN")

.requestMatchers(
        "/api/announcements",
        "/api/announcements/**"
).denyAll()

// ==========================================
// URGENT TASK MANAGEMENT
// ==========================================

// ADMIN AND SUPER ADMIN CAN VIEW
// THEIR OWN ASSIGNED TASKS

// Every logged-in role may use the task APIs; TaskService enforces the
// hierarchy (Super Admin > Admin > Department Head > Team Leader > Employee):
// people can only assign downwards, and only the assignee can update status.
.requestMatchers(
        HttpMethod.GET,
        "/api/tasks",
        "/api/tasks/**"
).hasAnyRole(
        "SUPERADMIN",
        "ADMIN",
        "HOD",
        "TEAM_LEADER",
        "EMPLOYEE"
)

.requestMatchers(
        HttpMethod.POST,
        "/api/tasks"
).hasAnyRole(
        "SUPERADMIN",
        "ADMIN",
        "HOD",
        "TEAM_LEADER"
)

.requestMatchers(
        HttpMethod.POST,
        "/api/tasks/*/updates"
).hasAnyRole(
        "SUPERADMIN",
        "ADMIN",
        "HOD",
        "TEAM_LEADER",
        "EMPLOYEE"
)

.requestMatchers(
        HttpMethod.PATCH,
        "/api/tasks/*/status"
).hasAnyRole(
        "SUPERADMIN",
        "ADMIN",
        "HOD",
        "TEAM_LEADER",
        "EMPLOYEE"
)

// BLOCK UNSUPPORTED TASK OPERATIONS
.requestMatchers(
        "/api/tasks",
        "/api/tasks/**"
).denyAll()


                // ==================================
                // 6. REMAINING APIs
                // ==================================

                .requestMatchers(
                    "/api/employee/me",
                    "/api/employee/change-password"
                ).hasAnyRole("EMPLOYEE", "TEAM_LEADER", "HOD")

                // every role, including Admin and Super Admin, can check in and out
                .requestMatchers(
                    "/api/employee/attendance",
                    "/api/employee/attendance/**",
                    "/api/employee/payroll",
                    "/api/employee/payroll/**"
                ).hasAnyRole("EMPLOYEE", "TEAM_LEADER", "HOD", "ADMIN", "SUPERADMIN")

                // leaves: every logged-in role (LeaveService checks who can approve)
                .requestMatchers(
                    "/api/employee/leave",
                    "/api/employee/leave/**",
                    "/api/employee/leaves",
                    "/api/employee/leaves/**",
                    "/api/leave",
                    "/api/leave/**",
                    "/api/leaves",
                    "/api/leaves/**"
                ).hasAnyRole("EMPLOYEE", "TEAM_LEADER", "HOD", "ADMIN", "SUPERADMIN")

                // everything else is for administrators only
                .anyRequest()
                .hasAnyRole("ADMIN", "SUPERADMIN")
            )

            // ======================================
            // JWT AUTHENTICATION
            // ======================================

            .addFilterBefore(

                jwtFilter,

                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }

    // ==========================================
    // CORS CONFIGURATION
    // ==========================================

    @Bean
    public CorsConfigurationSource
        corsConfigurationSource() {

        CorsConfiguration configuration =
            new CorsConfiguration();

        configuration.setAllowedOrigins(

            List.of(frontendUrl)
        );

        configuration.setAllowedMethods(

            List.of(

                "GET",

                "POST",

                "PUT",

                "DELETE",

                "PATCH",

                "OPTIONS"
            )
        );

        configuration.setAllowedHeaders(

            List.of(

                "Authorization",

                "Content-Type",

                "Accept"
            )
        );

        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(

            "/**",

            configuration
        );

        return source;
    }
}