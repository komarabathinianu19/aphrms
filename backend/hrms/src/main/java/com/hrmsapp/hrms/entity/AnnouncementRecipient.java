package com.hrmsapp.hrms.entity;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity
@Table(name="hrms_announcement_recipients", uniqueConstraints=@UniqueConstraint(name="uk_ann_account",columnNames={"announcement_id","account_type","account_id"}), indexes=@Index(name="ix_ann_inbox",columnList="account_type,account_id,enabled"))
public class AnnouncementRecipient {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(name="announcement_id",nullable=false) public Long announcementId;
 @com.fasterxml.jackson.annotation.JsonIgnore @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="announcement_id",insertable=false,updatable=false,foreignKey=@ForeignKey(name="fk_ann_recipient")) private Announcement announcement;
 @Column(name="account_type",nullable=false,length=12) public String accountType;
 @Column(name="account_id",nullable=false) public Long accountId;
 @Column(nullable=false) public boolean enabled=true;
 public String name;
 public String employeeCode;
 public String role;
 public Long departmentId;
 public LocalDateTime deliveredAt;
 public LocalDateTime readAt;
 public LocalDateTime acknowledgedAt;
 public Integer acknowledgedRevision;
 public LocalDateTime lastReminderAt;
 public int notificationCount;
}
