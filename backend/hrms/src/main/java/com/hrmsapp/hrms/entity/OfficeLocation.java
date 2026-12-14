package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "hrms_office_location")
public class OfficeLocation {

    @Id
    public Long id = 1L;

    public double latitude;
    public double longitude;
    public int radiusMeters;
}
