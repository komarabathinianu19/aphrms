package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.AnnouncementAudit;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface AnnouncementAuditRepository extends JpaRepository<AnnouncementAudit,Long> {
 List<AnnouncementAudit> findByAnnouncementIdOrderByIdDesc(Long id);
}
