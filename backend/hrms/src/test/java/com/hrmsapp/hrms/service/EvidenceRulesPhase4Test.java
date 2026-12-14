package com.hrmsapp.hrms.service;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import org.junit.jupiter.api.Test;

class EvidenceRulesPhase4Test {
    private static String lines(String title, String url) {
        return EvidenceRules.sheetLines(java.util.Collections.singletonList(new String[] {title, url}));
    }

    @Test
    void acceptsOnlyGoogleSheetsOverHttps() {
        assertTrue(lines("T", "https://docs.google.com/spreadsheets/d/abc/edit").startsWith("T\thttps://docs"));
        for (String bad : List.of("http://docs.google.com/spreadsheets/d/a", "https://docs.google.com.evil.io/spreadsheets/d/a",
                "https://docs.google.com@evil.io/spreadsheets/d/a", "https://docs.google.com/spreadsheets/d/../../x",
                "https://docs.google.com/document/d/a", "javascript:alert(1)", "https://evil.io/?u=https://docs.google.com/spreadsheets/d/a",
                "https://docs.google.com:8443/spreadsheets/d/a", "")) {
            assertThrows(IllegalArgumentException.class, () -> lines("T", bad), bad);
        }
        assertThrows(IllegalArgumentException.class, () -> lines(" ", "https://docs.google.com/spreadsheets/d/a"));
        assertThrows(IllegalArgumentException.class, () -> EvidenceRules.sheetLines(java.util.Collections.nCopies(11,
                new String[] {"T", "https://docs.google.com/spreadsheets/d/a"})));
    }

    @Test
    void rejectsActiveContentAndDisguisedFiles() {
        assertEquals("application/pdf", EvidenceRules.check("a.pdf", "%PDF-1.7\n%%EOF".getBytes()));
        assertThrows(IllegalArgumentException.class, () -> EvidenceRules.check("a.pdf", "%PDF-1.7 /Launch".getBytes()));
        assertThrows(IllegalArgumentException.class, () -> EvidenceRules.check("a.pdf", "MZ-not-a-pdf".getBytes()));
        assertThrows(IllegalArgumentException.class, () -> EvidenceRules.check("a.png", "%PDF-1.7".getBytes()));
        assertThrows(IllegalArgumentException.class, () -> EvidenceRules.check("a.xlsm", new byte[] {'P', 'K'}));
        assertThrows(IllegalArgumentException.class, () -> EvidenceRules.check("a.html", "<script>".getBytes()));
        assertEquals("file.pdf", EvidenceRules.fileName("C:\\x\\..\\file.pdf"));
        assertThrows(IllegalArgumentException.class, () -> EvidenceRules.fileName(" "));
    }
}
