package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.CalendarAudit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import java.util.List;
public interface CalendarAuditRepository extends JpaRepository<CalendarAudit,Long> {
    List<CalendarAudit> findAllByOrderByIdDesc(Pageable page);
}
