package com.hrmsapp.hrms.service;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import com.hrmsapp.hrms.service.AnnouncementRules.Account;
import java.time.*;
import java.util.*;
class MeetingRulesTest {
 private Account user(long id,String role){return new Account("USER",id,role,null,role,null);}
 private Account employee(long id,String role,long dept){return new Account("EMPLOYEE",id,role,"E"+id,role,dept);}
 @Test void permissions(){var a=user(1,"ADMIN");var s=user(2,"SUPERADMIN");var h=employee(1,"HOD",1);var t=employee(2,"TEAM_LEADER",1);var e=employee(3,"EMPLOYEE",1);var other=employee(4,"EMPLOYEE",2);assertTrue(MeetingRules.organizer(a));assertTrue(MeetingRules.organizer(s));assertTrue(MeetingRules.organizer(h));assertFalse(MeetingRules.organizer(t));assertFalse(MeetingRules.organizer(e));assertTrue(MeetingRules.invite(a,s));assertTrue(MeetingRules.invite(a,h));assertTrue(MeetingRules.invite(h,t));assertTrue(MeetingRules.invite(h,e));assertFalse(MeetingRules.invite(h,other));assertFalse(MeetingRules.invite(t,h));assertFalse(MeetingRules.invite(t,e));assertFalse(MeetingRules.invite(e,t));assertFalse(MeetingRules.invite(a,a));assertTrue(MeetingRules.request(e,h));assertFalse(MeetingRules.request(e,t));assertFalse(MeetingRules.request(other,h));}
 @Test void teamLeaderCannotScheduleOrReceiveNewRequests(){var tl=employee(10,"TEAM_LEADER",1);var h=employee(11,"HOD",1);var e=employee(12,"EMPLOYEE",1);var other=employee(13,"EMPLOYEE",2);for(var target:List.of(user(1,"ADMIN"),user(2,"SUPERADMIN"),h,e,other))assertFalse(MeetingRules.invite(tl,target));assertFalse(MeetingRules.organizer(tl));assertFalse(MeetingRules.request(e,tl));assertTrue(MeetingRules.invite(h,tl));assertTrue(MeetingRules.invite(user(1,"ADMIN"),tl));assertTrue(MeetingRules.request(e,h));}
 @Test void identities(){assertEquals("USER:1",MeetingRules.key("ADMIN",1L));assertEquals("EMPLOYEE:1",MeetingRules.key("HOD",1L));assertNotEquals(MeetingRules.key("USER",1L),MeetingRules.key("EMPLOYEE",1L));}
 @Test void validLinks(){assertTrue(MeetingRules.https("https://meet.google.com/example"));assertFalse(MeetingRules.https("javascript:alert(1)"));assertFalse(MeetingRules.https("http://example.com"));assertFalse(MeetingRules.https("https://user@example.com"));assertFalse(MeetingRules.https("https://"));}
 @Test void conflicts(){assertTrue(MeetingRules.overlap(LocalTime.of(9,0),LocalTime.of(11,0),LocalTime.of(10,0),LocalTime.of(12,0)));assertFalse(MeetingRules.overlap(LocalTime.of(9,0),LocalTime.of(10,0),LocalTime.of(10,0),LocalTime.of(11,0)));}
 @Test void recurrence(){LocalDate first=LocalDate.of(2028,1,31);assertEquals(List.of(first,LocalDate.of(2028,2,29),LocalDate.of(2028,3,31)),MeetingRules.recurrence(first,"MONTHLY",3));assertEquals(first.plusWeeks(4),MeetingRules.recurrence(first,"BIWEEKLY",3).get(2));assertThrows(IllegalArgumentException.class,()->MeetingRules.recurrence(first,"DAILY",53));assertThrows(IllegalArgumentException.class,()->MeetingRules.recurrence(first,"QUARTERLY",52));}
}
