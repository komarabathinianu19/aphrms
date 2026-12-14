package com.hrmsapp.hrms.service;

import static org.junit.jupiter.api.Assertions.*;

import com.hrmsapp.hrms.service.TaskPolicy.Person;
import java.io.ByteArrayInputStream;
import java.time.LocalDate;
import java.util.List;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;

class ReportTest {
    private static String range(String p, String today) {
        var r = ReportRules.period(p, LocalDate.parse(today), null, null, 366);
        return r.from() + "/" + r.to();
    }

    @Test
    void periods() {
        assertEquals("2026-12-14/2026-12-20", range("THIS_WEEK", "2026-12-20"));
        assertEquals("2026-12-28/2027-01-03", range("LAST_WEEK", "2027-01-04"));
        assertEquals("2028-02-01/2028-02-29", range("LAST_MONTH", "2028-03-31"));
        assertEquals("2026-10-01/2026-12-31", range("LAST_QUARTER", "2027-01-01"));
        assertEquals("2027-01-01/2027-03-31", range("THIS_QUARTER", "2027-03-31"));
        assertThrows(IllegalArgumentException.class, () -> ReportRules.period("CUSTOM", LocalDate.now(),
                LocalDate.parse("2026-02-02"), LocalDate.parse("2026-02-01"), 366));
    }

    @Test
    void recipients() {
        Person sa = new Person(false, 1L, 5, null), ad = new Person(false, 2L, 4, null),
                hod = new Person(true, 1L, 3, 10L), tl = new Person(true, 2L, 2, 10L), other = new Person(true, 3L, 3, 20L);
        assertTrue(ReportRules.canReceive("MINE", 1, 10L, tl));
        assertFalse(ReportRules.canReceive("MINE", 1, 10L, other));
        assertFalse(ReportRules.canReceive("MINE", 1, 10L, ad));
        assertTrue(ReportRules.canReceive("DEPARTMENT", 2, 10L, hod));
        assertFalse(ReportRules.canReceive("DEPARTMENT", 3, 10L, ad));
        assertTrue(ReportRules.canReceive("SUMMARY", 3, 10L, ad));
        assertTrue(ReportRules.canReceive("SUMMARY", 4, null, sa));
        assertFalse(ReportRules.canReceive("SUMMARY", 4, null, ad));
        assertTrue(ReportRules.canReceive("SUMMARY", 5, null, ad));
        assertFalse(ReportRules.canGenerate(ad, "DEPARTMENT"));
        assertFalse(ReportRules.canGenerate(tl, "SUMMARY"));
    }

    @Test
    void files() throws Exception {
        var s = new ReportFiles.Snapshot("T", List.of(List.of("Period", "x")), List.of("A"), List.of(List.of("=1+1")));
        assertEquals("%PDF", new String(ReportFiles.pdf(s), 0, 4));
        try (var book = new XSSFWorkbook(new ByteArrayInputStream(ReportFiles.xlsx(s)))) {
            var cell = book.getSheet("Rows").getRow(1).getCell(0);
            assertEquals(CellType.STRING, cell.getCellType());
            assertEquals("=1+1", cell.getStringCellValue());
        }
    }
}
