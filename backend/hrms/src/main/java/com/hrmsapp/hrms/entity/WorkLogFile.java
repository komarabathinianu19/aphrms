package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "hrms_work_log_files", indexes = @Index(columnList = "log_id"))
public class WorkLogFile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "log_id", nullable = false) public Long logId;
    public String fileName;
    public String contentType;
    public long fileSize;
    @Lob @Column(columnDefinition = "LONGBLOB") public byte[] fileData;
}
