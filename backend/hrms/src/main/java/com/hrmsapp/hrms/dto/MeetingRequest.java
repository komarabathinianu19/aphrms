
package com.hrmsapp.hrms.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record MeetingRequest(

    String title,

    LocalDate date,

    LocalTime startTime,

    LocalTime endTime,

    String description,

    List<ParticipantRequest> participants,

    Long version

) {

    public record ParticipantRequest(

        Long id,

        String type

    ) {}
}
