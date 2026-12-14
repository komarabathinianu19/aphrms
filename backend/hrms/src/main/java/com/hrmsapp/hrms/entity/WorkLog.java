package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.time.*;

@Entity
@Table(name = "hrms_work_logs", uniqueConstraints = @UniqueConstraint(columnNames = {"owner_type", "owner_id", "request_key"}))
public class WorkLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "owner_type", length = 10, nullable = false) public String ownerType;
    @Column(name = "owner_id", nullable = false) public Long ownerId;
    @Column(name = "request_key", length = 64, nullable = false) public String requestKey;
    public String ownerName;
    public int ownerRank;
    public Long deptId;
    public Long taskId;
    public LocalDate workDate;
    @Column(length = 200) public String title;
    @Column(columnDefinition = "TEXT") public String description, completedWork, pendingWork, blockers, nextSteps, sheetLinks;
    @Column(length = 20) public String status;
    public LocalDateTime createdAt;
}
