package com.hrmsapp.hrms.service;

/**
 * India Post DigiPIN: a 10 character code (like 39J-49L-L8T2) for a roughly 4 m x 4 m square in India.
 * The country box is cut into a 4 x 4 grid ten times; each cut adds one letter or digit.
 */
public final class DigiPin {

    private DigiPin() {}

    private static final char[][] GRID = {
            {'F', 'C', '9', '8'},
            {'J', '3', '2', '7'},
            {'K', '4', '5', '6'},
            {'L', 'M', 'P', 'T'}
    };
    private static final double MIN_LAT = 2.5, MAX_LAT = 38.5, MIN_LNG = 63.5, MAX_LNG = 99.5;

    /** null when the point is outside the area DigiPIN covers (outside India) */
    public static String of(double lat, double lng) {
        if (!(lat >= MIN_LAT && lat <= MAX_LAT && lng >= MIN_LNG && lng <= MAX_LNG)) {
            return null;
        }
        double minLat = MIN_LAT, maxLat = MAX_LAT, minLng = MIN_LNG, maxLng = MAX_LNG;
        StringBuilder out = new StringBuilder();
        for (int level = 1; level <= 10; level++) {
            double latDiv = (maxLat - minLat) / 4;
            double lngDiv = (maxLng - minLng) / 4;
            int row = 3 - (int) Math.floor((lat - minLat) / latDiv);
            int col = (int) Math.floor((lng - minLng) / lngDiv);
            row = Math.max(0, Math.min(3, row));
            col = Math.max(0, Math.min(3, col));
            out.append(GRID[row][col]);
            if (level == 3 || level == 6) {
                out.append('-');
            }
            double newMaxLat = minLat + latDiv * (4 - row);
            minLat = minLat + latDiv * (3 - row);
            maxLat = newMaxLat;
            minLng = minLng + lngDiv * col;
            maxLng = minLng + lngDiv;
        }
        return out.toString();
    }
}
