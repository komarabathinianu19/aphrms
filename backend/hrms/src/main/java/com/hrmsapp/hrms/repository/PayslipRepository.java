package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.Payslip;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PayslipRepository extends JpaRepository<Payslip, Long> {

    List<Payslip> findByMonth(String month);

    Optional<Payslip> findByActorIdAndMonth(Long actorId, String month);

    List<Payslip> findByActorId(Long actorId);
}
