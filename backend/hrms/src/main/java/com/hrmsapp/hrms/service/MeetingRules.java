package com.hrmsapp.hrms.service;
import java.net.URI;
import java.time.*;
import java.util.*;
import com.hrmsapp.hrms.service.AnnouncementRules.Account;
public final class MeetingRules {
 private MeetingRules(){}
 public static boolean organizer(Account a){return a.admin()||a.type().equals("EMPLOYEE")&&a.role().equals("HOD");}
 public static boolean invite(Account a,Account b){return organizer(a)&&!a.key().equals(b.key())&&(a.admin()||a.type().equals("EMPLOYEE")&&b.type().equals("EMPLOYEE")&&a.departmentId()!=null&&Objects.equals(a.departmentId(),b.departmentId())&&a.role().equals("HOD")&&Set.of("TEAM_LEADER","EMPLOYEE").contains(b.role()));}
 public static boolean request(Account a,Account b){return a.type().equals("EMPLOYEE")&&a.role().equals("EMPLOYEE")&&b.type().equals("EMPLOYEE")&&a.departmentId()!=null&&Objects.equals(a.departmentId(),b.departmentId())&&b.role().equals("HOD");}
 public static String key(String type,Long id){return switch(type){case "ADMIN","USER"->"USER:"+id;case "HOD","EMPLOYEE"->"EMPLOYEE:"+id;default->"INVALID:"+id;};}
 public static boolean overlap(LocalTime a,LocalTime b,LocalTime c,LocalTime d){return a.isBefore(d)&&c.isBefore(b);}
 public static List<LocalDate> recurrence(LocalDate first,String repeat,int count){if(first==null||count<2||count>52||!Set.of("DAILY","WEEKLY","BIWEEKLY","MONTHLY","QUARTERLY").contains(repeat))throw new IllegalArgumentException("Select a supported recurrence and 2–52 occurrences");List<LocalDate> dates=new ArrayList<>();for(int i=0;i<count;i++){LocalDate d=switch(repeat){case "DAILY"->first.plusDays(i);case "WEEKLY"->first.plusWeeks(i);case "BIWEEKLY"->first.plusWeeks(i*2L);case "MONTHLY"->first.plusMonths(i);default->first.plusMonths(i*3L);};if(d.isAfter(first.plusYears(2)))throw new IllegalArgumentException("Recurring meetings are limited to two years");dates.add(d);}return dates;}
 public static boolean https(String link){try{URI u=URI.create(link);return "https".equalsIgnoreCase(u.getScheme())&&u.getHost()!=null&&u.getUserInfo()==null;}catch(Exception e){return false;}}
}
