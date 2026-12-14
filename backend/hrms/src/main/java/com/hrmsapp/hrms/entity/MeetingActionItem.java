package com.hrmsapp.hrms.entity;
import jakarta.persistence.*;
import java.time.*;
@Entity @Table(name="hrms_meeting_action_items",indexes=@Index(columnList="meeting_id"))
public class MeetingActionItem {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(name="meeting_id",nullable=false) public Long meetingId;
 @com.fasterxml.jackson.annotation.JsonIgnore @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="meeting_id",insertable=false,updatable=false,foreignKey=@ForeignKey(name="fk_meetingactionitem_meeting")) private Meeting meeting;
 @Column(nullable=false,length=200) public String title;
 @Column(length=3000) public String description;
 public String assigneeKey;
 public String priority;
 public LocalDate dueDate;
 @Column(unique=true,length=120) public String requestKey;
 @Column(unique=true) public Long taskId;
 public String creatorKey;
 public Instant createdAt;
}
