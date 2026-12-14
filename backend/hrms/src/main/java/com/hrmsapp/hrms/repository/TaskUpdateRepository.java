package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.TaskUpdate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaskUpdateRepository extends JpaRepository<TaskUpdate, Long> {

    List<TaskUpdate> findByTaskIdOrderByCreatedAtAscIdAsc(Long taskId);
}
