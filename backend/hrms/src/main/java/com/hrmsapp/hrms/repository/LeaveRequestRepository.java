package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.LeaveRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {

    List<LeaveRequest> findByActorIdOrderByIdDesc(Long actorId);

    List<LeaveRequest> findAllByOrderByIdDesc();

    List<LeaveRequest> findByDeptIdOrderByIdDesc(Long deptId);

    List<LeaveRequest> findByStatusAndLevelAndEscalateAtLessThanEqual(String status, String level, Instant now);
}
