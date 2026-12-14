package com.hrmsapp.hrms.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;

/**
 * Office timing and late-coming rules. Every rule lives here so it is changed in one place.
 *
 *  - Office opens at 10:00 and closes at 18:00.
 *  - 15 minutes of grace: anyone checking in up to 10:15 is on time, 10:16 onwards is late.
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

    /** this many late days cost {@link #DAYS_PER_STEP} of salary */
    public static final int LATES_PER_STEP = 3;
    public static final BigDecimal DAYS_PER_STEP = new BigDecimal("0.5");

    /** Compared to the minute, so 10:15:40 still counts as 10:15 (on time), the same as the screen shows. */
    public static boolean isLate(LocalDateTime checkIn) {
        return checkIn != null && checkIn.toLocalTime().truncatedTo(ChronoUnit.MINUTES).isAfter(LATE_AFTER);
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
