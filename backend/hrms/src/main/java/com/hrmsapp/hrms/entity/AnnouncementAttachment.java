package com.hrmsapp.hrms.entity;
import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
@Entity @Table(name="hrms_announcement_attachments",indexes=@Index(name="ix_ann_attachment",columnList="announcement_id"))
public class AnnouncementAttachment {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(name="announcement_id",nullable=false) public Long announcementId;
 @com.fasterxml.jackson.annotation.JsonIgnore @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="announcement_id",insertable=false,updatable=false,foreignKey=@ForeignKey(name="fk_ann_attachment")) private Announcement announcement;
 @Column(nullable=false,length=200) public String fileName;
 @Column(nullable=false) public String contentType;
 @Column(nullable=false) public long fileSize;
 @JsonIgnore @Lob @Column(nullable=false,columnDefinition="LONGBLOB") public byte[] fileData;
}
