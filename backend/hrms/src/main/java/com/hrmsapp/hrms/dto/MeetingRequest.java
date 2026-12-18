package com.hrmsapp.hrms.dto;
import java.time.*;
import java.util.List;
public record MeetingRequest(String title,LocalDate date,LocalTime startTime,LocalTime endTime,String description,List<ParticipantRequest> participants,Long version,String audience,List<Long> departmentIds,List<String> roles,List<String> individualKeys,String agenda,String priority,Integer reminderMinutes,Boolean draft,String requestKey,Boolean confirmConflicts) {
 public record ParticipantRequest(Long id,String type){}
}
