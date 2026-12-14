package com.hrmsapp.hrms.dto;

import java.time.LocalDate;

public record TaskRequest(

        String title,

        String description,

        Long assignedTo,

        // optional: "EMPLOYEE" (default) or "USER" (an Admin, only Super Admin may assign to them)
        String assignedToType,

        String priority,

        LocalDate dueDate

) {
}
