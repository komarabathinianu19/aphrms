
package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.Employee;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;


import java.util.List;
import java.util.Optional;


public interface EmployeeRepository
        extends JpaRepository<Employee, Long> {

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<Employee> findLockedById(Long id);

    Optional<Employee> findByEmployeeIdIgnoreCase(
        String employeeId
    );

    Optional<Employee> findByEmailIgnoreCase(
        String email
    );

    boolean existsByEmployeeIdIgnoreCase(
        String employeeId
    );

    boolean existsByEmailIgnoreCase(
        String email
    );

    boolean existsByEmployeeIdIgnoreCaseAndIdNot(
        String employeeId,
        Long id
    );

    boolean existsByEmailIgnoreCaseAndIdNot(
        String email,
        Long id
    );

    // every employee ID that starts with a prefix such as "AP-IT-"
    @Query("select e.employeeId from Employee e "
         + "where upper(e.employeeId) like concat(upper(:prefix), '%')")
    List<String> findEmployeeIdsByPrefix(@Param("prefix") String prefix);

    List<Employee> findAllByOrderByIdDesc();

    long countByActiveTrue();

    long countByActiveFalse();

    long countByRegStatus(String regStatus);

    long countByRoleAndRegStatus(
        String role,
        String regStatus
    );
}
