package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.service.LeaveService;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** The person is always taken from the login token, never from the request. */
@RestController
@RequestMapping("/api/leaves")
public class LeaveController {

    public record Apply(List<LocalDate> dates, String reason, boolean emergency) {}

    private final LeaveService service;

    public LeaveController(LeaveService service) {
        this.service = service;
    }

    @GetMapping("/me")
    public Object mine(Authentication auth) {
        return service.mine(auth.getName());
    }

    @GetMapping("/preview")
    public Object preview(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) List<LocalDate> dates,
                          Authentication auth) {
        return service.preview(auth.getName(), dates);
    }

    // synchronized so a double click cannot save the same dates twice
    @PostMapping
    public synchronized Object apply(@RequestBody Apply body, Authentication auth) {
        return service.apply(auth.getName(), body.dates(), body.reason(), body.emergency());
    }

    @GetMapping
    public Object list(Authentication auth) {
        return service.list(auth.getName());
    }

    @PatchMapping("/{id}/status")
    public Object decide(@PathVariable Long id, @RequestBody Map<String, String> body, Authentication auth) {
        return service.decide(auth.getName(), id, body.get("status"));
    }

    @PutMapping("/gender/{userId}")
    public Object gender(@PathVariable Long userId, @RequestBody Map<String, String> body, Authentication auth) {
        service.setAdminGender(auth.getName(), userId, body.get("gender"));
        return Map.of("success", true);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> invalid(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(Map.of("success", false, "error", e.getMessage()));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<?> unreadable(Exception e) {
        return ResponseEntity.badRequest().body(Map.of("success", false, "error", "Check the leave dates."));
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<?> changed(OptimisticLockingFailureException e) {
        return ResponseEntity.status(409).body(Map.of("success", false, "error", "This request just changed. Refresh the page."));
    }
}
