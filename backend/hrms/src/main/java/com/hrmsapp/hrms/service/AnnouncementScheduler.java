package com.hrmsapp.hrms.service;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
@Component @EnableScheduling
public class AnnouncementScheduler {
 private static final Logger log=LoggerFactory.getLogger(AnnouncementScheduler.class);
 private final AnnouncementService service;
 public AnnouncementScheduler(AnnouncementService service){this.service=service;}
 @Scheduled(fixedDelayString="${hrms.announcements.scheduler-delay-ms:60000}",initialDelay=10000)
 public void run(){for(Long id:service.due())try{service.processDue(id);}catch(RuntimeException e){log.warn("Announcement {} scheduled operation failed; will retry",id,e);}}
}
