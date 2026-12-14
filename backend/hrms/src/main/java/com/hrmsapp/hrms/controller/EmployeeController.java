
package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.dto.EmployeeRequest;
import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.service.EmployeeService;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.MailException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeService employeeService;

    public EmployeeController(
        EmployeeService employeeService
    ) {

        this.employeeService = employeeService;
    }

    // ==========================================
    // VERIFY ADMIN / SUPER ADMIN ACCESS
    // ==========================================

    private boolean hasAccess(
        Authentication authentication
    ) {

        if (
            authentication == null ||
            !authentication.isAuthenticated()
        ) {
            return false;
        }

        return authentication.getAuthorities()
            .stream()
            .anyMatch(authority -> {

                String role =
                    authority.getAuthority();

                return
                    "ROLE_ADMIN".equalsIgnoreCase(role)
                    ||
                    "ROLE_SUPERADMIN".equalsIgnoreCase(role)
                    ||
                    "admin".equalsIgnoreCase(role)
                    ||
                    "superadmin".equalsIgnoreCase(role);
            });
    }

    private ResponseEntity<?> forbidden() {

        return ResponseEntity.status(403).body(
            Map.of(
                "success", false,
                "error", "Access denied"
            )
        );
    }

    // ==========================================
    // GET ALL EMPLOYEES
    // ==========================================

    @GetMapping
    public ResponseEntity<?> getAllEmployees(
        Authentication authentication
    ) {

        if (!hasAccess(authentication)) {
            return forbidden();
        }

        List<Employee> employees =
            employeeService.getAllEmployees();

        return ResponseEntity.ok(employees);
    }

    // ==========================================
    // GET EMPLOYEE SUMMARY
    // ==========================================

    @GetMapping("/summary")
    public ResponseEntity<?> getSummary(
        Authentication authentication
    ) {

        if (!hasAccess(authentication)) {
            return forbidden();
        }

        return ResponseEntity.ok(
            employeeService.getEmployeeSummary()
        );
    }

    // ==========================================
    // GET SINGLE EMPLOYEE
    // ==========================================

    @GetMapping("/{id}")
    public ResponseEntity<?> getEmployee(

        @PathVariable Long id,

        Authentication authentication

    ) {

        if (!hasAccess(authentication)) {
            return forbidden();
        }

        return ResponseEntity.ok(
            employeeService.getEmployee(id)
        );
    }

    // ==========================================
    // CREATE EMPLOYEE
    // ==========================================

    @PostMapping
    public ResponseEntity<?> createEmployee(

        @RequestBody EmployeeRequest request,

        Authentication authentication

    ) {

        if (!hasAccess(authentication)) {
            return forbidden();
        }

        Employee employee =
            employeeService.createEmployee(

                request,

                authentication.getName()
            );

        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(employee);
    }

    // ==========================================
    // EDIT EMPLOYEE
    // ==========================================

    @PutMapping("/{id}")
    public ResponseEntity<?> updateEmployee(

        @PathVariable Long id,

        @RequestBody EmployeeRequest request,

        Authentication authentication

    ) {

        if (!hasAccess(authentication)) {
            return forbidden();
        }

        return ResponseEntity.ok(

            employeeService.updateEmployee(

                id,

                request,

                authentication.getName()
            )
        );
    }

    // ==========================================
    // ACTIVATE / DEACTIVATE
    // ==========================================

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> changeStatus(

        @PathVariable Long id,

        @RequestBody Map<String, Boolean> request,

        Authentication authentication

    ) {

        if (!hasAccess(authentication)) {
            return forbidden();
        }

        Boolean active = request.get("active");

        if (active == null) {

            throw new IllegalArgumentException(
                "Active status is required"
            );
        }

        return ResponseEntity.ok(

            employeeService.changeStatus(

                id,

                active,

                authentication.getName()
            )
        );
    }

    // ==========================================
    // VALIDATION ERRORS
    // ==========================================

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> handleValidation(
        IllegalArgumentException exception
    ) {

        return ResponseEntity.badRequest().body(

            Map.of(

                "success", false,

                "error",
                exception.getMessage() != null
                    ? exception.getMessage()
                    : "Invalid employee details"
            )
        );
    }

    // ==========================================
    // DUPLICATE EMPLOYEE ERRORS
    // ==========================================

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<?> handleDuplicate(
        DataIntegrityViolationException exception
    ) {

        return ResponseEntity.status(409).body(

            Map.of(

                "success", false,

                "error",
                "Employee ID or email already exists"
            )
        );
    }

    // ==========================================
    // CONCURRENT UPDATE ERROR
    // ==========================================

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<?> handleConcurrentUpdate(
        OptimisticLockingFailureException exception
    ) {

        return ResponseEntity.status(409).body(

            Map.of(

                "success", false,

                "error",
                "Employee was updated by another administrator. "
                + "Refresh and try again."
            )
        );
    }

    // ==========================================
    // EMAIL ERRORS
    // ==========================================

    @ExceptionHandler(MailException.class)
    public ResponseEntity<?> handleMailError(
        MailException exception
    ) {

        return ResponseEntity.status(503).body(

            Map.of(

                "success", false,

                "error",
                "Unable to send employee credentials email. "
                + "Please verify SMTP configuration."
            )
        );
    }
}
