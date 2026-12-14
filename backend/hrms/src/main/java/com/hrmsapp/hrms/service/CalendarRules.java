package com.hrmsapp.hrms.service;
import java.time.*;
import java.util.*;
public final class CalendarRules {
    private CalendarRules() {}
    public static final Set<String> CATEGORIES = Set.of("PUBLIC_HOLIDAY","FESTIVAL_HOLIDAY","COMPANY_HOLIDAY","WEEKLY_OFF","SPECIAL_WORKING_DAY","COMPANY_EVENT","MEETING","TRAINING","OPTIONAL_HOLIDAY");
    public static boolean holiday(String category) { return Set.of("PUBLIC_HOLIDAY","FESTIVAL_HOLIDAY","COMPANY_HOLIDAY","WEEKLY_OFF").contains(category); }
    public static boolean weeklyOff(LocalDate date, String days, String saturdayMode) {
        if (Arrays.asList(days.split(",")).contains(date.getDayOfWeek().name())) return true;
        if (date.getDayOfWeek()!=DayOfWeek.SATURDAY) return false;
        int occurrence=(date.getDayOfMonth()-1)/7+1;
        return switch(saturdayMode) { case "SECOND_FOURTH" -> occurrence==2||occurrence==4; case "FIRST_THIRD" -> occurrence==1||occurrence==3; case "ALTERNATE" -> Math.floorMod(java.time.temporal.ChronoUnit.WEEKS.between(LocalDate.of(1970,1,3),date),2)==0; default -> false; };
    }
    public static String classify(boolean weekly, boolean holiday, boolean special, boolean confirmed) {
        if (holiday && !(special && confirmed)) return "COMPANY_HOLIDAY";
        if (special) return "SPECIAL_WORKING_DAY";
        return weekly ? "WEEKLY_OFF" : "WORKING_DAY";
    }
}
