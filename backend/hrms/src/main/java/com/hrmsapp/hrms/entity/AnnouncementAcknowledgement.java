package com.hrmsapp.hrms.entity;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name="hrms_announcement_acknowledgements",uniqueConstraints=@UniqueConstraint(name="uk_ann_ack_revision",columnNames={"recipient_id","content_revision"}),indexes=@Index(name="ix_ann_ack_announcement",columnList="announcement_id"))
public class AnnouncementAcknowledgement {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(name="announcement_id",nullable=false) public Long announcementId;
 @com.fasterxml.jackson.annotation.JsonIgnore @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="announcement_id",insertable=false,updatable=false,foreignKey=@ForeignKey(name="fk_ann_ack")) private Announcement announcement;
 @Column(name="recipient_id",nullable=false) public Long recipientId;
 @com.fasterxml.jackson.annotation.JsonIgnore @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="recipient_id",insertable=false,updatable=false,foreignKey=@ForeignKey(name="fk_ann_ack_recipient")) private AnnouncementRecipient recipient;
 @Column(name="content_revision",nullable=false) public Integer contentRevision;
 @Column(nullable=false) public String accountType;
 @Column(nullable=false) public Long accountId;
 @Column(nullable=false) public LocalDateTime acknowledgedAt;
}
