package com.hrmsapp.hrms.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(
    name = "hrms_employees",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_employee_email",
            columnNames = "email"
        ),
        @UniqueConstraint(
            name = "uk_employee_code",
            columnNames = "employee_id"
        )
    }
)
public class Employee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
        name = "employee_id",
        nullable = false,
        length = 50
    )
    private String employeeId;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, length = 254)
    private String email;

    @Column(nullable = false, length = 10)
    private String mobile;

    @JsonIgnore
    @Column(nullable = false)
    private String password;

    @Column(
        nullable = false,
        precision = 12,
        scale = 2
    )
    private BigDecimal monthlySalary = BigDecimal.ZERO;

    @Column(nullable = false)
    private String designation;

    @Column(nullable = false)
    private String role = "Employee";

    @Column(nullable = false)
    private Long deptId;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false)
    private String regStatus = "APPROVED";

    private LocalDate joiningDate;

    private String createdBy;

    private String updatedBy;

    private Instant createdAt;

    private Instant updatedAt;

    // bumped on password change so old logins stop working
    @JsonIgnore
    @Column(nullable = false, columnDefinition = "bigint not null default 0")
    private long tokenVersion = 0;

    // Existing accounts predate password-setup tracking. Require setup once.
    @Column(name = "password_setup_required", nullable = false, columnDefinition = "boolean default true")
    private boolean passwordSetupRequired = true;

    public boolean isPasswordSetupRequired() { return passwordSetupRequired; }
    public void setPasswordSetupRequired(boolean required) { passwordSetupRequired = required; }

    @Version
    private Long version;

    @PrePersist
    public void beforeInsert() {

        createdAt = Instant.now();
        updatedAt = Instant.now();

        if (joiningDate == null) {
            joiningDate = LocalDate.now(
                java.time.ZoneId.of("Asia/Kolkata")
            );
        }
    }

    @PreUpdate
    public void beforeUpdate() {
        updatedAt = Instant.now();
    }

    @JsonIgnore
    public long getTokenVersion() {
        return tokenVersion;
    }

    public void setTokenVersion(long tokenVersion) {
        this.tokenVersion = tokenVersion;
    }

    public Long getId() {
        return id;
    }

    public String getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(String employeeId) {
        this.employeeId = employeeId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getMobile() {
        return mobile;
    }

    public void setMobile(String mobile) {
        this.mobile = mobile;
    }

    @JsonIgnore
    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public BigDecimal getMonthlySalary() {
        return monthlySalary;
    }

    public void setMonthlySalary(BigDecimal monthlySalary) {
        this.monthlySalary = monthlySalary;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public Long getDeptId() {
        return deptId;
    }

    public void setDeptId(Long deptId) {
        this.deptId = deptId;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public String getRegStatus() {
        return regStatus;
    }

    public void setRegStatus(String regStatus) {
        this.regStatus = regStatus;
    }

    public LocalDate getJoiningDate() {
        return joiningDate;
    }

    public void setJoiningDate(LocalDate joiningDate) {
        this.joiningDate = joiningDate;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public String getUpdatedBy() {
        return updatedBy;
    }

    public void setUpdatedBy(String updatedBy) {
        this.updatedBy = updatedBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Long getVersion() {
        return version;
    }

    @Column(length = 10)
    private String gender;

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }
}