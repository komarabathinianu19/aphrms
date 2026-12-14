package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.Announcement;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.*;
public interface AnnouncementRepository extends JpaRepository<Announcement,Long> {
 List<Announcement> findAllByOrderByCreatedAtDescIdDesc();
 Optional<Announcement> findByRequestKey(String requestKey);
 @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select a from Announcement a where a.id=:id") Optional<Announcement> lock(@Param("id") Long id);
 @Query("select a.id from Announcement a where (a.status='SCHEDULED' and a.scheduledAt<=:now) or (a.status='PUBLISHED' and (a.expiresAt<=:now or a.futureEligible=true))") List<Long> due(@Param("now") LocalDateTime now);
}
