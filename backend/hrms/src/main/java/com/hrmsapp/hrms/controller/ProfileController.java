package com.hrmsapp.hrms.controller;

import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/** every account reads and changes only its own profile: identity comes from the login token */
@RestController
@RequestMapping("/api/profile")
public class ProfileController {
    private static final String PREFIX = "data:image/jpeg;base64,";

    private final EmployeeRepository employees;
    private final UserRepository users;
    private final ProfilePhotoRepository photos;

    public ProfileController(EmployeeRepository employees, UserRepository users, ProfilePhotoRepository photos) {
        this.employees = employees;
        this.users = users;
        this.photos = photos;
    }

    private Map<String, Object> details(Authentication a) {
        Map<String, Object> m = new LinkedHashMap<>();
        String principal = a.getName();
        if (principal.startsWith("emp:")) {
            Employee e = employees.findById(Long.valueOf(principal.substring(4))).orElseThrow();
            m.put("actorId", e.getId());
            m.put("name", e.getName());
            m.put("email", e.getEmail());
            m.put("mobile", e.getMobile());
            m.put("gender", e.getGender());
            m.put("employeeId", e.getEmployeeId());
            m.put("designation", e.getDesignation());
            m.put("role", e.getRole());
            m.put("deptId", e.getDeptId());
            m.put("joiningDate", e.getJoiningDate() == null ? null : e.getJoiningDate().toString());
        } else {
            User u = users.findByEmailIgnoreCase(principal).orElseThrow();
            m.put("actorId", -u.getId());
            m.put("name", u.getName());
            m.put("email", u.getEmail());
            m.put("mobile", u.getMobile());
            m.put("gender", u.getGender());
            m.put("role", "superadmin".equalsIgnoreCase(u.getRole()) ? "Super Admin" : "Admin");
        }
        return m;
    }

    @GetMapping
    public Map<String, Object> get(Authentication a) {
        Map<String, Object> m = details(a);
        m.put("photo", photos.findById((Long) m.get("actorId")).map(p -> p.image).orElse(null));
        return m;
    }

    @PutMapping("/photo")
    public ResponseEntity<?> save(Authentication a, @RequestBody Map<String, String> body) {
        String image = body.get("image");
        if (image == null || !image.startsWith(PREFIX) || image.length() > 400_000 || !jpeg(image)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Choose a smaller JPG or PNG photo."));
        }
        ProfilePhoto p = new ProfilePhoto();
        p.actorId = (Long) details(a).get("actorId");
        p.image = image;
        photos.save(p);
        return ResponseEntity.ok(Map.of("success", true));
    }

    @DeleteMapping("/photo")
    public ResponseEntity<?> remove(Authentication a) {
        photos.findById((Long) details(a).get("actorId")).ifPresent(photos::delete);
        return ResponseEntity.ok(Map.of("success", true));
    }

    private static boolean jpeg(String image) {
        try {
            byte[] b = Base64.getDecoder().decode(image.substring(PREFIX.length()));
            return b.length > 3 && (b[0] & 255) == 255 && (b[1] & 255) == 216;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
