package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.MeetingAttachment;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
public interface MeetingAttachmentRepository extends JpaRepository<MeetingAttachment,Long>{
 interface Metadata {Long getId();String getFileName();String getContentType();long getFileSize();}
 @Query("select a.id as id,a.fileName as fileName,a.contentType as contentType,a.fileSize as fileSize from MeetingAttachment a where a.meetingId=:id order by a.id") List<Metadata> metadata(@Param("id") Long id);
 Optional<MeetingAttachment> findByIdAndMeetingId(Long id,Long meetingId);
}
