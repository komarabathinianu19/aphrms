
package com.hrmsapp.hrms.repository;

import com.hrmsapp.hrms.entity.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.List;
import java.util.Optional;


public interface AnnouncementRepository
        extends JpaRepository<Announcement, Long> {

    // Get all active announcements
    // Latest announcements appear first

    List<Announcement>
    findByActiveTrueOrderByCreatedAtDescIdDesc();

    // Get all announcements including inactive

    List<Announcement>
    findAllByOrderByCreatedAtDescIdDesc();

    // Get a specific active announcement

    Optional<Announcement>
    findByIdAndActiveTrue(Long id);

    // Get announcements created by a specific Admin

    List<Announcement>
    findByCreatedByIdAndActiveTrueOrderByCreatedAtDesc(
            Long createdById
    );

    // Count active announcements

    long countByActiveTrue();
}
