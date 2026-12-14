// package com.hrmsapp.hrms.config;

// import com.hrmsapp.hrms.security.JwtFilter;

// import org.springframework.beans.factory.annotation.Value;

// import org.springframework.context.annotation.Bean;
// import org.springframework.context.annotation.Configuration;

// import org.springframework.security.config.annotation.web
//         .builders.HttpSecurity;

// import org.springframework.security.config.annotation.web
//         .configurers.AbstractHttpConfigurer;

// import org.springframework.security.config.http
//         .SessionCreationPolicy;

// import org.springframework.security.crypto.bcrypt
//         .BCryptPasswordEncoder;

// import org.springframework.security.crypto.password
//         .PasswordEncoder;

// import org.springframework.security.web.SecurityFilterChain;

// import org.springframework.security.web.authentication
//         .UsernamePasswordAuthenticationFilter;

// import org.springframework.web.cors.CorsConfiguration;
// import org.springframework.web.cors.CorsConfigurationSource;
// import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

// import java.util.List;

// @Configuration
// public class SecurityConfig {

//     private final JwtFilter jwtFilter;

//     @Value("${app.frontend-url}")
//     private String frontendUrl;

//     public SecurityConfig(JwtFilter jwtFilter) {

//         this.jwtFilter = jwtFilter;
//     }

//     @Bean
//     public PasswordEncoder passwordEncoder() {

//         return new BCryptPasswordEncoder(12);
//     }

//     @Bean
//     public SecurityFilterChain securityFilterChain(

//             HttpSecurity http

//     ) throws Exception {

//         http

//             .csrf(AbstractHttpConfigurer::disable)

//             .cors(cors -> cors.configurationSource(
//                     corsConfigurationSource()
//             ))

//             .sessionManagement(session ->

//                     session.sessionCreationPolicy(
//                             SessionCreationPolicy.STATELESS
//                     )
//             )

//             .authorizeHttpRequests(auth -> auth

//                     .requestMatchers(

//                             "/api/auth/register",

//                             "/api/auth/login",

//                             "/api/auth/otp/send",

//                             "/api/auth/otp/verify",

//                             "/api/auth/forgot-password",

//                             "/api/auth/reset-password"

//                     ).permitAll()
//                      .requestMatchers(
//         "/api/employees",
//         "/api/employees/**"
//     ).hasAnyRole(
//         "ADMIN",
//         "SUPERADMIN"
//     )

//                     .requestMatchers(
//                             "/api/admins/**"
//                     ).hasRole("SUPERADMIN")


//                     .anyRequest().authenticated()
//             )

//             .addFilterBefore(

//                     jwtFilter,

//                     UsernamePasswordAuthenticationFilter.class
//             );

//         return http.build();
//     }

//     @Bean
//     public CorsConfigurationSource corsConfigurationSource() {

//         CorsConfiguration configuration =
//                 new CorsConfiguration();

//         configuration.setAllowedOrigins(

//                 List.of(frontendUrl)
//         );

//         configuration.setAllowedMethods(

//                 List.of(
//                         "GET",
//                         "POST",
//                         "PUT",
//                         "DELETE",
//                         "PATCH",
//                         "OPTIONS"
//                 )
//         );

//         configuration.setAllowedHeaders(

//                 List.of(
//                         "Authorization",
//                         "Content-Type"
//                 )
//         );

//         UrlBasedCorsConfigurationSource source =
//                 new UrlBasedCorsConfigurationSource();

//         source.registerCorsConfiguration(

//                 "/**",

//                 configuration
//         );

//         return source;
//     }
// }



// package com.hrmsapp.hrms.config;

// import com.hrmsapp.hrms.security.JwtFilter;

// import org.springframework.beans.factory.annotation.Value;

// import org.springframework.context.annotation.Bean;
// import org.springframework.context.annotation.Configuration;

// import org.springframework.security.config.annotation.web.builders.HttpSecurity;

// import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;

// import org.springframework.security.config.http.SessionCreationPolicy;

// import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

// import org.springframework.security.crypto.password.PasswordEncoder;

// import org.springframework.security.web.SecurityFilterChain;

// import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

// import org.springframework.web.cors.CorsConfiguration;
// import org.springframework.web.cors.CorsConfigurationSource;
// import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
// import org.springframework.http.HttpMethod;

// import java.util.List;

// @Configuration
// public class SecurityConfig {

//     private final JwtFilter jwtFilter;

//     @Value("${app.frontend-url}")
//     private String frontendUrl;

//     public SecurityConfig(JwtFilter jwtFilter) {

//         this.jwtFilter = jwtFilter;
//     }

//     // ==========================================
//     // PASSWORD ENCODER
//     // ==========================================

//     @Bean
//     public PasswordEncoder passwordEncoder() {

//         return new BCryptPasswordEncoder(12);
//     }

//     // ==========================================
//     // SECURITY FILTER CHAIN
//     // ==========================================

//     @Bean
//     public SecurityFilterChain securityFilterChain(

//             HttpSecurity http

//     ) throws Exception {

//         http

//             // DISABLE CSRF FOR JWT REST API

//             .csrf(AbstractHttpConfigurer::disable)

//             // ENABLE FRONTEND CORS

//             .cors(cors -> cors.configurationSource(
//                     corsConfigurationSource()
//             ))

//             // STATELESS JWT AUTHENTICATION

//             .sessionManagement(session ->

//                     session.sessionCreationPolicy(
//                             SessionCreationPolicy.STATELESS
//                     )
//             )

//             // ==================================
//             // API ROLE BASED PERMISSIONS
//             // ==================================

//             .authorizeHttpRequests(auth -> auth

//                     // PUBLIC AUTHENTICATION APIs

//                     .requestMatchers(

//                             "/api/auth/register",

//                             "/api/auth/login",

//                             "/api/auth/otp/send",

//                             "/api/auth/otp/verify",

//                             "/api/auth/forgot-password",

//                             "/api/auth/reset-password"

//                     ).permitAll()

//                     // ==========================
//                     // EMPLOYEE MANAGEMENT
//                     // ADMIN AND SUPER ADMIN
//                     // ==========================

//                     .requestMatchers(

//                             "/api/employees",

//                             "/api/employees/**"

//                     ).hasAnyRole(

//                             "ADMIN",

//                             "SUPERADMIN"
//                     )

//                     // ==========================
//                     // ADMIN MANAGEMENT
//                     // SUPER ADMIN ONLY
//                     // ==========================

//                     .requestMatchers(

//                             "/api/admins",

//                             "/api/admins/**"

//                     ).hasRole("SUPERADMIN")

//                     // ==========================
//                     // REMAINING APIs
//                     // ==========================

//                     .anyRequest()
//                     .authenticated()
//             )

//             // ==================================
//             // JWT AUTHENTICATION FILTER
//             // ==================================

//             .addFilterBefore(

//                     jwtFilter,

//                     UsernamePasswordAuthenticationFilter.class
//             );

//         return http.build();
//     }

//     // ==========================================
//     // CORS CONFIGURATION
//     // ==========================================

//     @Bean
//     public CorsConfigurationSource corsConfigurationSource() {

//         CorsConfiguration configuration =
//                 new CorsConfiguration();

//         // ALLOWED FRONTEND URL

//         configuration.setAllowedOrigins(

//                 List.of(frontendUrl)
//         );

//         // ALLOWED HTTP METHODS

//         configuration.setAllowedMethods(

//                 List.of(

//                         "GET",

//                         "POST",

//                         "PUT",

//                         "DELETE",

//                         "PATCH",

//                         "OPTIONS"
//                 )
//         );

//         // ALLOWED REQUEST HEADERS

//         configuration.setAllowedHeaders(

//                 List.of(

//                         "Authorization",

//                         "Content-Type",

//                         "Accept"
//                 )
//         );

//         configuration.setMaxAge(3600L);

//         UrlBasedCorsConfigurationSource source =
//                 new UrlBasedCorsConfigurationSource();

//         source.registerCorsConfiguration(

//                 "/**",

//                 configuration
//         );

//         return source;
//     }
// }



// package com.hrmsapp.hrms.config;

// import com.hrmsapp.hrms.security.JwtFilter;

// import org.springframework.beans.factory.annotation.Value;
// import org.springframework.context.annotation.Bean;
// import org.springframework.context.annotation.Configuration;

// import org.springframework.http.HttpMethod;

// import org.springframework.security.config.annotation.web.builders.HttpSecurity;
// import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
// import org.springframework.security.config.http.SessionCreationPolicy;

// import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
// import org.springframework.security.crypto.password.PasswordEncoder;

// import org.springframework.security.web.SecurityFilterChain;
// import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

// import org.springframework.web.cors.CorsConfiguration;
// import org.springframework.web.cors.CorsConfigurationSource;
// import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

// import java.util.List;

// @Configuration
// public class SecurityConfig {

//     private final JwtFilter jwtFilter;

//     @Value("${app.frontend-url}")
//     private String frontendUrl;

//     public SecurityConfig(JwtFilter jwtFilter) {
//         this.jwtFilter = jwtFilter;
//     }

//     // ==========================================
//     // PASSWORD ENCODER
//     // ==========================================

//     @Bean
//     public PasswordEncoder passwordEncoder() {

//         return new BCryptPasswordEncoder(12);
//     }

//     // ==========================================
//     // SECURITY FILTER CHAIN
//     // ==========================================

//     @Bean
//     public SecurityFilterChain securityFilterChain(
//             HttpSecurity http
//     ) throws Exception {

//         http

//             .csrf(AbstractHttpConfigurer::disable)

//             .cors(cors -> cors.configurationSource(
//                     corsConfigurationSource()
//             ))

//             .sessionManagement(session ->

//                 session.sessionCreationPolicy(
//                     SessionCreationPolicy.STATELESS
//                 )
//             )

//             .authorizeHttpRequests(auth -> auth

//                 // ==================================
//                 // 1. PUBLIC AUTHENTICATION APIs
//                 // ==================================

//                 .requestMatchers(

//                     "/api/auth/register",

//                     "/api/auth/login",

//                     "/api/auth/otp/send",

//                     "/api/auth/otp/verify",

//                     "/api/auth/forgot-password",

//                     "/api/auth/reset-password"

//                 ).permitAll()

//                 // ==================================
//                 // 2. EMPLOYEE MANAGEMENT
//                 // ADMIN AND SUPER ADMIN
//                 // ==================================

//                 .requestMatchers(

//                     "/api/employees",

//                     "/api/employees/**"

//                 ).hasAnyRole(

//                     "ADMIN",

//                     "SUPERADMIN"
//                 )

//                 // ==================================
//                 // 3. ADMIN MANAGEMENT
//                 // SUPER ADMIN ONLY
//                 // ==================================

//                 .requestMatchers(

//                     "/api/admins",

//                     "/api/admins/**"

//                 ).hasRole("SUPERADMIN")

//                 // ==================================
//                 // 4. MEETING MANAGEMENT
//                 // NEWLY ADDED SECTION
//                 // ==================================

//                 // GET ACTIVE ADMINS AND HODs

//                 .requestMatchers(

//                     HttpMethod.GET,

//                     "/api/meetings/participants"

//                 ).hasRole("SUPERADMIN")

//                 // VIEW MEETINGS
//                 // ADMIN AND SUPER ADMIN

//                 .requestMatchers(

//                     HttpMethod.GET,

//                     "/api/meetings"

//                 ).hasAnyRole(

//                     "ADMIN",

//                     "SUPERADMIN"
//                 )

//                 // CREATE MEETING
//                 // SUPER ADMIN ONLY

//                 .requestMatchers(

//                     HttpMethod.POST,

//                     "/api/meetings"

//                 ).hasRole("SUPERADMIN")

//                 // EDIT MEETING
//                 // SUPER ADMIN ONLY

//                 .requestMatchers(

//                     HttpMethod.PUT,

//                     "/api/meetings/**"

//                 ).hasRole("SUPERADMIN")

//                 // COMPLETE MEETING
//                 // SUPER ADMIN ONLY

//                 .requestMatchers(

//                     HttpMethod.PATCH,

//                     "/api/meetings/**"

//                 ).hasRole("SUPERADMIN")

//                 // BLOCK UNSUPPORTED MEETING OPERATIONS

//                 .requestMatchers(

//                     "/api/meetings",

//                     "/api/meetings/**"

//                 ).denyAll()

//                 // ==================================
//                 // 5. REMAINING APIs
//                 // ==================================

//                 .anyRequest()
//                 .authenticated()
//             )

//             // ======================================
//             // JWT AUTHENTICATION FILTER
//             // ======================================

//             .addFilterBefore(

//                 jwtFilter,

//                 UsernamePasswordAuthenticationFilter.class
//             );

//         return http.build();
//     }

//     // ==========================================
//     // CORS CONFIGURATION
//     // ==========================================

//     @Bean
//     public CorsConfigurationSource corsConfigurationSource() {

//         CorsConfiguration configuration =
//                 new CorsConfiguration();

//         // ALLOWED FRONTEND URL

//         configuration.setAllowedOrigins(

//             List.of(frontendUrl)
//         );

//         // ALLOWED HTTP METHODS

//         configuration.setAllowedMethods(

//             List.of(

//                 "GET",

//                 "POST",

//                 "PUT",

//                 "DELETE",

//                 "PATCH",

//                 "OPTIONS"
//             )
//         );

//         // ALLOWED REQUEST HEADERS

//         configuration.setAllowedHeaders(

//             List.of(

//                 "Authorization",

//                 "Content-Type",

//                 "Accept"
//             )
//         );

//         configuration.setMaxAge(3600L);

//         UrlBasedCorsConfigurationSource source =
//                 new UrlBasedCorsConfigurationSource();

//         source.registerCorsConfiguration(

//             "/**",

//             configuration
//         );

//         return source;
//     }
// }




package com.hrmsapp.hrms.config;

import com.hrmsapp.hrms.security.JwtFilter;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.http.HttpMethod;
import jakarta.servlet.DispatcherType;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.security.web.authentication.Http403ForbiddenEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandlerImpl;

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

            .exceptionHandling(errors -> errors
                .defaultAuthenticationEntryPointFor((request, response, failure) -> {
                    response.setStatus(401);
                    response.setContentType("application/json");
                    response.setCharacterEncoding("UTF-8");
                    response.getWriter().write("{\"error\":\"Session expired or invalid. Please sign in again.\"}");
                }, meetingRoutes())
                .defaultAuthenticationEntryPointFor(new Http403ForbiddenEntryPoint(), request -> true)
                .defaultAccessDeniedHandlerFor((request, response, failure) -> {
                    response.setStatus(403);
                    response.setContentType("application/json");
                    response.setCharacterEncoding("UTF-8");
                    response.getWriter().write("{\"error\":\"You do not have permission for this meeting action.\"}");
                }, meetingRoutes())
                .defaultAccessDeniedHandlerFor(new AccessDeniedHandlerImpl(), request -> true)
            )
            .authorizeHttpRequests(auth -> auth

                // Internal error dispatch must preserve the actual response status,
                // rather than turn a 404/500 into an administrator-only 403.
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()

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

                // Scheduling and organizer-only mutations. RSVP and recipient reads remain available to all five roles.
                .requestMatchers(HttpMethod.POST, "/api/meetings", "/api/meetings/preview",
                    "/api/meetings/series", "/api/meetings/series/preview", "/api/meetings/requests/*/convert",
                    "/api/meetings/*/attachments", "/api/meetings/*/actions", "/api/meetings/*/actions/*/task")
                    .hasAnyRole("ADMIN", "SUPERADMIN", "HOD")
                .requestMatchers(HttpMethod.PUT, "/api/meetings/*", "/api/meetings/*/attendance", "/api/meetings/*/minutes")
                    .hasAnyRole("ADMIN", "SUPERADMIN", "HOD")
                .requestMatchers(HttpMethod.PATCH, "/api/meetings/*/start", "/api/meetings/*/complete", "/api/meetings/*/cancel")
                    .hasAnyRole("ADMIN", "SUPERADMIN", "HOD")
                .requestMatchers(HttpMethod.DELETE, "/api/meetings/*/attachments/*")
                    .hasAnyRole("ADMIN", "SUPERADMIN", "HOD")
                .requestMatchers(HttpMethod.GET, "/api/meetings/participants", "/api/meetings/*/history")
                    .hasAnyRole("ADMIN", "SUPERADMIN", "HOD")
                .requestMatchers(HttpMethod.POST, "/api/meetings/requests").hasRole("EMPLOYEE")
                .requestMatchers(HttpMethod.PUT, "/api/meetings/requests/*").hasAnyRole("EMPLOYEE", "HOD")
                // Read routes (including dashboard, calendar and report consumers)
                // and an invitee's own RSVP must not inherit organizer permissions.
                .requestMatchers(HttpMethod.GET, "/api/meetings", "/api/meetings/*",
                    "/api/meetings/report", "/api/meetings/requests", "/api/meetings/requests/managers", "/api/meetings/*/attachments",
                    "/api/meetings/*/attachments/*", "/api/meetings/*/actions")
                    .hasAnyRole("ADMIN", "SUPERADMIN", "HOD", "TEAM_LEADER", "EMPLOYEE")
                .requestMatchers(HttpMethod.POST, "/api/meetings/*/rsvp")
                    .hasAnyRole("ADMIN", "SUPERADMIN", "HOD", "TEAM_LEADER", "EMPLOYEE")
                .requestMatchers("/api/meetings", "/api/meetings/**").denyAll()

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

// Calendar mutations: both administrator roles; service also checks active identity.
.requestMatchers(HttpMethod.POST, "/api/calendar", "/api/calendar/**").hasAnyRole("ADMIN", "SUPERADMIN")
.requestMatchers(HttpMethod.PUT, "/api/calendar", "/api/calendar/**").hasAnyRole("ADMIN", "SUPERADMIN")
.requestMatchers(HttpMethod.DELETE, "/api/calendar", "/api/calendar/**").hasAnyRole("ADMIN", "SUPERADMIN")

// DENY OTHER CALENDAR OPERATIONS

.requestMatchers(

    "/api/calendar",

    "/api/calendar/**"

).denyAll()

// ==========================================
// ANNOUNCEMENT API PERMISSIONS
// ==========================================

.requestMatchers(HttpMethod.GET, "/api/announcements/management", "/api/announcements/audience", "/api/announcements/*/statistics", "/api/announcements/*/history").hasAnyRole("ADMIN", "SUPERADMIN")
.requestMatchers(HttpMethod.GET, "/api/announcements", "/api/announcements/**").hasAnyRole("ADMIN", "SUPERADMIN", "HOD", "TEAM_LEADER", "EMPLOYEE")
.requestMatchers(HttpMethod.POST, "/api/announcements/*/read", "/api/announcements/*/acknowledge").hasAnyRole("ADMIN", "SUPERADMIN", "HOD", "TEAM_LEADER", "EMPLOYEE")
.requestMatchers(HttpMethod.POST, "/api/announcements", "/api/announcements/**").hasAnyRole("ADMIN", "SUPERADMIN")
.requestMatchers(HttpMethod.PUT, "/api/announcements/**").hasAnyRole("ADMIN", "SUPERADMIN")
.requestMatchers(HttpMethod.DELETE, "/api/announcements/**").hasAnyRole("ADMIN", "SUPERADMIN")
.requestMatchers("/api/announcements", "/api/announcements/**").denyAll()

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
                    "/api/employee/attendance/**"
                ).hasAnyRole("EMPLOYEE", "TEAM_LEADER", "HOD", "ADMIN", "SUPERADMIN")

                // everything else is for administrators only
                .requestMatchers("/api/work-logs", "/api/work-logs/**", "/api/reports", "/api/reports/**")
                .hasAnyRole("EMPLOYEE", "TEAM_LEADER", "HOD", "ADMIN", "SUPERADMIN")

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

    private RequestMatcher meetingRoutes() {
        return request -> {
            String path = request.getRequestURI().substring(request.getContextPath().length());
            return path.equals("/api/meetings") || path.startsWith("/api/meetings/");
        };
    }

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
