package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.entity.AttendanceRecord;
import com.hrmsapp.hrms.entity.Employee;
import com.hrmsapp.hrms.entity.OfficeLocation;
import com.hrmsapp.hrms.entity.OutdoorCheckinPhoto;
import com.hrmsapp.hrms.entity.OutdoorCheckinRequest;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Check-in from outside the office, for office work.
 *
 * The person sends their live location (with its DigiPIN) and a selfie. Nothing is recorded yet.
 * Employee / Team Leader -> Department Head, head -> Admin, Admin -> Super Admin. When nobody answers
 * within 30 minutes the request moves up: Department Head -> Admin -> Super Admin.
 *
 * When someone approves, the check-in is saved with the time the person SENT the request,
 * not the time of approval, so waiting for an approver never makes anyone late.
 */
@Service
public class OutdoorCheckinService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter HM = DateTimeFormatter.ofPattern("hh:mm a", Locale.ENGLISH);
    private static final String HEAD = "head";
    private static final String ADMIN = "admin";
    private static final String SUPER = "superadmin";

    private final OutdoorCheckinRequestRepository requests;
    private final OutdoorCheckinPhotoRepository photos;
    private final AttendanceRecordRepository records;
    private final EmployeeRepository employees;
    private final UserRepository users;
    private final NotificationService notifications;
    private final AttendanceService attendance;
    private final MissedCheckoutService missed;
    private final long minutes;

    public OutdoorCheckinService(OutdoorCheckinRequestRepository requests, OutdoorCheckinPhotoRepository photos,
                                 AttendanceRecordRepository records, EmployeeRepository employees,
                                 UserRepository users, NotificationService notifications,
                                 AttendanceService attendance, MissedCheckoutService missed,
                                 @Value("${app.attendance.escalation-minutes:30}") long minutes) {
        this.requests = requests;
        this.photos = photos;
        this.records = records;
        this.employees = employees;
        this.users = users;
        this.notifications = notifications;
        this.attendance = attendance;
        this.missed = missed;
        this.minutes = minutes;
    }

    private record Actor(Long id, String name, String role, Long deptId) {}

    private Actor actor(Long actorId) {
        if (actorId < 0) {
            User u = users.findById(-actorId).orElseThrow(() -> new IllegalArgumentException("Account not found"));
            return new Actor(actorId, u.getName(),
                    "SUPERADMIN".equalsIgnoreCase(u.getRole().trim()) ? "Super Admin" : "Admin", null);
        }
        Employee e = employees.findById(actorId).orElseThrow(() -> new IllegalArgumentException("Employee not found"));
        return new Actor(actorId, e.getName(), e.getRole(), e.getDeptId());
    }

    // ---------------- the person asking ----------------

    @Transactional
    public Map<String, Object> request(Long actorId, Double lat, Double lng, Double accuracy,
                                       String photo, List<? extends Number> descriptor, String purpose) {
        Actor a = actor(actorId);
        LocalDateTime now = LocalDateTime.now(ZONE).withNano(0);
        LocalDate today = now.toLocalDate();

        // same timing window as a normal check-in
        if (!attendance.isExemptActor(actorId)) {
            if (AttendancePolicy.isBeforeCheckInOpens(now.toLocalTime())) {
                throw new IllegalArgumentException("Check-in opens at 9:30 AM.");
            }
            if (AttendancePolicy.isAfterClosing(now.toLocalTime())) {
                throw new IllegalArgumentException("Check-in closed at 6:30 PM.");
            }
        }
        if (records.findByEmployeeIdAndWorkDate(actorId, today).isPresent()) {
            throw new IllegalArgumentException("You have already checked in today.");
        }
        if (missed.blocked(actorId) != null) {
            throw new IllegalArgumentException("You did not check out last time. Send an explanation and wait for approval.");
        }
        Optional<OutdoorCheckinRequest> open = requests.findFirstByActorIdAndWorkDateOrderByIdDesc(actorId, today);
        if (open.isPresent() && "Pending".equals(open.get().status)) {
            throw new IllegalArgumentException("Your request is already waiting for approval.");
        }

        // face, GPS accuracy and photo: the same checks as a normal punch
        attendance.verifyCapture(actorId, lat, lng, accuracy, photo, descriptor);

        // at the office? then the normal Check in button is the right one
        int distance = 0;
        Optional<OfficeLocation> office = attendance.officeLocation();
        if (office.isPresent()) {
            distance = AttendanceService.metresFromOffice(office.get(), lat, lng);
            if (distance <= office.get().radiusMeters) {
                throw new IllegalArgumentException("You are at the office. Use the normal Check in button.");
            }
        }
        String digipin = DigiPin.of(lat, lng);
        if (digipin == null) {
            throw new IllegalArgumentException("DigiPIN works only for places in India. Check your location and try again.");
        }
        String why = purpose == null ? "" : purpose.trim();
        if (why.length() > 300) {
            throw new IllegalArgumentException("Keep the purpose within 300 characters.");
        }

        OutdoorCheckinRequest q = new OutdoorCheckinRequest();
        q.actorId = a.id();
        q.name = a.name();
        q.jobRole = a.role();
        q.deptId = a.deptId();
        q.workDate = today;
        q.requestedAt = now;
        q.latitude = lat;
        q.longitude = lng;
        q.accuracy = Math.round(accuracy);
        q.distance = distance;
        q.digipin = digipin;
        q.purpose = why.isEmpty() ? null : why;
        q.status = "Pending";
        q.createdAt = Instant.now();

        if ("Super Admin".equals(a.role())) {
            // nobody is above the Super Admin: the check-in is recorded straight away
            q.level = SUPER;
            q.status = "Approved";
            q.actionBy = a.name();
            q.actionRole = a.role();
            q.actionAt = q.createdAt;
            requests.saveAndFlush(q);
            savePhoto(q.id, photo);
            q.attendanceId = createCheckIn(q, photo).id;
            requests.saveAndFlush(q);
            return view(q, false);
        }
        if ("Admin".equals(a.role())) {
            q.level = SUPER;
        } else if ("Department Head".equals(a.role()) || heads(a.deptId()).isEmpty()) {
            q.level = accounts(ADMIN).isEmpty() ? SUPER : ADMIN;
        } else {
            q.level = HEAD;
        }
        q.escalateAt = SUPER.equals(q.level) ? null : Instant.now().plusSeconds(minutes * 60);
        requests.saveAndFlush(q);
        savePhoto(q.id, photo);
        tellApprovers(q);
        return view(q, false);
    }

    /** today's request of this person, newest first; null when there is none */
    @Transactional(readOnly = true)
    public Map<String, Object> current(Long actorId) {
        return requests.findFirstByActorIdAndWorkDateOrderByIdDesc(actorId, LocalDate.now(ZONE))
                .map(q -> view(q, false)).orElse(null);
    }

    // ---------------- the approvers ----------------

    /** what this person has to decide or has already decided; Admin and Super Admin see everything */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> list(Long actorId) {
        Actor a = actor(actorId);
        return requests.findTop200ByOrderByIdDesc().stream()
                .filter(q -> canSee(a, q))
                .map(q -> view(q, canDecide(a, q)))
                .toList();
    }

    /** the selfie, for the people who can see the request */
    @Transactional(readOnly = true)
    public String photo(Long actorId, Long id) {
        Actor a = actor(actorId);
        OutdoorCheckinRequest q = requests.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Request not found"));
        if (!canSee(a, q) && !a.id().equals(q.actorId)) {
            throw new IllegalArgumentException("This request is not waiting for your decision.");
        }
        return photos.findById(id).map(p -> p.photo)
                .orElseThrow(() -> new IllegalArgumentException("Photo not found"));
    }

    @Transactional
    public Map<String, Object> decide(Long actorId, Long id, String status) {
        if (!"Approved".equals(status) && !"Rejected".equals(status)) {
            throw new IllegalArgumentException("Choose Approved or Rejected.");
        }
        Actor a = actor(actorId);
        OutdoorCheckinRequest q = requests.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Request not found"));
        if (q.escalateAt != null && !q.escalateAt.isAfter(Instant.now()) && "Pending".equals(q.status)) {
            throw new IllegalArgumentException("The time to respond is over. This request is moving to the next level.");
        }
        if (!canDecide(a, q)) {
            throw new IllegalArgumentException("This request is not waiting for your decision.");
        }
        if (q.workDate.isBefore(LocalDate.now(ZONE))) {
            throw new IllegalArgumentException("This request is from an earlier day and can no longer be approved.");
        }

        q.actionBy = a.name();
        q.actionRole = a.role();
        q.actionAt = Instant.now();
        q.escalateAt = null;

        if ("Rejected".equals(status)) {
            q.status = "Rejected";
            requests.saveAndFlush(q);
            send(q.actorId, a.id(), "Outdoor check-in rejected",
                    a.name() + " rejected your outdoor check-in request.", q.id);
            return view(q, false);
        }

        if (records.findByEmployeeIdAndWorkDate(q.actorId, q.workDate).isPresent()) {
            // checked in some other way meanwhile: nothing left to approve
            q.status = "Closed";
            requests.saveAndFlush(q);
            return view(q, false);
        }
        String photo = photos.findById(q.id).map(p -> p.photo)
                .orElseThrow(() -> new IllegalArgumentException("Photo not found"));
        q.status = "Approved";
        q.attendanceId = createCheckIn(q, photo).id;
        requests.saveAndFlush(q);
        send(q.actorId, a.id(), "Outdoor check-in approved",
                a.name() + " approved your outdoor check-in. It is recorded at " + q.requestedAt.format(HM)
                        + ", the time you sent the request.", q.id);
        return view(q, false);
    }

    /** Nobody answered in time: head -> admin -> super admin. */
    @Transactional
    public void escalateDue() {
        LocalDate today = LocalDate.now(ZONE);
        // a request of an earlier day can no longer give a check-in
        for (OutdoorCheckinRequest q : requests.findByStatusAndWorkDateBefore("Pending", today)) {
            q.status = "Closed";
            q.escalateAt = null;
        }
        for (OutdoorCheckinRequest q : requests.findByStatusAndEscalateAtLessThanEqual("Pending", Instant.now())) {
            if (q.workDate.isBefore(today)) {
                continue;
            }
            q.level = HEAD.equals(q.level) && !accounts(ADMIN).isEmpty() ? ADMIN : SUPER;
            q.escalateAt = SUPER.equals(q.level) ? null : Instant.now().plusSeconds(minutes * 60);
            tellApprovers(q);
        }
    }

    // ---------------- helpers ----------------

    /** the check-in itself: the time is the moment the request was sent */
    private AttendanceRecord createCheckIn(OutdoorCheckinRequest q, String photo) {
        AttendanceRecord r = new AttendanceRecord();
        r.employeeId = q.actorId;
        r.workDate = q.workDate;
        // a missed-check-out explanation approved today counts from the time it was sent, if that was earlier
        r.checkInAt = missed.approvedCheckInTime(q.actorId)
                .filter(t -> t.isBefore(q.requestedAt)).orElse(q.requestedAt);
        r.checkInLat = q.latitude;
        r.checkInLng = q.longitude;
        r.checkInDistance = q.distance;
        r.checkInPhoto = photo;
        r.outdoor = true;
        r.checkInDigipin = q.digipin;
        return records.saveAndFlush(r);
    }

    private void savePhoto(Long requestId, String photo) {
        OutdoorCheckinPhoto p = new OutdoorCheckinPhoto();
        p.requestId = requestId;
        p.photo = photo;
        photos.save(p);
    }

    private boolean canSee(Actor a, OutdoorCheckinRequest q) {
        return a.id() < 0
                || ("Department Head".equals(a.role()) && Objects.equals(a.deptId(), q.deptId) && !a.id().equals(q.actorId));
    }

    private boolean canDecide(Actor a, OutdoorCheckinRequest q) {
        if (!"Pending".equals(q.status) || a.id().equals(q.actorId)) {
            return false;
        }
        return switch (q.level) {
            case HEAD -> "Department Head".equals(a.role()) && Objects.equals(a.deptId(), q.deptId);
            case ADMIN -> "Admin".equals(a.role());
            case SUPER -> "Super Admin".equals(a.role());
            default -> false;
        };
    }

    private List<Employee> heads(Long deptId) {
        return employees.findAll().stream()
                .filter(e -> e.isActive() && "APPROVED".equals(e.getRegStatus()))
                .filter(e -> "Department Head".equals(e.getRole()) && Objects.equals(deptId, e.getDeptId()))
                .toList();
    }

    private List<User> accounts(String role) {
        return users.findAll().stream().filter(u -> u.isActive() && role.equalsIgnoreCase(u.getRole())).toList();
    }

    private void tellApprovers(OutdoorCheckinRequest q) {
        List<Long> ids = HEAD.equals(q.level)
                ? heads(q.deptId).stream().map(Employee::getId).toList()
                : accounts(q.level).stream().map(u -> -u.getId()).toList();
        for (Long to : ids) {
            send(to, q.actorId, "Outdoor check-in: " + q.name,
                    q.name + " is outside the office on office work and asked to check in at "
                            + q.requestedAt.format(HM) + ". DigiPIN " + q.digipin + " ("
                            + String.format(Locale.ROOT, "%.5f, %.5f", q.latitude, q.longitude) + ")."
                            + (q.purpose == null ? "" : " Purpose: " + q.purpose), q.id);
        }
    }

    private void send(Long to, Long from, String title, String message, Long requestId) {
        notifications.notifyRecipient(to < 0 ? "USER" : "EMPLOYEE", Math.abs(to), Math.abs(from),
                title, message, "OUTDOOR_CHECKIN", requestId);
    }

    private static Map<String, Object> view(OutdoorCheckinRequest q, boolean canDecide) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", q.id);
        m.put("name", q.name);
        m.put("jobRole", q.jobRole);
        m.put("date", q.workDate.toString());
        m.put("requestedAt", q.requestedAt.toString());
        m.put("latitude", q.latitude);
        m.put("longitude", q.longitude);
        m.put("accuracy", q.accuracy);
        m.put("distance", q.distance);
        m.put("digipin", q.digipin);
        m.put("purpose", q.purpose);
        m.put("status", q.status);
        m.put("level", q.level);
        m.put("createdAt", q.createdAt == null ? null : q.createdAt.toString());
        m.put("actionBy", q.actionBy);
        m.put("canDecide", canDecide);
        return m;
    }
}
