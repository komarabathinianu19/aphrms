package com.hrmsapp.hrms.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;

/** One calendar date contributes at most one day of salary. No future or pre-joining pay. */
public final class PayrollAccrual {
    private PayrollAccrual() {}

    public enum Day {
        PRESENT, PAID_OFF, PAID_LEAVE, ABSENT, AWAITING_CHECK_IN, BEFORE_JOINING, FUTURE
    }

    public record Result(Map<LocalDate, Day> dates, BigDecimal payableDays, BigDecimal deductionDays,
                         BigDecimal gross, BigDecimal deduction, BigDecimal net) {
        public List<LocalDate> days(Day day) {
            return dates.entrySet().stream().filter(e -> e.getValue() == day).map(Map.Entry::getKey).toList();
        }
    }

    public static Result calculate(YearMonth month, LocalDate today, LocalDate joined, BigDecimal salary,
                                   Map<LocalDate, LocalDateTime> checkIns, Set<LocalDate> off,
                                   Set<LocalDate> paidLeave, boolean exemptFromLate) {
        Map<LocalDate, Day> dates = new LinkedHashMap<>();
        int earned = 0, absent = 0, late = 0, half = 0;
        for (LocalDate d = month.atDay(1); !d.isAfter(month.atEndOfMonth()); d = d.plusDays(1)) {
            Day status;
            LocalDateTime checkIn = checkIns.get(d);
            if (d.isAfter(today)) status = Day.FUTURE;
            else if (joined != null && d.isBefore(joined)) status = Day.BEFORE_JOINING;
            else if (off.contains(d)) status = Day.PAID_OFF;
            else if (checkIn != null && checkIn.toLocalDate().equals(d)) {
                status = Day.PRESENT;
                if (!exemptFromLate) {
                    if (AttendancePolicy.isHalfDay(checkIn)) half++;
                    else if (AttendancePolicy.countsAsLate(checkIn)) late++;
                }
            } else if (paidLeave.contains(d)) status = Day.PAID_LEAVE;
            else if (d.equals(today)) status = Day.AWAITING_CHECK_IN;
            else status = Day.ABSENT;
            dates.put(d, status);
            switch (status) {
                case PRESENT, PAID_OFF, PAID_LEAVE -> earned++;
                case ABSENT -> absent++;
                default -> { }
            }
        }
        BigDecimal lateCut = AttendancePolicy.deductionDays(late, half);
        BigDecimal payable = BigDecimal.valueOf(earned).subtract(lateCut);
        BigDecimal cutDays = BigDecimal.valueOf(absent).add(lateCut);
        BigDecimal gross = prorate(salary, month, BigDecimal.valueOf(earned + absent));
        BigDecimal net = prorate(salary, month, payable);
        // Round only after multiplying by payable days, avoiding per-day rounding drift.
        return new Result(Collections.unmodifiableMap(dates), payable, cutDays, gross, gross.subtract(net), net);
    }

    private static BigDecimal prorate(BigDecimal salary, YearMonth month, BigDecimal days) {
        return salary.multiply(days).divide(BigDecimal.valueOf(month.lengthOfMonth()), 2, RoundingMode.HALF_UP);
    }
}
