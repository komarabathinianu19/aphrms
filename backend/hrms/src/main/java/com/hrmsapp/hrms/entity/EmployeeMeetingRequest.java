package com.hrmsapp.hrms.entity;
import jakarta.persistence.*;
import java.time.*;
@Entity @Table(name="hrms_employee_meeting_requests",indexes={@Index(columnList="employee_id"),@Index(columnList="manager_id")})
public class EmployeeMeetingRequest {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(name="employee_id",nullable=false) public Long employeeId;
 @Column(name="manager_id",nullable=false) public Long managerId;
 public Long departmentId;
 public String employeeName;
 public String managerName;
 @Column(length=200) public String title;
 @Column(length=3000) public String purpose;
 public LocalDateTime preferredAt;
 public LocalDateTime alternativeAt;
 public String priority;
 public String status;
 @Column(length=1000) public String managerResponse;
 @Column(unique=true,length=100) public String requestKey;
 public Long meetingId;
 public Instant createdAt;
 public Instant modifiedAt;
 @Version public Long version;
}
