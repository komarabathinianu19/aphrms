package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.service.WorkLogService;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/work-logs")
public class WorkLogController {
    private final WorkLogService service;

    public WorkLogController(WorkLogService service) { this.service = service; }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Object create(@RequestPart("log") WorkLogService.Request request,
            @RequestPart(value = "files", required = false) List<MultipartFile> files, Authentication auth) {
        return service.create(auth.getName(), request, files);
    }

    @GetMapping("/mine")
    public Object mine(@RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate to, Authentication auth) {
        return service.mine(auth.getName(), from, to);
    }

    @GetMapping("/team")
    public Object team(@RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate to, Authentication auth) {
        return service.team(auth.getName(), from, to);
    }

    @GetMapping("/summary")
    public Object summary(@RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate date, Authentication auth) {
        return service.summary(auth.getName(), date);
    }

    @GetMapping("/{logId}/files/{fileId}")
    public ResponseEntity<byte[]> download(@PathVariable Long logId, @PathVariable Long fileId, Authentication auth) {
        var f = service.download(auth.getName(), logId, fileId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(f.fileName, StandardCharsets.UTF_8).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .header("X-Content-Type-Options", "nosniff")
                .body(f.fileData);
    }

    /** Same request key submitted twice at the same moment: the first submission wins. */
    @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
    public ResponseEntity<?> duplicate(Exception ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "This update was already submitted. Refresh to see it."));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> error(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("error", String.valueOf(ex.getReason())));
    }
}
