package com.hrmsapp.hrms.dto;

public record TaskUpdateRequest(

        // progress message, e.g. "50% done, waiting for client"
        String message,

        // optional: IN_PROGRESS or COMPLETED. If omitted a PENDING task becomes IN_PROGRESS.
        String status,

        // optional Google Sheets links (title + https://docs.google.com/spreadsheets/d/... url)
        java.util.List<Link> links

) {
    public record Link(String title, String url) {}

    public TaskUpdateRequest(String message, String status) { this(message, status, null); }
}
