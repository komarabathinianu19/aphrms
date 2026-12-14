package com.hrmsapp.hrms.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

/** Evidence file attached to one task progress update (additive table). */
@Entity
@Table(name = "hrms_task_update_files", indexes = @Index(columnList = "update_id"))
public class TaskUpdateFile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "update_id", nullable = false) public Long updateId;
    public String fileName;
    public String contentType;
    public long fileSize;
    @JsonIgnore @Lob @Column(columnDefinition = "LONGBLOB") public byte[] fileData;
}
