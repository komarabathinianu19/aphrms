package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.dto.EmployeeRequest;
import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.repository.EmployeeRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.Set;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;

    private final PasswordEncoder passwordEncoder;

    private final EmailService emailService;

    private final SecureRandom random = new SecureRandom();

    private static final Set<String> ALLOWED_ROLES =
        Set.of(
            "Employee",
            "Team Leader",
            "Department Head"
        );

    // Employee ID = AP-<department code>-<3 digit number>, e.g. AP-IT-001
    private static final Map<Long, String> DEPARTMENT_CODES = Map.of(
        1L, "SD",   // Sales
        2L, "LD",   // Legal
        3L, "AD",   // Accounts
        4L, "DD",   // Digital
        5L, "IT"    // IT
    );

    private static final int HEAD_NUMBER = 1;
    private static final int TEAM_LEADER_NUMBER = 2;

    public EmployeeService(
        EmployeeRepository employeeRepository,
        PasswordEncoder passwordEncoder,
        EmailService emailService
    ) {

        this.employeeRepository = employeeRepository;

        this.passwordEncoder = passwordEncoder;

        this.emailService = emailService;
    }

    // ==============================================
    // GENERATE NEXT EMPLOYEE ID
    // Department Head 001, Team Leader 002, Employees
    // from 003, then each new ID follows the previous one.
    // ==============================================

    private String generateEmployeeId(Long deptId, String role) {

        String code = DEPARTMENT_CODES.get(deptId);

        if (code == null) {

            throw new IllegalArgumentException(
                "Employee IDs are available for Sales, Legal, "
                + "Accounts, Digital and IT departments only"
            );
        }

        String prefix = "AP-" + code + "-";

        Pattern pattern = Pattern.compile(
            "^" + Pattern.quote(prefix) + "(\\d+)$",
            Pattern.CASE_INSENSITIVE
        );

        Set<Integer> used = new java.util.HashSet<>();

        int highest = 0;

        for (String id : employeeRepository.findEmployeeIdsByPrefix(prefix)) {

            Matcher matcher = pattern.matcher(id.trim());

            if (matcher.matches()) {

                int number = Integer.parseInt(matcher.group(1));

                used.add(number);

                highest = Math.max(highest, number);
            }
        }

        int next;

        if ("Department Head".equals(role) && !used.contains(HEAD_NUMBER)) {

            next = HEAD_NUMBER;

        } else if ("Team Leader".equals(role) && !used.contains(TEAM_LEADER_NUMBER)) {

            next = TEAM_LEADER_NUMBER;

        } else if ("Employee".equals(role)) {

            // 001 and 002 are kept for the head and the team leader
            next = Math.max(highest, TEAM_LEADER_NUMBER) + 1;

        } else {

            next = highest + 1;
        }

        return prefix + String.format("%03d", next);
    }

    private EmployeeRequest withEmployeeId(
        EmployeeRequest request,
        String employeeId
    ) {

        return new EmployeeRequest(
            employeeId,
            request.name(),
            request.email(),
            request.mobile(),
            request.monthlySalary(),
            request.designation(),
            request.role(),
            request.deptId(),
            request.active(),
            request.regStatus(),
            request.joiningDate(),
            request.version(),
            request.gender()
        );
    }

    // ==============================================
    // GET ALL EMPLOYEES
    // ==============================================

    @Transactional(readOnly = true)
    public List<Employee> getAllEmployees() {

        return employeeRepository
            .findAllByOrderByIdDesc();
    }

    // ==============================================
    // GET SINGLE EMPLOYEE
    // ==============================================

    @Transactional(readOnly = true)
    public Employee getEmployee(Long id) {

        return employeeRepository.findById(id)
            .orElseThrow(() ->
                new IllegalArgumentException(
                    "Employee not found"
                )
            );
    }

    // ==============================================
    // VALIDATE EMPLOYEE DETAILS
    // ==============================================

    private void validate(EmployeeRequest request) {

        if (request == null) {

            throw new IllegalArgumentException(
                "Employee details are required"
            );
        }

        if (
            request.name() == null ||
            request.name().trim().length() < 2 ||
            request.name().trim().length() > 150
        ) {

            throw new IllegalArgumentException(
                "Enter a valid employee name"
            );
        }

        if (
            request.email() == null ||
            request.email().trim().length() > 254 ||
            !request.email().trim().matches(
                "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"
            )
        ) {

            throw new IllegalArgumentException(
                "Enter a valid email address"
            );
        }

        if (
            request.employeeId() == null ||
            !request.employeeId().trim().matches(
                "[A-Za-z0-9_-]{2,50}"
            )
        ) {

            throw new IllegalArgumentException(
                "Enter a valid employee ID "
                + "(letters, numbers, - or _)"
            );
        }

        if (
            request.mobile() == null ||
            !request.mobile().matches(
                "[6-9][0-9]{9}"
            )
        ) {

            throw new IllegalArgumentException(
                "Enter a valid 10-digit mobile number"
            );
        }

        if (
            request.role() == null ||
            !ALLOWED_ROLES.contains(request.role())
        ) {

            throw new IllegalArgumentException(
                "Invalid employee role"
            );
        }

        if (
            request.deptId() == null ||
            request.deptId() <= 0
        ) {

            throw new IllegalArgumentException(
                "Select a valid department"
            );
        }

        if (
            request.designation() == null ||
            request.designation().isBlank() ||
            request.designation().length() > 255
        ) {

            throw new IllegalArgumentException(
                "Designation is required and must be valid"
            );
        }

        // salary is fixed when the employee is added; payroll is worked out from it
        if (
            request.monthlySalary() == null ||
            request.monthlySalary().signum() <= 0 ||
            request.monthlySalary().compareTo(
                new BigDecimal("9999999999.99")
            ) > 0
        ) {

            throw new IllegalArgumentException(
                "Enter the monthly salary (it must be above zero)"
            );
        }

        if (
            request.regStatus() != null &&
            !Set.of(
                "APPROVED",
                "PENDING",
                "REJECTED"
            ).contains(request.regStatus())
        ) {

            throw new IllegalArgumentException(
                "Invalid registration status"
            );
        }

        // needed for leave balance; Activate/Deactivate of old records may not send it
        if (
            request.gender() != null &&
            !request.gender().isBlank() &&
            !Set.of("Male", "Female").contains(request.gender())
        ) {
            throw new IllegalArgumentException("Select Male or Female");
        }
    }

    // ==============================================
    // GENERATE SECURE EMPLOYEE PASSWORD
    // ==============================================

    private String generatePassword() {

        String chars =
            "ABCDEFGHJKLMNPQRSTUVWXYZ"
            + "abcdefghijkmnopqrstuvwxyz"
            + "23456789@#$!";

        StringBuilder password =
            new StringBuilder();

        for (int i = 0; i < 16; i++) {

            password.append(
                chars.charAt(
                    random.nextInt(chars.length())
                )
            );
        }

        return password.toString();
    }

    // ==============================================
    // COPY EMPLOYEE FORM DETAILS
    // ==============================================

    private void applyDetails(
        Employee employee,
        EmployeeRequest request
    ) {

        employee.setEmployeeId(
            request.employeeId()
                .trim()
                .toUpperCase(Locale.ROOT)
        );

        employee.setName(
            request.name().trim()
        );

        employee.setEmail(
            request.email()
                .trim()
                .toLowerCase(Locale.ROOT)
        );

        employee.setMobile(
            request.mobile()
        );

        employee.setMonthlySalary(
            request.monthlySalary()
        );

        employee.setDesignation(
            request.designation().trim()
        );

        employee.setRole(
            request.role()
        );

        employee.setDeptId(
            request.deptId()
        );

        if (request.gender() != null && !request.gender().isBlank()) {
            employee.setGender(request.gender());
        }
    }

    // ==============================================
    // CREATE EMPLOYEE
    // ADMIN AND SUPER ADMIN
    // ==============================================

    @Transactional
    public Employee createEmployee(
        EmployeeRequest submitted,
        String createdBy
    ) {

        if (submitted == null) {

            throw new IllegalArgumentException(
                "Employee details are required"
            );
        }

        // an ID typed by the admin is kept; a blank one is generated
        boolean auto =
            submitted.employeeId() == null
            || submitted.employeeId().isBlank();

        validate(
            auto
                ? withEmployeeId(submitted, "AP-TMP-000")
                : submitted
        );

        EmployeeRequest request = auto
            ? withEmployeeId(
                submitted,
                generateEmployeeId(
                    submitted.deptId(),
                    submitted.role()
                )
            )
            : submitted;

        if (request.gender() == null || request.gender().isBlank()) {
            throw new IllegalArgumentException("Select the employee's gender");
        }

        String email = request.email()
            .trim()
            .toLowerCase(Locale.ROOT);

        String employeeId = request.employeeId()
            .trim()
            .toUpperCase(Locale.ROOT);

        // ==========================================
        // CHECK DUPLICATE EMPLOYEE EMAIL ONLY
        // ==========================================

        if (
            employeeRepository
                .existsByEmailIgnoreCase(email)
        ) {

            throw new IllegalArgumentException(
                "Employee email is already registered"
            );
        }

        // Admin / Super Admin email can also
        // be used for a separate employee account.
        //
        // No administrator email restriction.

        // ==========================================
        // CHECK DUPLICATE EMPLOYEE ID
        // ==========================================

        if (
            employeeRepository
                .existsByEmployeeIdIgnoreCase(
                    employeeId
                )
        ) {

            throw new IllegalArgumentException(
                "Employee ID already exists"
            );
        }

        // GENERATE UNIQUE LOGIN PASSWORD

        String password = generatePassword();

        Employee employee = new Employee();

        applyDetails(employee, request);

        // SAVE BCRYPT PASSWORD HASH

        employee.setPassword(
            passwordEncoder.encode(password)
        );

        employee.setActive(true);

        employee.setRegStatus("APPROVED");

        employee.setCreatedBy(createdBy);

        employee.setUpdatedBy(createdBy);

        if (request.joiningDate() != null) {

            employee.setJoiningDate(
                request.joiningDate()
            );
        }

        // SAVE EMPLOYEE TO MYSQL

        Employee saved =
            employeeRepository.saveAndFlush(
                employee
            );

        // SEND PROFESSIONAL HTML EMAIL

        emailService.sendEmployeeRegistrationEmail(

            saved.getEmail(),

            saved.getName(),

            saved.getEmployeeId(),

            password,

            saved.getRole(),

            saved.getDesignation()
        );

        return saved;
    }

    // ==============================================
    // EDIT EXISTING EMPLOYEE
    // ==============================================

    @Transactional
    public Employee updateEmployee(
        Long id,
        EmployeeRequest request,
        String updatedBy
    ) {

        validate(request);

        Employee employee = getEmployee(id);

        // PREVENT CONCURRENT UPDATE CONFLICTS

        if (
            request.version() == null ||
            !request.version().equals(
                employee.getVersion()
            )
        ) {

            throw new IllegalArgumentException(
                "Employee details changed. "
                + "Refresh and try again."
            );
        }

        String email = request.email()
            .trim()
            .toLowerCase(Locale.ROOT);

        String employeeId = request.employeeId()
            .trim()
            .toUpperCase(Locale.ROOT);

        // CHECK EMAIL AGAINST OTHER EMPLOYEES

        if (
            employeeRepository
                .existsByEmailIgnoreCaseAndIdNot(
                    email,
                    id
                )
        ) {

            throw new IllegalArgumentException(
                "This email belongs to another employee"
            );
        }

        // Admin / Super Admin email is allowed.
        // No administrator email restriction.

        // CHECK EMPLOYEE ID AGAINST OTHER EMPLOYEES

        if (
            employeeRepository
                .existsByEmployeeIdIgnoreCaseAndIdNot(
                    employeeId,
                    id
                )
        ) {

            throw new IllegalArgumentException(
                "This employee ID is already in use"
            );
        }

        // CHECK IF LOGIN CREDENTIALS CHANGED

        boolean credentialsChanged =

            !employee.getEmail()
                .equalsIgnoreCase(email)

            ||

            !employee.getEmployeeId()
                .equalsIgnoreCase(employeeId);

        // UPDATE EMPLOYEE DETAILS

        applyDetails(employee, request);

        if (request.active() != null) {

            employee.setActive(
                request.active()
            );
        }

        if (request.regStatus() != null) {

            employee.setRegStatus(
                request.regStatus()
            );
        }

        if (request.joiningDate() != null) {

            employee.setJoiningDate(
                request.joiningDate()
            );
        }

        employee.setUpdatedBy(updatedBy);

        // ==========================================
        // SEND NEW PASSWORD IF EMAIL OR ID CHANGES
        // ==========================================

        if (credentialsChanged) {
            employee.setPasswordSetupRequired(true);
            employee.setTokenVersion(employee.getTokenVersion() + 1);

            String newPassword =
                generatePassword();

            employee.setPassword(
                passwordEncoder.encode(
                    newPassword
                )
            );

            Employee saved =
                employeeRepository.saveAndFlush(
                    employee
                );

            emailService.sendEmployeeRegistrationEmail(

                saved.getEmail(),

                saved.getName(),

                saved.getEmployeeId(),

                newPassword,

                saved.getRole(),

                saved.getDesignation()
            );

            return saved;
        }

        // NORMAL PROFILE UPDATE
        // KEEP EXISTING PASSWORD

        return employeeRepository.saveAndFlush(
            employee
        );
    }

    // ==============================================
    // ACTIVATE / DEACTIVATE EMPLOYEE
    // ==============================================

    @Transactional
    public Employee changeStatus(
        Long id,
        boolean active,
        String updatedBy
    ) {

        Employee employee = getEmployee(id);

        employee.setActive(active);

        employee.setUpdatedBy(updatedBy);

        return employeeRepository.saveAndFlush(
            employee
        );
    }

    // ==============================================
    // SHARED ADMIN AND SUPER ADMIN DASHBOARD COUNTS
    // ==============================================

    @Transactional(readOnly = true)
    public Map<String, Object> getEmployeeSummary() {

        List<Employee> employees =
            employeeRepository.findAll();

        long approved = employees.stream()
            .filter(e ->
                "APPROVED".equals(
                    e.getRegStatus()
                )
            )
            .count();

        long active = employees.stream()
            .filter(e ->
                "APPROVED".equals(
                    e.getRegStatus()
                )
                && e.isActive()
            )
            .count();

        long inactive = employees.stream()
            .filter(e ->
                "APPROVED".equals(
                    e.getRegStatus()
                )
                && !e.isActive()
            )
            .count();

        long teamLeaders = employees.stream()
            .filter(e ->
                "Team Leader".equals(
                    e.getRole()
                )
                && "APPROVED".equals(
                    e.getRegStatus()
                )
            )
            .count();

        long departmentHeads = employees.stream()
            .filter(e ->
                "Department Head".equals(
                    e.getRole()
                )
                && "APPROVED".equals(
                    e.getRegStatus()
                )
            )
            .count();

        long pending = employees.stream()
            .filter(e ->
                "PENDING".equals(
                    e.getRegStatus()
                )
            )
            .count();

        return Map.of(

            "total", approved,

            "totalRecords", employees.size(),

            "active", active,

            "inactive", inactive,

            "teamLeaders", teamLeaders,

            "departmentHeads", departmentHeads,

            "pending", pending
        );
    }
}