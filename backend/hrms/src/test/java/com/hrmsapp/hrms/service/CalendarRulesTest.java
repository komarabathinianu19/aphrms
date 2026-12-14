package com.hrmsapp.hrms.service;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import static org.junit.jupiter.api.Assertions.*;
class CalendarRulesTest {
    @Test void existingTuesdayAndSundayWorking(){assertTrue(CalendarRules.weeklyOff(LocalDate.of(2026,12,15),"TUESDAY","NONE"));assertFalse(CalendarRules.weeklyOff(LocalDate.of(2026,12,13),"TUESDAY","NONE"));}
    @Test void secondFourthSaturday(){assertTrue(CalendarRules.weeklyOff(LocalDate.of(2026,12,12),"SUNDAY","SECOND_FOURTH"));assertTrue(CalendarRules.weeklyOff(LocalDate.of(2026,12,26),"SUNDAY","SECOND_FOURTH"));assertFalse(CalendarRules.weeklyOff(LocalDate.of(2026,12,19),"SUNDAY","SECOND_FOURTH"));}
    @Test void specialWorkingDayWinsOnlyWithConfirmation(){assertEquals("SPECIAL_WORKING_DAY",CalendarRules.classify(true,false,true,false));assertEquals("COMPANY_HOLIDAY",CalendarRules.classify(true,true,true,false));assertEquals("SPECIAL_WORKING_DAY",CalendarRules.classify(true,true,true,true));}
    @Test void optionalHolidayIsNotAutomaticOff(){assertFalse(CalendarRules.holiday("OPTIONAL_HOLIDAY"));}
}
