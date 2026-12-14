
package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.CalendarEntry;

import org.springframework.data.jpa.repository.JpaRepository;


import java.time.LocalDate;
import java.util.List;

public interface CalendarRepository
        extends JpaRepository<CalendarEntry, Long> {

    // GET ALL CALENDAR ENTRIES

    List<CalendarEntry> findAllByOrderByDateAscIdAsc();

    // GET UPCOMING HOLIDAYS AND EVENTS

    List<CalendarEntry>
        findByDateGreaterThanEqualOrderByDateAscIdAsc(
            LocalDate date
        );

    // GET SELECTED MONTH ENTRIES

    List<CalendarEntry>
        findByDateBetweenOrderByDateAscIdAsc(
            LocalDate startDate,
            LocalDate endDate
        );

    // CHECK DUPLICATE HOLIDAY OR EVENT

    boolean existsByTitleIgnoreCaseAndDateAndType(
        String title,
        LocalDate date,
        String type
    );

    // CHECK DUPLICATES WHILE EDITING

    boolean existsByTitleIgnoreCaseAndDateAndTypeAndIdNot(
        String title,
        LocalDate date,
        String type,
        Long id
    );
}
