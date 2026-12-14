
package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.dto.MeetingRequest;
import com.hrmsapp.hrms.service.MeetingService;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/meetings")
public class MeetingController {

    private final MeetingService meetingService;

    public MeetingController(
        MeetingService meetingService
    ) {

        this.meetingService = meetingService;
    }

    // ==========================================
    // GET ALL / INVITED MEETINGS
    // ==========================================

    @GetMapping
    public ResponseEntity<?> getMeetings(

        Authentication authentication

    ) {

        return ResponseEntity.ok(

            meetingService.getMeetings(
                authentication.getName()
            )
        );
    }

    // ==========================================
    // GET ACTIVE ADMINS AND DEPARTMENT HEADS
    // ==========================================

    @GetMapping("/participants")
    public ResponseEntity<?> getParticipants(

        Authentication authentication

    ) {

        return ResponseEntity.ok(

            meetingService.getAvailableParticipants(
                authentication.getName()
            )
        );
    }

    // ==========================================
    // CREATE MEETING
    // ==========================================

    @PostMapping
    public ResponseEntity<?> createMeeting(

        @RequestBody MeetingRequest request,

        Authentication authentication

    ) {

        return ResponseEntity

            .status(HttpStatus.CREATED)

            .body(

                meetingService.createMeeting(

                    request,

                    authentication.getName()
                )
            );
    }

    // ==========================================
    // EDIT MEETING
    // ==========================================

    @PutMapping("/{id}")
    public ResponseEntity<?> updateMeeting(

        @PathVariable Long id,

        @RequestBody MeetingRequest request,

        Authentication authentication

    ) {

        return ResponseEntity.ok(

            meetingService.updateMeeting(

                id,

                request,

                authentication.getName()
            )
        );
    }

    // ==========================================
    // COMPLETE MEETING
    // ==========================================

    @PatchMapping("/{id}/complete")
    public ResponseEntity<?> completeMeeting(

        @PathVariable Long id,

        Authentication authentication

    ) {

        return ResponseEntity.ok(

            meetingService.completeMeeting(

                id,

                authentication.getName()
            )
        );
    }

    // ==========================================
    // VALIDATION ERRORS
    // ==========================================

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> validationError(

        IllegalArgumentException exception

    ) {

        return ResponseEntity.badRequest().body(

            Map.of(

                "success", false,

                "error",

                exception.getMessage() == null

                    ? "Invalid meeting details"

                    : exception.getMessage()
            )
        );
    }

    // ==========================================
    // DATABASE CONFLICT
    // ==========================================

    @ExceptionHandler({

        DataIntegrityViolationException.class,

        OptimisticLockingFailureException.class

    })
    public ResponseEntity<?> conflictError(
        Exception exception
    ) {

        return ResponseEntity.status(409).body(

            Map.of(

                "success", false,

                "error",

                "Meeting data changed or participant conflict. "
                + "Refresh and try again."
            )
        );
    }
}
