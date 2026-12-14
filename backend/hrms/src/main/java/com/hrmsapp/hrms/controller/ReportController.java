package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.service.ReportService;
import java.util.Map;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final ReportService service;
    public ReportController(ReportService service) { this.service = service; }

    @PostMapping public Object generate(@RequestBody ReportService.Generate g, Authentication a) { return service.generate(a.getName(), g); }
    @GetMapping public Object list(@RequestParam String box, Authentication a) { return service.list(a.getName(), box); }
    @GetMapping("/{id}") public Object get(@PathVariable Long id, Authentication a) { return service.get(a.getName(), id); }
    @GetMapping("/{id}/recipients") public Object recipients(@PathVariable Long id, Authentication a) { return service.recipients(a.getName(), id); }
    @PostMapping("/{id}/send") public Object send(@PathVariable Long id, @RequestBody ReportService.Send s, Authentication a) { return service.send(a.getName(), id, s); }
    @PostMapping("/{id}/acknowledge") public Object acknowledge(@PathVariable Long id, Authentication a) { return service.acknowledge(a.getName(), id); }
    @PostMapping("/{id}/revoke") public Object revoke(@PathVariable Long id, Authentication a) { return service.revoke(a.getName(), id); }

    @GetMapping("/{id}/file/{format}")
    public ResponseEntity<byte[]> file(@PathVariable Long id, @PathVariable String format, Authentication a) {
        if (!format.equals("pdf") && !format.equals("xlsx")) return ResponseEntity.notFound().build();
        return ResponseEntity.ok()
                .contentType(format.equals("pdf") ? MediaType.APPLICATION_PDF
                        : MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=aurov-report-" + id + "." + format)
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(service.file(a.getName(), id, format.equals("pdf")));
    }

    /** Two identical sends at the same moment: the unique key keeps one copy. */
    @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
    public ResponseEntity<?> duplicate(Exception ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "This report was already sent. Refresh and check Sent."));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> error(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("error", String.valueOf(ex.getReason())));
    }
}
