package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.AttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, Long> {
    Optional<AttendanceRecord> findByEmployeeIdAndWorkDate(Long employeeId, LocalDate workDate);

    /** history list: no selfies, so the page loads quickly */
    List<AttendanceLite> findTop30LiteByEmployeeIdOrderByWorkDateDesc(Long employeeId);

    Optional<AttendanceLite> findFirstLiteByEmployeeIdAndWorkDateBeforeOrderByWorkDateDesc(Long employeeId, LocalDate date);

    List<AttendanceRecord> findByWorkDateOrderByCheckInAt(LocalDate workDate);

    List<AttendanceLite> findLiteByWorkDateBetween(LocalDate from, LocalDate to);

    List<AttendanceLite> findLiteByEmployeeIdAndWorkDateBetweenOrderByWorkDate(Long employeeId, LocalDate from, LocalDate to);
}
