package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.TaskUpdateFile;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface TaskUpdateFileRepository extends JpaRepository<TaskUpdateFile, Long> {
    interface Info { Long getId(); String getFileName(); String getContentType(); long getFileSize(); }

    @Query("select f.id as id, f.fileName as fileName, f.contentType as contentType, f.fileSize as fileSize "
         + "from TaskUpdateFile f where f.updateId = ?1 order by f.id")
    List<Info> info(Long updateId);
}
