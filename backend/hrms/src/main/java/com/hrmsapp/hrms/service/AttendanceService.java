package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AttendanceService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    /** lower = stricter. face-api's usual limit is 0.6 */
    private static final double FACE_LIMIT = 0.5;
    /** reject locations the device itself is this unsure about (metres) */
    private static final double MAX_GPS_ERROR = 150;

    private final AttendanceRecordRepository records;
    private final FaceProfileRepository faces;
    private final OfficeLocationRepository offices;
    private final EmployeeRepository employees;
    private final UserRepository users;

    public AttendanceService(AttendanceRecordRepository records, FaceProfileRepository faces,
                             OfficeLocationRepository offices, EmployeeRepository employees,
                             UserRepository users) {
        this.records = records;
        this.faces = faces;
        this.offices = offices;
        this.employees = employees;
        this.users = users;
    }

    /**
     * Who is calling. Employees, Team Leaders and HODs are stored under their employee id.
     * Admin and Super Admin live in a different table, so they are stored under minus their
     * user id; that way the two groups can never share an id.
     */
    @Transactional(readOnly = true)
    public Long actorId(String principal) {
        if (principal != null && principal.startsWith("emp:")) {
            return Long.valueOf(principal.substring(4));
        }
        User user = users.findByEmailIgnoreCase(principal == null ? "" : principal)
                .orElseThrow(() -> new IllegalArgumentException("Account not found"));
        return -user.getId();
    }

    // ---------------- employee ----------------

    @Transactional(readOnly = true)
    public Map<String, Object> status(Long employeeId) {
        LocalDate today = LocalDate.now(ZONE);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("faceEnrolled", faces.existsById(employeeId));
        m.put("officeSet", offices.existsById(1L));
        m.put("today", records.findByEmployeeIdAndWorkDate(employeeId, today)
                .map(this::row).orElse(null));
        m.put("history", records.findTop30ByEmployeeIdOrderByWorkDateDesc(employeeId)
                .stream().map(this::row).toList());
        return m;
    }

    @Transactional
    public Map<String, Object> enrollFace(Long employeeId, String photo, List<? extends Number> descriptor) {
        if (faces.existsById(employeeId)) {
            throw new IllegalArgumentException("Your face is already registered. Ask Admin to reset it.");
        }
        FaceProfile face = new FaceProfile();
        face.employeeId = employeeId;
        face.photo = checkPhoto(photo);
        face.descriptor = Arrays.stream(checkDescriptor(descriptor))
                .mapToObj(Double::toString).collect(Collectors.joining(","));
        face.createdAt = LocalDateTime.now(ZONE);
        faces.save(face);
        return Map.of("success", true);
    }

    @Transactional
    public Map<String, Object> punch(Long employeeId, String type, Double lat, Double lng, Double accuracy,
                                     String photo, List<? extends Number> descriptor) {
        if (!"IN".equals(type) && !"OUT".equals(type)) {
            throw new IllegalArgumentException("Invalid request");
        }
        OfficeLocation office = offices.findById(1L).orElseThrow(() ->
                new IllegalArgumentException("Office location is not set. Please contact Admin."));
        FaceProfile face = faces.findById(employeeId).orElseThrow(() ->
                new IllegalArgumentException("Register your face first."));

        checkCoordinates(lat, lng);
        if (accuracy == null || !(accuracy >= 0 && accuracy <= MAX_GPS_ERROR)) {
            throw new IllegalArgumentException(
                    "Your location is not accurate enough. Turn on precise location / GPS and try again.");
        }
        int distance = (int) Math.round(metres(lat, lng, office.latitude, office.longitude));
        if (distance > office.radiusMeters) {
            throw new IllegalArgumentException("You are " + distance + " m from the office. You must be within "
                    + office.radiusMeters + " m.");
        }

        double[] saved = Arrays.stream(face.descriptor.split(",")).mapToDouble(Double::parseDouble).toArray();
        double[] live = checkDescriptor(descriptor);
        double sum = 0;
        for (int i = 0; i < saved.length; i++) {
            sum += (saved[i] - live[i]) * (saved[i] - live[i]);
        }
        if (Math.sqrt(sum) > FACE_LIMIT) {
            throw new IllegalArgumentException("Face did not match. Look straight at the camera in good light.");
        }
        checkPhoto(photo);

        LocalDateTime now = LocalDateTime.now(ZONE).withNano(0);
        AttendanceRecord r = records.findByEmployeeIdAndWorkDate(employeeId, now.toLocalDate()).orElse(null);

        if ("IN".equals(type)) {
            if (r != null) {
                throw new IllegalArgumentException("You have already checked in today.");
            }
            r = new AttendanceRecord();
            r.employeeId = employeeId;
            r.workDate = now.toLocalDate();
            r.checkInAt = now;
            r.checkInLat = lat;
            r.checkInLng = lng;
            r.checkInDistance = distance;
            r.checkInPhoto = photo;
        } else {
            if (r == null) {
                throw new IllegalArgumentException("Check in first.");
            }
            if (r.checkOutAt != null) {
                throw new IllegalArgumentException("You have already checked out today.");
            }
            r.checkOutAt = now;
            r.checkOutLat = lat;
            r.checkOutLng = lng;
            r.checkOutDistance = distance;
            r.checkOutPhoto = photo;
        }
        return row(records.saveAndFlush(r));
    }

    // ---------------- admin ----------------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> day(LocalDate date) {
        return records.findByWorkDateOrderByCheckInAt(date == null ? LocalDate.now(ZONE) : date)
                .stream().map(r -> {
                    Map<String, Object> m = row(r);
                    addEmployee(m, r.employeeId);
                    return m;
                }).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> photos(Long recordId) {
        AttendanceRecord r = records.findById(recordId)
                .orElseThrow(() -> new IllegalArgumentException("Record not found"));
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("registered", faces.findById(r.employeeId).map(f -> f.photo).orElse(null));
        m.put("checkIn", r.checkInPhoto);
        m.put("checkOut", r.checkOutPhoto);
        return m;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> registeredFaces() {
        return faces.findAll().stream().map(f -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", f.employeeId);
            m.put("photo", f.photo);
            addEmployee(m, f.employeeId);
            return m;
        }).toList();
    }

    @Transactional
    public void resetFace(Long employeeId) {
        faces.findById(employeeId).ifPresent(faces::delete);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> office() {
        Map<String, Object> m = new LinkedHashMap<>();
        offices.findById(1L).ifPresent(o -> {
            m.put("latitude", o.latitude);
            m.put("longitude", o.longitude);
            m.put("radiusMeters", o.radiusMeters);
        });
        return m;
    }

    @Transactional
    public Map<String, Object> saveOffice(Double lat, Double lng, Integer radius) {
        checkCoordinates(lat, lng);
        if (radius == null || radius < 30 || radius > 2000) {
            throw new IllegalArgumentException("Radius must be between 30 and 2000 metres");
        }
        OfficeLocation o = offices.findById(1L).orElseGet(OfficeLocation::new);
        o.latitude = lat;
        o.longitude = lng;
        o.radiusMeters = radius;
        offices.save(o);
        return office();
    }

    // ---------------- helpers ----------------

    private void addEmployee(Map<String, Object> m, Long id) {
        if (id < 0) {
            User u = users.findById(-id).orElse(null);
            m.put("name", u == null ? "Removed user" : u.getName());
            m.put("employeeId", "-");
            m.put("jobRole", u == null ? "-"
                    : "SUPERADMIN".equalsIgnoreCase(u.getRole().trim()) ? "Super Admin" : "Admin");
            return;
        }
        Employee e = employees.findById(id).orElse(null);
        m.put("name", e == null ? "Removed employee" : e.getName());
        m.put("employeeId", e == null ? "-" : e.getEmployeeId());
        m.put("jobRole", e == null ? "-" : e.getRole());
    }

    private Map<String, Object> row(AttendanceRecord r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.id);
        m.put("date", r.workDate.toString());
        m.put("checkIn", r.checkInAt.toString());
        m.put("checkOut", r.checkOutAt == null ? null : r.checkOutAt.toString());
        m.put("inDistance", r.checkInDistance);
        m.put("outDistance", r.checkOutDistance);
        return m;
    }

    private static void checkCoordinates(Double lat, Double lng) {
        if (lat == null || lng == null || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) {
            throw new IllegalArgumentException("Invalid location");
        }
    }

    private static String checkPhoto(String photo) {
        if (photo == null || !photo.startsWith("data:image/jpeg;base64,") || photo.length() > 500_000) {
            throw new IllegalArgumentException("Invalid photo");
        }
        return photo;
    }

    private static double[] checkDescriptor(List<? extends Number> values) {
        if (values == null || values.size() != 128) {
            throw new IllegalArgumentException("Face was not captured properly. Try again.");
        }
        double[] result = new double[128];
        for (int i = 0; i < 128; i++) {
            Object v = values.get(i);
            if (!(v instanceof Number n) || !Double.isFinite(n.doubleValue())) {
                throw new IllegalArgumentException("Face was not captured properly. Try again.");
            }
            result[i] = n.doubleValue();
        }
        return result;
    }

    /** straight-line distance between two GPS points */
    private static double metres(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * 6_371_000 * Math.asin(Math.sqrt(a));
    }
}
