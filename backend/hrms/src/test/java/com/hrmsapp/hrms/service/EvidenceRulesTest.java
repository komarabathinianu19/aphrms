package com.hrmsapp.hrms.service;

import static org.junit.jupiter.api.Assertions.*;

import com.hrmsapp.hrms.service.TaskPolicy.Person;
import org.junit.jupiter.api.Test;

class EvidenceRulesTest {
    @Test
    void filesAndLinks() {
        assertEquals("application/pdf", EvidenceRules.check("a.pdf", "%PDF-1.7".getBytes()));
        for (String name : new String[] {"a.exe", "a.pdf", "a.xlsx", "a.png", "a.xlsm"}) {
            assertThrows(IllegalArgumentException.class, () -> EvidenceRules.check(name, "MZ-not-a-document".getBytes()));
        }
        assertEquals("b.pdf", EvidenceRules.fileName("..\\..\\b.pdf"));
        assertTrue(EvidenceRules.isSheetUrl("https://docs.google.com/spreadsheets/d/abc/edit"));
        for (String url : new String[] {"http://docs.google.com/spreadsheets/d/a", "https://docs.google.com.evil.com/spreadsheets/d/a",
                "https://x@docs.google.com/spreadsheets/d/a", "https://docs.google.com/spreadsheets/d/../../document/d/a", "javascript:alert(1)"}) {
            assertFalse(EvidenceRules.isSheetUrl(url), url);
        }
    }

    @Test
    void workLogAccess() {
        Person hod = new Person(true, 1L, 3, 10L), tl = new Person(true, 2L, 2, 10L),
                peer = new Person(true, 3L, 1, 10L), other = new Person(true, 4L, 3, 20L), admin = new Person(false, 1L, 5, null);
        assertTrue(TaskPolicy.canReadLog(hod, false, 1, 10L));
        assertTrue(TaskPolicy.canReadLog(tl, false, 1, 10L));
        assertFalse(TaskPolicy.canReadLog(peer, false, 1, 10L));
        assertFalse(TaskPolicy.canReadLog(other, false, 1, 10L));
        assertFalse(TaskPolicy.canReadLog(admin, false, 1, 10L));
        assertFalse(TaskPolicy.canReadLog(hod, false, 2, 10L));
        assertTrue(TaskPolicy.canReadLog(admin, true, 5, null));
    }
}
