package com.hrmsapp.hrms.dto;

public record AnnouncementRequest(

        String title,

        String message,

        String audience,

        String priority,

        Long version

) {
}