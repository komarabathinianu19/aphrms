package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.MeetingRevision;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface MeetingRevisionRepository extends JpaRepository<MeetingRevision,Long>{List<MeetingRevision> findByMeetingIdOrderByIdDesc(Long id);}
