package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.MissedCheckoutRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface MissedCheckoutRequestRepository extends JpaRepository<MissedCheckoutRequest, Long> {
    Optional<MissedCheckoutRequest> findByAttendanceId(Long attendanceId);
    List<MissedCheckoutRequest> findTop200ByOrderByIdDesc();
    Optional<MissedCheckoutRequest> findFirstByActorIdAndStatusOrderByIdDesc(Long actorId, String status);
    List<MissedCheckoutRequest> findByStatusAndEscalateAtLessThanEqual(String status, Instant time);
}
