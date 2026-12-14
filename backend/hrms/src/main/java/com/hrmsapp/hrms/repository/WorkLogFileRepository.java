package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.WorkLogFile;
import java.util.*;
import org.springframework.data.jpa.repository.*;

public interface WorkLogFileRepository extends JpaRepository<WorkLogFile, Long> {
    interface Info { Long getId(); String getFileName(); long getFileSize(); }

    @Query("select f.id as id, f.fileName as fileName, f.fileSize as fileSize from WorkLogFile f where f.logId = ?1")
    List<Info> info(Long logId);
}
