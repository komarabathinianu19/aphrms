package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.AttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, Long> {
    Optional<AttendanceRecord> findByEmployeeIdAndWorkDate(Long employeeId, LocalDate workDate);

    List<AttendanceRecord> findTop30ByEmployeeIdOrderByWorkDateDesc(Long employeeId);

    List<AttendanceRecord> findByWorkDateOrderByCheckInAt(LocalDate workDate);
}
