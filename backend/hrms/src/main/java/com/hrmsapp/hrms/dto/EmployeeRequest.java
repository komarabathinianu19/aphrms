package com.hrmsapp.hrms.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record EmployeeRequest(

    String employeeId,

    String name,

    String email,

    String mobile,

    BigDecimal monthlySalary,

    String designation,

    String role,

    Long deptId,

    Boolean active,

    String regStatus,

    LocalDate joiningDate,

    Long version,

    String gender

) {}