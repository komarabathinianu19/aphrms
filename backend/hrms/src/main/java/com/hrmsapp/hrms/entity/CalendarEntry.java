
package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(
    name = "hrms_calendar",
    indexes = {
        @Index(
            name = "idx_calendar_date",
            columnList = "entry_date"
        )
    }
)
public class CalendarEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "entry_date", nullable = false)
    private LocalDate date;

    @Column(nullable = false, length = 30)
    private String type;

    @Column(length = 3000)
    private String note;

    @Column(name = "created_by_id", nullable = false)
    private Long createdById;

    @Column(name = "created_by", nullable = false)
    private String createdBy;

    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @Column(name="end_date")
    private LocalDate endDate;
    @Column(length=40)
    private String category;
    @Column(length=20)
    private String status;
    
    private Boolean allDay;
    
    private java.time.LocalTime startTime;
    
    private java.time.LocalTime endTime;
    @Column(length=250)
    private String location;
    @Column(length=20)
    private String scope;
    @Column(length=6000)
    private String targetIds;
    
    private Boolean notifyUsers;
    
    private Boolean holidayOverride;
    @Column(length=255)
    private String modifiedBy;
    @Column(length=80, unique=true)
    private String requestKey;

    @Column(length=64, unique=true)
    private String duplicateKey;

    public String getDuplicateKey() { return duplicateKey; }
    public void setDuplicateKey(String value) { this.duplicateKey = value; }

    @Version
    private Long version;

    @PrePersist
    public void beforeInsert() {

        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    public void beforeUpdate() {

        updatedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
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

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Long getVersion() {
        return version;
    }

    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate value) { this.endDate = value; }
    public String getCategory() { return category; }
    public void setCategory(String value) { this.category = value; }
    public String getStatus() { return status; }
    public void setStatus(String value) { this.status = value; }
    public Boolean getAllDay() { return allDay; }
    public void setAllDay(Boolean value) { this.allDay = value; }
    public java.time.LocalTime getStartTime() { return startTime; }
    public void setStartTime(java.time.LocalTime value) { this.startTime = value; }
    public java.time.LocalTime getEndTime() { return endTime; }
    public void setEndTime(java.time.LocalTime value) { this.endTime = value; }
    public String getLocation() { return location; }
    public void setLocation(String value) { this.location = value; }
    public String getScope() { return scope; }
    public void setScope(String value) { this.scope = value; }
    public String getTargetIds() { return targetIds; }
    public void setTargetIds(String value) { this.targetIds = value; }
    public Boolean getNotifyUsers() { return notifyUsers; }
    public void setNotifyUsers(Boolean value) { this.notifyUsers = value; }
    public Boolean getHolidayOverride() { return holidayOverride; }
    public void setHolidayOverride(Boolean value) { this.holidayOverride = value; }
    public String getModifiedBy() { return modifiedBy; }
    public void setModifiedBy(String value) { this.modifiedBy = value; }
    public String getRequestKey() { return requestKey; }
    public void setRequestKey(String value) { this.requestKey = value; }
}
