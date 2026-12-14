package com.hrmsapp.hrms.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Collection;

/**
 * Leave rules, kept in one place.
 *  - Women get 2 paid leaves a month, men 1. Unused leaves do not carry forward.
 *  - Tuesday (weekly off) and company holidays are not counted as leave.
 *  - Days above the monthly allowance are unpaid: one day of salary each.
 */
public final class LeavePolicy {

    private LeavePolicy() {}

    public static final String FEMALE = "Female";
    public static final String MALE = "Male";
    public static final DayOfWeek WEEKLY_OFF = DayOfWeek.TUESDAY;

    /** someone whose gender is not recorded yet gets 1 until HR sets it */
    public static int monthlyQuota(String gender) {
        return FEMALE.equals(gender) ? 2 : 1;
    }

    public static boolean isGender(String value) {
        return FEMALE.equals(value) || MALE.equals(value);
    }

    public static int daysIn(Collection<LocalDate> dates, YearMonth month) {
        return (int) dates.stream().filter(d -> YearMonth.from(d).equals(month)).count();
    }

    /** unpaid days among {@code days} new ones when {@code alreadyTaken} days of that month come first */
    public static int unpaid(int alreadyTaken, int days, int quota) {
        return Math.max(0, alreadyTaken + days - quota) - Math.max(0, alreadyTaken - quota);
    }
}
