package com.hrmsapp.hrms.service;
import java.time.*;
import java.util.*;
public final class AnnouncementRules {
 private AnnouncementRules(){}
 public static final Set<String> AUDIENCES=Set.of("ALL","EMPLOYEES","DEPARTMENT","DEPARTMENTS","ROLES","INDIVIDUALS");
 public static final Set<String> ROLES=Set.of("ADMIN","SUPERADMIN","HOD","TEAM_LEADER","EMPLOYEE");
 public static String normalizeRole(String role){if(role==null)return "";return switch(role.trim().toUpperCase(Locale.ROOT).replace(' ','_')){case "DEPARTMENT_HEAD"->"HOD";case "SUPER_ADMIN"->"SUPERADMIN";default->role.trim().toUpperCase(Locale.ROOT).replace(' ','_');};}
 public record Account(String type,Long id,String name,String employeeCode,String role,Long departmentId){public String key(){return type+":"+id;} public boolean admin(){return type.equals("USER")&&Set.of("ADMIN","SUPERADMIN").contains(role);}}
 public record Audience(String mode,Set<Long> departments,Set<String> roles,Set<String> individuals){
  public boolean matches(Account a){return switch(mode){case "ALL"->true;case "EMPLOYEES"->a.type().equals("EMPLOYEE")&&a.role().equals("EMPLOYEE");case "DEPARTMENT","DEPARTMENTS"->a.type().equals("EMPLOYEE")&&a.departmentId()!=null&&departments.contains(a.departmentId());case "ROLES"->roles.contains(a.role())&&(departments.isEmpty()||(a.departmentId()!=null&&departments.contains(a.departmentId())));case "INDIVIDUALS"->individuals.contains(a.key());default->false;};}
 }
 public static String status(String stored,boolean active,LocalDateTime expires,LocalDateTime now){if(stored==null)return active?"LEGACY":"CANCELLED";if(stored.equals("PUBLISHED")&&expires!=null&&!expires.isAfter(now))return "EXPIRED";return stored;}
 public static boolean acknowledgeCurrent(Integer revision,Integer acknowledgedRevision,LocalDateTime timestamp){return timestamp!=null&&Objects.equals(revision,acknowledgedRevision);}
}
