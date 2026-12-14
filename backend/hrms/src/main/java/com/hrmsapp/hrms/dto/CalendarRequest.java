package com.hrmsapp.hrms.dto;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
public record CalendarRequest(String title, LocalDate date, String type, String note, Long version,
    LocalDate endDate, String category, String status, Boolean allDay, LocalTime startTime,
    LocalTime endTime, String location, String scope, List<Long> targetIds, Boolean notifyUsers,
    Boolean holidayOverride, String requestKey) {}
