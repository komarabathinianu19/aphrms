package com.hrmsapp.hrms.config;

import com.hrmsapp.hrms.controller.MeetingController;
import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.EmployeeRepository;
import com.hrmsapp.hrms.repository.UserRepository;
import com.hrmsapp.hrms.security.JwtFilter;
import com.hrmsapp.hrms.security.JwtService;
import com.hrmsapp.hrms.service.EmployeeMeetingRequestService;
import com.hrmsapp.hrms.service.MeetingService;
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
import java.util.Map;
import java.util.Optional;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

// Real security filter chain and JWT filter; mocked account lookup and service.
// No MySQL or .env file required for these HTTP authorization checks.
@SpringJUnitWebConfig(MeetingHttpSecurityTest.TestConfig.class)
@TestPropertySource(properties = {
    "app.frontend-url=http://localhost:5173",
    "app.jwt.expiration=3600000",
    "app.jwt.secret=test-only-not-for-production-012345678901234567890123456789"
})
class MeetingHttpSecurityTest {
    @Configuration @EnableWebMvc @EnableWebSecurity
    @Import({SecurityConfig.class, JwtFilter.class, MeetingController.class})
    static class TestConfig {
        @Bean JwtService jwtService() { return mock(JwtService.class); }
        @Bean UserRepository userRepository() { return mock(UserRepository.class); }
        @Bean EmployeeRepository employeeRepository() { return mock(EmployeeRepository.class); }
        @Bean MeetingService meetingService() { return mock(MeetingService.class); }
        @Bean EmployeeMeetingRequestService employeeMeetingRequestService() { return mock(EmployeeMeetingRequestService.class); }
    }
    @Autowired WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") Filter chain;
    @Autowired JwtService jwt;
    @Autowired UserRepository users;
    @Autowired EmployeeRepository employees;
    @Autowired MeetingService service;
    MockMvc mvc;

    @BeforeEach void setup() {
        reset(jwt, users, employees, service);
        mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(chain).build();
    }
    void employeeToken(String token, long id, String role) {
        Claims claims = mock(Claims.class);
        when(claims.get("type")).thenReturn("employee");
        when(claims.getSubject()).thenReturn(Long.toString(id));
        when(claims.get("version", Number.class)).thenReturn(1L);
        when(jwt.extractClaims(token)).thenReturn(claims);
        Employee account = mock(Employee.class);
        when(account.getId()).thenReturn(id);
        when(account.getRole()).thenReturn(role);
        when(account.getRegStatus()).thenReturn("APPROVED");
        when(account.isActive()).thenReturn(true);
        when(account.getTokenVersion()).thenReturn(1L);
        when(employees.findById(id)).thenReturn(Optional.of(account));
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
    @Test void allFiveRolesCanReadMeetingList() throws Exception {
        employeeToken("lead", 1L, "Team Leader");
        employeeToken("staff", 2L, "Employee");
        employeeToken("hod", 3L, "Department Head");
        adminToken("admin", "a@test.invalid", "ADMIN");
        adminToken("super", "s@test.invalid", "SUPERADMIN");
        when(service.getMeetings(anyString(), isNull(), isNull())).thenReturn(List.of());
        for (String token : List.of("lead", "staff", "hod", "admin", "super")) {
            mvc.perform(get("/api/meetings").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
        }
        verify(service).getMeetings("emp:1", null, null);
        verify(service).getMeetings("emp:2", null, null);
        verify(service).getMeetings("emp:3", null, null);
        verify(service).getMeetings("a@test.invalid", null, null);
        verify(service).getMeetings("s@test.invalid", null, null);
    }
    @Test void teamLeaderCanRsvpButCannotScheduleOrManage() throws Exception {
        employeeToken("lead", 1L, "Team Leader");
        when(service.respond("emp:1", 7L, "ACCEPTED", null)).thenReturn(Map.of("myRsvp", "ACCEPTED"));
        mvc.perform(post("/api/meetings/7/rsvp").header("Authorization", "Bearer lead")
                .contentType("application/json").content("{\"response\":\"ACCEPTED\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.myRsvp").value("ACCEPTED"));
        mvc.perform(post("/api/meetings").header("Authorization", "Bearer lead")
                .contentType("application/json").content("{}"))
            .andExpect(status().isForbidden());
        mvc.perform(put("/api/meetings/7").header("Authorization", "Bearer lead")
                .contentType("application/json").content("{}"))
            .andExpect(status().isForbidden());
        mvc.perform(patch("/api/meetings/7/cancel").header("Authorization", "Bearer lead"))
            .andExpect(status().isForbidden());
        mvc.perform(get("/api/meetings/participants").header("Authorization", "Bearer lead"))
            .andExpect(status().isForbidden());
        verify(service, never()).createMeeting(any(), anyString());
        verify(service, never()).updateMeeting(anyLong(), any(), anyString());
        verify(service, never()).transition(anyString(), anyLong(), anyString(), any());
    }
    @Test void databaseFailureIsNotMisreportedAsForbidden() throws Exception {
        adminToken("super", "s@test.invalid", "SUPERADMIN");
        when(service.getMeetings(anyString(), isNull(), isNull()))
            .thenThrow(new org.springframework.dao.InvalidDataAccessResourceUsageException("Unknown column minutes_draft"));
        mvc.perform(get("/api/meetings").header("Authorization", "Bearer super"))
            .andExpect(status().isInternalServerError())
            .andExpect(jsonPath("$.error").value("Meeting data could not be loaded or saved. Please contact your administrator."));
    }
    @Test void unauthenticatedMeetingReadReturns401() throws Exception {
        mvc.perform(get("/api/meetings")).andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.error").exists());
        verifyNoInteractions(service);
    }
}
