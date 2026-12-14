package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/**
 * One leave request.
 * actorId: employee id for Employee / Team Leader / Department Head,
 *          minus the user id for Admin (same rule as attendance and payroll).
 */
@Entity
@Table(name = "hrms_leaves", indexes = {
        @Index(name = "idx_leave_actor", columnList = "actor_id"),
        @Index(name = "idx_leave_due", columnList = "status, approval_level, escalate_at")
})
public class LeaveRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(name = "actor_id", nullable = false)
    public Long actorId;

    @Column(nullable = false)
    public String name;

    public String jobRole;

    public Long deptId;

    /** sorted yyyy-MM-dd values separated by commas */
    @Column(name = "leave_dates", nullable = false, length = 400)
    public String dates;

    @Column(nullable = false, length = 500)
    public String reason;

    /** the person asked for it knowing the monthly leaves were used up */
    public boolean emergency;

    /** Pending, Approved or Rejected */
    @Column(nullable = false, length = 10)
    public String status = "Pending";

    /** head, admin or superadmin: who has to decide now */
    @Column(name = "approval_level", nullable = false, length = 12)
    public String level;

    @Column(name = "escalate_at")
    public Instant escalateAt;

    public Instant escalatedAt;

    public String actionBy;

    public String actionRole;

    public Instant actionAt;

    public Instant createdAt = Instant.now();

    /** stops a late Head decision and the escalation job overwriting each other */
    @Version
    public Long version;

    public List<LocalDate> dateList() {
        return Arrays.stream(dates.split(",")).map(LocalDate::parse).toList();
    }

    public void setDateList(List<LocalDate> list) {
        dates = list.stream().map(LocalDate::toString).collect(Collectors.joining(","));
    }
}
