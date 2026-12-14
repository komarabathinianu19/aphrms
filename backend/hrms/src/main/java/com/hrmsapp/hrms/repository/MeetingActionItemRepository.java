package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.MeetingActionItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface MeetingActionItemRepository extends JpaRepository<MeetingActionItem,Long>{List<MeetingActionItem> findByMeetingIdOrderByIdAsc(Long id);Optional<MeetingActionItem> findByIdAndMeetingId(Long id,Long meetingId);Optional<MeetingActionItem> findByRequestKey(String key);}
