package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.CalendarSchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
public interface CalendarScheduleRepository extends JpaRepository<CalendarSchedule, LocalDate> {
    List<CalendarSchedule> findByEffectiveDateLessThanEqualOrderByEffectiveDateAsc(LocalDate date);
    List<CalendarSchedule> findAllByOrderByEffectiveDateAsc();
}
