package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.repository.EmployeeRepository;
import com.hrmsapp.hrms.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class EmployeeAuthService {

    private final EmployeeRepository employees;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public EmployeeAuthService(EmployeeRepository employees, PasswordEncoder encoder, JwtService jwt) {
        this.employees = employees;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    /** login = email address or employee ID */
    @Transactional(readOnly = true)
    public Map<String, Object> login(String login, String password) {
        String value = login == null ? "" : login.trim();
        Employee employee = (value.contains("@")
                ? employees.findByEmailIgnoreCase(value)
                : employees.findByEmployeeIdIgnoreCase(value))
                .orElse(null);

        if (employee == null || password == null
                || !encoder.matches(password, employee.getPassword())) {
            throw new IllegalArgumentException("Invalid email / employee ID or password");
        }
        if (!employee.isActive() || !"APPROVED".equals(employee.getRegStatus())) {
            throw new IllegalArgumentException("Your account is inactive. Please contact HR.");
        }
        return session(employee);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> profile(Long id) {
        return details(find(id));
    }

    @Transactional
    public Map<String, Object> changePassword(Long id, String current, String next) {
        Employee employee = find(id);

        if (current == null || !encoder.matches(current, employee.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        if (next == null || next.length() < 12) {
            throw new IllegalArgumentException("New password must contain at least 12 characters");
        }
        if (next.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("New password is too long");
        }
        if (encoder.matches(next, employee.getPassword())) {
            throw new IllegalArgumentException("New password must be different from the current one");
        }
        employee.setPassword(encoder.encode(next));
        employee.setTokenVersion(employee.getTokenVersion() + 1);
        return session(employees.saveAndFlush(employee));
    }

    private Employee find(Long id) {
        return employees.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Employee not found"));
    }

    private Map<String, Object> session(Employee employee) {
        return Map.of(
                "success", true,
                "token", jwt.generateEmployeeToken(employee),
                "user", details(employee));
    }

    private Map<String, Object> details(Employee e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("employeeId", e.getEmployeeId());
        m.put("name", e.getName());
        m.put("email", e.getEmail());
        m.put("mobile", e.getMobile());
        m.put("designation", e.getDesignation());
        m.put("jobRole", e.getRole());
        m.put("deptId", e.getDeptId());
        m.put("joiningDate", e.getJoiningDate() == null ? null : e.getJoiningDate().toString());
        m.put("role", "employee");
        m.put("gender", e.getGender());
        return m;
    }
}