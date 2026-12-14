package com.hrmsapp.hrms.dto;
import java.time.LocalDateTime;
import java.util.List;
public record AnnouncementRequest(String title,String message,String audience,String priority,Long version,
 String category,List<Long> departmentIds,List<String> roles,List<String> individualKeys,
 LocalDateTime scheduledAt,LocalDateTime expiresAt,Boolean pinned,Boolean acknowledgementRequired,
 LocalDateTime acknowledgementDeadline,Boolean futureEligible,Boolean notifyUpdate,String requestKey) {}
