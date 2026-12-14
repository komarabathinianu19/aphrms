package com.hrmsapp.hrms.service;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.slf4j.LoggerFactory;
@Component public class MeetingScheduler {
 private final MeetingService service;
 public MeetingScheduler(MeetingService service){this.service=service;}
 @Scheduled(fixedDelayString="${hrms.meetings.scheduler-delay-ms:60000}",initialDelay=15000) public void run(){for(Long id:service.due())try{service.remind(id);}catch(RuntimeException e){LoggerFactory.getLogger(MeetingScheduler.class).warn("Meeting {} reminder failed; will retry",id,e);}}
}
