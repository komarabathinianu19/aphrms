package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * A payslip that has been paid. It keeps a copy of the salary, late count and deduction as they were
 * on the day it was paid, so editing a salary later never changes a month that is already closed.
 * Months not paid yet are calculated live and are not stored.
 *
 * actorId: employee id for Employee / Team Leader / Department Head,
 *          minus the user id for Admin / Super Admin (same rule as attendance).
 */
@Entity
@Table(name = "hrms_payslips",
        uniqueConstraints = @UniqueConstraint(name = "uk_payslip_actor_month", columnNames = {"actor_id", "pay_month"}))
public class Payslip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(name = "actor_id", nullable = false)
    public Long actorId;

    /** yyyy-MM */
    @Column(name = "pay_month", nullable = false, length = 7)
    public String month;

    @Column(nullable = false)
    public String name;

    public String employeeCode;

    public String jobRole;

    public Long deptId;

    @Column(nullable = false, precision = 12, scale = 2)
    public BigDecimal monthlySalary;

    public int daysInMonth;

    public int presentDays;

    public int lateCount;

    @Column(precision = 5, scale = 1)
    public BigDecimal deductionDays;

    @Column(precision = 12, scale = 2)
    public BigDecimal perDaySalary;

    @Column(precision = 12, scale = 2)
    public BigDecimal deductionAmount;

    @Column(precision = 12, scale = 2)
    public BigDecimal netPay;

    /** Month-to-date gross for attendance-based payroll. Null on older paid snapshots. */
    @Column(precision = 12, scale = 2)
    public BigDecimal grossAccrued;

    /** Date statuses in calendar order, frozen at payment. Null on legacy paid snapshots. */
    @Column(columnDefinition = "text")
    public String attendanceDetail;

    /** "2026-12-03,10:32,17;2026-12-05,10:40,25" = date, check-in time, minutes after 10:15 */
    @Column(columnDefinition = "text")
    public String lateDetail;

    /** comma separated yyyy-MM-dd; null on payslips paid before the absence rule */
    @Column(columnDefinition = "text")
    public String absentDetail;

    @Column(nullable = false, length = 20)
    public String status = "Paid";

    public LocalDateTime paidAt;

    public String paidBy;
}
