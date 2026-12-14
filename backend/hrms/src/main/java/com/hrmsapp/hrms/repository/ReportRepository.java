package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.Report;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReportRepository extends JpaRepository<Report, Long> {
    List<Report> findBySenderTypeAndSenderIdOrderByIdDesc(String type, Long id);
    List<Report> findByRecipientTypeAndRecipientIdOrderByIdDesc(String type, Long id);
    Optional<Report> findBySourceIdAndRecipientTypeAndRecipientId(Long sourceId, String type, Long id);
}
