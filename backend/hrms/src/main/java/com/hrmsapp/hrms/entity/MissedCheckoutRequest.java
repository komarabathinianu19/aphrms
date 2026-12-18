package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

/** One explanation for one day without a check-out. */
@Entity
@Table(name = "hrms_missed_checkout_requests")
public class MissedCheckoutRequest {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(nullable = false, unique = true) public Long attendanceId;
    /** employee id, or minus the user id for Admin */
    @Column(nullable = false) public Long actorId;
    public String name;
    public String jobRole;
    public Long deptId;
    @Column(nullable = false) public LocalDate workDate;
    @Column(nullable = false, length = 500) public String reason;
    /** Pending, Approved, Rejected */
    @Column(nullable = false, length = 20) public String status;
    /** head, admin, superadmin */
    @Column(nullable = false, length = 20) public String level;
    public Instant escalateAt;
    public Instant createdAt;
    public String actionBy;
    public String actionRole;
    public Instant actionAt;
    @Version public Long version;
}
