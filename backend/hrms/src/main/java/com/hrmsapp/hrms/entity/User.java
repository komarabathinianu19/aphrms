package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "hrms_users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false, length = 10)
    private String mobile;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private String role;

    private boolean active = true;

    // fixed monthly salary; set by the Super Admin from the Payrolls page
    @Column(nullable = false, columnDefinition = "decimal(12,2) not null default 0")
    private java.math.BigDecimal monthlySalary = java.math.BigDecimal.ZERO;

    private String otpHash;

    private Instant otpExpiry;

    private Instant otpLastSentAt;

    private int otpAttempts;

    private Instant createdAt = Instant.now();

    private String resetTokenHash;

    private Instant resetTokenExpiry;

    private long tokenVersion = 0;

    // Existing accounts predate password-setup tracking. Require setup once.
    @Column(name = "password_setup_required", nullable = false, columnDefinition = "boolean default true")
    private boolean passwordSetupRequired = true;

    public boolean isPasswordSetupRequired() { return passwordSetupRequired; }
    public void setPasswordSetupRequired(boolean required) { passwordSetupRequired = required; }

    public User() {
    }

    public Long getId() {
        return id;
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

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public java.math.BigDecimal getMonthlySalary() {
        return monthlySalary == null ? java.math.BigDecimal.ZERO : monthlySalary;
    }

    public void setMonthlySalary(java.math.BigDecimal monthlySalary) {
        this.monthlySalary = monthlySalary;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public String getOtpHash() {
        return otpHash;
    }

    public void setOtpHash(String otpHash) {
        this.otpHash = otpHash;
    }

    public Instant getOtpExpiry() {
        return otpExpiry;
    }

    public void setOtpExpiry(Instant otpExpiry) {
        this.otpExpiry = otpExpiry;
    }

    public Instant getOtpLastSentAt() {
        return otpLastSentAt;
    }

    public void setOtpLastSentAt(Instant otpLastSentAt) {
        this.otpLastSentAt = otpLastSentAt;
    }

    public int getOtpAttempts() {
        return otpAttempts;
    }

    public void setOtpAttempts(int otpAttempts) {
        this.otpAttempts = otpAttempts;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public String getResetTokenHash() {
        return resetTokenHash;
    }

    public void setResetTokenHash(String resetTokenHash) {
        this.resetTokenHash = resetTokenHash;
    }

    public Instant getResetTokenExpiry() {
        return resetTokenExpiry;
    }

    public void setResetTokenExpiry(Instant resetTokenExpiry) {
        this.resetTokenExpiry = resetTokenExpiry;
    }

    public long getTokenVersion() {
        return tokenVersion;
    }

    public void setTokenVersion(long tokenVersion) {
        this.tokenVersion = tokenVersion;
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