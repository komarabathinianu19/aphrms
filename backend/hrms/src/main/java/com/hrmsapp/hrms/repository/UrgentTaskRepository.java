
package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.UrgentTask;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Collection;


import java.util.List;
import java.util.Optional;


public interface UrgentTaskRepository
        extends JpaRepository<UrgentTask, Long> {

    List<UrgentTask>
    findByAssignedByIdOrderByCreatedAtDesc(
            Long assignedById
    );

    List<UrgentTask>
    findByAssignedToOrderByCreatedAtDesc(
            Long assignedTo
    );

    Optional<UrgentTask>
    findByIdAndAssignedById(
            Long id,
            Long assignedById
    );

    Optional<UrgentTask>
    findByIdAndAssignedTo(
            Long id,
            Long assignedTo
    );

    @Query("select t from UrgentTask t where t.assignedById = :id "
         + "and coalesce(t.assignedByType, 'USER') = :type "
         + "order by t.createdAt desc")
    List<UrgentTask> findAssignedBy(
            @Param("id") Long id,
            @Param("type") String type
    );

    @Query("select t from UrgentTask t where t.assignedTo = :id "
         + "and coalesce(t.assignedToType, 'EMPLOYEE') = :type "
         + "order by t.createdAt desc")
    List<UrgentTask> findAssignedTo(
            @Param("id") Long id,
            @Param("type") String type
    );

    List<UrgentTask> findAllByOrderByCreatedAtDesc();

    @Query("select t from UrgentTask t where "
         + "(coalesce(t.assignedToType, 'EMPLOYEE') = 'EMPLOYEE' and t.assignedTo in :ids) "
         + "or (t.assignedByType = 'EMPLOYEE' and t.assignedById in :ids) "
         + "order by t.createdAt desc")
    List<UrgentTask> findInvolvingEmployees(
            @Param("ids") Collection<Long> ids
    );
}
