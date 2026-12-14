package com.hrmsapp.hrms.controller;
import com.hrmsapp.hrms.dto.AnnouncementRequest;
import com.hrmsapp.hrms.entity.AnnouncementAttachment;
import com.hrmsapp.hrms.service.AnnouncementService;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
@RestController @RequestMapping("/api/announcements")
public class AnnouncementController {
 private final AnnouncementService service;
 public AnnouncementController(AnnouncementService service){this.service=service;}
 private String principal(Authentication a){if(a==null||!a.isAuthenticated())throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Login required");return a.getName();}
 public record Action(Long version,String reason,Boolean notifyUsers,Integer revision){}
 @GetMapping({"","/inbox"}) public Object inbox(Authentication a){return service.inbox(principal(a));}
 @GetMapping("/count") public Object count(Authentication a){return service.count(principal(a));}
 @GetMapping("/management") public Object management(Authentication a){return service.management(principal(a));}
 @GetMapping("/audience") public Object options(Authentication a){return service.options(principal(a));}
 @PostMapping("/audience/preview") public Object preview(Authentication a,@RequestBody AnnouncementRequest r){return service.preview(principal(a),r);}
 @GetMapping("/{id}") public Object detail(Authentication a,@PathVariable Long id,@RequestParam(defaultValue="false") boolean management){return service.detail(principal(a),id,management);}
 @PostMapping @ResponseStatus(HttpStatus.CREATED) public Object create(Authentication a,@RequestBody AnnouncementRequest r){return service.create(principal(a),r);}
 @PutMapping("/{id}") public Object edit(Authentication a,@PathVariable Long id,@RequestBody AnnouncementRequest r){return service.edit(principal(a),id,r);}
 @PostMapping("/{id}/publish") public Object publish(Authentication a,@PathVariable Long id,@RequestBody Action r){return service.publish(principal(a),id,r.version());}
 @PostMapping("/{id}/schedule") public Object schedule(Authentication a,@PathVariable Long id,@RequestBody Action r){return service.schedule(principal(a),id,r.version());}
 @PostMapping("/{id}/cancel") public Object cancel(Authentication a,@PathVariable Long id,@RequestBody Action r){return service.changeStatus(principal(a),id,r.version(),"CANCELLED",r.reason(),Boolean.TRUE.equals(r.notifyUsers()));}
 @PostMapping("/{id}/archive") public Object archive(Authentication a,@PathVariable Long id,@RequestBody Action r){return service.changeStatus(principal(a),id,r.version(),"ARCHIVED",null,false);}
 @DeleteMapping("/{id}") public Object delete(Authentication a,@PathVariable Long id,@RequestParam Long version){return service.changeStatus(principal(a),id,version,"CANCELLED",null,false);}
 @PostMapping("/{id}/read") public Object read(Authentication a,@PathVariable Long id){return service.markRead(principal(a),id);}
 @PostMapping("/{id}/acknowledge") public Object acknowledge(Authentication a,@PathVariable Long id,@RequestBody Action r){return service.acknowledge(principal(a),id,r.revision());}
 @GetMapping("/{id}/statistics") public Object statistics(Authentication a,@PathVariable Long id){return service.statistics(principal(a),id);}
 @GetMapping("/{id}/history") public Object history(Authentication a,@PathVariable Long id){return service.history(principal(a),id);}
 @PostMapping("/{id}/remind") public Object remind(Authentication a,@PathVariable Long id){return service.remind(principal(a),id);}
 @PostMapping(value="/{id}/attachments",consumes=MediaType.MULTIPART_FORM_DATA_VALUE) public Object upload(Authentication a,@PathVariable Long id,@RequestParam("file") MultipartFile file){return service.addAttachment(principal(a),id,file);}
 @DeleteMapping("/{id}/attachments/{fileId}") public Object remove(Authentication a,@PathVariable Long id,@PathVariable Long fileId){return service.removeAttachment(principal(a),id,fileId);}
 @GetMapping("/{id}/attachments/{fileId}") public ResponseEntity<byte[]> download(Authentication a,@PathVariable Long id,@PathVariable Long fileId){AnnouncementAttachment f=service.download(principal(a),id,fileId);return ResponseEntity.ok().contentType(MediaType.APPLICATION_OCTET_STREAM).header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(f.fileName,StandardCharsets.UTF_8).build().toString()).header("X-Content-Type-Options","nosniff").cacheControl(CacheControl.noStore()).body(f.fileData);}
 @ExceptionHandler(ResponseStatusException.class) public ResponseEntity<?> status(ResponseStatusException e){return ResponseEntity.status(e.getStatusCode()).body(Map.of("error",e.getReason()==null?"Announcement request failed":e.getReason()));}
 @ExceptionHandler(IllegalArgumentException.class) public ResponseEntity<?> invalid(IllegalArgumentException e){return ResponseEntity.badRequest().body(Map.of("error",e.getMessage()==null?"Invalid announcement data":e.getMessage()));}
 @ExceptionHandler({DataIntegrityViolationException.class,OptimisticLockingFailureException.class}) public ResponseEntity<?> conflict(Exception e){return ResponseEntity.status(409).body(Map.of("error","Concurrent or duplicate operation; refresh and retry"));}
}
