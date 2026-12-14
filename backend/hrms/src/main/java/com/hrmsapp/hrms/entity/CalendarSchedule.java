package com.hrmsapp.hrms.entity;
import jakarta.persistence.*;
import java.time.LocalDate;
@Entity
@Table(name="hrms_calendar_schedule")
public class CalendarSchedule {
    @Id public LocalDate effectiveDate;
    @Column(nullable=false,length=30) public String days;
    @Column(nullable=false,length=30) public String saturdayMode;
    @Version public Long version;
}
