package com.hrmsapp.hrms.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "hrms_browser_sessions")
public class BrowserSession {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    public String getId() { return id; }
}
