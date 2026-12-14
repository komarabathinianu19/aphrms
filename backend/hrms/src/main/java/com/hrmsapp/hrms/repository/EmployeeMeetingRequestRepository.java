package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.EmployeeMeetingRequest;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.*;
public interface EmployeeMeetingRequestRepository extends JpaRepository<EmployeeMeetingRequest,Long>{
 List<EmployeeMeetingRequest> findByEmployeeIdOrManagerIdOrderByCreatedAtDesc(Long employeeId,Long managerId);
 Optional<EmployeeMeetingRequest> findByRequestKey(String key);
 @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select r from EmployeeMeetingRequest r where r.id=:id") Optional<EmployeeMeetingRequest> lock(@Param("id") Long id);
}
