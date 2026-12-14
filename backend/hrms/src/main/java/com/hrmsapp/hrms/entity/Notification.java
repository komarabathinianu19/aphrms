
package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(
    name = "hrms_notifications",
    indexes = {

        @Index(
            name = "idx_notification_recipient",
            columnList = "recipient_id, created_at"
        ),

        @Index(
            name = "idx_notification_unread",
            columnList = "recipient_id, is_read"
        )
    }
)
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // RECEIVER USER ID

    @Column(
        name = "recipient_id",
        nullable = false
    )
    private Long recipientId;

    // SENDER USER ID

    // "USER" (Admin / Super Admin) or "EMPLOYEE" (Employee / Team Leader / Department Head).
    // NULL on old rows = USER.
    @Column(name = "recipient_type", length = 10)
    private String recipientType;

    @Column(name = "sender_id")
    private Long senderId;

    // NOTIFICATION TITLE

    @Column(
        nullable = false,
        length = 200
    )
    private String title;

    // NOTIFICATION MESSAGE

    @Column(
        nullable = false,
        length = 3000
    )
    private String message;

    // MEETING / LEAVE / ATTENDANCE / TASK

    @Column(
        nullable = false,
        length = 50
    )
    private String type;

    // RELATED RECORD ID

    @Column(name = "reference_id")
    private Long referenceId;

    // FRONTEND PAGE ROUTE

    @Column(
        name = "redirect_path",
        nullable = false,
        length = 200
    )
    private String redirectPath;

    // READ / UNREAD STATUS

    @Column(
        name = "is_read",
        nullable = false
    )
    private boolean read = false;

    // CREATED DATE AND TIME

    @Column(
        name = "created_at",
        nullable = false,
        updatable = false
    )
    private Instant createdAt;

    // NOTIFICATION READ TIME

    @Column(name = "read_at")
    private Instant readAt;

    @PrePersist
    public void beforeInsert() {

        if (createdAt == null) {

            createdAt = Instant.now();
        }
    }

    // ==========================================
    // GETTERS AND SETTERS
    // ==========================================

    public Long getId() {
        return id;
    }

    public Long getRecipientId() {
        return recipientId;
    }

    public void setRecipientId(Long recipientId) {
        this.recipientId = recipientId;
    }

    public Long getSenderId() {
        return senderId;
    }

    public void setSenderId(Long senderId) {
        this.senderId = senderId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public Long getReferenceId() {
        return referenceId;
    }

    public void setReferenceId(Long referenceId) {
        this.referenceId = referenceId;
    }

    public String getRedirectPath() {
        return redirectPath;
    }

    public void setRedirectPath(String redirectPath) {
        this.redirectPath = redirectPath;
    }

    public boolean isRead() {
        return read;
    }

    public void setRead(boolean read) {
        this.read = read;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getReadAt() {
        return readAt;
    }

    public void setReadAt(Instant readAt) {
        this.readAt = readAt;
    }

    public String getRecipientType() {
        return recipientType == null ? "USER" : recipientType;
    }

    public void setRecipientType(String recipientType) {
        this.recipientType = recipientType;
    }
}
