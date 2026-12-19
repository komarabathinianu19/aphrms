package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "hrms_attendance",
        uniqueConstraints = @UniqueConstraint(columnNames = {"employee_id", "work_date"}))
public class AttendanceRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(name = "employee_id", nullable = false)
    public Long employeeId;

    @Column(name = "work_date", nullable = false)
    public LocalDate workDate;

    @Column(nullable = false)
    public LocalDateTime checkInAt;
    public double checkInLat;
    public double checkInLng;
    public int checkInDistance;
    @Column(columnDefinition = "longtext")
    public String checkInPhoto;

    /** true when the check-in was approved from outside the office (null on older rows) */
    public Boolean outdoor;
    @Column(length = 20)
    public String checkInDigipin;

    public LocalDateTime checkOutAt;
    public Double checkOutLat;
    public Double checkOutLng;
    public Integer checkOutDistance;
    @Column(columnDefinition = "longtext")
    public String checkOutPhoto;
}
