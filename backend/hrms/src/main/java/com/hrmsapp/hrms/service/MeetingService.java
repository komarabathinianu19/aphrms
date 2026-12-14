
package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.dto.MeetingRequest;
import com.hrmsapp.hrms.entity.Meeting;
import com.hrmsapp.hrms.entity.MeetingParticipant;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.MeetingRepository;
import com.hrmsapp.hrms.repository.UserRepository;
import com.hrmsapp.hrms.repository.EmployeeRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class MeetingService {

    private final MeetingRepository meetingRepository;

    private final UserRepository userRepository;

    private final EmployeeRepository employeeRepository;
    private final NotificationService notificationService;

    private static final ZoneId INDIA_ZONE =
        ZoneId.of("Asia/Kolkata");
        
public MeetingService(

    MeetingRepository meetingRepository,

    UserRepository userRepository,

    EmployeeRepository employeeRepository,

    NotificationService notificationService

) {

    this.meetingRepository = meetingRepository;

    this.userRepository = userRepository;

    this.employeeRepository = employeeRepository;

    this.notificationService = notificationService;
}

  
    // ==========================================
    // GET AUTHENTICATED USER
    // ==========================================

    private User getUser(String email) {

        return userRepository

            .findByEmailIgnoreCase(email)

            .filter(User::isActive)

            .orElseThrow(() ->

                new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Account access denied"
                )
            );
    }

    // ==========================================
    // SUPER ADMIN PERMISSION
    // ==========================================

    private User requireSuperAdmin(String email) {

        User user = getUser(email);

        if (!"superadmin".equalsIgnoreCase(
                user.getRole()
        )) {

            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Only Super Admin can schedule meetings"
            );
        }

        return user;
    }

    // ==========================================
    // ACTIVE PARTICIPANTS
    // ==========================================

    @Transactional(readOnly = true)
    public Map<String, Object> getAvailableParticipants(
        String email
    ) {

        requireSuperAdmin(email);

        List<Map<String, Object>> admins =
            new ArrayList<>();

        List<Map<String, Object>> heads =
            new ArrayList<>();

        // Actual active Admins from hrms_users

        userRepository.findAll()

            .stream()

            .filter(user ->

                user.isActive()

                && "admin".equalsIgnoreCase(
                    user.getRole()
                )

            )

            .forEach(user -> {

                Map<String, Object> data =
                    new LinkedHashMap<>();

                data.put("id", user.getId());

                data.put("type", "ADMIN");

                data.put("name", user.getName());

                data.put("email", user.getEmail());

                data.put("role", "Admin");

                admins.add(data);
            });

        // Actual active HODs from hrms_employees

        employeeRepository.findAll()

            .stream()

            .filter(employee ->

                employee.isActive()

                && "APPROVED".equals(
                    employee.getRegStatus()
                )

                && "Department Head".equals(
                    employee.getRole()
                )

            )

            .forEach(employee -> {

                Map<String, Object> data =
                    new LinkedHashMap<>();

                data.put("id", employee.getId());

                data.put("type", "HOD");

                data.put("name", employee.getName());

                data.put("email", employee.getEmail());

                data.put(
                    "deptId",
                    employee.getDeptId()
                );

                data.put(
                    "role",
                    "Department Head"
                );

                heads.add(data);
            });

        return Map.of(

            "admins", admins,

            "heads", heads
        );
    }

    // ==========================================
    // VALIDATE MEETING DETAILS
    // ==========================================

    private void validate(MeetingRequest request) {

        if (request == null) {

            throw new IllegalArgumentException(
                "Meeting details are required"
            );
        }

        if (

            request.title() == null

            || request.title().isBlank()

            || request.title().trim().length() > 200

        ) {

            throw new IllegalArgumentException(
                "Enter a valid meeting title"
            );
        }

        if (request.date() == null) {

            throw new IllegalArgumentException(
                "Meeting date is required"
            );
        }

        if (

            request.startTime() == null

            || request.endTime() == null

        ) {

            throw new IllegalArgumentException(
                "Start time and end time are required"
            );
        }

        if (!request.endTime().isAfter(
                request.startTime()
        )) {

            throw new IllegalArgumentException(
                "End time must be after start time"
            );
        }

        LocalDateTime start = LocalDateTime.of(

            request.date(),

            request.startTime()
        );

        if (start.isBefore(
                LocalDateTime.now(INDIA_ZONE)
        )) {

            throw new IllegalArgumentException(
                "Meeting start time must be in the future"
            );
        }

        if (

            request.description() != null

            && request.description().length() > 3000

        ) {

            throw new IllegalArgumentException(
                "Meeting description is too long"
            );
        }

        if (

            request.participants() == null

            || request.participants().isEmpty()

        ) {

            throw new IllegalArgumentException(
                "Select at least one participant"
            );
        }

        if (request.participants().size() > 1000) {

            throw new IllegalArgumentException(
                "Too many meeting participants"
            );
        }
    }

    // ==========================================
    // VERIFY AND CREATE PARTICIPANT
    // ==========================================

    private MeetingParticipant buildParticipant(

        MeetingRequest.ParticipantRequest input

    ) {

        if (

            input == null

            || input.id() == null

            || input.type() == null

            || input.id() <= 0

        ) {

            throw new IllegalArgumentException(
                "Invalid participant"
            );
        }

        String type = input.type()

            .trim()

            .toUpperCase(Locale.ROOT);

        MeetingParticipant participant =
            new MeetingParticipant();

        participant.setParticipantId(input.id());

        participant.setParticipantType(type);

        // ADMIN PARTICIPANT

        if ("ADMIN".equals(type)) {

            var admin = userRepository

                .findById(input.id())

                .filter(user ->

                    user.isActive()

                    && "admin".equalsIgnoreCase(
                        user.getRole()
                    )
                )

                .orElseThrow(() ->

                    new IllegalArgumentException(
                        "Selected Admin is inactive or unavailable"
                    )
                );

            participant.setName(
                admin.getName()
            );

            participant.setEmail(
                admin.getEmail()
            );

        // DEPARTMENT HEAD PARTICIPANT

        } else if ("HOD".equals(type)) {

            var head = employeeRepository

                .findById(input.id())

                .filter(employee ->

                    employee.isActive()

                    && "APPROVED".equals(
                        employee.getRegStatus()
                    )

                    && "Department Head".equals(
                        employee.getRole()
                    )

                )

                .orElseThrow(() ->

                    new IllegalArgumentException(
                        "Selected Department Head is unavailable"
                    )
                );

            participant.setName(
                head.getName()
            );

            participant.setEmail(
                head.getEmail()
            );

            participant.setDeptId(
                head.getDeptId()
            );

        } else {

            throw new IllegalArgumentException(
                "Invalid participant type"
            );
        }

        return participant;
    }

    // ==========================================
    // REMOVE DUPLICATE PARTICIPANTS
    // ==========================================

    private List<MeetingParticipant> prepareParticipants(
        MeetingRequest request
    ) {

        Set<String> added = new HashSet<>();

        List<MeetingParticipant> participants =
            new ArrayList<>();

        for (var input : request.participants()) {

            var participant =
                buildParticipant(input);

            String key =

                participant.getParticipantType()

                + ":"

                + participant.getParticipantId();

            if (added.add(key)) {

                participants.add(participant);
            }
        }

        return participants;
    }

    // ==========================================
    // COPY MEETING FORM DATA
    // ==========================================

    private void applyDetails(

        Meeting meeting,

        MeetingRequest request

    ) {

        meeting.setTitle(
            request.title().trim()
        );

        meeting.setDate(
            request.date()
        );

        meeting.setStartTime(
            request.startTime()
        );

        meeting.setEndTime(
            request.endTime()
        );

        meeting.setDescription(

            request.description() == null

                ? ""

                : request.description().trim()
        );
    }

    // ==========================================
    // CALCULATE REAL MEETING STATUS
    // ==========================================

    private String getStatus(Meeting meeting) {

        if (meeting.getCompletedAt() != null) {

            return "HELD";
        }

        LocalDateTime now =
            LocalDateTime.now(INDIA_ZONE);

        LocalDateTime start = LocalDateTime.of(

            meeting.getDate(),

            meeting.getStartTime()
        );

        LocalDateTime end = LocalDateTime.of(

            meeting.getDate(),

            meeting.getEndTime()
        );

        if (!now.isBefore(end)) {

            return "HELD";
        }

        if (!now.isBefore(start)) {

            return "ONGOING";
        }

        return "UPCOMING";
    }

    // ==========================================
    // SAFE FRONTEND RESPONSE
    // ==========================================

    private Map<String, Object> toResponse(
        Meeting meeting
    ) {

        Map<String, Object> result =
            new LinkedHashMap<>();

        result.put("id", meeting.getId());

        result.put("title", meeting.getTitle());

        result.put("date", meeting.getDate());

        result.put(
            "startTime",
            meeting.getStartTime().toString()
        );

        result.put(
            "endTime",
            meeting.getEndTime().toString()
        );

        // Compatibility with existing dashboard

        result.put(
            "time",
            meeting.getStartTime().toString()
        );

        result.put(
            "description",
            meeting.getDescription()
        );

        result.put(
            "by",
            meeting.getCreatedBy()
        );

        result.put(
            "status",
            getStatus(meeting)
        );

        result.put(
            "version",
            meeting.getVersion()
        );

        result.put(
            "createdAt",
            meeting.getCreatedAt()
        );

        result.put(
            "completedAt",
            meeting.getCompletedAt()
        );

        List<Map<String, Object>> details =
            new ArrayList<>();

        List<String> names =
            new ArrayList<>();

        for (var participant :
                meeting.getParticipants()) {

            Map<String, Object> data =
                new LinkedHashMap<>();

            data.put(
                "id",
                participant.getParticipantId()
            );

            data.put(
                "type",
                participant.getParticipantType()
            );

            data.put(
                "name",
                participant.getName()
            );

            data.put(
                "deptId",
                participant.getDeptId()
            );

            details.add(data);

            String role =

                "ADMIN".equals(
                    participant.getParticipantType()
                )

                ? "Admin"

                : "Department Head";

            names.add(

                participant.getName()

                + " · "

                + role
            );
        }

        result.put("participants", names);

        result.put(
            "participantDetails",
            details
        );

        result.put(
            "participantCount",
            details.size()
        );

        return result;
    }

 
// ==========================================
// CREATE MEETING
// SUPER ADMIN ONLY
// ==========================================

@Transactional
public Map<String, Object> createMeeting(

    MeetingRequest request,

    String email

) {

    User organizer =
        requireSuperAdmin(email);

    validate(request);

    List<MeetingParticipant> participants =
        prepareParticipants(request);

    Meeting meeting = new Meeting();

    applyDetails(meeting, request);

    meeting.setCreatedById(
        organizer.getId()
    );

    meeting.setCreatedBy(
        organizer.getName()
    );

    participants.forEach(
        meeting::addParticipant
    );

    Meeting saved =
        meetingRepository.saveAndFlush(meeting);

    // ======================================
    // NEW: NOTIFICATION TO INVITED ADMINS
    // ======================================

    Set<Long> notifiedAdmins = new HashSet<>();

    for (MeetingParticipant participant :
            saved.getParticipants()) {

        if ("ADMIN".equalsIgnoreCase(
                participant.getParticipantType()
        )) {

            Long adminId =
                participant.getParticipantId();

            if (!notifiedAdmins.add(adminId)) {

                continue;
            }

            notificationService.createNotification(

                adminId,

                organizer.getId(),

                "New Meeting Scheduled",

                "Super Admin scheduled a meeting: "
                    + saved.getTitle()

                    + "\nDate: "
                    + saved.getDate()

                    + "\nFrom: "
                    + saved.getStartTime()

                    + "\nTo: "
                    + saved.getEndTime()

                    + " IST",

                "MEETING",

                saved.getId(),

                "/meetings"
            );
        }
    }

    // EXISTING MEETING RESPONSE

    return toResponse(saved);
}

    // ==========================================
    // GET MEETINGS BY LOGGED-IN ROLE
    // ==========================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMeetings(
        String email
    ) {

        User user = getUser(email);

        List<Meeting> meetings;

        if ("superadmin".equalsIgnoreCase(
                user.getRole()
        )) {

            meetings = meetingRepository

                .findAllByOrderByDateAscStartTimeAsc();

        } else if ("admin".equalsIgnoreCase(
                user.getRole()
        )) {

            meetings = meetingRepository

                .findParticipantMeetings(

                    "ADMIN",

                    user.getId()
                );

        } else {

            throw new ResponseStatusException(

                HttpStatus.FORBIDDEN,

                "Meeting access denied"
            );
        }

        return meetings.stream()

            .map(this::toResponse)

            .toList();
    }

    // ==========================================
    // EDIT MEETING
    // ==========================================

    @Transactional
    public Map<String, Object> updateMeeting(

        Long id,

        MeetingRequest request,

        String email

    ) {

        requireSuperAdmin(email);

        validate(request);

        Meeting meeting = meetingRepository

            .findById(id)

            .orElseThrow(() ->

                new IllegalArgumentException(
                    "Meeting not found"
                )
            );

        if (!"UPCOMING".equals(
                getStatus(meeting)
        )) {

            throw new IllegalArgumentException(
                "Only upcoming meetings can be edited"
            );
        }

        if (

            request.version() == null

            || !request.version().equals(
                meeting.getVersion()
            )

        ) {

            throw new IllegalArgumentException(
                "Meeting was updated. Refresh and try again."
            );
        }

        List<MeetingParticipant> selected =
            prepareParticipants(request);

        applyDetails(meeting, request);

        // Remove participants who are no longer selected

        Set<String> selectedKeys = new HashSet<>();

        for (var p : selected) {

            selectedKeys.add(
                p.getParticipantType()
                    + ":" + p.getParticipantId()
            );
        }

        meeting.getParticipants().removeIf(p ->

            !selectedKeys.contains(
                p.getParticipantType()
                    + ":" + p.getParticipantId()
            )
        );

        // Add newly selected participants only

        Set<String> existingKeys = new HashSet<>();

        for (var p : meeting.getParticipants()) {

            existingKeys.add(
                p.getParticipantType()
                    + ":" + p.getParticipantId()
            );
        }

        for (var p : selected) {

            String key = p.getParticipantType()
                + ":" + p.getParticipantId();

            if (existingKeys.add(key)) {

                meeting.addParticipant(p);
            }
        }

        return toResponse(

            meetingRepository.saveAndFlush(meeting)
        );
    }

    // ==========================================
    // MARK MEETING COMPLETED
    // ==========================================

    @Transactional
    public Map<String, Object> completeMeeting(

        Long id,

        String email

    ) {

        requireSuperAdmin(email);

        Meeting meeting = meetingRepository

            .findById(id)

            .orElseThrow(() ->

                new IllegalArgumentException(
                    "Meeting not found"
                )
            );

        if ("UPCOMING".equals(getStatus(meeting))) {

            throw new IllegalArgumentException(
                "Meeting has not started yet"
            );
        }

        if (meeting.getCompletedAt() == null) {

            meeting.setCompletedAt(
                Instant.now()
            );
        }

        return toResponse(

            meetingRepository.saveAndFlush(meeting)
        );
    }
}
