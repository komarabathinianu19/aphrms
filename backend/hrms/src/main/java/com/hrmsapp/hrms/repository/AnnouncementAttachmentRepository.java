package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.AnnouncementAttachment;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
public interface AnnouncementAttachmentRepository extends JpaRepository<AnnouncementAttachment,Long> {
 interface Metadata { Long getId(); String getFileName(); String getContentType(); long getFileSize(); }
 @Query("select a.id as id,a.fileName as fileName,a.contentType as contentType,a.fileSize as fileSize from AnnouncementAttachment a where a.announcementId=:id order by a.id") List<Metadata> metadata(@Param("id") Long id);
 Optional<AnnouncementAttachment> findByIdAndAnnouncementId(Long id,Long announcementId);
}
