package com.hrmsapp.hrms.entity;
import jakarta.persistence.*;
import java.time.Instant;
@Entity
@Table(name="hrms_calendar_audit", indexes=@Index(name="idx_cal_audit_event",columnList="event_id"))
public class CalendarAudit {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
    @Column(name="event_id") public Long eventId;
    @Column(nullable=false) public String actor;
    @Column(nullable=false) public String action;
    @Column(nullable=false) public Instant occurredAt;
    @Lob public String beforeValue;
    @Lob public String afterValue;
}
