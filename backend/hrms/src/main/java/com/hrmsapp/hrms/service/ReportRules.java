package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.service.TaskPolicy.Person;
import java.time.*;
import java.time.temporal.*;

public final class ReportRules {
    private ReportRules() {}
    public record Range(LocalDate from, LocalDate to) {}

    public static Range period(String name, LocalDate today, LocalDate from, LocalDate to, int maxDays) {
        LocalDate week = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate month = today.withDayOfMonth(1);
        LocalDate quarter = month.withMonth((today.getMonthValue() - 1) / 3 * 3 + 1);
        Range r = switch (String.valueOf(name)) {
            case "TODAY" -> new Range(today, today);
            case "YESTERDAY" -> new Range(today.minusDays(1), today.minusDays(1));
            case "THIS_WEEK" -> new Range(week, week.plusDays(6));
            case "LAST_WEEK" -> new Range(week.minusWeeks(1), week.minusDays(1));
            case "THIS_MONTH" -> new Range(month, month.plusMonths(1).minusDays(1));
            case "LAST_MONTH" -> new Range(month.minusMonths(1), month.minusDays(1));
            case "THIS_QUARTER" -> new Range(quarter, quarter.plusMonths(3).minusDays(1));
            case "LAST_QUARTER" -> new Range(quarter.minusMonths(3), quarter.minusDays(1));
            case "CUSTOM" -> new Range(from, to);
            default -> throw new IllegalArgumentException("Unknown period.");
        };
        if (r.from() == null || r.to() == null || r.from().isAfter(r.to())) throw new IllegalArgumentException("Choose a valid date range.");
        if (ChronoUnit.DAYS.between(r.from(), r.to()) >= maxDays) throw new IllegalArgumentException("Range cannot exceed " + maxDays + " days.");
        return r;
    }

    public static boolean canGenerate(Person p, String scope) {
        return switch (scope) {
            case "MINE" -> true;
            case "DEPARTMENT" -> p.employee() && p.rank() >= 2 && p.deptId() != null;
            case "SUMMARY" -> !p.employee() || (p.rank() == 3 && p.deptId() != null);
            default -> false;
        };
    }

    public static boolean canReceive(String scope, int senderRank, Long senderDept, Person r) {
        if (!r.employee()) {
            return switch (senderRank) {
                case 5 -> r.rank() == 4 && scope.equals("SUMMARY");
                case 4 -> r.rank() == 5;
                case 3 -> !scope.equals("DEPARTMENT");
                default -> false;
            };
        }
        if (senderDept == null || !senderDept.equals(r.deptId())) return false;
        return senderRank == 1 ? r.rank() >= 2 && scope.equals("MINE") : senderRank == 2 && r.rank() == 3;
    }
}
