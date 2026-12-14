package com.hrmsapp.hrms.entity;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name="hrms_announcement_audit",indexes=@Index(name="ix_ann_audit",columnList="announcement_id,id"))
public class AnnouncementAudit {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(name="announcement_id",nullable=false) public Long announcementId;
 @com.fasterxml.jackson.annotation.JsonIgnore @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="announcement_id",insertable=false,updatable=false,foreignKey=@ForeignKey(name="fk_ann_audit")) private Announcement announcement;
 public Long actorId;
 public String actorName;
 public String action;
 public LocalDateTime occurredAt;
 @Column(columnDefinition="LONGTEXT") public String beforeValue;
 @Column(columnDefinition="LONGTEXT") public String afterValue;
}
