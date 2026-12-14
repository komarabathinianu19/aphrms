package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.WorkLog;
import java.time.LocalDate;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkLogRepository extends JpaRepository<WorkLog, Long> {
    Optional<WorkLog> findByOwnerTypeAndOwnerIdAndRequestKey(String ownerType, Long ownerId, String requestKey);
    List<WorkLog> findByOwnerTypeAndOwnerIdAndWorkDateBetweenOrderByWorkDateDescIdDesc(String type, Long id, LocalDate from, LocalDate to);
    List<WorkLog> findByDeptIdAndOwnerRankAndWorkDateBetweenOrderByWorkDateDescIdDesc(Long deptId, int rank, LocalDate from, LocalDate to);
    List<WorkLog> findByOwnerRankAndWorkDate(int rank, LocalDate date);
    List<WorkLog> findByOwnerRankAndWorkDateBetween(int rank, LocalDate from, LocalDate to);
}
