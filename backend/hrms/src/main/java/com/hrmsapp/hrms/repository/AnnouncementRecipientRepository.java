package com.hrmsapp.hrms.repository;
import com.hrmsapp.hrms.entity.AnnouncementRecipient;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface AnnouncementRecipientRepository extends JpaRepository<AnnouncementRecipient,Long> {
 List<AnnouncementRecipient> findByAnnouncementId(Long id);
 List<AnnouncementRecipient> findByAccountTypeAndAccountIdAndEnabledTrue(String type,Long id);
 Optional<AnnouncementRecipient> findByAnnouncementIdAndAccountTypeAndAccountId(Long id,String type,Long accountId);
}
