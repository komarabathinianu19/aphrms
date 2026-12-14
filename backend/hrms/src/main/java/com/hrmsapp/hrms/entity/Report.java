package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.time.*;

@Entity
@Table(name = "hrms_reports", uniqueConstraints = @UniqueConstraint(columnNames = {"source_id", "recipient_type", "recipient_id"}))
public class Report {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "source_id") public Long sourceId;
    public String senderType;
    public Long senderId;
    public String senderName;
    public int senderRank;
    public Long deptId;
    @Column(name = "recipient_type", length = 10) public String recipientType;
    @Column(name = "recipient_id") public Long recipientId;
    public String recipientName;
    public String scope;
    public LocalDate periodFrom, periodTo;
    @Column(columnDefinition = "LONGTEXT") public String snapshot;
    @Column(length = 500) public String note;
    public LocalDateTime generatedAt, sentAt, viewedAt, acknowledgedAt, revokedAt;
}
