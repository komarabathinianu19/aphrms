package com.hrmsapp.hrms.controller;
import com.hrmsapp.hrms.dto.CalendarRequest;
import com.hrmsapp.hrms.service.CalendarService;
import org.springframework.http.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import java.time.*;
import java.util.Map;
@RestController
@RequestMapping("/api/calendar")
public class CalendarController {
    private final CalendarService service;
    public CalendarController(CalendarService service){this.service=service;}
    private String principal(Authentication a){if(a==null||!a.isAuthenticated())throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Login required");return a.getName();}
    @GetMapping({"","/events"}) public Object events(Authentication a,@RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,@RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to,@RequestParam(defaultValue="false") boolean includeDraft){LocalDate today=CalendarService.today();return service.list(principal(a),from==null?today.withDayOfYear(1):from,to==null?today.withMonth(12).withDayOfMonth(31):to,includeDraft);}
    @GetMapping({"/{id}","/events/{id}"}) public Object detail(Authentication a,@PathVariable Long id){return service.detail(principal(a),id);}
    @GetMapping("/month") public Object month(Authentication a,@RequestParam int year,@RequestParam int month,@RequestParam(defaultValue="false") boolean includeDraft){YearMonth m=YearMonth.of(year,month);return service.list(principal(a),m.atDay(1),m.atEndOfMonth(),includeDraft);}
    @GetMapping("/upcoming") public Object upcoming(Authentication a){LocalDate d=CalendarService.today();return service.list(principal(a),d,d.plusDays(90),false);}
    @GetMapping("/holidays") public Object holidays(Authentication a,@RequestParam int year){LocalDate from=LocalDate.of(year,1,1);return service.list(principal(a),from,from.plusYears(1).minusDays(1),false).stream().filter(x->"Holiday".equals(x.get("type"))).toList();}
    @GetMapping("/working-days") public Object days(Authentication a,@RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,@RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to){return service.workingDays(principal(a),from,to);}
    @PostMapping({"","/events"}) @ResponseStatus(HttpStatus.CREATED) public Object create(Authentication a,@RequestBody CalendarRequest r){return service.create(principal(a),r);}
    @PutMapping({"/{id}","/events/{id}"}) public Object edit(Authentication a,@PathVariable Long id,@RequestBody CalendarRequest r){return service.update(principal(a),id,r);}
    public record Version(Long version){}
    @PostMapping("/events/{id}/publish") public Object publish(Authentication a,@PathVariable Long id,@RequestBody Version r){return service.changeStatus(principal(a),id,r.version(),"PUBLISHED");}
    @PostMapping("/events/{id}/cancel") public Object cancel(Authentication a,@PathVariable Long id,@RequestBody Version r){return service.changeStatus(principal(a),id,r.version(),"CANCELLED");}
    @DeleteMapping({"/{id}","/events/{id}"}) public Object delete(Authentication a,@PathVariable Long id,@RequestParam Long version){return service.changeStatus(principal(a),id,version,"CANCELLED");}
    @GetMapping("/weekly-offs") public Object schedule(Authentication a){return service.schedule(principal(a));}
    @PutMapping("/weekly-offs") public Object schedule(Authentication a,@RequestBody CalendarService.ScheduleRequest r){return service.saveSchedule(principal(a),r);}
    @GetMapping("/history") public Object history(Authentication a,@RequestParam(defaultValue="0") int page){return service.history(principal(a),page);}
    @GetMapping("/audience") public Object audience(Authentication a){return service.audience(principal(a));}
    @PostMapping("/annual/{year}/publish") public Object publishYear(Authentication a,@PathVariable int year){return service.publishYear(principal(a),year);}
    @GetMapping("/export") public ResponseEntity<byte[]> export(Authentication a,@RequestParam int year,@RequestParam String format){byte[] file=service.export(principal(a),year,format);return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=company-calendar-"+year+"."+format).contentType(MediaType.parseMediaType(format.equals("pdf")?"application/pdf":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).body(file);}
    @ExceptionHandler(ResponseStatusException.class) public ResponseEntity<?> status(ResponseStatusException e){return ResponseEntity.status(e.getStatusCode()).body(Map.of("error",e.getReason()==null?"Calendar request failed":e.getReason()));}
    @ExceptionHandler({IllegalArgumentException.class,DateTimeException.class}) public ResponseEntity<?> invalid(Exception e){return ResponseEntity.badRequest().body(Map.of("error","Invalid calendar input"));}
    @ExceptionHandler({DataIntegrityViolationException.class,OptimisticLockingFailureException.class}) public ResponseEntity<?> conflict(Exception e){return ResponseEntity.status(409).body(Map.of("error","Concurrent or duplicate calendar change. Refresh and try again."));}
}
