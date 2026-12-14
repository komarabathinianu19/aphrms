package com.hrmsapp.hrms.entity;
import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
@Entity @Table(name="hrms_meeting_attachments",indexes=@Index(columnList="meeting_id"))
public class MeetingAttachment {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(name="meeting_id",nullable=false) public Long meetingId;
 @com.fasterxml.jackson.annotation.JsonIgnore @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="meeting_id",insertable=false,updatable=false,foreignKey=@ForeignKey(name="fk_meetingattachment_meeting")) private Meeting meeting;
 @Column(nullable=false,length=200) public String fileName;
 public String contentType;
 public long fileSize;
 @JsonIgnore @Lob @Column(nullable=false,columnDefinition="LONGBLOB") public byte[] fileData;
}
