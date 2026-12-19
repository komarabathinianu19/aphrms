package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;

/** The selfie of an outdoor check-in request, kept apart so request lists never load it. */
@Entity
@Table(name = "hrms_outdoor_checkin_photos")
public class OutdoorCheckinPhoto {
    @Id public Long requestId;
    @Column(columnDefinition = "longtext", nullable = false) public String photo;
}
