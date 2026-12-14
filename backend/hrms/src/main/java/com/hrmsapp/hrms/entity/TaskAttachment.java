
package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

import java.time.LocalDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "hrms_task_attachments")
public class TaskAttachment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false)
    public Long taskId;

    @Column(nullable = false, length = 255)
    public String fileName;

    @Column(nullable = false)
    public String contentType = "application/pdf";

    @Column(nullable = false)
    public Long fileSize;

    @JsonIgnore
    @Lob
    @Column(nullable = false, columnDefinition = "LONGBLOB")
    public byte[] fileData;

    @Column(nullable = false)
    public LocalDateTime uploadedAt;

    @PrePersist
    public void onCreate() {

        uploadedAt = LocalDateTime.now(
                ZoneId.of("Asia/Kolkata")
        );
    }
}
