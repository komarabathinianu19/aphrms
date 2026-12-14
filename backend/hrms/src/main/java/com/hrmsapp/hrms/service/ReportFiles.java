package com.hrmsapp.hrms.service;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import java.io.*;
import java.util.List;
import com.lowagie.text.Font;
import com.lowagie.text.HeaderFooter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;

public final class ReportFiles {
    private ReportFiles() {}
    public record Snapshot(String title, List<List<String>> summary, List<String> columns, List<List<String>> rows) {}
    private static final String NOTE = "AUROV HRMS - Confidential. Share only with authorised people.";

    public static byte[] pdf(Snapshot s) {
        try {
            return render(s);
        } catch (Exception ex) {
            throw new IllegalStateException("Could not create PDF.", ex);
        }
    }

    private static byte[] render(Snapshot s) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4.rotate(), 28, 28, 28, 36);
        PdfWriter.getInstance(doc, out);
        HeaderFooter footer = new HeaderFooter(new Phrase(NOTE + "   Page "), true);
        doc.setFooter(footer);
        doc.open();
        doc.add(new Paragraph("AUROV HRMS", new Font(Font.HELVETICA, 18, Font.BOLD)));
        doc.add(new Paragraph(s.title(), new Font(Font.HELVETICA, 13, Font.BOLD)));
        for (List<String> line : s.summary()) doc.add(new Paragraph(line.get(0) + ": " + line.get(1), new Font(Font.HELVETICA, 9)));
        doc.add(new Paragraph(" "));
        if (s.rows().isEmpty()) {
            doc.add(new Paragraph("No records for this period."));
        } else {
            PdfPTable table = new PdfPTable(s.columns().size());
            table.setWidthPercentage(100);
            table.setHeaderRows(1);
            table.setSplitLate(false);
            if (s.columns().size() == 6) table.setWidths(new float[] {7, 12, 10, 18, 11, 42});
            for (String c : s.columns()) table.addCell(new Phrase(c, new Font(Font.HELVETICA, 8, Font.BOLD)));
            for (List<String> row : s.rows()) for (String v : row) table.addCell(new Phrase(v, new Font(Font.HELVETICA, 8)));
            doc.add(table);
        }
        doc.close();
        return out.toByteArray();
    }

    public static byte[] xlsx(Snapshot s) {
        try (Workbook book = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet summary = book.createSheet("Summary");
            row(summary, 0, List.of("Report", s.title()));
            int i = 1;
            for (List<String> line : s.summary()) row(summary, i++, line);
            row(summary, i, List.of("Notice", NOTE));
            summary.setColumnWidth(0, 30 * 256);
            summary.setColumnWidth(1, 60 * 256);
            Sheet data = book.createSheet("Rows");
            row(data, 0, s.columns());
            int n = 1;
            for (List<String> r : s.rows()) row(data, n++, r);
            for (int c = 0; c < s.columns().size(); c++) data.setColumnWidth(c, 22 * 256);
            data.createFreezePane(0, 1);
            book.write(out);
            return out.toByteArray();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    /** String cells are never evaluated as formulas. */
    private static void row(Sheet sheet, int index, List<String> values) {
        Row row = sheet.createRow(index);
        for (int c = 0; c < values.size(); c++) {
            String v = values.get(c);
            row.createCell(c).setCellValue(v.length() > 32000 ? v.substring(0, 32000) + " [truncated]" : v);
        }
    }
}
