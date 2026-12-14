
package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.dto.TaskRequest;
import com.hrmsapp.hrms.dto.TaskStatusRequest;
import com.hrmsapp.hrms.dto.TaskUpdateRequest;
import com.hrmsapp.hrms.entity.TaskAttachment;
import com.hrmsapp.hrms.service.TaskService;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ContentDisposition;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public TaskController(
            TaskService taskService
    ) {

        this.taskService = taskService;
    }

    // ==========================================
    // GET AUTHENTICATED USER EMAIL
    // ==========================================

    private String getEmail(
            Authentication authentication
    ) {

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required."
            );
        }

        return authentication.getName();
    }

    // ==========================================
    // GET ACTIVE EMPLOYEES FOR TASK DROPDOWN
    // ==========================================

    @GetMapping("/employees")
    public ResponseEntity<?> getEmployees(
            Authentication authentication
    ) {

        return ResponseEntity.ok(

                taskService.getEmployees(
                        getEmail(authentication)
                )

        );
    }

    // ==========================================
    // ASSIGN NEW TASK WITH OPTIONAL PDF FILES
    // ==========================================

    @PostMapping(
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> createTask(

            @RequestPart("task")
            TaskRequest request,

            @RequestPart(
                    value = "files",
                    required = false
            )
            List<MultipartFile> files,

            Authentication authentication

    ) {

        Map<String, Object> saved =
                taskService.createTask(

                        getEmail(authentication),

                        request,

                        files

                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(saved);
    }

    // ==========================================
    // GET ALL TASKS ASSIGNED BY CURRENT USER
    // ==========================================

    @GetMapping
    public ResponseEntity<?> getTasks(
            Authentication authentication
    ) {

        return ResponseEntity.ok(

                taskService.getTasks(
                        getEmail(authentication)
                )

        );
    }

    // ==========================================
    // GET TASK SUMMARY
    // ==========================================

    @GetMapping("/summary")
    public ResponseEntity<?> getTaskSummary(
            Authentication authentication
    ) {

        return ResponseEntity.ok(

                taskService.getTaskSummary(
                        getEmail(authentication)
                )

        );
    }

    // ==========================================
    // GET SINGLE TASK DETAILS
    // ==========================================

    // ==========================================
    // WHO CAN I ASSIGN TO (includes "type" per row)
    // ==========================================

    @GetMapping("/assignable")
    public ResponseEntity<?> getAssignable(
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                taskService.getAssignable(
                        getEmail(authentication)
                )
        );
    }

    // ==========================================
    // TASKS ASSIGNED TO ME
    // ==========================================

    @GetMapping("/mine")
    public ResponseEntity<?> getMyTasks(
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                taskService.getMyTasks(
                        getEmail(authentication)
                )
        );
    }

    @GetMapping("/mine/summary")
    public ResponseEntity<?> getMyTaskSummary(
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                taskService.getMyTaskSummary(
                        getEmail(authentication)
                )
        );
    }

    // ==========================================
    // TEAM / OVERSIGHT VIEW
    // Admin + Super Admin: all tasks, Department Head: own department
    // ==========================================

    @GetMapping("/team")
    public ResponseEntity<?> getTeamTasks(
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                taskService.getTeamTasks(
                        getEmail(authentication)
                )
        );
    }

    // ==========================================
    // UPDATE STATUS (assignee only)
    // body: {"status":"IN_PROGRESS"} or
    //       {"status":"COMPLETED","completionNote":"..."}
    // ==========================================

    @PatchMapping("/{taskId}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable Long taskId,
            @RequestBody TaskStatusRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                taskService.updateStatus(
                        getEmail(authentication),
                        taskId,
                        request
                )
        );
    }

    // ==========================================
    // WORK UPDATES
    // POST body: {"message":"50% done","status":"IN_PROGRESS"}  (status optional)
    // GET returns the progress log everyone who can see the task shares
    // ==========================================

    @PostMapping(value = "/{taskId}/updates", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> addUpdateWithEvidence(
            @PathVariable Long taskId,
            @RequestPart("update") TaskUpdateRequest request,
            @RequestPart(value = "files", required = false) List<MultipartFile> files,
            Authentication authentication
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                taskService.addUpdate(getEmail(authentication), taskId, request, files));
    }

    @GetMapping("/{taskId}/updates/{updateId}/files/{fileId}")
    public ResponseEntity<byte[]> downloadUpdateFile(
            @PathVariable Long taskId,
            @PathVariable Long updateId,
            @PathVariable Long fileId,
            Authentication authentication
    ) {
        var f = taskService.downloadUpdateFile(getEmail(authentication), taskId, updateId, fileId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.contentType))
                .contentLength(f.fileData.length)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(f.fileName, StandardCharsets.UTF_8).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .header("X-Content-Type-Options", "nosniff")
                .body(f.fileData);
    }

    @PostMapping(value = "/{taskId}/updates", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> addUpdate(
            @PathVariable Long taskId,
            @RequestBody TaskUpdateRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                taskService.addUpdate(
                        getEmail(authentication),
                        taskId,
                        request
                )
        );
    }

    @GetMapping("/{taskId}/updates")
    public ResponseEntity<?> getUpdates(
            @PathVariable Long taskId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                taskService.getUpdates(
                        getEmail(authentication),
                        taskId
                )
        );
    }

    @GetMapping("/{taskId}")
    public ResponseEntity<?> getTask(

            @PathVariable Long taskId,

            Authentication authentication

    ) {

        return ResponseEntity.ok(

                taskService.getTask(

                        getEmail(authentication),

                        taskId

                )

        );
    }

    // ==========================================
    // GET TASK PDF ATTACHMENTS
    // ==========================================

    @GetMapping("/{taskId}/attachments")
    public ResponseEntity<?> getAttachments(

            @PathVariable Long taskId,

            Authentication authentication

    ) {

        return ResponseEntity.ok(

                taskService.getAttachments(

                        getEmail(authentication),

                        taskId

                )

        );
    }

    // ==========================================
    // SECURE PDF ATTACHMENT DOWNLOAD
    // ==========================================

    @GetMapping(
            "/{taskId}/attachments/{attachmentId}/download"
    )
    public ResponseEntity<byte[]> downloadAttachment(

            @PathVariable Long taskId,

            @PathVariable Long attachmentId,

            Authentication authentication

    ) {

        TaskAttachment attachment =
                taskService.downloadAttachment(

                        getEmail(authentication),

                        taskId,

                        attachmentId

                );

        String disposition =
                ContentDisposition.attachment()

                        .filename(
                                attachment.fileName,
                                StandardCharsets.UTF_8
                        )

                        .build()

                        .toString();

        return ResponseEntity.ok()

                .contentType(
                        MediaType.APPLICATION_PDF
                )

                .contentLength(
                        attachment.fileData.length
                )

                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        disposition
                )

                .header(
                        HttpHeaders.CACHE_CONTROL,
                        "no-store"
                )

                .header(
                        "X-Content-Type-Options",
                        "nosniff"
                )

                .body(
                        attachment.fileData
                );
    }

    // ==========================================
    // RETURN THE REAL ERROR MESSAGE TO THE SCREEN
    // (server.error.include-message=never hides it otherwise)
    // ==========================================

    /** Two people completing / updating the same task at once: the loser gets a clear 409, not a 500. */
    @ExceptionHandler({org.springframework.orm.ObjectOptimisticLockingFailureException.class,
            org.springframework.dao.DataIntegrityViolationException.class})
    public ResponseEntity<?> handleConflict(Exception exception) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "success", false,
                "error", "This task was changed by another request. Refresh and try again."));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> handleStatusError(ResponseStatusException exception) {
        return ResponseEntity
                .status(exception.getStatusCode())
                .body(Map.of(
                        "success", false,
                        "error", exception.getReason() == null
                                ? "Task request failed."
                                : exception.getReason()));
    }
}
