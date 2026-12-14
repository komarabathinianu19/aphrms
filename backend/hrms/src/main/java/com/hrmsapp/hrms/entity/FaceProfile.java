package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "hrms_face_profiles")
public class FaceProfile {

    @Id
    public Long employeeId;

    /** 128 numbers describing the face, comma separated */
    @Column(nullable = false, columnDefinition = "text")
    public String descriptor;

    @Column(nullable = false, columnDefinition = "longtext")
    public String photo;

    @Column(nullable = false)
    public LocalDateTime createdAt;
}
