
package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "hrms_announcements", indexes={@Index(name="ix_ann_schedule",columnList="status,scheduled_at"),@Index(name="ix_ann_expiry",columnList="status,expires_at")})
public class Announcement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(nullable = false, length = 30)
    private String audience = "ALL";

    @Column(nullable = false, length = 20)
    private String priority = "NORMAL";

    @Column(nullable = false)
    private Long createdById;

    @Column(nullable = false, length = 150)
    private String createdBy;

    @Column(nullable = false, length = 30)
    private String createdByRole;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    // Nullable additions preserve existing records; old rows require explicit review/publication.
    @Column(length=20) public String status;
    @Column(length=40) public String category;
    @Column(columnDefinition="TEXT") public String departmentIds;
    @Column(columnDefinition="TEXT") public String audienceRoles;
    @Column(columnDefinition="TEXT") public String individualKeys;
    @Column(name="scheduled_at") public LocalDateTime scheduledAt;
    public LocalDateTime publishedAt;
    @Column(name="expires_at") public LocalDateTime expiresAt;
    public LocalDateTime acknowledgementDeadline;
    public Boolean pinned;
    public Boolean acknowledgementRequired;
    public Boolean futureEligible;
    public Integer contentRevision;
    public Long publishedById;
    public String publishedBy;
    public String publishedByRole;
    public Long modifiedById;
    public String modifiedBy;
    public LocalDateTime cancelledAt;
    public Long cancelledById;
    @Column(length=500) public String cancellationReason;
    @Column(unique=true,length=80) public String requestKey;

    @Version
    private Long version;

    // ==========================================
    // AUTOMATIC TIMESTAMPS
    // ==========================================

    @PrePersist
    protected void onCreate() {

        LocalDateTime now = LocalDateTime.now(
                ZoneId.of("Asia/Kolkata")
        );

        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {

        updatedAt = LocalDateTime.now(
                ZoneId.of("Asia/Kolkata")
        );
    }

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public Announcement() {
    }

    // ==========================================
    // GETTERS AND SETTERS
    // ==========================================

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getAudience() {
        return audience;
    }

    public void setAudience(String audience) {
        this.audience = audience;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public Long getCreatedById() {
        return createdById;
    }

    public void setCreatedById(Long createdById) {
        this.createdById = createdById;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public String getCreatedByRole() {
        return createdByRole;
    }

    public void setCreatedByRole(String createdByRole) {
        this.createdByRole = createdByRole;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void touch() { updatedAt = LocalDateTime.now(ZoneId.of("Asia/Kolkata")); }

    public Long getVersion() {
        return version;
    }

    public void setVersion(Long version) {
        this.version = version;
    }
}
