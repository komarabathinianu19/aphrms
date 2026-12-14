
package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "hrms_tasks")
public class UrgentTask {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false, length = 200)
    public String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    public String description;

    @Column(nullable = false)
    public Long assignedTo;

    @Column(nullable = false)
    public String employeeName;

    @Column(nullable = false)
    public Long assignedById;

    @Column(nullable = false)
    public String assignedByName;

    @Column(nullable = false)
    public String assignedByRole;

    // "USER" = Admin / Super Admin (hrms_users), "EMPLOYEE" = Employee / Team Leader / Department Head.
    // NULL on old rows: assigner is treated as USER, assignee as EMPLOYEE.
    @Column(length = 10)
    public String assignedByType;

    @Column(length = 10)
    public String assignedToType;

    @Column(nullable = false, length = 20)
    public String priority;

    @Column(nullable = false)
    public LocalDate dueDate;

    @Column(nullable = false, length = 30)
    public String status = "PENDING";

    @Column(columnDefinition = "TEXT")
    public String completionNote;

    @Column(nullable = false)
    public LocalDateTime createdAt;

    @Column(nullable = false)
    public LocalDateTime updatedAt;

    public LocalDateTime startedAt;

    public LocalDateTime completedAt;

    // Pending employee assignment notification.
    // Mobile delivery will be connected later.

    @Column(nullable = false)
    public boolean employeeNotificationPending = true;

    @Version
    public Long version;

    @PrePersist
    public void onCreate() {

        LocalDateTime now = LocalDateTime.now(
                ZoneId.of("Asia/Kolkata")
        );

        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    public void onUpdate() {

        updatedAt = LocalDateTime.now(
                ZoneId.of("Asia/Kolkata")
        );
    }
}
