package com.hrmsapp.hrms.service;

import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Scheduling is already switched on by LeaveEscalationJob. */
@Component
public class MissedCheckoutEscalationJob {

    private final MissedCheckoutService service;

    public MissedCheckoutEscalationJob(MissedCheckoutService service) {
        this.service = service;
    }

    @Scheduled(fixedDelay = 30000)
    public void run() {
        try {
            service.escalateDue();
        } catch (OptimisticLockingFailureException e) {
            // decided at the same moment; the next run sees the new state
        }
    }
}
