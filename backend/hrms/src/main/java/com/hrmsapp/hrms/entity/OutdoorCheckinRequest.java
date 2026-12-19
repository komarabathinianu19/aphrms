package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Someone is away from the office on office work and asks to be checked in from where they stand.
 * The approver sees the place (map + DigiPIN) and the selfie. The selfie lives in
 * {@link OutdoorCheckinPhoto} so lists stay light.
 */
@Entity
@Table(name = "hrms_outdoor_checkin_requests")
public class OutdoorCheckinRequest {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    /** employee id, or minus the user id for Admin / Super Admin */
    @Column(nullable = false) public Long actorId;
    public String name;
    public String jobRole;
    public Long deptId;
    @Column(nullable = false) public LocalDate workDate;
    /** the moment the person sent the request. This, not the approval time, becomes the check-in time. */
    @Column(nullable = false) public LocalDateTime requestedAt;
    @Column(nullable = false) public double latitude;
    @Column(nullable = false) public double longitude;
    public double accuracy;
    /** metres from the office, kept for the record */
    public int distance;
    @Column(length = 20) public String digipin;
    @Column(length = 300) public String purpose;
    /** Pending, Approved, Rejected, Closed */
    @Column(nullable = false, length = 20) public String status;
    /** head, admin, superadmin */
    @Column(nullable = false, length = 20) public String level;
    public Instant escalateAt;
    public Instant createdAt;
    public String actionBy;
    public String actionRole;
    public Instant actionAt;
    /** the attendance row created when approved */
    public Long attendanceId;
    @Version public Long version;
}
