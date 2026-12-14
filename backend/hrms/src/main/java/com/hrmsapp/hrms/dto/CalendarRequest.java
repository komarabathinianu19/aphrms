
package com.hrmsapp.hrms.dto;

import java.time.LocalDate;

public record CalendarRequest(

    String title,

    LocalDate date,

    String type,

    String note,

    Long version

) {
}
