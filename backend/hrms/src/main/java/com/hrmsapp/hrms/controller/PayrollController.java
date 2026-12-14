package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.service.PayrollService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
public class PayrollController {

    public record Pay(String month, List<Long> ids) {}

    public record Salary(BigDecimal monthlySalary) {}

    private final PayrollService service;

    public PayrollController(PayrollService service) {
        this.service = service;
    }

    // ---- every role: my own payslips (identity always comes from the login token) ----
    @GetMapping("/api/employee/payroll")
    public Object mine(Authentication auth) {
        return service.mine(service.actorId(auth.getName()));
    }

    // ---- Admin and Super Admin (SecurityConfig: anything not listed is Admin / Super Admin only) ----
    @GetMapping("/api/payroll")
    public Object sheet(@RequestParam(required = false) String month, Authentication auth) {
        return service.sheet(month, service.actorId(auth.getName()), isSuper(auth));
    }

    @PostMapping("/api/payroll/pay")
    public Object pay(@RequestBody Pay body, Authentication auth) {
        return service.pay(body.month(), body.ids(), service.actorId(auth.getName()), isSuper(auth), auth.getName());
    }

    @PutMapping("/api/payroll/salary/{actorId}")
    public Object salary(@PathVariable Long actorId, @RequestBody Salary body, Authentication auth) {
        return service.updateSalary(actorId, body.monthlySalary(), isSuper(auth));
    }

    private static boolean isSuper(Authentication auth) {
        return auth.getAuthorities().stream().anyMatch(a -> "ROLE_SUPERADMIN".equalsIgnoreCase(a.getAuthority()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> invalid(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(Map.of("success", false, "error", e.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<?> duplicate(DataIntegrityViolationException e) {
        return ResponseEntity.status(409).body(Map.of("success", false, "error", "Already saved. Refresh the page."));
    }
}
