
package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.Notification;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;



import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    // ==========================================
    // GET LOGGED-IN USER NOTIFICATIONS
    // ==========================================

    List<Notification>
        findByRecipientIdOrderByCreatedAtDescIdDesc(
            Long recipientId
        );

    // ==========================================
    // COUNT UNREAD NOTIFICATIONS
    // ==========================================

    long countByRecipientIdAndReadFalse(
        Long recipientId
    );

    // ==========================================
    // FIND NOTIFICATION BY OWNER
    // ==========================================

    Optional<Notification> findByIdAndRecipientId(

        Long id,

        Long recipientId
    );

    // ==========================================
    // MARK ALL NOTIFICATIONS AS READ
    // ==========================================

    @Modifying(
        clearAutomatically = true,
        flushAutomatically = true
    )
    @Query("""
        UPDATE Notification n
        SET n.read = true,
            n.readAt = :readAt
        WHERE n.recipientId = :recipientId
          AND n.read = false
    """)
    int markAllAsRead(

        @Param("recipientId")
        Long recipientId,

        @Param("readAt")
        Instant readAt
    );

    // ==========================================
    // REMOVE UNREAD NOTIFICATIONS FOR A
    // REMOVED MEETING PARTICIPANT
    // ==========================================

    @Modifying
    @Query("""
        DELETE FROM Notification n
        WHERE n.recipientId = :recipientId
          AND n.referenceId = :referenceId
          AND n.type = :type
          AND n.read = false
    """)
    int removeUnreadReference(

        @Param("recipientId")
        Long recipientId,

        @Param("referenceId")
        Long referenceId,

        @Param("type")
        String type
    );

    // ---- recipient-type aware versions (USER or EMPLOYEE) ----

    @Query("SELECT n FROM Notification n WHERE n.recipientId = :id "
         + "AND COALESCE(n.recipientType, 'USER') = :type "
         + "ORDER BY n.createdAt DESC, n.id DESC")
    List<Notification> findForRecipient(
        @Param("id") Long id,
        @Param("type") String type
    );

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.recipientId = :id "
         + "AND COALESCE(n.recipientType, 'USER') = :type AND n.read = false")
    long countUnreadForRecipient(
        @Param("id") Long id,
        @Param("type") String type
    );

    @Query("SELECT n FROM Notification n WHERE n.id = :nid AND n.recipientId = :id "
         + "AND COALESCE(n.recipientType, 'USER') = :type")
    Optional<Notification> findOneForRecipient(
        @Param("nid") Long nid,
        @Param("id") Long id,
        @Param("type") String type
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Notification n SET n.read = true, n.readAt = :readAt "
         + "WHERE n.recipientId = :id AND COALESCE(n.recipientType, 'USER') = :type "
         + "AND n.read = false")
    int markAllReadForRecipient(
        @Param("id") Long id,
        @Param("type") String type,
        @Param("readAt") Instant readAt
    );
}
