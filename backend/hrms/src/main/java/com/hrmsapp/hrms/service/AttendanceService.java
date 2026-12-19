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
    private static final int FACE_PHOTOS = 3;
    /** reject locations the device itself is this unsure about (metres) */
    private static final double MAX_GPS_ERROR = 150;

    private final AttendanceRecordRepository records;
    private final FaceProfileRepository faces;
    private final OfficeLocationRepository offices;
    private final EmployeeRepository employees;
    private final UserRepository users;
    private final MissedCheckoutService missed;
    private final EarlyCheckoutService early;
    private final CalendarService calendar;

    public AttendanceService(AttendanceRecordRepository records, FaceProfileRepository faces,
                             OfficeLocationRepository offices, EmployeeRepository employees,
                             UserRepository users, MissedCheckoutService missed, EarlyCheckoutService early,
                             CalendarService calendar) {
        this.records = records;
        this.faces = faces;
        this.offices = offices;
        this.employees = employees;
        this.users = users;
        this.missed = missed;
        this.early = early;
        this.calendar = calendar;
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
        m.put("faceEnrolled", faces.findById(employeeId).map(AttendanceService::isComplete).orElse(false));
        m.put("officeSet", offices.existsById(1L));
        boolean exempt = isExempt(employeeId);
        m.put("today", records.findByEmployeeIdAndWorkDate(employeeId, today)
                .map(r -> row(r, exempt)).orElse(null));
        m.put("history", records.findTop30LiteByEmployeeIdOrderByWorkDateDesc(employeeId)
                .stream().map(r -> {
                    Map<String, Object> h = row(r.getId(), r.getWorkDate(), r.getCheckInAt(), r.getCheckOutAt(),
                            r.getCheckInDistance(), r.getCheckOutDistance(), exempt);
                    h.put("outdoor", Boolean.TRUE.equals(r.getOutdoor()));
                    h.put("digipin", r.getCheckInDigipin());
                    return h;
                }).toList());

        // late-coming summary for the current month
        YearMonth ym = YearMonth.from(today);
        List<AttendanceLite> month = exempt ? List.of() : workingDaysOnly(employeeId, ym, records
                .findLiteByEmployeeIdAndWorkDateBetweenOrderByWorkDate(employeeId, ym.atDay(1), ym.atEndOfMonth()));
        int lates = (int) month.stream().filter(r -> AttendancePolicy.countsAsLate(r.getCheckInAt())).count();
        int halfDays = (int) month.stream().filter(r -> AttendancePolicy.isHalfDay(r.getCheckInAt())).count();
        LocalTime time = LocalTime.now(ZONE);
        boolean closed = !exempt && AttendancePolicy.isAfterClosing(time);
        // an approved missed-check-out explanation sent today: check-in stays open and is recorded at the send time
        Optional<LocalDateTime> sentAt = m.get("today") == null ? missed.approvedCheckInTime(employeeId) : Optional.empty();
        m.put("checkInOpen", exempt || sentAt.isPresent() || (!AttendancePolicy.isBeforeCheckInOpens(time) && !closed));
        m.put("checkInAs", sentAt.map(LocalDateTime::toString).orElse(null));
        m.put("checkOutOpen", !closed);
        m.put("exempt", exempt);
        m.put("missed", missed.blocked(employeeId));
        m.put("early", early.blocked(employeeId));
        m.put("policy", policy());
        m.put("monthLates", lates);
        m.put("monthHalfDays", halfDays);
        m.put("monthDeductionDays", AttendancePolicy.deductionDays(lates, halfDays));
        m.put("latesLeftBeforeCut", exempt ? null : AttendancePolicy.latesLeftBeforeCut(lates));
        return m;
    }

    @Transactional
    public Map<String, Object> enrollFace(Long employeeId, String photo,
                                          List<? extends List<? extends Number>> descriptors) {
        // older one-photo registrations may be replaced by a three-photo one
        FaceProfile face = faces.findById(employeeId).orElseGet(FaceProfile::new);
        if (face.descriptor != null && isComplete(face)) {
            throw new IllegalArgumentException("Your face is already registered. Ask Admin to reset it.");
        }
        if (descriptors == null || descriptors.size() != FACE_PHOTOS) {
            throw new IllegalArgumentException("Take all " + FACE_PHOTOS + " photos.");
        }
        List<double[]> samples = descriptors.stream().map(AttendanceService::checkDescriptor).toList();
        for (double[] sample : samples) {
            if (distance(samples.get(0), sample) > FACE_LIMIT) {
                throw new IllegalArgumentException("The photos do not look like the same face. Start again.");
            }
        }
        face.employeeId = employeeId;
        face.photo = checkPhoto(photo);
        face.descriptor = samples.stream()
                .map(x -> Arrays.stream(x).mapToObj(Double::toString).collect(Collectors.joining(",")))
                .collect(Collectors.joining(";"));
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
        if (!isComplete(face)) {
            throw new IllegalArgumentException("Register your face again with " + FACE_PHOTOS + " photos.");
        }

        // after an approved missed-check-out explanation the check-in is recorded at the time it was sent
        Optional<LocalDateTime> sentAt = "IN".equals(type) ? missed.approvedCheckInTime(employeeId) : Optional.empty();

        // timing window, checked first so the person is told straight away
        if (!isExempt(employeeId) && sentAt.isEmpty()) {
            LocalTime time = LocalTime.now(ZONE);
            if ("IN".equals(type) && AttendancePolicy.isBeforeCheckInOpens(time)) {
                throw new IllegalArgumentException("Check-in opens at 9:30 AM.");
            }
            if (AttendancePolicy.isAfterClosing(time)) {
                throw new IllegalArgumentException(("IN".equals(type) ? "Check-in" : "Check-out")
                        + " closed at 6:30 PM.");
            }
        }

        if ("OUT".equals(type) && early.blocked(employeeId) != null) {
            throw new IllegalArgumentException("Early check-out needs approval. Send your reason first.");
        }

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

        // the closest of the registered photos counts
        double[] live = checkDescriptor(descriptor);
        double best = Arrays.stream(face.descriptor.split(";"))
                .map(x -> Arrays.stream(x.split(",")).mapToDouble(Double::parseDouble).toArray())
                .mapToDouble(x -> distance(x, live))
                .min().orElse(Double.MAX_VALUE);
        if (best > FACE_LIMIT) {
            throw new IllegalArgumentException("Face did not match. Look straight at the camera in good light.");
        }
        checkPhoto(photo);

        LocalDateTime now = LocalDateTime.now(ZONE).withNano(0);
        AttendanceRecord r = records.findByEmployeeIdAndWorkDate(employeeId, now.toLocalDate()).orElse(null);

        if ("IN".equals(type)) {
            if (r != null) {
                throw new IllegalArgumentException("You have already checked in today.");
            }
            if (missed.blocked(employeeId) != null) {
                throw new IllegalArgumentException("You did not check out last time. Send an explanation and wait for approval.");
            }
            r = new AttendanceRecord();
            r.employeeId = employeeId;
            r.workDate = now.toLocalDate();
            r.checkInAt = sentAt.orElse(now);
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

    // ---------------- shared with outdoor check-in ----------------

    /**
     * Everything a normal punch checks except the office radius: registered face, a precise GPS fix,
     * the live face matching the registered one, and a valid photo.
     */
    @Transactional(readOnly = true)
    public void verifyCapture(Long employeeId, Double lat, Double lng, Double accuracy,
                              String photo, List<? extends Number> descriptor) {
        FaceProfile face = faces.findById(employeeId).orElseThrow(() ->
                new IllegalArgumentException("Register your face first."));
        if (!isComplete(face)) {
            throw new IllegalArgumentException("Register your face again with " + FACE_PHOTOS + " photos.");
        }
        checkCoordinates(lat, lng);
        if (accuracy == null || !(accuracy >= 0 && accuracy <= MAX_GPS_ERROR)) {
            throw new IllegalArgumentException(
                    "Your location is not accurate enough. Turn on precise location / GPS and try again.");
        }
        double[] live = checkDescriptor(descriptor);
        double best = Arrays.stream(face.descriptor.split(";"))
                .map(x -> Arrays.stream(x.split(",")).mapToDouble(Double::parseDouble).toArray())
                .mapToDouble(x -> distance(x, live))
                .min().orElse(Double.MAX_VALUE);
        if (best > FACE_LIMIT) {
            throw new IllegalArgumentException("Face did not match. Look straight at the camera in good light.");
        }
        checkPhoto(photo);
    }

    /** the office, if Admin has set it */
    @Transactional(readOnly = true)
    public Optional<OfficeLocation> officeLocation() {
        return offices.findById(1L);
    }

    /** whole metres between a point and the office */
    public static int metresFromOffice(OfficeLocation office, double lat, double lng) {
        return (int) Math.round(metres(lat, lng, office.latitude, office.longitude));
    }

    /** Super Admin has no timing rules */
    @Transactional(readOnly = true)
    public boolean isExemptActor(Long actorId) {
        return isExempt(actorId);
    }

    // ---------------- admin ----------------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> day(LocalDate date) {
        LocalDate d = date == null ? LocalDate.now(ZONE) : date;
        Set<Long> exempt = exemptIds();
        Map<Long, List<AttendanceLite>> monthLate = monthLateRecords(YearMonth.from(d), exempt);
        return records.findByWorkDateOrderByCheckInAt(d)
                .stream().map(r -> {
                    Map<String, Object> m = row(r, exempt.contains(r.employeeId));
                    addEmployee(m, r.employeeId);
                    List<AttendanceLite> list = monthLate.getOrDefault(r.employeeId, List.of());
                    int half = halfDays(list);
                    m.put("monthLates", list.size() - half);
                    m.put("monthHalfDays", half);
                    m.put("monthDeductionDays", AttendancePolicy.deductionDays(list.size() - half, half));
                    return m;
                }).toList();
    }

    /** Everyone who came late in the month, with the dates and the salary days it costs. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> lateReport(String month) {
        YearMonth ym = month == null || month.isBlank() ? YearMonth.now(ZONE) : parseMonth(month);
        Set<Long> exempt = exemptIds();
        Map<Long, List<AttendanceLite>> byActor = monthLateRecords(ym, exempt);
        List<Map<String, Object>> out = new ArrayList<>();
        byActor.forEach((id, list) -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", id);
            addEmployee(m, id);
            int half = halfDays(list);
            int lates = list.size() - half;
            m.put("lateCount", lates);
            m.put("halfDayCount", half);
            m.put("deductionDays", AttendancePolicy.deductionDays(lates, half));
            m.put("latesLeftBeforeCut", AttendancePolicy.latesLeftBeforeCut(lates));
            m.put("dates", list.stream()
                    .sorted(Comparator.comparing(AttendanceLite::getWorkDate))
                    .map(r -> {
                        Map<String, Object> x = new LinkedHashMap<>();
                        x.put("date", r.getWorkDate().toString());
                        x.put("checkIn", r.getCheckInAt().toLocalTime()
                                .format(java.time.format.DateTimeFormatter.ofPattern("HH:mm")));
                        x.put("minutesLate", AttendancePolicy.minutesLate(r.getCheckInAt()));
                        x.put("halfDay", AttendancePolicy.isHalfDay(r.getCheckInAt()));
                        return x;
                    }).toList());
            out.add(m);
        });
        out.sort(Comparator.<Map<String, Object>>comparingInt(m -> -((Integer) m.get("lateCount")))
                .thenComparing(m -> String.valueOf(m.get("name"))));
        return out;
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
        return row(r, isExempt(r.employeeId));
    }

    /** exempt = Super Admin: may come and go at any time, so is never late and never leaves early */
    private Map<String, Object> row(AttendanceRecord r, boolean exempt) {
        Map<String, Object> m = row(r.id, r.workDate, r.checkInAt, r.checkOutAt, r.checkInDistance, r.checkOutDistance, exempt);
        m.put("outdoor", Boolean.TRUE.equals(r.outdoor));
        m.put("digipin", r.checkInDigipin);
        m.put("inLat", r.checkInLat);
        m.put("inLng", r.checkInLng);
        return m;
    }

    private Map<String, Object> row(Long id, LocalDate date, LocalDateTime in, LocalDateTime out,
                                    Integer inDistance, Integer outDistance, boolean exempt) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", id);
        m.put("date", date.toString());
        m.put("checkIn", in.toString());
        m.put("checkOut", out == null ? null : out.toString());
        m.put("inDistance", inDistance);
        m.put("outDistance", outDistance);
        m.put("late", !exempt && AttendancePolicy.isLate(in));
        m.put("minutesLate", exempt ? 0 : AttendancePolicy.minutesLate(in));
        m.put("halfDay", !exempt && AttendancePolicy.isHalfDay(in));
        m.put("earlyOut", !exempt && AttendancePolicy.isEarlyOut(out));
        return m;
    }

    // ---------------- timing rules ----------------

    private Set<Long> exemptIds() {
        return users.findAll().stream()
                .filter(u -> u.getRole() != null && "SUPERADMIN".equalsIgnoreCase(u.getRole().trim()))
                .map(u -> -u.getId())
                .collect(Collectors.toSet());
    }

    private boolean isExempt(Long actorId) {
        return actorId != null && actorId < 0 && exemptIds().contains(actorId);
    }

    /** every late check-in of the month (half days included), per person, without weekly offs and holidays */
    private Map<Long, List<AttendanceLite>> monthLateRecords(YearMonth ym, Set<Long> exempt) {
        Map<Long, List<AttendanceLite>> byActor = new LinkedHashMap<>();
        for (AttendanceLite r : records.findLiteByWorkDateBetween(ym.atDay(1), ym.atEndOfMonth())) {
            if (!exempt.contains(r.getEmployeeId()) && AttendancePolicy.isLate(r.getCheckInAt())) {
                byActor.computeIfAbsent(r.getEmployeeId(), k -> new ArrayList<>()).add(r);
            }
        }
        byActor.replaceAll((id, list) -> workingDaysOnly(id, ym, list));
        byActor.values().removeIf(List::isEmpty);
        return byActor;
    }

    /** same rule as payroll: coming in late on a weekly off or holiday never cuts salary */
    private List<AttendanceLite> workingDaysOnly(Long actorId, YearMonth ym, List<AttendanceLite> list) {
        Long deptId = actorId < 0 ? null : employees.findById(actorId).map(Employee::getDeptId).orElse(null);
        Set<LocalDate> off = calendar.daysOff(actorId, deptId, ym.atDay(1), ym.atEndOfMonth());
        return list.stream().filter(r -> !off.contains(r.getWorkDate())).toList();
    }

    private static int halfDays(List<AttendanceLite> list) {
        return (int) list.stream().filter(r -> AttendancePolicy.isHalfDay(r.getCheckInAt())).count();
    }

    private static YearMonth parseMonth(String month) {
        try {
            return YearMonth.parse(month.trim());
        } catch (java.time.format.DateTimeParseException e) {
            throw new IllegalArgumentException("Invalid month. Use yyyy-MM.");
        }
    }

    private static Map<String, Object> policy() {
        Map<String, Object> p = new LinkedHashMap<>();
        p.put("checkInOpens", AttendancePolicy.CHECK_IN_OPENS.toString());
        p.put("halfDayAfter", AttendancePolicy.HALF_DAY_AFTER.toString());
        p.put("checkOutCloses", AttendancePolicy.CHECK_OUT_CLOSES.toString());
        p.put("officeStart", AttendancePolicy.OFFICE_START.toString());
        p.put("lateAfter", AttendancePolicy.LATE_AFTER.toString());
        p.put("officeEnd", AttendancePolicy.OFFICE_END.toString());
        p.put("latesPerStep", AttendancePolicy.LATES_PER_STEP);
        p.put("daysPerStep", AttendancePolicy.DAYS_PER_STEP);
        return p;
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

    private static boolean isComplete(FaceProfile face) {
        return face.descriptor.split(";").length >= FACE_PHOTOS;
    }

    /** how different two faces are: 0 is identical */
    private static double distance(double[] a, double[] b) {
        double sum = 0;
        for (int i = 0; i < a.length; i++) {
            sum += (a[i] - b[i]) * (a[i] - b[i]);
        }
        return Math.sqrt(sum);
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
