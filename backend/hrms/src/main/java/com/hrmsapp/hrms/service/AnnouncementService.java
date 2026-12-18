package com.hrmsapp.hrms.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hrmsapp.hrms.dto.AnnouncementRequest;
import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import com.hrmsapp.hrms.service.AnnouncementRules.Account;
import com.hrmsapp.hrms.service.AnnouncementRules.Audience;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.time.*;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AnnouncementService {
    private final AnnouncementRepository announcements;
    private final AnnouncementRecipientRepository recipients;
    private final AnnouncementAttachmentRepository attachments;
    private final AnnouncementAuditRepository audits;

    private final UserRepository users;
    private final EmployeeRepository employees;
    private final NotificationService notifications;
    private final ObjectMapper json;
    private static final Set<String> CATEGORIES=Set.of("GENERAL","HR","MANAGEMENT","HOLIDAY","POLICY","OFFICE_TIMING","URGENT","EVENT","TRAINING","PAYROLL","IT_MAINTENANCE");
    private static final Map<Long,String> DEPARTMENT_LABELS=Map.of(1L,"Sales",2L,"Legal",3L,"Accounts",4L,"Digital",5L,"IT");
    public AnnouncementService(AnnouncementRepository announcements,AnnouncementRecipientRepository recipients,AnnouncementAttachmentRepository attachments,AnnouncementAuditRepository audits,UserRepository users,EmployeeRepository employees,NotificationService notifications,ObjectMapper json){this.announcements=announcements;this.recipients=recipients;this.attachments=attachments;this.audits=audits;this.users=users;this.employees=employees;this.notifications=notifications;this.json=json;}
    public static LocalDateTime now(){return LocalDateTime.now(ZoneId.of("Asia/Kolkata"));}
    private static ResponseStatusException fail(HttpStatus status,String reason){return new ResponseStatusException(status,reason);}
    private static void check(boolean ok,String reason){if(!ok)throw fail(HttpStatus.BAD_REQUEST,reason);}
    private static Account account(User u){return new Account("USER",u.getId(),u.getName(),null,AnnouncementRules.normalizeRole(u.getRole()),null);}
    private static Account account(Employee e){return new Account("EMPLOYEE",e.getId(),e.getName(),e.getEmployeeId(),AnnouncementRules.normalizeRole(e.getRole()),e.getDeptId());}
    private static boolean eligible(Employee e){return e.isActive()&&"APPROVED".equalsIgnoreCase(e.getRegStatus())&&e.getDeptId()!=null&&e.getDeptId()>0&&Set.of("HOD","TEAM_LEADER","EMPLOYEE").contains(AnnouncementRules.normalizeRole(e.getRole()));}
    private static boolean eligible(User u){return u.isActive()&&account(u).admin();}
    private Account actor(String principal){
        if(principal==null)throw fail(HttpStatus.UNAUTHORIZED,"Login required");
        if(principal.startsWith("emp:"))return employees.findById(Long.valueOf(principal.substring(4))).filter(AnnouncementService::eligible).map(AnnouncementService::account).orElseThrow(()->fail(HttpStatus.FORBIDDEN,"Account unavailable"));
        return users.findByEmailIgnoreCase(principal).filter(AnnouncementService::eligible).map(AnnouncementService::account).orElseThrow(()->fail(HttpStatus.FORBIDDEN,"Account unavailable"));
    }
    private Account manager(String principal){Account a=actor(principal);if(!a.admin())throw fail(HttpStatus.FORBIDDEN,"Only Admin and Super Admin can manage announcements");return a;}
    private List<Account> accounts(){List<Account> out=new ArrayList<>();users.findAll().stream().filter(AnnouncementService::eligible).map(AnnouncementService::account).forEach(out::add);employees.findAll().stream().filter(AnnouncementService::eligible).map(AnnouncementService::account).forEach(out::add);return out;}
    private Set<Long> departments(){return employees.findAll().stream().map(Employee::getDeptId).filter(Objects::nonNull).filter(d->d>0).collect(Collectors.toSet());}
    private static String departmentName(Long id){return id==null?"—":DEPARTMENT_LABELS.getOrDefault(id,"Department #"+id);}
    private static <T> Set<T> set(List<T> list){if(list==null)return Set.of();check(list.size()<=10000&&list.stream().noneMatch(Objects::isNull),"Invalid audience selections");return new LinkedHashSet<>(list);}
    private static Set<String> split(String value){return value==null||value.isBlank()?Set.of():new LinkedHashSet<>(Arrays.asList(value.split(",")));}
    private static String csv(Collection<?> values){return values.stream().map(Object::toString).sorted().collect(Collectors.joining(","));}
    private static Audience audience(Announcement a){return new Audience(a.getAudience(),split(a.departmentIds).stream().map(Long::valueOf).collect(Collectors.toSet()),split(a.audienceRoles),split(a.individualKeys));}
    private Audience audience(AnnouncementRequest r,boolean strict){
        check(r!=null,"Audience details required");String mode=r.audience()==null?"ALL":r.audience();check(AnnouncementRules.AUDIENCES.contains(mode),"Select a valid audience");
        Set<Long> deps=set(r.departmentIds());Set<String> roles=set(r.roles());Set<String> keys=set(r.individualKeys());
        check(AnnouncementRules.ROLES.containsAll(roles),"Invalid role selection");check(keys.stream().allMatch(k->k.matches("(USER|EMPLOYEE):[1-9][0-9]{0,18}")),"Invalid account selection");
        if(!Set.of("DEPARTMENT","DEPARTMENTS","ROLES").contains(mode))deps=Set.of();
        if(!mode.equals("ROLES"))roles=Set.of();if(!mode.equals("INDIVIDUALS"))keys=Set.of();
        check(departments().containsAll(deps),"Unknown department");
        if(strict){check(!mode.equals("DEPARTMENT")||deps.size()==1,"Select one department");check(!mode.equals("DEPARTMENTS")||!deps.isEmpty(),"Select departments");check(!mode.equals("ROLES")||!roles.isEmpty(),"Select roles");check(!mode.equals("INDIVIDUALS")||!keys.isEmpty(),"Select individuals");}
        return new Audience(mode,deps,roles,keys);
    }
    private static String status(Announcement a){return AnnouncementRules.status(a.status,a.isActive(),a.expiresAt,now());}
    private static boolean activePublished(Announcement a){return status(a).equals("PUBLISHED");}
    private static boolean recipientStatus(Announcement a){return Set.of("PUBLISHED","EXPIRED","ARCHIVED","CANCELLED").contains(status(a))&&a.publishedAt!=null;}
    private Announcement find(Long id){return announcements.findById(id).orElseThrow(()->fail(HttpStatus.NOT_FOUND,"Announcement not found"));}
    private Announcement lock(Long id){return announcements.lock(id).orElseThrow(()->fail(HttpStatus.NOT_FOUND,"Announcement not found"));}
    private void version(Announcement a,Long v){if(v==null||!Objects.equals(a.getVersion(),v))throw fail(HttpStatus.CONFLICT,"Announcement changed. Refresh before editing.");}
    private Optional<AnnouncementRecipient> membership(Announcement a,Account actor){if(!recipientStatus(a)||!audience(a).matches(actor))return Optional.empty();return recipients.findByAnnouncementIdAndAccountTypeAndAccountId(a.getId(),actor.type(),actor.id()).filter(r->r.enabled);}
    private AnnouncementRecipient authorized(Announcement a,Account actor){return membership(a,actor).orElseThrow(()->fail(HttpStatus.NOT_FOUND,"Announcement not found"));}
    private static Map<String,Object> map(Object... entries){Map<String,Object> m=new LinkedHashMap<>();for(int i=0;i<entries.length;i+=2)m.put((String)entries[i],entries[i+1]);return m;}
    private Map<String,Object> view(Announcement a,boolean admin,AnnouncementRecipient r,boolean detail){
        Map<String,Object> m=map("id",a.getId(),"title",a.getTitle(),"message",detail?a.getMessage():a.getMessage().substring(0,Math.min(240,a.getMessage().length())),"category",a.category==null?"GENERAL":a.category,"priority",a.getPriority(),"status",status(a),"createdBy",a.getCreatedBy(),"createdByRole",a.getCreatedByRole(),"createdAt",a.getCreatedAt(),"updatedAt",a.getUpdatedAt(),"publishedBy",a.publishedBy,"publishedByRole",a.publishedByRole,"publishedAt",a.publishedAt,"expiresAt",a.expiresAt,"contentRevision",a.contentRevision,"attachments",attachments.metadata(a.getId()).stream().map(f->map("id",f.getId(),"fileName",f.getFileName(),"contentType",f.getContentType(),"fileSize",f.getFileSize())).toList(),"cancellationReason",a.cancellationReason);
        if(r!=null)m.put("readAt",r.readAt);
        if(admin){Audience scope=audience(a);m.putAll(map("audience",a.getAudience(),"departmentIds",scope.departments(),"roles",scope.roles(),"individualKeys",scope.individuals(),"scheduledAt",a.scheduledAt,"version",a.getVersion(),"modifiedBy",a.modifiedBy,"cancelledAt",a.cancelledAt,"cancelledById",a.cancelledById));m.putAll(stats(a,false));}
        return m;
    }
    private Map<String,Object> stats(Announcement a,boolean details){
        List<AnnouncementRecipient> all=recipients.findByAnnouncementId(a.getId());Map<String,Account> eligible=accounts().stream().collect(Collectors.toMap(Account::key,x->x,(x,y)->x));
        List<AnnouncementRecipient> current=all.stream().filter(r->r.enabled).filter(r->{Account x=eligible.get(r.accountType+":"+r.accountId);return x!=null&&audience(a).matches(x);}).toList();
        long read=current.stream().filter(r->r.readAt!=null).count();int n=current.size();
        Map<String,Object> m=map("recipientCount",n,"historicalRecipientCount",all.size(),"notificationCount",all.stream().mapToInt(r->r.notificationCount).sum(),"readCount",read,"unreadCount",n-read,"readPercentage",n==0?0:100.0*read/n);
        if(details){m.put("recipients",all.stream().map(r->map("accountType",r.accountType,"accountId",r.accountId,"name",r.name,"employeeCode",r.employeeCode,"department",departmentName(r.departmentId),"role",r.role,"enabled",current.contains(r),"readAt",r.readAt,"notificationCount",r.notificationCount)).toList());}return m;
    }
    private String snapshot(Announcement a){try{return json.writeValueAsString(view(a,true,null,true));}catch(Exception e){throw new IllegalStateException("Unable to record announcement history",e);}}
    private void audit(Announcement a,Account actor,String action,String before){AnnouncementAudit h=new AnnouncementAudit();h.announcementId=a.getId();h.actorId=actor==null?null:actor.id();h.actorName=actor==null?"Scheduler":actor.name();h.action=action;h.occurredAt=now();h.beforeValue=before;h.afterValue=snapshot(a);audits.save(h);}
    private static String clean(String s,int max){String v=s==null?"":s.trim();check(v.length()<=max,"Text exceeds maximum length of "+max);return v;}
    private void apply(Announcement a,AnnouncementRequest r){
        check(r!=null,"Announcement details required");a.setTitle(clean(r.title(),200));a.setMessage(clean(r.message(),5000));String priority=r.priority()==null?"NORMAL":r.priority();check(Set.of("NORMAL","IMPORTANT","URGENT").contains(priority),"Invalid priority");a.setPriority(priority);
        String category=r.category()==null?"GENERAL":r.category();check(CATEGORIES.contains(category),"Invalid category");a.category=category;
        Audience scope=audience(r,false);a.setAudience(scope.mode());a.departmentIds=csv(scope.departments());a.audienceRoles=csv(scope.roles());a.individualKeys=csv(scope.individuals());
        // Keep previously committed publication and expiry dates on legacy records.
        if (!"SCHEDULED".equals(a.status)) a.scheduledAt=null;
        if (!"SCHEDULED".equals(a.status) && !"PUBLISHED".equals(a.status)) a.expiresAt=null;
        a.pinned=false;
        a.acknowledgementRequired=false;
        a.acknowledgementDeadline=null;
        a.futureEligible=false;
    }
    private void ready(Announcement a,LocalDateTime start){
        check(!a.getTitle().isBlank()&&!a.getMessage().isBlank(),"Title and message are required");Audience scope=audience(a);check(AnnouncementRules.AUDIENCES.contains(scope.mode()),"Choose an audience");check(departments().containsAll(scope.departments()),"Unknown department");
        check(!scope.mode().equals("DEPARTMENT")||scope.departments().size()==1,"Select one department");check(!scope.mode().equals("DEPARTMENTS")||!scope.departments().isEmpty(),"Select departments");check(!scope.mode().equals("ROLES")||!scope.roles().isEmpty(),"Select roles");check(!scope.mode().equals("INDIVIDUALS")||!scope.individuals().isEmpty(),"Select individuals");
        check(a.expiresAt==null||a.expiresAt.isAfter(start),"Expiry must be after publication");
    }
    private void modified(Announcement a,Account actor){a.modifiedById=actor.id();a.modifiedBy=actor.name();a.touch();}
    private void deliver(Announcement a,AnnouncementRecipient r,Long sender,String label){if("USER".equals(r.accountType)&&Objects.equals(r.accountId,sender))return;if(notifications.notifyRecipient(r.accountType,r.accountId,sender,label+": "+a.getTitle(),(a.category==null?"GENERAL":a.category)+" • "+a.getPriority()+" • "+a.publishedBy+" • "+a.publishedAt,"ANNOUNCEMENT",a.getId()))r.notificationCount++;}
    /** Caller holds the announcement write lock; publication and notifications share one transaction. */
    private void reconcile(Announcement a,Account actor,boolean includeNew,boolean update,boolean revoke){
        List<AnnouncementRecipient> old=recipients.findByAnnouncementId(a.getId());Map<String,AnnouncementRecipient> byKey=old.stream().collect(Collectors.toMap(r->r.accountType+":"+r.accountId,r->r));
        List<Account> matches=accounts().stream().filter(audience(a)::matches).toList();Set<String> keys=matches.stream().map(Account::key).collect(Collectors.toSet());
        if(revoke)for(AnnouncementRecipient r:old)if(r.enabled&&!keys.contains(r.accountType+":"+r.accountId)){r.enabled=false;recipients.save(r);}
        for(Account x:matches){AnnouncementRecipient r=byKey.get(x.key());boolean fresh=r==null||!r.enabled;if(fresh&&!includeNew)continue;if(r==null){r=new AnnouncementRecipient();r.announcementId=a.getId();r.accountType=x.type();r.accountId=x.id();}if(fresh){r.enabled=true;r.deliveredAt=now();r.name=x.name();r.employeeCode=x.employeeCode();r.role=x.role();r.departmentId=x.departmentId();deliver(a,r,actor.id(),"Announcement");}else if(update)deliver(a,r,actor.id(),"Announcement updated");if(fresh||update)recipients.save(r);}
    }
    @Transactional(readOnly=true) public Map<String,Object> options(String principal){manager(principal);List<Account> all=accounts();return map("departments",departments().stream().sorted().map(id->map("id",id,"name",departmentName(id))).toList(),"accounts",all.stream().map(x->map("key",x.key(),"name",x.name(),"employeeCode",x.employeeCode(),"role",x.role(),"department",departmentName(x.departmentId()))).toList());}
    @Transactional(readOnly=true) public Map<String,Object> preview(String principal,AnnouncementRequest r){manager(principal);Audience scope=audience(r,true);return map("recipientCount",accounts().stream().filter(scope::matches).count());}
    @Transactional(readOnly=true) public List<Map<String,Object>> management(String principal){manager(principal);return announcements.findAllByOrderByCreatedAtDescIdDesc().stream().map(a->view(a,true,null,false)).toList();}
    @Transactional(readOnly=true) public List<Map<String,Object>> inbox(String principal){Account a=actor(principal);List<Map<String,Object>> out=new ArrayList<>();for(AnnouncementRecipient r:recipients.findByAccountTypeAndAccountIdAndEnabledTrue(a.type(),a.id()))announcements.findById(r.announcementId).filter(x->recipientStatus(x)&&audience(x).matches(a)).ifPresent(x->out.add(view(x,false,r,false)));out.sort(Comparator.comparing(m->(LocalDateTime)m.get("publishedAt"),Comparator.nullsLast(Comparator.reverseOrder())));return out;}
    @Transactional(readOnly=true) public Map<String,Object> count(String principal){List<Map<String,Object>> list=inbox(principal);return map("count",list.stream().filter(m->"PUBLISHED".equals(m.get("status"))).count(),"unread",list.stream().filter(m->"PUBLISHED".equals(m.get("status"))&&m.get("readAt")==null).count());}
    @Transactional(readOnly=true) public Map<String,Object> detail(String principal,Long id,boolean management){Account a=actor(principal);Announcement x=find(id);if(management){if(!a.admin())throw fail(HttpStatus.FORBIDDEN,"Management access denied");return view(x,true,null,true);}return view(x,false,authorized(x,a),true);}
    @Transactional public Map<String,Object> create(String principal,AnnouncementRequest r){Account a=manager(principal);check(r!=null,"Announcement required");String key=clean(r.requestKey(),50);check(key.matches("[A-Za-z0-9-]{16,50}"),"Creation request key is required");String stored=a.id()+":"+key;Optional<Announcement> existing=announcements.findByRequestKey(stored);if(existing.isPresent())return view(existing.get(),true,null,true);Announcement x=new Announcement();apply(x,r);x.setCreatedById(a.id());x.setCreatedBy(a.name());x.setCreatedByRole(a.role());x.status="DRAFT";x.contentRevision=1;x.requestKey=stored;modified(x,a);announcements.saveAndFlush(x);audit(x,a,"CREATE_DRAFT",null);return view(x,true,null,true);}
    @Transactional public Map<String,Object> edit(String principal,Long id,AnnouncementRequest r){Account a=manager(principal);Announcement x=lock(id);check(r!=null,"Announcement required");version(x,r.version());String state=status(x);check(Set.of("DRAFT","LEGACY","SCHEDULED","PUBLISHED").contains(state),"Announcement is no longer editable");String before=snapshot(x);Audience previous=audience(x);String previousTitle=x.getTitle(),previousMessage=x.getMessage();apply(x,r);modified(x,a);if(state.equals("LEGACY")){x.status="DRAFT";x.contentRevision=1;}
        if(state.equals("SCHEDULED")){check(x.scheduledAt!=null&&x.scheduledAt.isAfter(now()),"Choose a future publication time");ready(x,x.scheduledAt);x.publishedById=a.id();x.publishedBy=a.name();x.publishedByRole=a.role();}
        if(state.equals("PUBLISHED")){ready(x,now());check(accounts().stream().anyMatch(audience(x)::matches),"No eligible recipients");boolean changed=!previous.equals(audience(x));boolean revision=Boolean.TRUE.equals(r.notifyUpdate())||!Objects.equals(previousTitle,x.getTitle())||!Objects.equals(previousMessage,x.getMessage());if(revision)x.contentRevision=(x.contentRevision==null?1:x.contentRevision)+1;reconcile(x,a,changed,Boolean.TRUE.equals(r.notifyUpdate()),changed);}
        announcements.saveAndFlush(x);audit(x,a,"EDIT",before);return view(x,true,null,true);}
    private void publishInternal(Announcement x,Account a,boolean recovery){if ("DRAFT".equals(x.status)) {
            x.scheduledAt=null;
            x.expiresAt=null;
        }
        x.pinned=false;
        x.acknowledgementRequired=false;
        x.acknowledgementDeadline=null;
        x.futureEligible=false;
        ready(x,recovery?x.scheduledAt:now());check(accounts().stream().anyMatch(audience(x)::matches),"No eligible recipients");x.status="PUBLISHED";x.setActive(true);x.publishedAt=now();x.publishedById=a.id();x.publishedBy=a.name();x.publishedByRole=a.role();modified(x,a);announcements.saveAndFlush(x);reconcile(x,a,true,false,false);}
    @Transactional public Map<String,Object> publish(String principal,Long id,Long v){Account a=manager(principal);Announcement x=lock(id);if(activePublished(x))return view(x,true,null,true);version(x,v);check(Set.of("DRAFT","SCHEDULED").contains(status(x)),"Only drafts and scheduled announcements can be published");String before=snapshot(x);publishInternal(x,a,false);audit(x,a,"PUBLISH",before);return view(x,true,null,true);}

    @Transactional public Map<String,Object> changeStatus(String principal,Long id,Long v,String next,String reason,boolean notify){Account a=manager(principal);Announcement x=lock(id);version(x,v);String state=status(x);check(!state.equals(next),"Announcement already "+next.toLowerCase(Locale.ROOT));check(next.equals("CANCELLED")?Set.of("DRAFT","SCHEDULED","PUBLISHED","LEGACY").contains(state):Set.of("PUBLISHED","EXPIRED","CANCELLED").contains(state),"Invalid status transition");String before=snapshot(x);if(next.equals("CANCELLED")){x.cancelledById=a.id();x.cancelledAt=now();x.cancellationReason=clean(reason,500);if(notify&&state.equals("PUBLISHED"))for(AnnouncementRecipient r:recipients.findByAnnouncementId(id))if(r.enabled&&accounts().stream().anyMatch(q->q.key().equals(r.accountType+":"+r.accountId)&&audience(x).matches(q))){deliver(x,r,a.id(),"Announcement cancelled");recipients.save(r);}}x.status=next;x.setActive(false);x.pinned=false;modified(x,a);announcements.saveAndFlush(x);audit(x,a,next,before);return view(x,true,null,true);}
    @Transactional public Map<String,Object> markRead(String principal,Long id){Account a=actor(principal);Announcement x=lock(id);AnnouncementRecipient r=authorized(x,a);if(r.readAt==null){r.readAt=now();recipients.save(r);}return view(x,false,r,true);}

    @Transactional(readOnly=true) public Map<String,Object> statistics(String principal,Long id){manager(principal);return stats(find(id),true);}
    @Transactional(readOnly=true) public List<AnnouncementAudit> history(String principal,Long id){manager(principal);find(id);return audits.findByAnnouncementIdOrderByIdDesc(id);}

    @Transactional public Map<String,Object> addAttachment(String principal,Long id,MultipartFile file){Account a=manager(principal);Announcement x=lock(id);check(Set.of("DRAFT","SCHEDULED","PUBLISHED").contains(status(x)),"Attachments cannot be changed in this status");List<AnnouncementAttachmentRepository.Metadata> existing=attachments.metadata(id);check(existing.size()<5,"Maximum five attachments");check(file!=null&&!file.isEmpty()&&file.getSize()<=10L*1024*1024&&existing.stream().mapToLong(AnnouncementAttachmentRepository.Metadata::getFileSize).sum()+file.getSize()<=50L*1024*1024,"Attachment exceeds size limit");String before=snapshot(x);try{AnnouncementAttachment f=new AnnouncementAttachment();f.announcementId=id;f.fileName=EvidenceRules.fileName(file.getOriginalFilename());f.fileData=file.getBytes();f.contentType=AnnouncementFileRules.check(f.fileName,f.fileData);f.fileSize=f.fileData.length;attachments.saveAndFlush(f);modified(x,a);if(activePublished(x))x.contentRevision++;announcements.saveAndFlush(x);audit(x,a,"ADD_ATTACHMENT",before);return view(x,true,null,true);}catch(IOException e){throw fail(HttpStatus.BAD_REQUEST,"Unable to read attachment");}}
    @Transactional public Map<String,Object> removeAttachment(String principal,Long id,Long fileId){Account a=manager(principal);Announcement x=lock(id);check(Set.of("DRAFT","SCHEDULED","PUBLISHED").contains(status(x)),"Attachments cannot be changed in this status");String before=snapshot(x);AnnouncementAttachment f=attachments.findByIdAndAnnouncementId(fileId,id).orElseThrow(()->fail(HttpStatus.NOT_FOUND,"Attachment not found"));attachments.delete(f);attachments.flush();modified(x,a);if(activePublished(x))x.contentRevision++;announcements.saveAndFlush(x);audit(x,a,"REMOVE_ATTACHMENT",before);return view(x,true,null,true);}
    @Transactional(readOnly=true) public AnnouncementAttachment download(String principal,Long id,Long fileId){Account a=actor(principal);Announcement x=find(id);if(!a.admin())authorized(x,a);return attachments.findByIdAndAnnouncementId(fileId,id).orElseThrow(()->fail(HttpStatus.NOT_FOUND,"Attachment not found"));}
    @Transactional(readOnly=true) public List<Long> due(){return announcements.due(now());}
    @Transactional public void processDue(Long id){Announcement x=lock(id);String state=status(x);if(state.equals("EXPIRED")&&"PUBLISHED".equals(x.status)){String before=snapshot(x);x.status="EXPIRED";x.pinned=false;x.setActive(false);announcements.saveAndFlush(x);audit(x,null,"EXPIRE",before);return;}
        if(state.equals("SCHEDULED")&&x.scheduledAt!=null&&!x.scheduledAt.isAfter(now())){Optional<Account> a=users.findById(x.publishedById).filter(AnnouncementService::eligible).map(AnnouncementService::account);if(a.isEmpty())return;String before=snapshot(x);if(x.expiresAt!=null&&!x.expiresAt.isAfter(now())){x.status="EXPIRED";x.setActive(false);announcements.saveAndFlush(x);audit(x,null,"EXPIRE_UNPUBLISHED",before);return;}publishInternal(x,a.get(),true);audit(x,a.get(),"SCHEDULED_PUBLISH",before);}
    }
}
