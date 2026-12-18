package com.hrmsapp.hrms.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hrmsapp.hrms.dto.CalendarRequest;
import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class CalendarService {
    private final CalendarRepository events;
    private final UserRepository users;
    private final EmployeeRepository employees;
    private final NotificationService notifications;
    private final CalendarScheduleRepository schedules;
    private final CalendarAuditRepository audits;
    private final ObjectMapper json;
    public CalendarService(CalendarRepository events, UserRepository users, EmployeeRepository employees,
        NotificationService notifications, CalendarScheduleRepository schedules, CalendarAuditRepository audits, ObjectMapper json) {
        this.events=events; this.users=users; this.employees=employees; this.notifications=notifications;
        this.schedules=schedules; this.audits=audits; this.json=json;
    }
    public static LocalDate today(){return LocalDate.now(ZoneId.of("Asia/Kolkata"));}
    private record Actor(Long id, String name, Long department, boolean admin) {}
    private static ResponseStatusException fail(HttpStatus status,String message){return new ResponseStatusException(status,message);}
    private static void check(boolean valid,String message){if(!valid)throw fail(HttpStatus.BAD_REQUEST,message);}
    private static boolean active(Employee e){return e.isActive()&&"APPROVED".equalsIgnoreCase(e.getRegStatus());}
    private static boolean admin(User u){return u.isActive()&&Set.of("ADMIN","SUPERADMIN").contains(u.getRole().toUpperCase(Locale.ROOT));}
    private Actor actor(String principal){
        if(principal==null)throw fail(HttpStatus.UNAUTHORIZED,"Login required");
        if(principal.startsWith("emp:")){
            Employee e=employees.findById(Long.valueOf(principal.substring(4))).filter(CalendarService::active).orElseThrow(()->fail(HttpStatus.FORBIDDEN,"Account access denied"));
            return new Actor(e.getId(),e.getName(),e.getDeptId(),false);
        }
        User u=users.findByEmailIgnoreCase(principal).filter(CalendarService::admin).orElseThrow(()->fail(HttpStatus.FORBIDDEN,"Account access denied"));
        return new Actor(u.getId(),u.getEmail(),null,true);
    }
    private Actor manager(String principal){Actor a=actor(principal);if(!a.admin())throw fail(HttpStatus.FORBIDDEN,"Only Admin and Super Admin can manage calendars");return a;}
    private static String status(CalendarEntry e){return e.getStatus()==null?"PUBLISHED":e.getStatus();}
    private static String category(CalendarEntry e){return e.getCategory()==null?("Holiday".equalsIgnoreCase(e.getType())?"COMPANY_HOLIDAY":"COMPANY_EVENT"):e.getCategory();}
    private static LocalDate end(CalendarEntry e){return e.getEndDate()==null?e.getDate():e.getEndDate();}
    private static String scope(CalendarEntry e){return e.getScope()==null?"ALL":e.getScope();}
    private static List<Long> targets(CalendarEntry e){return e.getTargetIds()==null||e.getTargetIds().isBlank()?List.of():Arrays.stream(e.getTargetIds().split(",")).map(Long::valueOf).toList();}
    private static boolean applicable(CalendarEntry e, Long id, Long dept){return switch(scope(e)){case "ALL"->true;case "DEPARTMENTS"->targets(e).contains(dept);case "USERS"->targets(e).contains(id);default->false;};}
    private static boolean visible(CalendarEntry e,Actor a,boolean includeDraft){return (includeDraft&&a.admin())||("PUBLISHED".equals(status(e))&&(a.admin()||applicable(e,a.id(),a.department())));}
    private CalendarEntry find(Long id){return events.findById(id).orElseThrow(()->fail(HttpStatus.NOT_FOUND,"Calendar event not found"));}
    private static Map<String,Object> view(CalendarEntry e,boolean admin){
        Map<String,Object> m=new LinkedHashMap<>();m.put("id",e.getId());m.put("title",e.getTitle());m.put("date",e.getDate());m.put("endDate",end(e));m.put("type",e.getType());m.put("category",category(e));m.put("status",status(e));m.put("note",e.getNote());m.put("allDay",!Boolean.FALSE.equals(e.getAllDay()));m.put("startTime",e.getStartTime());m.put("endTime",e.getEndTime());m.put("location",e.getLocation());
        if(admin){m.put("scope",scope(e));m.put("targetIds",targets(e));m.put("notifyUsers",Boolean.TRUE.equals(e.getNotifyUsers()));m.put("holidayOverride",Boolean.TRUE.equals(e.getHolidayOverride()));m.put("version",e.getVersion());m.put("createdBy",e.getCreatedBy());m.put("createdAt",e.getCreatedAt());m.put("modifiedBy",e.getModifiedBy());m.put("updatedAt",e.getUpdatedAt());}return m;
    }
    private String snapshot(Object o){try{return json.writeValueAsString(o);}catch(Exception ex){throw new IllegalStateException("Cannot record calendar audit",ex);}}
    private void audit(Actor a,Long id,String action,String before,Object after){CalendarAudit h=new CalendarAudit();h.eventId=id;h.actor=a.name();h.action=action;h.occurredAt=Instant.now();h.beforeValue=before;h.afterValue=snapshot(after);audits.save(h);}
    private void range(LocalDate from,LocalDate to){check(from!=null&&to!=null&&!to.isBefore(from)&&ChronoUnit.DAYS.between(from,to)<=370,"Select a date range of at most 371 days");}
    private static boolean on(CalendarEntry e,LocalDate d){return !d.isBefore(e.getDate())&&!d.isAfter(end(e));}
    private String classification(LocalDate d,List<CalendarEntry> entries,List<CalendarSchedule> settings){
        CalendarSchedule rule=null;for(CalendarSchedule r:settings){if(!r.effectiveDate.isAfter(d))rule=r;else break;}
        boolean weekly=CalendarRules.weeklyOff(d,rule==null?"TUESDAY":rule.days,rule==null?"NONE":rule.saturdayMode);
        boolean holiday=false,special=false,confirmed=false;
        for(CalendarEntry e:entries)if("PUBLISHED".equals(status(e))&&on(e,d)){String c=category(e);if(CalendarRules.holiday(c))holiday=true;if(c.equals("SPECIAL_WORKING_DAY")){special=true;confirmed|=Boolean.TRUE.equals(e.getHolidayOverride());}}
        return CalendarRules.classify(weekly,holiday,special,confirmed);
    }
    @Transactional(readOnly=true)
    public List<Map<String,Object>> list(String principal,LocalDate from,LocalDate to,boolean includeDraft){
        range(from,to);Actor a=actor(principal);
        return events.overlapping(from,to).stream().filter(e->visible(e,a,includeDraft)).map(e->view(e,a.admin())).toList();
    }
    @Transactional(readOnly=true)
    public Map<String,Object> detail(String principal,Long id){Actor a=actor(principal);CalendarEntry e=find(id);if(!visible(e,a,true))throw fail(HttpStatus.NOT_FOUND,"Calendar event not found");return view(e,a.admin());}
    @Transactional(readOnly=true)
    public Map<LocalDate,String> workingDays(String principal,LocalDate from,LocalDate to){range(from,to);Actor a=actor(principal);List<CalendarEntry> list=events.overlapping(from,to).stream().filter(e->visible(e,a,false)).filter(e->!a.admin()||scope(e).equals("ALL")).toList();List<CalendarSchedule> rules=schedules.findByEffectiveDateLessThanEqualOrderByEffectiveDateAsc(to);Map<LocalDate,String> result=new LinkedHashMap<>();for(LocalDate d=from;!d.isAfter(to);d=d.plusDays(1))result.put(d,classification(d,list,rules));return result;}
    /** Internal service-only calculation for already-authorized staff lists. No employee IDs are exposed by a calendar endpoint. */
    @Transactional(readOnly=true)
    public Set<Long> nonWorkingEmployees(LocalDate day,Collection<Employee> staff){
        List<CalendarEntry> entries=events.overlapping(day,day).stream().filter(e->status(e).equals("PUBLISHED")).toList();
        List<CalendarSchedule> settings=schedules.findByEffectiveDateLessThanEqualOrderByEffectiveDateAsc(day);
        Set<Long> result=new HashSet<>();
        for(Employee e:staff){String c=classification(day,entries.stream().filter(x->applicable(x,e.getId(),e.getDeptId())).toList(),settings);if(c.equals("WEEKLY_OFF")||c.equals("COMPANY_HOLIDAY"))result.add(e.getId());}
        return result;
    }
    /**
     * Weekly offs and company holidays for one person (negative id = Admin / Super Admin, company-wide entries only).
     * These days are never leave and never count as late.
     */
    @Transactional(readOnly=true)
    public Set<LocalDate> daysOff(Long actorId,Long deptId,LocalDate from,LocalDate to){
        List<CalendarEntry> entries=events.overlapping(from,to).stream().filter(e->status(e).equals("PUBLISHED")).filter(e->actorId<0?scope(e).equals("ALL"):applicable(e,actorId,deptId)).toList();
        List<CalendarSchedule> settings=schedules.findByEffectiveDateLessThanEqualOrderByEffectiveDateAsc(to);
        Set<LocalDate> result=new HashSet<>();
        for(LocalDate d=from;!d.isAfter(to);d=d.plusDays(1)){String c=classification(d,entries,settings);if(c.equals("WEEKLY_OFF")||c.equals("COMPANY_HOLIDAY"))result.add(d);}
        return result;
    }
    private static String clean(String s,int max){String v=s==null?"":s.trim();check(v.length()<=max,"Text exceeds maximum length of "+max);return v;}
    private void apply(CalendarEntry e,CalendarRequest r){
        check(r!=null,"Calendar details required");String title=clean(r.title(),200);check(!title.isBlank(),"Title is required");
        LocalDate start=r.date(),finish=r.endDate()==null?start:r.endDate();range(start,finish);
        String c=r.category()==null?("Holiday".equalsIgnoreCase(r.type())?"COMPANY_HOLIDAY":"Event".equalsIgnoreCase(r.type())?"COMPANY_EVENT":""):r.category();check(CalendarRules.CATEGORIES.contains(c),"Invalid category");
        String sc=r.scope()==null?"ALL":r.scope();check(Set.of("ALL","DEPARTMENTS","USERS").contains(sc),"Invalid visibility");
        check(r.targetIds()==null||r.targetIds().stream().allMatch(Objects::nonNull),"Invalid target IDs");
        List<Long> ids=r.targetIds()==null?List.of():r.targetIds().stream().distinct().sorted().toList();check(ids.size()<=300&&ids.stream().allMatch(i->i>0),"Invalid target IDs");check(sc.equals("ALL")?ids.isEmpty():!ids.isEmpty(),"Select the applicable audience");
        if(sc.equals("USERS"))check(employees.findAllById(ids).stream().filter(CalendarService::active).count()==ids.size(),"Select active approved employees");
        if(sc.equals("DEPARTMENTS")){Set<Long> departments=employees.findAll().stream().filter(CalendarService::active).map(Employee::getDeptId).collect(Collectors.toSet());check(departments.containsAll(ids),"Select departments with active employees");}
        boolean allDay=!Boolean.FALSE.equals(r.allDay());check(allDay||(r.startTime()!=null&&r.endTime()!=null&&(!start.equals(finish)||r.endTime().isAfter(r.startTime()))),"Invalid time range");
        check((!CalendarRules.holiday(c)&&!c.equals("SPECIAL_WORKING_DAY"))||allDay,"Working-day exceptions must be all-day");
        e.setTitle(title);e.setDate(start);e.setEndDate(finish);e.setCategory(c);e.setType(CalendarRules.holiday(c)||c.equals("OPTIONAL_HOLIDAY")?"Holiday":"Event");e.setNote(clean(r.note(),3000));e.setLocation(clean(r.location(),250));e.setAllDay(allDay);e.setStartTime(allDay?null:r.startTime());e.setEndTime(allDay?null:r.endTime());e.setScope(sc);e.setTargetIds(ids.stream().map(String::valueOf).collect(Collectors.joining(",")));e.setNotifyUsers(Boolean.TRUE.equals(r.notifyUsers()));e.setHolidayOverride(Boolean.TRUE.equals(r.holidayOverride()));
    }
    private static boolean sameAudience(CalendarEntry a,CalendarEntry b){return scope(a).equals(scope(b))&&targets(a).equals(targets(b));}
    private boolean audiencesOverlap(CalendarEntry a,CalendarEntry b){if(scope(a).equals("ALL")||scope(b).equals("ALL"))return true; if(scope(a).equals(scope(b)))return targets(a).stream().anyMatch(targets(b)::contains);return employees.findAll().stream().filter(CalendarService::active).anyMatch(e->applicable(a,e.getId(),e.getDeptId())&&applicable(b,e.getId(),e.getDeptId()));}
    private void duplicateKey(CalendarEntry e){
        if(status(e).equals("CANCELLED")){e.setDuplicateKey(null);return;}
        String raw=snapshot(List.of(e.getTitle().toLowerCase(Locale.ROOT),e.getDate(),end(e),category(e),scope(e),targets(e)));
        try{e.setDuplicateKey(HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(raw.getBytes(java.nio.charset.StandardCharsets.UTF_8))));}catch(java.security.NoSuchAlgorithmException ex){throw new IllegalStateException(ex);}
    }
    private void validateConflict(CalendarEntry e){
        for(CalendarEntry x:events.overlapping(e.getDate(),end(e))){if(Objects.equals(x.getId(),e.getId())||status(x).equals("CANCELLED"))continue;
            if(x.getTitle().equalsIgnoreCase(e.getTitle())&&x.getDate().equals(e.getDate())&&end(x).equals(end(e))&&category(x).equals(category(e))&&sameAudience(x,e))throw fail(HttpStatus.CONFLICT,"An identical calendar event already exists");
            if(status(e).equals("PUBLISHED")&&status(x).equals("PUBLISHED")&&audiencesOverlap(e,x)){
                if(category(e).equals("SPECIAL_WORKING_DAY")&&CalendarRules.holiday(category(x))&&!Boolean.TRUE.equals(e.getHolidayOverride()))throw fail(HttpStatus.CONFLICT,"Confirm override of an existing holiday");
                if(CalendarRules.holiday(category(e))&&category(x).equals("SPECIAL_WORKING_DAY"))throw fail(HttpStatus.CONFLICT,"Cancel the conflicting special working day before adding this holiday");
            }
        }
    }
    private void notifyAudience(CalendarEntry e,Actor a,String action){if(!Boolean.TRUE.equals(e.getNotifyUsers()))return;for(User u:users.findAll())if(admin(u)&&!Objects.equals(u.getId(),a.id()))notifications.notifyRecipient("USER",u.getId(),a.id(),"Calendar "+action,e.getTitle()+" — "+e.getDate(),"CALENDAR",e.getId());for(Employee employee:employees.findAll())if(active(employee)&&applicable(e,employee.getId(),employee.getDeptId()))notifications.notifyRecipient("EMPLOYEE",employee.getId(),a.id(),"Calendar "+action,e.getTitle()+" — "+e.getDate(),"CALENDAR",e.getId());}
    private void checkVersion(CalendarEntry e,Long version){if(version==null||!Objects.equals(e.getVersion(),version))throw fail(HttpStatus.CONFLICT,"Calendar entry changed. Reload and try again.");}
    private String requestedStatus(CalendarRequest r){String s=r.status()==null?"PUBLISHED":r.status();check(Set.of("DRAFT","PUBLISHED").contains(s),"Invalid status");return s;}
    @Transactional
    public Map<String,Object> create(String principal,CalendarRequest r){Actor a=manager(principal);check(r!=null,"Calendar details required");String key=clean(r.requestKey(),80);check(!key.isBlank(),"Request key is required");String scopedKey=a.id()+":"+key;check(scopedKey.length()<=80,"Request key too long");Optional<CalendarEntry> previous=events.findByRequestKey(scopedKey);if(previous.isPresent())return view(previous.get(),true);CalendarEntry e=new CalendarEntry();apply(e,r);e.setStatus(requestedStatus(r));e.setRequestKey(scopedKey);e.setCreatedById(a.id());e.setCreatedBy(a.name());e.setModifiedBy(a.name());validateConflict(e);duplicateKey(e);events.saveAndFlush(e);audit(a,e.getId(),"CREATE",null,view(e,true));if(status(e).equals("PUBLISHED"))notifyAudience(e,a,"published");return view(e,true);}
    @Transactional
    public Map<String,Object> update(String principal,Long id,CalendarRequest r){Actor a=manager(principal);CalendarEntry e=find(id);check(r!=null,"Calendar details required");checkVersion(e,r.version());check(!status(e).equals("CANCELLED"),"Cancelled events cannot be edited");String prior=status(e),next=requestedStatus(r);check(!prior.equals("PUBLISHED")||next.equals("PUBLISHED"),"Published events cannot become drafts");Map<String,Object> oldView=view(e,true);String before=snapshot(oldView);
        String oldScope=scope(e);List<Long> oldTargets=targets(e);String oldTitle=e.getTitle();
        apply(e,r);e.setStatus(next);if(oldView.equals(view(e,true)))return oldView;e.setModifiedBy(a.name());validateConflict(e);duplicateKey(e);events.saveAndFlush(e);audit(a,id,"UPDATE",before,view(e,true));if(next.equals("PUBLISHED")){
            notifyAudience(e,a,prior.equals("DRAFT")?"published":"updated");
            if(prior.equals("PUBLISHED")&&(!oldScope.equals(scope(e))||!oldTargets.equals(targets(e)))){
                for(Employee employee:employees.findAll())if(active(employee)&&!applicable(e,employee.getId(),employee.getDeptId())&&(oldScope.equals("ALL")||oldScope.equals("USERS")&&oldTargets.contains(employee.getId())||oldScope.equals("DEPARTMENTS")&&oldTargets.contains(employee.getDeptId())))notifications.notifyRecipient("EMPLOYEE",employee.getId(),a.id(),"Calendar availability changed",oldTitle+" is no longer on your calendar.","CALENDAR",null);
            }
        }return view(e,true);}
    @Transactional
    public Map<String,Object> changeStatus(String principal,Long id,Long version,String next){Actor a=manager(principal);CalendarEntry e=find(id);String prior=status(e);if(prior.equals(next))return view(e,true);checkVersion(e,version);check(next.equals("CANCELLED")||prior.equals("DRAFT")&&next.equals("PUBLISHED"),"Invalid status transition");String before=snapshot(view(e,true));e.setStatus(next);e.setModifiedBy(a.name());if(next.equals("PUBLISHED"))validateConflict(e);duplicateKey(e);events.saveAndFlush(e);audit(a,id,next,before,view(e,true));if(next.equals("PUBLISHED")||prior.equals("PUBLISHED"))notifyAudience(e,a,next.toLowerCase(Locale.ROOT));return view(e,true);}
    public record ScheduleRequest(LocalDate effectiveDate,List<String> days,String saturdayMode,Long version){}
    @Transactional(readOnly=true) public List<CalendarSchedule> schedule(String principal){manager(principal);return schedules.findAllByOrderByEffectiveDateAsc();}
    @Transactional public CalendarSchedule saveSchedule(String principal,ScheduleRequest r){Actor a=manager(principal);check(r!=null&&r.effectiveDate()!=null&&!r.effectiveDate().isBefore(today()),"Effective date must be today or later");check(r.days()!=null&&r.days().size()<=7,"Select valid weekly off days");for(String day:r.days()){check(day!=null,"Invalid weekly off day");DayOfWeek.valueOf(day);}check(r.saturdayMode()!=null&&Set.of("NONE","SECOND_FOURTH","FIRST_THIRD","ALTERNATE").contains(r.saturdayMode()),"Invalid Saturday option");CalendarSchedule s=schedules.findById(r.effectiveDate()).orElse(null);String before=s==null?null:snapshot(s);if(s==null){s=new CalendarSchedule();s.effectiveDate=r.effectiveDate();}else if(!Objects.equals(s.version,r.version()))throw fail(HttpStatus.CONFLICT,"Schedule changed. Reload first.");s.days=r.days().stream().distinct().sorted().collect(Collectors.joining(","));s.saturdayMode=r.saturdayMode();s=schedules.saveAndFlush(s);audit(a,null,"WEEKLY_OFF",before,s);return s;}
    @Transactional(readOnly=true) public List<CalendarAudit> history(String principal,int page){manager(principal);check(page>=0&&page<=10000,"Invalid page");return audits.findAllByOrderByIdDesc(PageRequest.of(page,50));}
    @Transactional(readOnly=true) public List<Map<String,Object>> audience(String principal){manager(principal);return employees.findAll().stream().filter(CalendarService::active).map(e->Map.<String,Object>of("id",e.getId(),"name",e.getName(),"deptId",e.getDeptId())).toList();}
    @Transactional public Map<String,Object> publishYear(String principal,int year){
        Actor a=manager(principal);check(year>=1900&&year<=9998,"Invalid year");LocalDate from=LocalDate.of(year,1,1),to=from.plusYears(1).minusDays(1);
        List<CalendarEntry> drafts=events.overlapping(from,to).stream().filter(e->status(e).equals("DRAFT")&&!e.getDate().isBefore(from)&&(CalendarRules.holiday(category(e))||category(e).equals("OPTIONAL_HOLIDAY")||category(e).equals("SPECIAL_WORKING_DAY"))).toList();
        for(CalendarEntry e:drafts){String before=snapshot(view(e,true));e.setStatus("PUBLISHED");e.setModifiedBy(a.name());validateConflict(e);duplicateKey(e);events.saveAndFlush(e);audit(a,e.getId(),"ANNUAL_PUBLISH",before,view(e,true));}
        if(!drafts.isEmpty()){
            for(User u:users.findAll())if(admin(u)&&!Objects.equals(u.getId(),a.id()))notifications.notifyRecipient("USER",u.getId(),a.id(),"Annual calendar published","Holiday calendar changes for "+year+" are available.","CALENDAR",null);
            for(Employee employee:employees.findAll())if(active(employee)&&drafts.stream().anyMatch(e->Boolean.TRUE.equals(e.getNotifyUsers())&&applicable(e,employee.getId(),employee.getDeptId())))notifications.notifyRecipient("EMPLOYEE",employee.getId(),a.id(),"Annual calendar published","Holiday calendar changes for "+year+" are available.","CALENDAR",null);
        }return Map.of("published",drafts.size());
    }
    @Transactional(readOnly=true) public byte[] export(String principal,int year,String format){
        check(year>=1900&&year<=9998,"Invalid year");LocalDate from=LocalDate.of(year,1,1),to=from.plusYears(1).minusDays(1);
        List<List<String>> rows=new ArrayList<>(list(principal,from,to,false).stream().filter(m->"Holiday".equals(m.get("type"))||"SPECIAL_WORKING_DAY".equals(m.get("category"))).map(m->List.of(m.get("title").toString(),m.get("date").toString(),m.get("endDate").toString(),m.get("category").toString())).toList());
        workingDays(principal,from,to).forEach((d,c)->{if(c.equals("WEEKLY_OFF"))rows.add(List.of("Recurring weekly off",d.toString(),d.toString(),c));});rows.sort(Comparator.comparing(r->r.get(1)));
        ReportFiles.Snapshot report=new ReportFiles.Snapshot("Published company holiday calendar — "+year,List.of(),List.of("Title","Start","End","Category"),rows);return switch(format){case "pdf"->ReportFiles.pdf(report);case "xlsx"->ReportFiles.xlsx(report);default->throw fail(HttpStatus.BAD_REQUEST,"Unsupported format");};
    }
}
