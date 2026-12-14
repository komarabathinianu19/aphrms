package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.CalendarEntry;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.*;
public interface CalendarRepository extends JpaRepository<CalendarEntry, Long> {
    @Query("select e from CalendarEntry e where e.date <= :to and coalesce(e.endDate,e.date) >= :from order by e.date,e.id")
    List<CalendarEntry> overlapping(@Param("from") LocalDate from,@Param("to") LocalDate to);
    Optional<CalendarEntry> findByRequestKey(String requestKey);
}
