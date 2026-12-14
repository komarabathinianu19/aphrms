package com.hrmsapp.hrms.service;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import java.time.LocalDate;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class CalendarServiceTest {
    CalendarRepository events=mock(CalendarRepository.class);
    UserRepository users=mock(UserRepository.class);
    EmployeeRepository employees=mock(EmployeeRepository.class);
    CalendarScheduleRepository schedules=mock(CalendarScheduleRepository.class);
    CalendarService service=new CalendarService(events,users,employees,mock(NotificationService.class),schedules,mock(CalendarAuditRepository.class),new ObjectMapper().findAndRegisterModules());
    LocalDate day=LocalDate.of(2026,12,15);
    void employee(long id,long dept,String role){Employee e=mock(Employee.class);when(e.getId()).thenReturn(id);when(e.getDeptId()).thenReturn(dept);when(e.isActive()).thenReturn(true);when(e.getRegStatus()).thenReturn("APPROVED");when(e.getRole()).thenReturn(role);when(employees.findById(id)).thenReturn(Optional.of(e));}
    void administrator(String email,String role){User u=mock(User.class);when(u.getId()).thenReturn(1L);when(u.getEmail()).thenReturn(email);when(u.getRole()).thenReturn(role);when(u.isActive()).thenReturn(true);when(users.findByEmailIgnoreCase(email)).thenReturn(Optional.of(u));}
    CalendarEntry event(String status,String scope,String targets){CalendarEntry e=new CalendarEntry();e.setTitle("Test");e.setDate(day);e.setType("Holiday");e.setStatus(status);e.setScope(scope);e.setTargetIds(targets);return e;}
    @Test void allThreeEmployeeRolesCannotMutate(){employee(1,1,"Employee");employee(2,1,"Team Leader");employee(3,1,"Department Head");for(long id=1;id<=3;id++){String p="emp:"+id;assertEquals(403,assertThrows(ResponseStatusException.class,()->service.create(p,null)).getStatusCode().value());assertEquals(403,assertThrows(ResponseStatusException.class,()->service.update(p,1L,null)).getStatusCode().value());assertEquals(403,assertThrows(ResponseStatusException.class,()->service.changeStatus(p,1L,0L,"CANCELLED")).getStatusCode().value());assertEquals(403,assertThrows(ResponseStatusException.class,()->service.history(p,0)).getStatusCode().value());}}
    @Test void scopedAndDraftEventsDoNotLeak(){employee(1,1,"Employee");employee(2,2,"Employee");CalendarEntry draft=event("DRAFT","ALL",null),restricted=event("PUBLISHED","DEPARTMENTS","1");when(events.overlapping(day,day)).thenReturn(List.of(draft,restricted));assertEquals(1,service.list("emp:1",day,day,true).size());assertTrue(service.list("emp:2",day,day,true).isEmpty());when(events.findById(9L)).thenReturn(Optional.of(restricted));assertEquals(404,assertThrows(ResponseStatusException.class,()->service.detail("emp:2",9L)).getStatusCode().value());}
    @Test void bothAdminRolesCanReadDrafts(){administrator("a@test","ADMIN");administrator("s@test","SUPERADMIN");when(events.overlapping(day,day)).thenReturn(List.of(event("DRAFT","ALL",null)));assertEquals(1,service.list("a@test",day,day,true).size());assertEquals(1,service.list("s@test",day,day,true).size());}
}
