package com.hrmsapp.hrms.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;

/**
 * Office timing and late-coming rules. Every rule lives here so it is changed in one place.
 *
 *  - Office opens at 10:00 and closes at 18:00.
 *  - Check-in opens at 09:30. Up to 10:15 is on time, 10:16 onwards is late.
 *  - Checking in after 11:15 cuts half a day for that day. It is not also counted as a late day.
 *  - Check-out (and check-in) closes at 18:30.
 *  - Every 3 late days in a month cut half a day of salary
 *    (3 lates = 0.5 day, 6 lates = 1 day, 9 lates = 1.5 days ...).
 *  - Super Admin is exempt from all of this and may come and go at any time.
 */
public final class AttendancePolicy {

    private AttendancePolicy() {}

    public static final LocalTime OFFICE_START = LocalTime.of(10, 0);
    public static final int GRACE_MINUTES = 15;
    public static final LocalTime LATE_AFTER = OFFICE_START.plusMinutes(GRACE_MINUTES);
    public static final LocalTime OFFICE_END = LocalTime.of(18, 0);
    public static final LocalTime CHECK_IN_OPENS = LocalTime.of(9, 30);
    public static final LocalTime CHECK_OUT_CLOSES = LocalTime.of(18, 30);
    public static final LocalTime HALF_DAY_AFTER = LocalTime.of(11, 15);
    /** earlier check-ins keep the old rule, so past unpaid months do not change */
    public static final LocalDate HALF_DAY_RULE_FROM = LocalDate.of(2026, 12, 18);

    /** no check-in on a working day costs one day of salary, from this date (never backdated) */
    public static final LocalDate ABSENCE_RULE_FROM = LocalDate.of(2026, 12, 18);

    /** finished working days with no check-in and no paid leave */
    public static java.util.List<LocalDate> absentDays(LocalDate from, LocalDate to, LocalDate today, LocalDate joined,
            java.util.Set<LocalDate> off, java.util.Set<LocalDate> present, java.util.Set<LocalDate> paidLeave) {
        LocalDate start = from.isBefore(ABSENCE_RULE_FROM) ? ABSENCE_RULE_FROM : from;
        if (joined != null && joined.isAfter(start)) start = joined;
        java.util.List<LocalDate> out = new java.util.ArrayList<>();
        for (LocalDate d = start; !d.isAfter(to) && d.isBefore(today); d = d.plusDays(1)) {
            if (!off.contains(d) && !present.contains(d) && !paidLeave.contains(d)) out.add(d);
        }
        return out;
    }

    /** this many late days cost {@link #DAYS_PER_STEP} of salary */
    public static final int LATES_PER_STEP = 3;
    public static final BigDecimal DAYS_PER_STEP = new BigDecimal("0.5");

    /** Compared to the minute, so 10:15:40 still counts as 10:15 (on time), the same as the screen shows. */
    public static boolean isLate(LocalDateTime checkIn) {
        return checkIn != null && checkIn.toLocalTime().truncatedTo(ChronoUnit.MINUTES).isAfter(LATE_AFTER);
    }

    public static boolean isBeforeCheckInOpens(LocalTime time) {
        return time.isBefore(CHECK_IN_OPENS);
    }

    /** to the minute: 18:30:59 is still open */
    public static boolean isAfterClosing(LocalTime time) {
        return time.truncatedTo(ChronoUnit.MINUTES).isAfter(CHECK_OUT_CLOSES);
    }

    /** checked in after 11:15: half a day is cut for that day */
    public static boolean isHalfDay(LocalDateTime checkIn) {
        return checkIn != null && !checkIn.toLocalDate().isBefore(HALF_DAY_RULE_FROM)
                && checkIn.toLocalTime().truncatedTo(ChronoUnit.MINUTES).isAfter(HALF_DAY_AFTER);
    }

    /** late days that go into the "every 3 lates" count; half days are already cut on their own */
    public static boolean countsAsLate(LocalDateTime checkIn) {
        return isLate(checkIn) && !isHalfDay(checkIn);
    }

    /** total salary days to cut: the 3-late steps plus half a day for every after-11:15 check-in */
    public static BigDecimal deductionDays(int lateCount, int halfDays) {
        return deductionDays(lateCount).add(DAYS_PER_STEP.multiply(BigDecimal.valueOf(halfDays)));
    }

    /** minutes past the 10:15 cut-off, 0 when on time */
    public static int minutesLate(LocalDateTime checkIn) {
        if (!isLate(checkIn)) {
            return 0;
        }
        return (int) ChronoUnit.MINUTES.between(LATE_AFTER, checkIn.toLocalTime().truncatedTo(ChronoUnit.MINUTES));
    }

    public static boolean isEarlyOut(LocalDateTime checkOut) {
        return checkOut != null && checkOut.toLocalTime().truncatedTo(ChronoUnit.MINUTES).isBefore(OFFICE_END);
    }

    /** salary days to cut for this many late days in one month: 0, 0.5, 1.0, 1.5 ... */
    public static BigDecimal deductionDays(int lateCount) {
        if (lateCount < 0) {
            return BigDecimal.ZERO.setScale(1);
        }
        return DAYS_PER_STEP.multiply(BigDecimal.valueOf(lateCount / LATES_PER_STEP)).setScale(1, RoundingMode.UNNECESSARY);
    }

    /** one day of pay = monthly salary / calendar days in that month */
    public static BigDecimal perDay(BigDecimal monthlySalary, int daysInMonth) {
        return monthlySalary.divide(BigDecimal.valueOf(daysInMonth), 2, RoundingMode.HALF_UP);
    }

    /** money to cut, never more than the salary itself */
    public static BigDecimal deductionAmount(BigDecimal monthlySalary, int daysInMonth, BigDecimal deductionDays) {
        BigDecimal cut = perDay(monthlySalary, daysInMonth).multiply(deductionDays).setScale(2, RoundingMode.HALF_UP);
        return cut.min(monthlySalary);
    }

    /** late days still allowed before the next cut */
    public static int latesLeftBeforeCut(int lateCount) {
        return LATES_PER_STEP - (lateCount % LATES_PER_STEP);
    }
}
