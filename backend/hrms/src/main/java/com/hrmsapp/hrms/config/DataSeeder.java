package com.hrmsapp.hrms.config;

import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.EmployeeRepository;
import com.hrmsapp.hrms.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Locale;

/**
 * Optional startup seeding of Super Admin, Admin and Employee accounts
 * (Employee / Team Leader / Department Head).
 *
 * Controlled from .env:
 *   SEED_ENABLED=true   -> create the accounts listed below (if missing)
 *   SEED_ENABLED=false  -> do nothing (default when unset)
 *
 * Accounts are read as SEED_<TYPE>_<n>_<FIELD>, n = 1,2,3...
 * Existing accounts (same email) are skipped - never overwritten.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private static final int MAX_PER_TYPE = 50;

    private final Environment env;
    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(Environment env,
                      UserRepository userRepository,
                      EmployeeRepository employeeRepository,
                      PasswordEncoder passwordEncoder) {
        this.env = env;
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (!Boolean.parseBoolean(env.getProperty("SEED_ENABLED", "false").trim())) {
            log.info("DataSeeder: SEED_ENABLED is false - no accounts added.");
            return;
        }
        log.info("DataSeeder: SEED_ENABLED is true - adding missing accounts.");

        int added = 0;
        for (int i = 1; i <= MAX_PER_TYPE; i++) {
            added += seedUser("SUPERADMIN", i, "superadmin") ? 1 : 0;
            added += seedUser("ADMIN", i, "admin") ? 1 : 0;
            added += seedEmployee(i) ? 1 : 0;
        }
        log.info("DataSeeder: finished, {} new account(s) added.", added);
    }

    private String get(String type, int n, String field) {
        String v = env.getProperty("SEED_" + type + "_" + n + "_" + field);
        return v == null || v.isBlank() ? null : v.trim();
    }

    // ---------------- Super Admin / Admin  (hrms_users) ----------------

    private boolean seedUser(String type, int n, String role) {
        String email = get(type, n, "EMAIL");
        if (email == null) return false;
        email = email.toLowerCase(Locale.ROOT);

        String name = get(type, n, "NAME");
        String mobile = get(type, n, "MOBILE");
        String password = get(type, n, "PASSWORD");
        if (name == null || mobile == null || password == null) {
            log.warn("DataSeeder: SEED_{}_{} skipped - NAME, MOBILE, PASSWORD are required.", type, n);
            return false;
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            log.info("DataSeeder: {} already exists, skipped.", email);
            return false;
        }

        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setMobile(mobile);
        u.setRole(role);
        u.setActive(true);
        u.setPassword(passwordEncoder.encode(password));
        userRepository.saveAndFlush(u);
        log.info("DataSeeder: added {} {}", role, email);
        return true;
    }

    // ---------------- Employee / Team Leader / Department Head ----------------

    private boolean seedEmployee(int n) {
        String email = get("EMPLOYEE", n, "EMAIL");
        if (email == null) return false;
        email = email.toLowerCase(Locale.ROOT);

        String name = get("EMPLOYEE", n, "NAME");
        String mobile = get("EMPLOYEE", n, "MOBILE");
        String password = get("EMPLOYEE", n, "PASSWORD");
        String code = get("EMPLOYEE", n, "CODE");
        String role = get("EMPLOYEE", n, "ROLE");
        String deptId = get("EMPLOYEE", n, "DEPT_ID");
        if (name == null || mobile == null || password == null || code == null || deptId == null) {
            log.warn("DataSeeder: SEED_EMPLOYEE_{} skipped - NAME, MOBILE, PASSWORD, CODE, DEPT_ID are required.", n);
            return false;
        }
        if (role == null) role = "Employee";
        if (!role.equals("Employee") && !role.equals("Team Leader") && !role.equals("Department Head")) {
            log.warn("DataSeeder: SEED_EMPLOYEE_{} skipped - ROLE must be Employee, Team Leader or Department Head.", n);
            return false;
        }
        code = code.toUpperCase(Locale.ROOT);
        if (employeeRepository.existsByEmailIgnoreCase(email)
                || employeeRepository.existsByEmployeeIdIgnoreCase(code)) {
            log.info("DataSeeder: employee {} / {} already exists, skipped.", email, code);
            return false;
        }

        String designation = get("EMPLOYEE", n, "DESIGNATION");
        String salary = get("EMPLOYEE", n, "SALARY");

        Employee e = new Employee();
        e.setEmployeeId(code);
        e.setName(name);
        e.setEmail(email);
        e.setMobile(mobile);
        e.setPassword(passwordEncoder.encode(password));
        e.setRole(role);
        e.setDeptId(Long.parseLong(deptId));
        e.setDesignation(designation != null ? designation : role);
        e.setMonthlySalary(salary != null ? new BigDecimal(salary) : BigDecimal.ZERO);
        e.setActive(true);
        e.setRegStatus("APPROVED");
        e.setJoiningDate(LocalDate.now());
        e.setCreatedBy("seeder");
        e.setUpdatedBy("seeder");
        employeeRepository.saveAndFlush(e);
        log.info("DataSeeder: added {} {} ({})", role, email, code);
        return true;
    }
}
