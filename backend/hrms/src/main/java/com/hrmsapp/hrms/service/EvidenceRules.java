package com.hrmsapp.hrms.service;

import java.io.*;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.zip.*;

/** Pure validation for evidence files and Google Sheets links. */
public final class EvidenceRules {
    private EvidenceRules() {}

    /** Returns the content type, or throws IllegalArgumentException. */
    public static String check(String name, byte[] b) {
        String ext = name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        String text = new String(b, StandardCharsets.ISO_8859_1);
        String type = switch (ext) {
            case "pdf" -> text.startsWith("%PDF-") && !text.contains("/JavaScript") && !text.contains("/Launch")
                    ? "application/pdf" : null;
            case "png" -> text.startsWith("\u0089PNG\r\n") ? "image/png" : null;
            case "jpg", "jpeg" -> text.startsWith("\u00ff\u00d8\u00ff") ? "image/jpeg" : null;
            case "webp" -> text.startsWith("RIFF") && text.startsWith("WEBP", 8) ? "image/webp" : null;
            case "xls" -> text.startsWith("\u00d0\u00cf\u0011\u00e0")
                    && (text.contains(wide("Workbook")) || text.contains(wide("Book")))
                    && !text.contains(wide("VBA")) ? "application/vnd.ms-excel" : null;
            case "xlsx" -> cleanXlsx(b)
                    ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : null;
            default -> null;
        };
        if (type == null) throw new IllegalArgumentException("File is not an allowed, macro-free document: " + name);
        return type;
    }

    private static String wide(String s) {
        return new String(s.getBytes(StandardCharsets.UTF_16LE), StandardCharsets.ISO_8859_1);
    }

    private static boolean cleanXlsx(byte[] b) {
        boolean workbook = false;
        int count = 0;
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(b))) {
            for (ZipEntry e; (e = zip.getNextEntry()) != null; ) {
                String n = e.getName().toLowerCase(Locale.ROOT);
                if (++count > 2000 || n.contains("vbaproject") || n.contains("macrosheets")
                        || n.contains("activex") || n.contains("embeddings")) return false;
                workbook |= n.equals("xl/workbook.xml");
            }
        } catch (IOException | IllegalArgumentException ex) {
            return false;
        }
        return workbook;
    }

    public static String fileName(String raw) {
        String n = raw == null ? "" : raw.substring(Math.max(raw.lastIndexOf('/'), raw.lastIndexOf('\\')) + 1)
                .replaceAll("[\\p{Cntrl}\"<>:|?*]", "_").trim();
        if (n.isEmpty() || n.length() > 200) throw new IllegalArgumentException("Invalid file name.");
        return n;
    }

    /** Validates up to 10 Google Sheets links and returns the stored "title<TAB>url" lines. */
    public static String sheetLines(java.util.List<String[]> links) {
        if (links == null || links.isEmpty()) return "";
        if (links.size() > 10) throw new IllegalArgumentException("Add at most 10 links.");
        StringBuilder out = new StringBuilder();
        for (String[] p : links) {
            String title = p[0] == null ? "" : p[0].trim().replaceAll("\\s", " ");
            String url = p[1] == null ? "" : p[1].trim();
            if (title.isEmpty() || title.length() > 100) throw new IllegalArgumentException("Each link needs a title of up to 100 characters.");
            if (url.length() > 500 || !isSheetUrl(url)) throw new IllegalArgumentException("Only https://docs.google.com/spreadsheets/d/ links are allowed.");
            out.append(title).append('\t').append(url).append('\n');
        }
        return out.toString();
    }

    public static boolean isSheetUrl(String url) {
        try {
            URI u = URI.create(url);
            return "https".equals(u.getScheme()) && "docs.google.com".equals(u.getRawAuthority())
                    && u.normalize().getPath().startsWith("/spreadsheets/d/");
        } catch (RuntimeException ex) {
            return false;
        }
    }
}
