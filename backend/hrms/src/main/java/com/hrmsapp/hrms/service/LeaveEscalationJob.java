package com.hrmsapp.hrms.service;

import org.springframework.context.annotation.Configuration;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/** Every 30 seconds, moves unanswered leave requests from the Department Head to the Admin. */
@Configuration
@EnableScheduling
public class LeaveEscalationJob {

    private final LeaveService service;

    public LeaveEscalationJob(LeaveService service) {
        this.service = service;
    }

    @Scheduled(fixedDelayString = "${app.leave.escalation-check-ms:30000}")
    public void run() {
        try {
            service.escalateDue();
        } catch (OptimisticLockingFailureException e) {
            // the Head decided at the same moment; the next run sees the new state
        }
    }
}
