package com.hrmsapp.hrms.service;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import com.hrmsapp.hrms.dto.AnnouncementRequest;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;
import java.time.LocalDateTime;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class AnnouncementServiceTest {
    AnnouncementRepository announcements=mock(AnnouncementRepository.class);
    AnnouncementRecipientRepository recipients=mock(AnnouncementRecipientRepository.class);
    AnnouncementAttachmentRepository attachments=mock(AnnouncementAttachmentRepository.class);
    AnnouncementAuditRepository audits=mock(AnnouncementAuditRepository.class);
    AnnouncementAcknowledgementRepository acknowledgements=mock(AnnouncementAcknowledgementRepository.class);
    UserRepository users=mock(UserRepository.class);
    EmployeeRepository employees=mock(EmployeeRepository.class);
    NotificationService notifications=mock(NotificationService.class);
    AnnouncementService service=new AnnouncementService(announcements,recipients,attachments,audits,acknowledgements,users,employees,notifications,new ObjectMapper().findAndRegisterModules());
    User admin(String email,long id,String role){User a=mock(User.class);when(a.getId()).thenReturn(id);when(a.getName()).thenReturn(role);when(a.getRole()).thenReturn(role);when(a.isActive()).thenReturn(true);when(users.findByEmailIgnoreCase(email)).thenReturn(Optional.of(a));return a;}
    Employee emp(long id,long dept,String role,boolean active,String approval){Employee e=mock(Employee.class);when(e.getId()).thenReturn(id);when(e.getDeptId()).thenReturn(dept);when(e.getName()).thenReturn("Employee "+id);when(e.getEmployeeId()).thenReturn("E"+id);when(e.getRole()).thenReturn(role);when(e.isActive()).thenReturn(active);when(e.getRegStatus()).thenReturn(approval);when(employees.findById(id)).thenReturn(Optional.of(e));return e;}
    Announcement event(String state,String scope){Announcement a=new Announcement();a.setId(7L);a.setVersion(0L);a.setTitle("Holiday");a.setMessage("Notice");a.setCreatedById(1L);a.setCreatedBy("Admin");a.setCreatedByRole("ADMIN");a.setAudience(scope);a.status=state;a.category="HOLIDAY";a.contentRevision=1;if(state.equals("PUBLISHED"))a.publishedAt=LocalDateTime.now();when(announcements.findById(7L)).thenReturn(Optional.of(a));when(announcements.lock(7L)).thenReturn(Optional.of(a));return a;}
    AnnouncementRequest request(String scope,List<Long> depts){return new AnnouncementRequest("Holiday","Notice",scope,"NORMAL",0L,"HOLIDAY",depts,List.of(),List.of(),null,null,false,false,null,false,false,"request-key-12345678");}
    @Test void ordinaryRolesCannotManage(){for(String role:List.of("Employee","Team Leader","Department Head")){emp(1,1,role,true,"APPROVED");assertEquals(403,assertThrows(ResponseStatusException.class,()->service.create("emp:1",null)).getStatusCode().value());assertEquals(403,assertThrows(ResponseStatusException.class,()->service.edit("emp:1",7L,null)).getStatusCode().value());assertEquals(403,assertThrows(ResponseStatusException.class,()->service.publish("emp:1",7L,0L)).getStatusCode().value());assertEquals(403,assertThrows(ResponseStatusException.class,()->service.statistics("emp:1",7L)).getStatusCode().value());}}
    @Test void previewIncludesEligibleDepartmentRolesOnly(){User admin=admin("a@test",1,"ADMIN");when(users.findAll()).thenReturn(List.of(admin));List<Employee> staff = List.of(
    emp(1,1,"Employee",true,"APPROVED"),
    emp(2,1,"Team Leader",true,"APPROVED"),
    emp(3,1,"Department Head",true,"APPROVED"),
    emp(4,2,"Employee",true,"APPROVED"),
    emp(5,1,"Employee",false,"APPROVED"),
    emp(6,1,"Employee",true,"PENDING")
);
when(employees.findAll()).thenReturn(staff);assertEquals(3L,service.preview("a@test",request("DEPARTMENT",List.of(1L))).get("recipientCount"));assertEquals(5L,service.preview("a@test",request("ALL",List.of())).get("recipientCount"));}
    @Test void draftAndRestrictedDetailAndAttachmentsArePrivate(){emp(1,1,"Employee",true,"APPROVED");Announcement a=event("DRAFT","ALL");assertEquals(404,assertThrows(ResponseStatusException.class,()->service.detail("emp:1",7L,false)).getStatusCode().value());assertEquals(403,assertThrows(ResponseStatusException.class,()->service.detail("emp:1",7L,true)).getStatusCode().value());a.status="PUBLISHED";a.publishedAt=LocalDateTime.now();a.setAudience("DEPARTMENT");a.departmentIds="2";assertEquals(404,assertThrows(ResponseStatusException.class,()->service.detail("emp:1",7L,false)).getStatusCode().value());assertEquals(404,assertThrows(ResponseStatusException.class,()->service.download("emp:1",7L,1L)).getStatusCode().value());verifyNoInteractions(attachments);}
    @Test void publicationNotifiesEmployeeWithSameIdAsPublisherAndDoesNotRepeat(){User a=admin("a@test",1,"ADMIN"),s=admin("s@test",2,"SUPERADMIN");Employee e=emp(1,1,"Employee",true,"APPROVED");when(users.findAll()).thenReturn(List.of(a,s));when(employees.findAll()).thenReturn(List.of(e));Announcement x=event("DRAFT","ALL");List<AnnouncementRecipient> delivered=new ArrayList<>();when(recipients.findByAnnouncementId(7L)).thenAnswer(i->new ArrayList<>(delivered));when(recipients.save(any(AnnouncementRecipient.class))).thenAnswer(i->{AnnouncementRecipient r=i.getArgument(0);if(!delivered.contains(r))delivered.add(r);return r;});when(notifications.notifyRecipient(anyString(),anyLong(),anyLong(),anyString(),anyString(),eq("ANNOUNCEMENT"),eq(7L))).thenReturn(true);service.publish("a@test",7L,0L);service.publish("s@test",7L,0L);assertEquals("PUBLISHED",x.status);assertEquals(3,delivered.size());verify(notifications,times(1)).notifyRecipient(eq("EMPLOYEE"),eq(1L),eq(1L),anyString(),anyString(),eq("ANNOUNCEMENT"),eq(7L));verify(notifications,times(1)).notifyRecipient(eq("USER"),eq(2L),eq(1L),anyString(),anyString(),eq("ANNOUNCEMENT"),eq(7L));verify(notifications,never()).notifyRecipient(eq("USER"),eq(1L),anyLong(),anyString(),anyString(),anyString(),anyLong());}
    @Test void bothAdministratorsCanReadSameDraft(){admin("a@test",1,"ADMIN");admin("s@test",2,"SUPERADMIN");event("DRAFT","ALL");assertEquals("DRAFT",service.detail("a@test",7L,true).get("status"));assertEquals("DRAFT",service.detail("s@test",7L,true).get("status"));}
}
