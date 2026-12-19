package com.hrmsapp.hrms;

import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import com.hrmsapp.hrms.security.*;
import com.hrmsapp.hrms.service.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PasswordSessionTest {
    private final UserRepository users = mock(UserRepository.class);
    private final EmployeeRepository employees = mock(EmployeeRepository.class);
    private final BrowserSessionRepository sessions = mock(BrowserSessionRepository.class);
    private final JwtService jwt = new JwtService(sessions);
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private final String next = "12345678";
    private final String temp = "Temporary-pass-456";

    PasswordSessionTest() {
        ReflectionTestUtils.setField(jwt, "jwtSecret", "x".repeat(64));
        Set<String> ids = new HashSet<>();
        when(sessions.saveAndFlush(any(BrowserSession.class))).thenAnswer(call -> {
            BrowserSession session = call.getArgument(0);
            String id = UUID.randomUUID().toString();
            ReflectionTestUtils.setField(session, "id", id);
            ids.add(id);
            return session;
        });
        when(sessions.existsById(anyString())).thenAnswer(call -> ids.contains(call.getArgument(0)));
        doAnswer(call -> ids.remove(call.getArgument(0))).when(sessions).deleteById(anyString());
    }

    @ParameterizedTest @ValueSource(strings = {"abcdefgh", "12345678", "!!!!!!!!", "a b c d ", "界界界界界界界界界界界界界界界界界界界界界界界界界界"})
    void passwordFormats(String value) {
        var codec = new AccountPasswordEncoder();
        String hash = codec.encode(value);
        assertTrue(codec.matches(value, hash));
        assertFalse(codec.matches(value + "x", hash));
    }

    private int access(String token) throws Exception {
        var request = new MockHttpServletRequest("GET", "/api/meetings");
        request.addHeader("Authorization", "Bearer " + token);
        var response = new MockHttpServletResponse();
        try {
            new JwtFilter(jwt, users, employees).doFilter(request, response, new MockFilterChain());
            return response.getStatus();
        } finally { SecurityContextHolder.clearContext(); }
    }

    private void verifySession(String setup, Map<String,Object> result) throws Exception {
        String token = (String) result.get("token");
        assertEquals(401, access(setup));
        assertNull(jwt.extractClaims(token).getExpiration());
        assertEquals(200, access(token));
        jwt.logout(token);
        assertEquals(401, access(token));
    }

    @ParameterizedTest @ValueSource(strings = {"admin", "superadmin"})
    void administrator(String role) throws Exception {
        var u = new User();
        String email = "a@example.org";
        ReflectionTestUtils.setField(u, "id", 1L);
        u.setName("Tester"); u.setMobile("9999999999"); u.setEmail(email);
        u.setRole(role); u.setPassword(encoder.encode(temp));
        when(users.findByEmailIgnoreCase(email)).thenReturn(Optional.of(u));
        when(users.findForUpdate(email)).thenReturn(Optional.of(u));
        var auth = new AuthService(users, mock(EmailService.class), encoder, jwt);
        String token = (String) auth.login(email, temp, role).get("token");
        assertEquals(403, access(token));
        assertThrows(IllegalArgumentException.class, () -> auth.changePassword(email,null,next,temp,0));
        assertThrows(IllegalArgumentException.class, () -> auth.changePassword(email,null,temp,temp,0));
        assertThrows(IllegalArgumentException.class, () -> auth.changePassword(email,null,"abcdefg","abcdefg",0));
        var result = auth.changePassword(email,null,next,next,0);
        assertThrows(IllegalArgumentException.class, () -> auth.changePassword(email,temp,temp,temp,1));
        assertThrows(IllegalArgumentException.class, () -> auth.login(email,temp,role));
        assertTrue(auth.login(email,next,role).containsKey("token"));
        verifySession(token, result);
        auth.changePassword(email,next,temp,temp,1);
        assertTrue(encoder.matches(temp,u.getPassword()));
    }

    @ParameterizedTest @ValueSource(strings = {"Employee", "Team Leader", "Department Head"})
    void employee(String role) throws Exception {
        var e = new Employee();
        ReflectionTestUtils.setField(e, "id", 2L);
        e.setRole(role); e.setPassword(encoder.encode(temp)); e.setRegStatus("APPROVED"); e.setActive(true);
        when(employees.findById(2L)).thenReturn(Optional.of(e));
        when(employees.findByEmployeeIdIgnoreCase("E2")).thenReturn(Optional.of(e));
        when(employees.findLockedById(2L)).thenReturn(Optional.of(e));
        when(employees.saveAndFlush(e)).thenReturn(e);
        var auth = new EmployeeAuthService(employees, encoder, jwt);
        String token = (String) auth.login("E2",temp).get("token");
        assertEquals(403, access(token));
        assertThrows(IllegalArgumentException.class, () -> auth.changePassword(2L,null,next,temp,0));
        assertThrows(IllegalArgumentException.class, () -> auth.changePassword(2L,null,"1234567","1234567",0));
        var result = auth.changePassword(2L,null,next,next,0);
        assertThrows(IllegalArgumentException.class, () -> auth.login("E2",temp));
        assertTrue(auth.login("E2",next).containsKey("token"));
        verifySession(token, result);
    }
}
