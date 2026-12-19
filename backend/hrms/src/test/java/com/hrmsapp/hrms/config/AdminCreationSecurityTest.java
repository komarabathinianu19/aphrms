package com.hrmsapp.hrms.config;

import com.hrmsapp.hrms.controller.AdminController;
import com.hrmsapp.hrms.controller.AuthController;
import com.hrmsapp.hrms.service.AuthService;
import com.hrmsapp.hrms.service.EmailService;
import com.hrmsapp.hrms.service.EmployeeAuthService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.EmployeeRepository;
import com.hrmsapp.hrms.repository.UserRepository;
import com.hrmsapp.hrms.security.JwtFilter;
import com.hrmsapp.hrms.security.JwtService;
import io.jsonwebtoken.Claims;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

import java.util.List;
import java.util.Optional;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

// Real security filter chain and JWT filter; mocked account lookup and service.
// No MySQL or .env file required for these HTTP authorization checks.
@SpringJUnitWebConfig(AdminCreationSecurityTest.TestConfig.class)
@TestPropertySource(properties = {
    "app.frontend-url=http://localhost:5173",
    "app.admin.email=admin@example.org",
    "app.superadmin.email=superadmin@example.org",
    "app.jwt.expiration=3600000",
    "app.jwt.secret=test-only-not-for-production-012345678901234567890123456789"
})
class AdminCreationSecurityTest {
    @Configuration @EnableWebMvc @EnableWebSecurity
    @Import({SecurityConfig.class, JwtFilter.class, AdminController.class, AuthController.class, AuthService.class})
    static class TestConfig {
        @Bean EmailService emailService() { return mock(EmailService.class); }
        @Bean EmployeeAuthService employeeAuthService() { return mock(EmployeeAuthService.class); }
        @Bean JwtService jwtService() { return mock(JwtService.class); }
        @Bean UserRepository userRepository() { return mock(UserRepository.class); }
        @Bean EmployeeRepository employeeRepository() { return mock(EmployeeRepository.class); }
    }
    @Autowired WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") Filter chain;
    @Autowired EmailService mail;
    @Autowired AuthService auth;
    @Autowired PasswordEncoder encoder;
    @Autowired JwtService jwt;
    @Autowired UserRepository users;
    @Autowired EmployeeRepository employees;
    MockMvc mvc;

    @BeforeEach void setup() {
        reset(jwt, users, employees, mail);
        mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(chain).build();
    }
    void adminToken(String token, String email, String role) {
        Claims claims = mock(Claims.class);
        when(claims.getSubject()).thenReturn(email);
        when(claims.get("version", Number.class)).thenReturn(1L);
        when(jwt.extractClaims(token)).thenReturn(claims);
        User account = mock(User.class);
        when(account.getEmail()).thenReturn(email);
        when(account.getRole()).thenReturn(role);
        when(account.isActive()).thenReturn(true);
        when(account.getTokenVersion()).thenReturn(1L);
        when(users.findByEmailIgnoreCase(email)).thenReturn(Optional.of(account));
    }
    @Test void superAdminCanListButCannotCreate() throws Exception {
        adminToken("super", "s@test.invalid", "SUPERADMIN");
        when(users.findAll()).thenReturn(List.of());
        mvc.perform(get("/api/admins").header("Authorization", "Bearer super"))
           .andExpect(status().isOk());
        for (String path : List.of("/api/admins", "/api/admins/", "/api/admins/create")) {
            mvc.perform(post(path).header("Authorization", "Bearer super")
                    .contentType("application/json").content("{}"))
               .andExpect(status().isForbidden());
        }
        verify(users, never()).save(any(User.class));
        verify(users, never()).saveAndFlush(any(User.class));
    }

    @ParameterizedTest
    @ValueSource(strings = {"admin", "superadmin"})
    void registrationWorksOnlyForTheConfiguredAddress(String role) throws Exception {
        String email = role + "@example.org";
        String other = role.equals("admin") ? "superadmin@example.org" : "admin@example.org";
        org.junit.jupiter.api.Assertions.assertThrows(IllegalArgumentException.class,
            () -> auth.register("Test User", other, "9123456789", role));
        verifyNoInteractions(users, mail);
        String body = """
            {"name":"Test User","email":"%s","mobile":"9123456789","role":"%s"}
            """.formatted(email, role);
        mvc.perform(post("/api/auth/register").contentType("application/json").content(body))
           .andExpect(status().isCreated())
           .andExpect(jsonPath("$.role").value(role))
           .andExpect(jsonPath("$.password").doesNotExist());
        var account = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(users).saveAndFlush(account.capture());
        var saved = account.getValue();
        org.junit.jupiter.api.Assertions.assertEquals(role, saved.getRole());
        org.junit.jupiter.api.Assertions.assertTrue(saved.isPasswordSetupRequired());
        verify(mail).sendRegistrationEmail(eq(email), eq("Test User"),
            argThat(pw -> encoder.matches(pw, saved.getPassword())), eq(role));
        when(users.existsByEmailIgnoreCase(email)).thenReturn(true);
        org.junit.jupiter.api.Assertions.assertThrows(IllegalArgumentException.class,
            () -> auth.register("Test User", email, "9123456789", role));
        verifyNoMoreInteractions(mail);
    }

    @Test void startupIgnoresLegacyAdminSeeds() {
        var env = new org.springframework.mock.env.MockEnvironment()
            .withProperty("SEED_ENABLED","true")
            .withProperty("SEED_ADMIN_1_NAME","Test")
            .withProperty("SEED_ADMIN_1_EMAIL","test@example.org")
            .withProperty("SEED_ADMIN_1_PASSWORD","unused-test")
            .withProperty("SEED_ADMIN_1_MOBILE","9123456789");
        new DataSeeder(env, users, employees, null).run();
        verifyNoInteractions(users);
    }
}
