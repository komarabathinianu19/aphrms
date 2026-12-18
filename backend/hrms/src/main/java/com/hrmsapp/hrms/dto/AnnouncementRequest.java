package com.hrmsapp.hrms.dto;
import java.util.List;
public record AnnouncementRequest(String title,String message,String audience,String priority,Long version,
 String category,List<Long> departmentIds,List<String> roles,List<String> individualKeys,
 Boolean notifyUpdate,String requestKey) {}
