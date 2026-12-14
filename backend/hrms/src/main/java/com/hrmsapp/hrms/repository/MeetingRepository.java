
package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.Meeting;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;


import java.util.List;
import java.util.Optional;
import java.time.LocalDate;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;


public interface MeetingRepository
        extends JpaRepository<Meeting, Long> {

    Optional<Meeting> findByRequestKey(String requestKey);
    List<Meeting> findBySeriesKeyOrderByOccurrenceNumberAsc(String seriesKey);
    List<Meeting> findByDateBetweenOrderByDateAscStartTimeAsc(LocalDate from,LocalDate to);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from Meeting m where m.id=:id")
    Optional<Meeting> lock(@Param("id") Long id);
    // Super Admin can view all meetings.

    List<Meeting>
        findAllByOrderByDateAscStartTimeAsc();

    // Admin can view only meetings assigned
    // to their actual database user ID.

    @Query("""
        SELECT DISTINCT m
        FROM Meeting m
        JOIN m.participants p
        WHERE p.participantType = :type
          AND p.participantId = :participantId
        ORDER BY m.date ASC, m.startTime ASC
    """)
    List<Meeting> findParticipantMeetings(

        @Param("type")
        String type,

        @Param("participantId")
        Long participantId
    );
}
