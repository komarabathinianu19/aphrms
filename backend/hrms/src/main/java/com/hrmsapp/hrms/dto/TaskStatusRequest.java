package com.hrmsapp.hrms.dto;

public record TaskStatusRequest(

        // IN_PROGRESS or COMPLETED
        String status,

        String completionNote

) {
}
