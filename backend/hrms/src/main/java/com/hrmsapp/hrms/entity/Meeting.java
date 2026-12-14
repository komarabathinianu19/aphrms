
package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "hrms_meetings")
public class Meeting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false)
    private LocalDate date;

    @Column(nullable = false)
    private LocalTime startTime;

    @Column(nullable = false)
    private LocalTime endTime;

    @Column(length = 3000)
    private String description;

    @Column(nullable = false)
    private Long createdById;

    @Column(nullable = false)
    private String createdBy;

    @Column(nullable = false)
    private Instant createdAt;

    private Instant updatedAt;

    private Instant completedAt;

    // Nullable additions preserve historical rows from the previous meeting module.
    public String organizerType;
    public String organizerRole;
    public Long organizerDepartment;
    public String lifecycle;
    public String meetingType;
    public String mode;
    public String location;
    public String platform;
    @Column(length=2000) public String joinLink;
    @Column(length=3000) public String agenda;
    public String priority;
    public Boolean confidential;
    public Boolean rsvpRequired;
    public LocalDateTime rsvpDeadline;
    public Integer reminderMinutes;
    public Integer revision;
    @Column(unique=true,length=100) public String requestKey;
    @Column(length=100) public String seriesKey;
    public Integer occurrenceNumber;
    public Instant startedAt;
    public Instant cancelledAt;
    public String cancelledBy;
    @Column(length=1000) public String cancellationReason;
    // MySQL VARCHAR(10000) consumes up to 40 KB of the row's declared size
    // under utf8mb4. Two such columns can exceed MySQL's 65,535-byte row limit.
    // Keep the service's 10,000-character validation, but store minutes as LOBs.
    @Lob @Column(columnDefinition="LONGTEXT") public String minutesDraft;
    @Lob @Column(columnDefinition="LONGTEXT") public String minutesPublished;
    public Instant minutesPublishedAt;
    @Version
    private Long version;

    @OneToMany(
        mappedBy = "meeting",
        cascade = CascadeType.ALL,
        orphanRemoval = true
    )
    private List<MeetingParticipant> participants =
        new ArrayList<>();

    @PrePersist
    public void beforeInsert() {

        createdAt = Instant.now();
        updatedAt = Instant.now();
    }

    @PreUpdate
    public void beforeUpdate() {

        updatedAt = Instant.now();
    }

    public void addParticipant(
        MeetingParticipant participant
    ) {

        participant.setMeeting(this);

        participants.add(participant);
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

    public LocalTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalTime startTime) {
        this.startTime = startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalTime endTime) {
        this.endTime = endTime;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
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

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(Instant completedAt) {
        this.completedAt = completedAt;
    }

    public Long getVersion() {
        return version;
    }

    public List<MeetingParticipant> getParticipants() {
        return participants;
    }
}
