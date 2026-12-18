package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;

/** one photo per account: actorId is the employee id, or minus the user id for Admin / Super Admin */
@Entity
@Table(name = "hrms_profile_photos")
public class ProfilePhoto {
    @Id
    public Long actorId;

    @Column(nullable = false, columnDefinition = "text")
    public String image;
}
