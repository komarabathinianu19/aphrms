

package com.hrmsapp.hrms.security;

import com.hrmsapp.hrms.repository.UserRepository;

import com.hrmsapp.hrms.repository.EmployeeRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.security.authentication
        .UsernamePasswordAuthenticationToken;

import org.springframework.security.core.authority
        .SimpleGrantedAuthority;

import org.springframework.security.core.context
        .SecurityContextHolder;

import org.springframework.stereotype.Component;

import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Component
public class JwtFilter extends OncePerRequestFilter {

    private static final Logger log =
            LoggerFactory.getLogger(JwtFilter.class);

    private final JwtService jwtService;

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;

    public JwtFilter(
            JwtService jwtService,
            UserRepository userRepository,
            EmployeeRepository employeeRepository
) {

        this.jwtService = jwtService;

        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
    }

    // ==========================================
    // SKIP PUBLIC AUTHENTICATION ENDPOINTS
    // ==========================================

    @Override
    protected boolean shouldNotFilter(
            HttpServletRequest request
    ) {

        String path = request.getServletPath();

        return "OPTIONS".equalsIgnoreCase(
                    request.getMethod()
                )

                || Set.of(
                    "/api/employee/login",
                    "/api/auth/register",
                    "/api/auth/login",
                    "/api/auth/otp/send",
                    "/api/auth/otp/verify",
                    "/api/auth/forgot-password",
                    "/api/auth/reset-password"
                ).contains(path);
    }

    // ==========================================
    // JWT AUTHENTICATION
    // ==========================================

    private boolean authenticateEmployee(Claims claims) {
        var employee = employeeRepository
                .findById(Long.valueOf(claims.getSubject()))
                .orElseThrow(() -> new IllegalArgumentException("Employee not found"));
        Number version = claims.get("version", Number.class);

        if (!employee.isActive()
                || !"APPROVED".equals(employee.getRegStatus())
                || version == null
                || employee.getTokenVersion() != version.longValue()) {
            throw new IllegalArgumentException("Employee session is no longer valid");
        }

        String role = switch (employee.getRole()) {
            case "Department Head" -> "ROLE_HOD";
            case "Team Leader" -> "ROLE_TEAM_LEADER";
            default -> "ROLE_EMPLOYEE";
        };

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "emp:" + employee.getId(),
                        null,
                        List.of(new SimpleGrantedAuthority(role))));
        return employee.isPasswordSetupRequired();
    }

    @Override
    protected void doFilterInternal(

            HttpServletRequest request,

            HttpServletResponse response,

            FilterChain filterChain

    ) throws ServletException, IOException {

        String header =
                request.getHeader("Authorization");

        String path =
                request.getRequestURI();

        // ======================================
        // CHECK AUTHORIZATION HEADER
        // ======================================

        if (header == null
                || !header.startsWith("Bearer ")) {

            log.debug(
                "JWT MISSING | Path: {}",
                path
            );

            filterChain.doFilter(
                request,
                response
            );

            return;
        }

        String token = header.substring(7).trim();

        try {

            // ==================================
            // EXTRACT JWT CLAIMS
            // ==================================

            Claims claims =
                    jwtService.extractClaims(token);
            boolean setup;
            if ("employee".equals(claims.get("type"))) {
                setup = authenticateEmployee(claims);
            } else {

                String email = claims.getSubject();

                Number version =
                        claims.get(
                            "version",
                            Number.class
                        );

                if (email == null || email.isBlank()) {

                    throw new IllegalArgumentException(
                        "JWT subject is missing"
                    );
                }

                // ==================================
                // FETCH REAL MYSQL USER
                // ==================================

                var user = userRepository

                        .findByEmailIgnoreCase(email)

                        .orElseThrow(() ->

                            new IllegalArgumentException(
                                "User account not found"
                            )
                        );

                // ==================================
                // CHECK ACCOUNT STATUS
                // ==================================

                setup = user.isPasswordSetupRequired();
                if (!user.isActive()) {

                    throw new IllegalArgumentException(
                        "User account is inactive"
                    );
                }

                // ==================================
                // CHECK TOKEN VERSION
                // ==================================

                if (
                    version == null

                    || user.getTokenVersion()
                        != version.longValue()
                ) {

                    throw new IllegalArgumentException(
                        "JWT token version mismatch"
                    );
                }

                // ==================================
                // NORMALIZE DATABASE ROLE
                // ==================================

                if (user.getRole() == null) {

                    throw new IllegalArgumentException(
                        "User role is missing"
                    );
                }

                String role = user.getRole()

                        .trim()

                        .toUpperCase(Locale.ROOT);

                // ONLY VALID ADMINISTRATOR ROLES

                if (!Set.of(
                        "ADMIN",
                        "SUPERADMIN"
                    ).contains(role)) {

                    throw new IllegalArgumentException(
                        "Invalid administrator role"
                    );
                }

                // ==================================
                // SPRING SECURITY ROLE AUTHORITY
                // ==================================

                String authority =
                        "ROLE_" + role;

                var authorities = List.of(

                    new SimpleGrantedAuthority(
                        authority
                    )
                );

                // ==================================
                // CREATE AUTHENTICATION CONTEXT
                // ==================================

                var authentication =

                    new UsernamePasswordAuthenticationToken(

                        user.getEmail(),

                        null,

                        authorities
                    );

                SecurityContextHolder

                    .getContext()

                    .setAuthentication(
                        authentication
                    );

                // SAFE DEBUG LOG
                // NEVER PRINT JWT OR PASSWORD

                log.debug(

                    "JWT SUCCESS | Role: {} | Path: {}",

                    authority,

                    path
                );
            }


            if (setup != Boolean.TRUE.equals(claims.get("setup"))) {
                throw new IllegalArgumentException("Password status changed");
            }
            String endpoint = request.getServletPath();
            if (endpoint.isEmpty()) endpoint = request.getRequestURI().substring(request.getContextPath().length());
            if (setup && !Set.of("/api/auth/change-password", "/api/employee/change-password",
                                "/api/auth/logout", "/api/auth/session").contains(endpoint)) {
                SecurityContextHolder.clearContext();
                response.sendError(403, "Set your password first");
                return;
            }
            request.setAttribute("passwordSetup", setup);
            request.setAttribute("loginVersion", claims.get("version", Number.class).longValue());
        } catch (ExpiredJwtException exception) {

            SecurityContextHolder.clearContext();

            log.warn(
                "JWT EXPIRED | Path: {}",
                path
            );

        } catch (JwtException exception) {

            SecurityContextHolder.clearContext();

            log.warn(
                "JWT INVALID | Path: {} | Type: {}",
                path,
                exception.getClass().getSimpleName()
            );

        } catch (IllegalArgumentException exception) {

            SecurityContextHolder.clearContext();

            log.warn(

                "JWT REJECTED | Path: {} | Reason: {}",

                path,

                exception.getMessage()
            );
        }

        if (SecurityContextHolder.getContext().getAuthentication() == null) {
            response.sendError(401, "Please sign in again");
            return;
        }
        filterChain.doFilter(
            request,
            response
        );
    }
}
