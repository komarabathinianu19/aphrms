package com.hrmsapp.hrms.dto;
import java.time.*;
import java.util.List;
public record MeetingRequest(String title,LocalDate date,LocalTime startTime,LocalTime endTime,String description,List<ParticipantRequest> participants,Long version,String audience,List<Long> departmentIds,List<String> roles,List<String> individualKeys,String meetingType,String mode,String location,String platform,String joinLink,String agenda,String priority,Boolean confidential,Boolean rsvpRequired,LocalDateTime rsvpDeadline,Integer reminderMinutes,Boolean draft,String requestKey,Boolean confirmConflicts) {
 public record ParticipantRequest(Long id,String type){}
}
