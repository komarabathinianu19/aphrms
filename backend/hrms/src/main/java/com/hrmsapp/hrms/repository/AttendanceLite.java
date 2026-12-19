package com.hrmsapp.hrms.repository;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Only the times of an attendance row. Payroll and late reports use this so the selfies
 * (large text columns) are never loaded just to count late days.
 */
public interface AttendanceLite {
    Long getId();

    Integer getCheckInDistance();

    Integer getCheckOutDistance();

    Long getEmployeeId();

    LocalDate getWorkDate();

    LocalDateTime getCheckInAt();

    LocalDateTime getCheckOutAt();

    Boolean getOutdoor();

    String getCheckInDigipin();
}
