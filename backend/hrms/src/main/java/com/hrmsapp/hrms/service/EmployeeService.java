
// package com.hrmsapp.hrms.service;

// import com.hrmsapp.hrms.dto.EmployeeRequest;
// import com.hrmsapp.hrms.entity.Employee;
// import com.hrmsapp.hrms.repository.EmployeeRepository;
// import com.hrmsapp.hrms.repository.UserRepository;

// import org.springframework.security.crypto.password.PasswordEncoder;
// import org.springframework.stereotype.Service;
// import org.springframework.transaction.annotation.Transactional;

// import java.math.BigDecimal;
// import java.security.SecureRandom;
// import java.util.List;
// import java.util.Locale;
// import java.util.Map;
// import java.util.Set;

// @Service
// public class EmployeeService {

//     private final EmployeeRepository employeeRepository;

//     private final UserRepository userRepository;

//     private final PasswordEncoder passwordEncoder;

//     private final EmailService emailService;

//     private final SecureRandom random = new SecureRandom();

//     private static final Set<String> ALLOWED_ROLES =
//         Set.of(
//             "Employee",
//             "Team Leader",
//             "Department Head"
//         );

//     public EmployeeService(

//         EmployeeRepository employeeRepository,

//         UserRepository userRepository,

//         PasswordEncoder passwordEncoder,

//         EmailService emailService

//     ) {

//         this.employeeRepository = employeeRepository;

//         this.userRepository = userRepository;

//         this.passwordEncoder = passwordEncoder;

//         this.emailService = emailService;
//     }

//     // ==============================================
//     // GET ALL EMPLOYEES
//     // ==============================================

//     @Transactional(readOnly = true)
//     public List<Employee> getAllEmployees() {

//         return employeeRepository
//                 .findAllByOrderByIdDesc();
//     }

//     // ==============================================
//     // GET SINGLE EMPLOYEE
//     // ==============================================

//     @Transactional(readOnly = true)
//     public Employee getEmployee(Long id) {

//         return employeeRepository.findById(id)
//             .orElseThrow(() ->
//                 new IllegalArgumentException(
//                     "Employee not found"
//                 )
//             );
//     }

//     // ==============================================
//     // VALIDATE EMPLOYEE DETAILS
//     // ==============================================

//     private void validate(EmployeeRequest request) {

//         if (request == null) {
//             throw new IllegalArgumentException(
//                 "Employee details are required"
//             );
//         }

//         if (
//             request.name() == null ||
//             request.name().trim().length() < 2 ||
//             request.name().trim().length() > 150
//         ) {

//             throw new IllegalArgumentException(
//                 "Enter a valid employee name"
//             );
//         }

//         if (
//             request.email() == null ||
//             request.email().trim().length() > 254 ||
//             !request.email().trim().matches(
//                 "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"
//             )
//         ) {

//             throw new IllegalArgumentException(
//                 "Enter a valid email address"
//             );
//         }

//         if (
//             request.employeeId() == null ||
//             !request.employeeId().trim().matches(
//                 "[A-Za-z0-9_-]{2,50}"
//             )
//         ) {

//             throw new IllegalArgumentException(
//                 "Enter a valid employee ID"
//             );
//         }

//         if (
//             request.mobile() == null ||
//             !request.mobile().matches(
//                 "[6-9][0-9]{9}"
//             )
//         ) {

//             throw new IllegalArgumentException(
//                 "Enter a valid 10-digit mobile number"
//             );
//         }

//         if (
//             request.role() == null ||
//             !ALLOWED_ROLES.contains(request.role())
//         ) {

//             throw new IllegalArgumentException(
//                 "Invalid employee role"
//             );
//         }

//         if (
//             request.deptId() == null ||
//             request.deptId() <= 0
//         ) {

//             throw new IllegalArgumentException(
//                 "Select a valid department"
//             );
//         }

//         if (
//             request.designation() == null ||
//             request.designation().isBlank() ||
//             request.designation().length() > 255
//         ) {

//             throw new IllegalArgumentException(
//                 "Designation is required and must be valid"
//             );
//         }

//         if (
//             request.monthlySalary() == null ||
//             request.monthlySalary().signum() < 0 ||
//             request.monthlySalary().compareTo(
//                 new BigDecimal("9999999999.99")
//             ) > 0
//         ) {

//             throw new IllegalArgumentException(
//                 "Enter a valid monthly salary"
//             );
//         }

//         if (
//             request.regStatus() != null &&
//             !Set.of(
//                 "APPROVED", "PENDING", "REJECTED"
//             ).contains(request.regStatus())
//         ) {
//             throw new IllegalArgumentException(
//                 "Invalid registration status"
//             );
//         }
//     }

//     // ==============================================
//     // GENERATE SECURE PASSWORD
//     // ==============================================

//     private String generatePassword() {

//         String chars =
//             "ABCDEFGHJKLMNPQRSTUVWXYZ"
//             + "abcdefghijkmnopqrstuvwxyz"
//             + "23456789@#$!";

//         StringBuilder password = new StringBuilder();

//         for (int i = 0; i < 16; i++) {

//             password.append(
//                 chars.charAt(
//                     random.nextInt(chars.length())
//                 )
//             );
//         }

//         return password.toString();
//     }

//     // ==============================================
//     // COPY EMPLOYEE FORM DETAILS
//     // ==============================================

//     private void applyDetails(
//         Employee employee,
//         EmployeeRequest request
//     ) {

//         employee.setEmployeeId(
//             request.employeeId()
//                 .trim()
//                 .toUpperCase(Locale.ROOT)
//         );

//         employee.setName(
//             request.name().trim()
//         );

//         employee.setEmail(
//             request.email()
//                 .trim()
//                 .toLowerCase(Locale.ROOT)
//         );

//         employee.setMobile(
//             request.mobile()
//         );

//         employee.setMonthlySalary(
//             request.monthlySalary()
//         );

//         employee.setDesignation(
//             request.designation().trim()
//         );

//         employee.setRole(
//             request.role()
//         );

//         employee.setDeptId(
//             request.deptId()
//         );
//     }

//     // ==============================================
//     // CREATE EMPLOYEE
//     // ADMIN AND SUPER ADMIN
//     // ==============================================

//     @Transactional
//     public Employee createEmployee(

//         EmployeeRequest request,

//         String createdBy

//     ) {

//         validate(request);

//         String email = request.email()
//             .trim()
//             .toLowerCase(Locale.ROOT);

//         String employeeId = request.employeeId()
//             .trim()
//             .toUpperCase(Locale.ROOT);

//         if (
//             employeeRepository
//                 .existsByEmailIgnoreCase(email)
//         ) {

//             throw new IllegalArgumentException(
//                 "Employee email is already registered"
//             );
//         }

//       if (
//     userRepository.existsByEmailIgnoreCase(email)
// ) {
//     throw new IllegalArgumentException(
//         "Email is already used by an administrator"
//     );
// }
//         if (
//             employeeRepository
//                 .existsByEmployeeIdIgnoreCase(employeeId)
//         ) {

//             throw new IllegalArgumentException(
//                 "Employee ID already exists"
//             );
//         }

//         String password = generatePassword();

//         Employee employee = new Employee();

//         applyDetails(employee, request);

//         employee.setPassword(
//             passwordEncoder.encode(password)
//         );

//         employee.setActive(true);

//         employee.setRegStatus("APPROVED");

//         employee.setCreatedBy(createdBy);

//         employee.setUpdatedBy(createdBy);

//         if (request.joiningDate() != null) {
//             employee.setJoiningDate(
//                 request.joiningDate()
//             );
//         }

//         Employee saved =
//             employeeRepository.saveAndFlush(employee);

//         // Send professional HTML credentials email

//         emailService.sendEmployeeRegistrationEmail(

//             saved.getEmail(),

//             saved.getName(),

//             saved.getEmployeeId(),

//             password,

//             saved.getRole(),

//             saved.getDesignation()
//         );

//         return saved;
//     }

//     // ==============================================
//     // EDIT EXISTING EMPLOYEE
//     // ==============================================

//     @Transactional
//     public Employee updateEmployee(

//         Long id,

//         EmployeeRequest request,

//         String updatedBy

//     ) {

//         validate(request);

//         Employee employee = getEmployee(id);

//         if (
//             request.version() == null ||
//             !request.version().equals(employee.getVersion())
//         ) {

//             throw new IllegalArgumentException(
//                 "Employee details changed. Refresh and try again."
//             );
//         }

//         String email = request.email()
//             .trim()
//             .toLowerCase(Locale.ROOT);

//         String employeeId = request.employeeId()
//             .trim()
//             .toUpperCase(Locale.ROOT);

//         if (
//             employeeRepository
//                 .existsByEmailIgnoreCaseAndIdNot(
//                     email,
//                     id
//                 )
//         ) {

//             throw new IllegalArgumentException(
//                 "This email belongs to another employee"
//             );
//         }

//         if (
//             userRepository.existsByEmailIgnoreCase(email)
//         ) {

//             throw new IllegalArgumentException(
//                 "Email is already used by an administrator"
//             );
//         }

//         if (
//             employeeRepository
//                 .existsByEmployeeIdIgnoreCaseAndIdNot(
//                     employeeId,
//                     id
//                 )
//         ) {

//             throw new IllegalArgumentException(
//                 "This employee ID is already in use"
//             );
//         }

//         boolean credentialsChanged =
//             !employee.getEmail().equalsIgnoreCase(email)
//             || !employee.getEmployeeId()
//                 .equalsIgnoreCase(employeeId);

//         applyDetails(employee, request);

//         if (request.active() != null) {

//             employee.setActive(
//                 request.active()
//             );
//         }

//         if (request.regStatus() != null) {

//             employee.setRegStatus(
//                 request.regStatus()
//             );
//         }

//         if (request.joiningDate() != null) {

//             employee.setJoiningDate(
//                 request.joiningDate()
//             );
//         }

//         employee.setUpdatedBy(updatedBy);

//         // If email or employee ID changes,
//         // invalidate the old password and send a new one.

//         if (credentialsChanged) {

//             String newPassword = generatePassword();

//             employee.setPassword(
//                 passwordEncoder.encode(newPassword)
//             );

//             Employee saved =
//                 employeeRepository.saveAndFlush(employee);

//             emailService.sendEmployeeRegistrationEmail(

//                 saved.getEmail(),

//                 saved.getName(),

//                 saved.getEmployeeId(),

//                 newPassword,

//                 saved.getRole(),

//                 saved.getDesignation()
//             );

//             return saved;
//         }

//         return employeeRepository.saveAndFlush(employee);
//     }

//     // ==============================================
//     // ACTIVATE / DEACTIVATE EMPLOYEE
//     // ==============================================

//     @Transactional
//     public Employee changeStatus(

//         Long id,

//         boolean active,

//         String updatedBy

//     ) {

//         Employee employee = getEmployee(id);

//         employee.setActive(active);

//         employee.setUpdatedBy(updatedBy);

//         return employeeRepository.saveAndFlush(employee);
//     }

//     // ==============================================
//     // COMMON DASHBOARD COUNTS
//     // ==============================================

//     @Transactional(readOnly = true)
//     public Map<String, Object> getEmployeeSummary() {

//         List<Employee> employees =
//             employeeRepository.findAll();

//         long approved = employees.stream()
//             .filter(e ->
//                 "APPROVED".equals(e.getRegStatus())
//             )
//             .count();

//         long active = employees.stream()
//             .filter(Employee::isActive)
//             .count();

//         long teamLeaders = employees.stream()
//             .filter(e ->
//                 "Team Leader".equals(e.getRole())
//                 && "APPROVED".equals(e.getRegStatus())
//             )
//             .count();

//         long departmentHeads = employees.stream()
//             .filter(e ->
//                 "Department Head".equals(e.getRole())
//                 && "APPROVED".equals(e.getRegStatus())
//             )
//             .count();

//         long pending = employees.stream()
//             .filter(e ->
//                 "PENDING".equals(e.getRegStatus())
//             )
//             .count();

//         return Map.of(

//             "total", approved,

//             "totalRecords", employees.size(),

//             "active", active,

//             "inactive", employees.size() - active,

//             "teamLeaders", teamLeaders,

//             "departmentHeads", departmentHeads,

//             "pending", pending
//         );
//     }
// }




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
                "Enter a valid employee ID"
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

        if (
            request.monthlySalary() == null ||
            request.monthlySalary().signum() < 0 ||
            request.monthlySalary().compareTo(
                new BigDecimal("9999999999.99")
            ) > 0
        ) {

            throw new IllegalArgumentException(
                "Enter a valid monthly salary"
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
    }

    // ==============================================
    // CREATE EMPLOYEE
    // ADMIN AND SUPER ADMIN
    // ==============================================

    @Transactional
    public Employee createEmployee(
        EmployeeRequest request,
        String createdBy
    ) {

        validate(request);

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
