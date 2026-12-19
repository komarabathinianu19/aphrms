package com.hrmsapp.hrms.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class DigiPinTest {

    @Test
    void knownPlaceGivesTheOfficialCode() {
        // Dak Bhawan, New Delhi: India Post publishes 39J-49L-L8T... for it (the last letter is a ~4 m square)
        String pin = DigiPin.of(28.622788, 77.213033);
        assertNotNull(pin);
        assertTrue(pin.startsWith("39J-49L-L8T"), pin);
    }

    @Test
    void formatIsTenCharactersInThreeGroups() {
        assertTrue(DigiPin.of(17.385, 78.4867).matches("[2-9CFJKLMPT]{3}-[2-9CFJKLMPT]{3}-[2-9CFJKLMPT]{4}"));
    }

    @Test
    void nearbyPointsShareThePrefixAndFarOnesDoNot() {
        String a = DigiPin.of(17.385000, 78.486700);
        String b = DigiPin.of(17.385010, 78.486710);
        assertEquals(a.substring(0, 8), b.substring(0, 8));
        assertNotEquals(a.substring(0, 3), DigiPin.of(28.6, 77.2).substring(0, 3));
    }

    @Test
    void outsideIndiaHasNoDigipin() {
        assertNull(DigiPin.of(51.5, -0.12));
        assertNull(DigiPin.of(0, 0));
    }
}
