package com.hrmsapp.hrms.service;

import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class PayrollAccrualTest {
    private final YearMonth december = YearMonth.of(2026, 12);
    private final BigDecimal salary = new BigDecimal("31000.00");
    private LocalDate day(int d) { return december.atDay(d); }

    private Map<LocalDate, LocalDateTime> checkIns(int... numbers) {
        Map<LocalDate, LocalDateTime> result = new HashMap<>();
        for (int n : numbers) result.put(day(n), day(n).atTime(10, 0));
        return result;
    }

    @Test void december19UsesActualCheckInsAndPaidOffs() {
        var result = PayrollAccrual.calculate(december, day(19), day(1), salary,
                checkIns(1,2,3,4,5,7,8,9,10,11,12,19,25),
                Set.of(day(6), day(13), day(14), day(20)), Set.of(day(15)), false);
        assertEquals(12, result.days(PayrollAccrual.Day.PRESENT).size());
        assertEquals(3, result.days(PayrollAccrual.Day.PAID_OFF).size());
        assertEquals(1, result.days(PayrollAccrual.Day.PAID_LEAVE).size());
        assertEquals(List.of(day(16), day(17), day(18)), result.days(PayrollAccrual.Day.ABSENT));
        assertEquals(new BigDecimal("16000.00"), result.net());
        assertEquals(new BigDecimal("19000.00"), result.gross());
        assertEquals(new BigDecimal("3000.00"), result.deduction());
        assertEquals(PayrollAccrual.Day.FUTURE, result.dates().get(day(25)));
    }

    @Test void todayWithoutCheckInIsNotPaidOrPrematurelyAbsent() {
        var result = PayrollAccrual.calculate(december, day(19), day(18), salary,
                Map.of(), Set.of(), Set.of(), false);
        assertEquals(new BigDecimal("0.00"), result.net());
        assertEquals(List.of(day(18)), result.days(PayrollAccrual.Day.ABSENT));
        assertEquals(PayrollAccrual.Day.AWAITING_CHECK_IN, result.dates().get(day(19)));
        assertEquals(PayrollAccrual.Day.BEFORE_JOINING, result.dates().get(day(17)));
        var checkedIn = PayrollAccrual.calculate(december, day(19), day(18), salary,
                checkIns(19), Set.of(), Set.of(), false);
        assertEquals(new BigDecimal("1000.00"), checkedIn.net());
    }

    @Test void paidOffAndLeaveDoNotDoubleCountCheckInsOrTriggerLateRules() {
        var punches = checkIns(18, 19);
        punches.put(day(18), day(18).atTime(12, 0));
        var result = PayrollAccrual.calculate(december, day(19), day(18), salary,
                punches, Set.of(day(18)), Set.of(day(18), day(19)), false);
        assertEquals(new BigDecimal("2000.00"), result.net());
        assertEquals(1, result.days(PayrollAccrual.Day.PAID_OFF).size());
        assertEquals(1, result.days(PayrollAccrual.Day.PRESENT).size());
        assertTrue(result.days(PayrollAccrual.Day.PAID_LEAVE).isEmpty());
    }

    @Test void lateAndHalfDayRulesStillApplyWithoutCuttingOffDays() {
        var punches = new HashMap<LocalDate, LocalDateTime>();
        for (int d : new int[]{18,19,20}) punches.put(day(d), day(d).atTime(10, 30));
        punches.put(day(21), day(21).atTime(12, 0));
        var result = PayrollAccrual.calculate(december, day(22), day(18), salary,
                punches, Set.of(day(22)), Set.of(), false);
        assertEquals(new BigDecimal("4000.00"), result.net()); // 5 eligible days minus 1 late/half day
        assertEquals(new BigDecimal("1.0"), result.deductionDays());
        var superAdmin = PayrollAccrual.calculate(december, day(22), day(18), salary,
                punches, Set.of(day(22)), Set.of(), true);
        assertEquals(new BigDecimal("5000.00"), superAdmin.net());
    }

    @Test void fullMonthDoesNotLoseMoneyToDailyRoundingAndLeapYearWorks() {
        YearMonth february = YearMonth.of(2028, 2);
        var everyDay = new HashSet<LocalDate>();
        for (int d = 1; d <= february.lengthOfMonth(); d++) everyDay.add(february.atDay(d));
        var result = PayrollAccrual.calculate(february, february.atEndOfMonth().plusDays(1), null,
                new BigDecimal("25000.00"), Map.of(), everyDay, Set.of(), false);
        assertEquals(new BigDecimal("25000.00"), result.net());
        assertEquals(new BigDecimal("0.00"), result.deduction());
    }

    @Test void noCheckInsInCompletedMonthEarnsOnlyPaidHolidaysAndOffs() {
        var result = PayrollAccrual.calculate(december, day(31).plusDays(1), day(1), salary,
                Map.of(), Set.of(day(6), day(13), day(20), day(25), day(27)), Set.of(), false);
        assertEquals(26, result.days(PayrollAccrual.Day.ABSENT).size());
        assertEquals(new BigDecimal("5000.00"), result.net());
    }
}
