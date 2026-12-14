
package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.dto.CalendarRequest;
import com.hrmsapp.hrms.service.CalendarService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;

import java.util.Map;

@RestController
@RequestMapping("/api/calendar")
public class CalendarController {

    private final CalendarService calendarService;

    public CalendarController(

        CalendarService calendarService

    ) {

        this.calendarService = calendarService;
    }

    // ==========================================
    // AUTHENTICATED USER
    // ==========================================

    private String getEmail(

        Authentication authentication

    ) {

        if (

            authentication == null

            || !authentication.isAuthenticated()

        ) {

            throw new ResponseStatusException(

                HttpStatus.UNAUTHORIZED,

                "Please login again"
            );
        }

        return authentication.getName();
    }

    // ==========================================
    // GET ALL CALENDAR ENTRIES
    // ==========================================

    @GetMapping
    public ResponseEntity<?> getCalendar() {

        return ResponseEntity.ok(

            calendarService.getCalendar()
        );
    }

    // ==========================================
    // GET SINGLE ENTRY
    // ==========================================

    @GetMapping("/{id}")
    public ResponseEntity<?> getCalendarById(

        @PathVariable Long id

    ) {

        return ResponseEntity.ok(

            calendarService.getCalendarById(id)
        );
    }

    // ==========================================
    // GET UPCOMING CALENDAR
    // ==========================================

    @GetMapping("/upcoming")
    public ResponseEntity<?> getUpcoming() {

        return ResponseEntity.ok(

            calendarService.getUpcoming()
        );
    }

    // ==========================================
    // GET MONTHLY CALENDAR
    // ==========================================

    @GetMapping("/month")
    public ResponseEntity<?> getMonthlyCalendar(

        @RequestParam int year,

        @RequestParam int month

    ) {

        return ResponseEntity.ok(

            calendarService.getMonthlyCalendar(

                year,

                month
            )
        );
    }

    // ==========================================
    // CREATE HOLIDAY OR EVENT
    // ADMIN ONLY
    // ==========================================

    @PostMapping
    public ResponseEntity<?> createCalendar(

        @RequestBody CalendarRequest request,

        Authentication authentication

    ) {

        return ResponseEntity

            .status(HttpStatus.CREATED)

            .body(

                calendarService.createCalendar(

                    request,

                    getEmail(authentication)
                )
            );
    }

    // ==========================================
    // UPDATE HOLIDAY OR EVENT
    // ADMIN ONLY
    // ==========================================

    @PutMapping("/{id}")
    public ResponseEntity<?> updateCalendar(

        @PathVariable Long id,

        @RequestBody CalendarRequest request,

        Authentication authentication

    ) {

        return ResponseEntity.ok(

            calendarService.updateCalendar(

                id,

                request,

                getEmail(authentication)
            )
        );
    }

    // ==========================================
    // DELETE HOLIDAY OR EVENT
    // ADMIN ONLY
    // ==========================================

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCalendar(

        @PathVariable Long id,

        Authentication authentication

    ) {

        calendarService.deleteCalendar(

            id,

            getEmail(authentication)
        );

        return ResponseEntity.ok(

            Map.of(

                "success", true,

                "message",
                "Calendar entry deleted successfully"
            )
        );
    }

    // ==========================================
    // VALIDATION ERROR
    // ==========================================

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> handleValidation(

        IllegalArgumentException exception

    ) {

        return ResponseEntity.badRequest().body(

            Map.of(

                "success", false,

                "error",

                exception.getMessage() == null

                    ? "Invalid calendar request"

                    : exception.getMessage()
            )
        );
    }

    // ==========================================
    // ACCESS ERROR
    // ==========================================

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> handleStatus(

        ResponseStatusException exception

    ) {

        return ResponseEntity

            .status(exception.getStatusCode())

            .body(

                Map.of(

                    "success", false,

                    "error",

                    exception.getReason() == null

                        ? "Calendar request failed"

                        : exception.getReason()
                )
            );
    }

    // ==========================================
    // CONCURRENT UPDATE ERROR
    // ==========================================

    @ExceptionHandler({
        OptimisticLockingFailureException.class,
        DataIntegrityViolationException.class
    })
    public ResponseEntity<?> handleConflict(

        Exception exception

    ) {

        return ResponseEntity

            .status(HttpStatus.CONFLICT)

            .body(

                Map.of(

                    "success", false,

                    "error",

                    "Unable to save calendar entry. Refresh and try again."
                )
            );
    }
}
