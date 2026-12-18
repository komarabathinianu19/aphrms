package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.EarlyCheckoutRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface EarlyCheckoutRequestRepository extends JpaRepository<EarlyCheckoutRequest, Long> {
    Optional<EarlyCheckoutRequest> findByAttendanceId(Long attendanceId);
    List<EarlyCheckoutRequest> findTop200ByOrderByIdDesc();
    List<EarlyCheckoutRequest> findByStatusAndEscalateAtLessThanEqual(String status, Instant time);
}
