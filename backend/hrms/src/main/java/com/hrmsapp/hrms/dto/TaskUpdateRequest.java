package com.hrmsapp.hrms.dto;

public record TaskUpdateRequest(

        // progress message, e.g. "50% done, waiting for client"
        String message,

        // optional: IN_PROGRESS or COMPLETED. If omitted a PENDING task becomes IN_PROGRESS.
        String status

) {
}
