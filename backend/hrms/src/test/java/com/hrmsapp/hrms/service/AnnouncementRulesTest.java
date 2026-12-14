package com.hrmsapp.hrms.service;
import java.time.LocalDateTime;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import com.hrmsapp.hrms.service.AnnouncementRules.*;
class AnnouncementRulesTest {
    Account admin=new Account("USER",1L,"Admin",null,"ADMIN",null);
    Account employee=new Account("EMPLOYEE",1L,"Worker","E1","EMPLOYEE",1L);
    Account head=new Account("EMPLOYEE",2L,"Head","E2","HOD",1L);
    Account lead=new Account("EMPLOYEE",3L,"Lead","E3","TEAM_LEADER",2L);
    List<Account> accounts=List.of(admin,employee,head,lead);
    Set<String> matches(Audience scope){return new HashSet<>(accounts.stream().filter(scope::matches).map(Account::key).toList());}
    Audience scope(String mode,Set<Long> depts,Set<String> roles,Set<String> people){return new Audience(mode,depts,roles,people);}
    @Test void entireCompanyAndEmployeeOnly(){assertEquals(Set.of("USER:1","EMPLOYEE:1","EMPLOYEE:2","EMPLOYEE:3"),matches(scope("ALL",Set.of(),Set.of(),Set.of())));assertEquals(Set.of("EMPLOYEE:1"),matches(scope("EMPLOYEES",Set.of(),Set.of(),Set.of())));}
    @Test void departmentAndMultipleDepartments(){assertEquals(Set.of("EMPLOYEE:1","EMPLOYEE:2"),matches(scope("DEPARTMENT",Set.of(1L),Set.of(),Set.of())));assertEquals(Set.of("EMPLOYEE:1","EMPLOYEE:2","EMPLOYEE:3"),matches(scope("DEPARTMENTS",Set.of(1L,2L),Set.of(),Set.of())));}
    @Test void rolesAndIndividualIdCollision(){assertEquals(Set.of("EMPLOYEE:2","EMPLOYEE:3"),matches(scope("ROLES",Set.of(),Set.of("HOD","TEAM_LEADER"),Set.of())));assertEquals(Set.of("EMPLOYEE:2"),matches(scope("ROLES",Set.of(1L),Set.of("HOD","TEAM_LEADER"),Set.of())));assertEquals(Set.of("EMPLOYEE:1"),matches(scope("INDIVIDUALS",Set.of(),Set.of(),Set.of("EMPLOYEE:1"))));assertEquals(Set.of("USER:1"),matches(scope("INDIVIDUALS",Set.of(),Set.of(),Set.of("USER:1"))));}
    @Test void statusesAndAcknowledgementVersions(){LocalDateTime now=LocalDateTime.of(2026,12,14,12,0);assertEquals("EXPIRED",AnnouncementRules.status("PUBLISHED",true,now,now));assertEquals("PUBLISHED",AnnouncementRules.status("PUBLISHED",true,now.plusMinutes(1),now));assertEquals("LEGACY",AnnouncementRules.status(null,true,null,now));assertTrue(AnnouncementRules.acknowledgeCurrent(1,1,now));assertFalse(AnnouncementRules.acknowledgeCurrent(2,1,now));assertFalse(AnnouncementRules.acknowledgeCurrent(1,1,null));}
}
