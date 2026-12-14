package com.hrmsapp.hrms.entity;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name="hrms_meeting_revisions",indexes=@Index(columnList="meeting_id"))
public class MeetingRevision {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(name="meeting_id",nullable=false) public Long meetingId;
 @com.fasterxml.jackson.annotation.JsonIgnore @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="meeting_id",insertable=false,updatable=false,foreignKey=@ForeignKey(name="fk_meetingrevision_meeting")) private Meeting meeting;
 @Column(nullable=false) public String actorKey;
 public String action;
 public Instant occurredAt;
 @Lob public String beforeValue;
 @Lob public String afterValue;
}
