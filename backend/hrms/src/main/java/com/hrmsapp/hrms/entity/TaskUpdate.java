package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.time.ZoneId;

/** One progress entry on a task, posted by the person the task is assigned to. */
@Entity
@Table(
        name = "hrms_task_updates",
        indexes = @Index(name = "idx_task_update_task", columnList = "task_id, created_at")
)
public class TaskUpdate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(name = "task_id", nullable = false)
    public Long taskId;

    @Column(length = 10)
    public String authorType;

    public Long authorId;

    @Column(length = 150)
    public String authorName;

    @Column(length = 30)
    public String authorRole;

    @Column(nullable = false, columnDefinition = "TEXT")
    public String message;

    // task status after this update: PENDING / IN_PROGRESS / COMPLETED
    @Column(nullable = false, length = 30)
    public String statusAfter;

    // "title<TAB>url" per line; only https://docs.google.com/spreadsheets/d/ links are stored
    @Column(columnDefinition = "TEXT")
    public String sheetLinks;

    @Column(name = "created_at", nullable = false, updatable = false)
    public LocalDateTime createdAt;

    @PrePersist
    public void onCreate() {
        createdAt = LocalDateTime.now(ZoneId.of("Asia/Kolkata"));
    }
}
