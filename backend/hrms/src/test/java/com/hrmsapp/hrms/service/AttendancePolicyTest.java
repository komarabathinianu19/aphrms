package com.hrmsapp.hrms.service;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;

import static org.junit.jupiter.api.Assertions.*;

class AttendancePolicyTest {
    private static LocalDateTime at(int h, int m) {
        return LocalDateTime.of(2026, 12, 21, h, m);
    }

    @Test
    void checkInWindow() {
        assertTrue(AttendancePolicy.isBeforeCheckInOpens(LocalTime.of(9, 29)));
        assertFalse(AttendancePolicy.isBeforeCheckInOpens(LocalTime.of(9, 30)));
        assertFalse(AttendancePolicy.isAfterClosing(LocalTime.of(18, 30, 59)));
        assertTrue(AttendancePolicy.isAfterClosing(LocalTime.of(18, 31)));
    }

    @Test
    void missedCheckoutRequestTimeCountsOnlyInsideTheCheckInWindow() {
        assertFalse(AttendancePolicy.canBeCheckInTime(at(9, 29)));
        assertTrue(AttendancePolicy.canBeCheckInTime(at(9, 30)));
        assertTrue(AttendancePolicy.canBeCheckInTime(at(10, 5)));
        assertTrue(AttendancePolicy.canBeCheckInTime(at(18, 30)));
        assertFalse(AttendancePolicy.canBeCheckInTime(at(18, 31)));
        assertFalse(AttendancePolicy.canBeCheckInTime(null));
    }

    @Test
    void lateAndHalfDay() {
        assertFalse(AttendancePolicy.isLate(at(10, 15)));
        assertTrue(AttendancePolicy.countsAsLate(at(10, 16)));
        assertTrue(AttendancePolicy.countsAsLate(at(11, 15)));
        assertTrue(AttendancePolicy.isHalfDay(at(11, 16)));
        assertFalse(AttendancePolicy.countsAsLate(at(11, 16)));
        assertFalse(AttendancePolicy.isHalfDay(LocalDateTime.of(2026, 12, 17, 12, 0)));
    }

    @Test
    void salaryDays() {
        assertEquals(new BigDecimal("0.0"), AttendancePolicy.deductionDays(2, 0));
        assertEquals(new BigDecimal("0.5"), AttendancePolicy.deductionDays(3, 0));
        assertEquals(new BigDecimal("1.5"), AttendancePolicy.deductionDays(3, 2));
    }
}
