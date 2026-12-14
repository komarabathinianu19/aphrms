package com.hrmsapp.hrms.controller;
import com.hrmsapp.hrms.dto.MeetingRequest;
import com.hrmsapp.hrms.service.MeetingService;
import com.hrmsapp.hrms.service.EmployeeMeetingRequestService;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DataAccessException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.OptimisticLockingFailureException;
import java.time.LocalDate;
import java.nio.charset.StandardCharsets;
import org.springframework.web.multipart.MultipartFile;
import com.hrmsapp.hrms.entity.MeetingAttachment;
import java.util.Map;
@RestController @RequestMapping("/api/meetings")
public class MeetingController {
 private static final Logger log = LoggerFactory.getLogger(MeetingController.class);
 private final MeetingService service;
 private final EmployeeMeetingRequestService requests;
 public MeetingController(MeetingService service,EmployeeMeetingRequestService requests){this.service=service;this.requests=requests;}
 @GetMapping("/requests") public Object requests(Authentication a){return requests.list(a.getName());}
 @GetMapping("/requests/managers") public Object managers(Authentication a){return requests.managers(a.getName());}
 @PostMapping("/requests") public Object request(Authentication a,@RequestBody EmployeeMeetingRequestService.Create c){return requests.create(a.getName(),c);}
 @PutMapping("/requests/{id}") public Object decision(Authentication a,@PathVariable Long id,@RequestBody EmployeeMeetingRequestService.Decision d){return requests.decide(a.getName(),id,d);}
 @PostMapping("/requests/{id}/convert") public Object convert(Authentication a,@PathVariable Long id,@RequestBody MeetingRequest r){return requests.convert(a.getName(),id,r);}

 @GetMapping public Object list(Authentication a,@RequestParam(required=false) LocalDate from,@RequestParam(required=false) LocalDate to){return service.getMeetings(a.getName(),from,to);}
 @GetMapping("/participants") public Object participants(Authentication a,@RequestParam(required=false) Long meetingId){return service.getAvailableParticipants(a.getName(),meetingId);}
 @PostMapping("/preview") public Object preview(Authentication a,@RequestBody MeetingRequest r,@RequestParam(required=false) Long exclude){return service.preview(a.getName(),r,exclude);}
 @PostMapping("/series/preview") public Object previewSeries(Authentication a,@RequestBody MeetingService.SeriesRequest r){return service.previewSeries(a.getName(),r);}
 @PostMapping("/series") public Object series(Authentication a,@RequestBody MeetingService.SeriesRequest r){return service.createSeries(a.getName(),r);}
 @GetMapping("/{id}") public Object detail(Authentication a,@PathVariable Long id){return service.detail(a.getName(),id);}
 @PostMapping @ResponseStatus(HttpStatus.CREATED) public Object create(Authentication a,@RequestBody MeetingRequest r){return service.createMeeting(r,a.getName());}
 @PutMapping("/{id}") public Object update(Authentication a,@PathVariable Long id,@RequestBody MeetingRequest r){return service.updateMeeting(id,r,a.getName());}
 public record Response(String response,String reason){}
 @PostMapping("/{id}/rsvp") public Object respond(Authentication a,@PathVariable Long id,@RequestBody Response r){return service.respond(a.getName(),id,r.response(),r.reason());}
 public record Cancellation(String reason){}
 @PatchMapping("/{id}/{action:start|complete|cancel}") public Object transition(Authentication a,@PathVariable Long id,@PathVariable String action,@RequestBody(required=false) Cancellation r){return service.transition(a.getName(),id,action,r==null?null:r.reason());}
 public record Attendance(String participantKey,String status,String remarks){}
 @PutMapping("/{id}/attendance") public Object attendance(Authentication a,@PathVariable Long id,@RequestBody Attendance r){return service.attendance(a.getName(),id,r.participantKey(),r.status(),r.remarks());}
 public record Minutes(String content,boolean publish){}
 @PutMapping("/{id}/minutes") public Object minutes(Authentication a,@PathVariable Long id,@RequestBody Minutes r){return service.minutes(a.getName(),id,r.content(),r.publish());}
 @GetMapping("/{id}/attachments") public Object attachments(Authentication a,@PathVariable Long id){return service.attachments(a.getName(),id);}
 @PostMapping(value="/{id}/attachments",consumes=MediaType.MULTIPART_FORM_DATA_VALUE) public Object upload(Authentication a,@PathVariable Long id,@RequestParam("file") MultipartFile file){return service.upload(a.getName(),id,file);}
 @DeleteMapping("/{id}/attachments/{fileId}") public Object remove(Authentication a,@PathVariable Long id,@PathVariable Long fileId){return service.removeAttachment(a.getName(),id,fileId);}
 @GetMapping("/{id}/attachments/{fileId}") public ResponseEntity<byte[]> download(Authentication a,@PathVariable Long id,@PathVariable Long fileId){MeetingAttachment f=service.download(a.getName(),id,fileId);return file(f.fileData,f.fileName);}
 @GetMapping("/{id}/actions") public Object actions(Authentication a,@PathVariable Long id){return service.actionItems(a.getName(),id);}
 @PostMapping("/{id}/actions") public Object addAction(Authentication a,@PathVariable Long id,@RequestBody MeetingService.ActionRequest r){return service.addAction(a.getName(),id,r);}
 @PostMapping("/{id}/actions/{actionId}/task") public Object convertAction(Authentication a,@PathVariable Long id,@PathVariable Long actionId){return service.convertAction(a.getName(),id,actionId);}
 @GetMapping("/report") public ResponseEntity<byte[]> report(Authentication a,@RequestParam LocalDate from,@RequestParam LocalDate to,@RequestParam String format){return file(service.report(a.getName(),from,to,format),"meeting-report."+format);}
 private ResponseEntity<byte[]> file(byte[] bytes,String name){return ResponseEntity.ok().contentType(MediaType.APPLICATION_OCTET_STREAM).header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(name,StandardCharsets.UTF_8).build().toString()).header("X-Content-Type-Options","nosniff").cacheControl(CacheControl.noStore()).body(bytes);}
 @ExceptionHandler(IllegalArgumentException.class) public ResponseEntity<?> invalid(IllegalArgumentException e){return ResponseEntity.badRequest().body(Map.of("error",e.getMessage()==null?"Invalid meeting details":e.getMessage()));}
 @GetMapping("/{id}/history") public Object history(Authentication a,@PathVariable Long id){return service.history(a.getName(),id);}
 @ExceptionHandler(ResponseStatusException.class) public ResponseEntity<?> error(ResponseStatusException e){return ResponseEntity.status(e.getStatusCode()).body(Map.of("error",e.getReason()==null?"Meeting request failed":e.getReason()));}
 // Resolve database errors here rather than allowing a secondary /error dispatch
 // to mask a server failure as a security denial. Never expose SQL to the client.
 @ExceptionHandler(DataAccessException.class) public ResponseEntity<?> databaseError(DataAccessException e){
  log.error("Meeting database operation failed", e);
  return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error","Meeting data could not be loaded or saved. Please contact your administrator."));
 }
 @ExceptionHandler({DataIntegrityViolationException.class,OptimisticLockingFailureException.class}) public ResponseEntity<?> conflict(Exception e){return ResponseEntity.status(409).body(Map.of("error","Meeting data changed. Reload and retry."));}
}
