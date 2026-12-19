package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.OutdoorCheckinRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface OutdoorCheckinRequestRepository extends JpaRepository<OutdoorCheckinRequest, Long> {
    List<OutdoorCheckinRequest> findTop200ByOrderByIdDesc();
    Optional<OutdoorCheckinRequest> findFirstByActorIdAndWorkDateOrderByIdDesc(Long actorId, LocalDate workDate);
    List<OutdoorCheckinRequest> findByStatusAndEscalateAtLessThanEqual(String status, Instant time);
    List<OutdoorCheckinRequest> findByStatusAndWorkDateBefore(String status, LocalDate date);
}
