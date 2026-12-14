
package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "hrms_meeting_participants",
    uniqueConstraints = {

        @UniqueConstraint(
            name = "uk_meeting_participant",
            columnNames = {
                "meeting_id",
                "participant_type",
                "participant_id"
            }
        )
    }
)
public class MeetingParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(
        fetch = FetchType.LAZY,
        optional = false
    )
    @JoinColumn(name = "meeting_id")
    private Meeting meeting;

    @Column(
        name = "participant_id",
        nullable = false
    )
    private Long participantId;

    @Column(
        name = "participant_type",
        nullable = false
    )
    private String participantType;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String email;

    private Long deptId;
    public Boolean withdrawn;
    public String rsvp;
    public java.time.Instant respondedAt;
    @Column(length=500) public String declineReason;
    public String attendance;
    @Column(length=500) public String attendanceRemarks;
    public Integer remindedRevision;


    public Long getId() {
        return id;
    }

    public Meeting getMeeting() {
        return meeting;
    }

    public void setMeeting(Meeting meeting) {
        this.meeting = meeting;
    }

    public Long getParticipantId() {
        return participantId;
    }

    public void setParticipantId(Long participantId) {
        this.participantId = participantId;
    }

    public String getParticipantType() {
        return participantType;
    }

    public void setParticipantType(String participantType) {
        this.participantType = participantType;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Long getDeptId() {
        return deptId;
    }

    public void setDeptId(Long deptId) {
        this.deptId = deptId;
    }
}
