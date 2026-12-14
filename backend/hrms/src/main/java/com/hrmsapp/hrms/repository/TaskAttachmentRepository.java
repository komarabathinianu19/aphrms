
package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.TaskAttachment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;


import java.util.List;
import java.util.Optional;


public interface TaskAttachmentRepository
        extends JpaRepository<TaskAttachment, Long> {

    interface AttachmentInfo {

        Long getId();

        String getFileName();

        String getContentType();

        Long getFileSize();
    }

    @Query("""
        SELECT a.id AS id,
               a.fileName AS fileName,
               a.contentType AS contentType,
               a.fileSize AS fileSize
        FROM TaskAttachment a
        WHERE a.taskId = :taskId
        ORDER BY a.id
        """)
    List<AttachmentInfo> findAttachmentInfo(
            @Param("taskId") Long taskId
    );

    Optional<TaskAttachment>
    findByIdAndTaskId(
            Long id,
            Long taskId
    );
}
