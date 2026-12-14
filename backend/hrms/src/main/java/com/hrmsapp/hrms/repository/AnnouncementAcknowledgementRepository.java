package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.AnnouncementAcknowledgement;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface AnnouncementAcknowledgementRepository extends JpaRepository<AnnouncementAcknowledgement,Long> {
 List<AnnouncementAcknowledgement> findByAnnouncementIdOrderByIdDesc(Long id);
 Optional<AnnouncementAcknowledgement> findByRecipientIdAndContentRevision(Long recipientId,Integer contentRevision);
}
