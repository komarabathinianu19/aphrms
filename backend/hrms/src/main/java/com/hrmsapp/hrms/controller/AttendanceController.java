package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.service.AttendanceService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
public class AttendanceController {

    public record Face(String photo, List<List<Double>> descriptors) {}

    public record Punch(String type, Double latitude, Double longitude, Double accuracy,
                        String photo, List<Double> descriptor) {}

    public record Office(Double latitude, Double longitude, Integer radiusMeters) {}

    public record Explanation(String reason) {}

    public record Decision(String status) {}

    public record OutdoorPunch(Double latitude, Double longitude, Double accuracy,
                               String photo, List<Double> descriptor, String purpose) {}

    private final AttendanceService service;
    private final com.hrmsapp.hrms.service.MissedCheckoutService missed;

    private final com.hrmsapp.hrms.service.EarlyCheckoutService early;

    private final com.hrmsapp.hrms.service.OutdoorCheckinService outdoor;

    public AttendanceController(AttendanceService service, com.hrmsapp.hrms.service.MissedCheckoutService missed,
                                com.hrmsapp.hrms.service.EarlyCheckoutService early,
                                com.hrmsapp.hrms.service.OutdoorCheckinService outdoor) {
        this.service = service;
        this.missed = missed;
        this.early = early;
        this.outdoor = outdoor;
    }

    // check in from outside the office: Department Head, then Admin, then Super Admin approve
    @PostMapping("/api/employee/attendance/outdoor-checkin")
    public Object outdoorRequest(@RequestBody OutdoorPunch p, Authentication auth) {
        return outdoor.request(id(auth), p.latitude(), p.longitude(), p.accuracy(),
                p.photo(), p.descriptor(), p.purpose());
    }

    @GetMapping("/api/employee/attendance/outdoor-checkin")
    public Object outdoorRequests(Authentication auth) {
        return outdoor.list(id(auth));
    }

    @GetMapping("/api/employee/attendance/outdoor-checkin/{requestId}/photo")
    public Object outdoorPhoto(@PathVariable Long requestId, Authentication auth) {
        return Map.of("photo", outdoor.photo(id(auth), requestId));
    }

    @PutMapping("/api/employee/attendance/outdoor-checkin/{requestId}")
    public Object decideOutdoor(@PathVariable Long requestId, @RequestBody Decision body, Authentication auth) {
        return outdoor.decide(id(auth), requestId, body.status());
    }

    @PostMapping("/api/employee/attendance/missed-checkout")
    public Object explain(@RequestBody Explanation body, Authentication auth) {
        return missed.explain(id(auth), body.reason());
    }

    @GetMapping("/api/employee/attendance/missed-checkout")
    public Object missedRequests(Authentication auth) {
        return missed.list(id(auth));
    }

    @PutMapping("/api/employee/attendance/missed-checkout/{requestId}")
    public Object decide(@PathVariable Long requestId, @RequestBody Decision body, Authentication auth) {
        return missed.decide(id(auth), requestId, body.status());
    }

    @PostMapping("/api/employee/attendance/early-checkout")
    public Object explainEarly(@RequestBody Explanation body, Authentication auth) {
        return early.explain(id(auth), body.reason());
    }

    @GetMapping("/api/employee/attendance/early-checkout")
    public Object earlyRequests(Authentication auth) {
        return early.list(id(auth));
    }

    @PutMapping("/api/employee/attendance/early-checkout/{requestId}")
    public Object decideEarly(@PathVariable Long requestId, @RequestBody Decision body, Authentication auth) {
        return early.decide(id(auth), requestId, body.status());
    }

    // employees (identity always comes from the login token)
    @GetMapping("/api/employee/attendance")
    public Object status(Authentication auth) {
        Long me = id(auth);
        Map<String, Object> status = service.status(me);
        status.put("outdoor", outdoor.current(me));
        return status;
    }

    @PostMapping("/api/employee/attendance/face")
    public Object enroll(@RequestBody Face body, Authentication auth) {
        return service.enrollFace(id(auth), body.photo(), body.descriptors());
    }

    @PostMapping("/api/employee/attendance/punch")
    public Object punch(@RequestBody Punch p, Authentication auth) {
        return service.punch(id(auth), p.type(), p.latitude(), p.longitude(), p.accuracy(),
                p.photo(), p.descriptor());
    }

    // Admin and Super Admin
    @GetMapping("/api/attendance")
    public Object day(@RequestParam(required = false) String date) {
        return service.day(date == null || date.isBlank() ? null : LocalDate.parse(date));
    }

    @GetMapping("/api/attendance/late")
    public Object late(@RequestParam(required = false) String month) {
        return service.lateReport(month);
    }

    @GetMapping("/api/attendance/{id}/photos")
    public Object photos(@PathVariable Long id) {
        return service.photos(id);
    }

    @GetMapping("/api/attendance/faces")
    public Object faces() {
        return service.registeredFaces();
    }

    @DeleteMapping("/api/attendance/faces/{employeeId}")
    public Object reset(@PathVariable Long employeeId) {
        service.resetFace(employeeId);
        return Map.of("success", true);
    }

    @GetMapping("/api/attendance/office")
    public Object office() {
        return service.office();
    }

    @PutMapping("/api/attendance/office")
    public Object saveOffice(@RequestBody Office o) {
        return service.saveOffice(o.latitude(), o.longitude(), o.radiusMeters());
    }

    private Long id(Authentication auth) {
        return service.actorId(auth.getName());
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
