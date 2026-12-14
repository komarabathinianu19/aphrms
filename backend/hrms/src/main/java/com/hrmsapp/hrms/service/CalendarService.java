
package com.hrmsapp.hrms.service;

import com.hrmsapp.hrms.dto.CalendarRequest;

import com.hrmsapp.hrms.entity.CalendarEntry;
import com.hrmsapp.hrms.entity.User;

import com.hrmsapp.hrms.repository.CalendarRepository;
import com.hrmsapp.hrms.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

import java.util.List;
import java.util.Locale;

@Service
public class CalendarService {

    private final CalendarRepository calendarRepository;

    private final UserRepository userRepository;

    private final NotificationService notificationService;

    private static final ZoneId INDIA_ZONE =
        ZoneId.of("Asia/Kolkata");

    private static final DateTimeFormatter DATE_FORMAT =
        DateTimeFormatter.ofPattern(
            "dd MMM yyyy",
            Locale.ENGLISH
        );

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public CalendarService(

        CalendarRepository calendarRepository,

        UserRepository userRepository,

        NotificationService notificationService

    ) {

        this.calendarRepository = calendarRepository;

        this.userRepository = userRepository;

        this.notificationService = notificationService;
    }

    // ==========================================
    // GET AUTHENTICATED WEB USER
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
    // ADMIN ONLY PERMISSION
    // ==========================================

    private User requireAdmin(String email) {

        User user = getUser(email);

        if (!"admin".equalsIgnoreCase(
                user.getRole()
        )) {

            throw new ResponseStatusException(

                HttpStatus.FORBIDDEN,

                "Only Admin can manage calendar entries"
            );
        }

        return user;
    }

    // ==========================================
    // NORMALIZE CALENDAR TYPE
    // ==========================================

    private String normalizeType(String type) {

        if ("Holiday".equalsIgnoreCase(type)) {

            return "Holiday";
        }

        if ("Event".equalsIgnoreCase(type)) {

            return "Event";
        }

        throw new IllegalArgumentException(
            "Calendar type must be Holiday or Event"
        );
    }

    // ==========================================
    // VALIDATE CALENDAR DETAILS
    // ==========================================

    private void validate(CalendarRequest request) {

        if (request == null) {

            throw new IllegalArgumentException(
                "Calendar details are required"
            );
        }

        if (

            request.title() == null

            || request.title().isBlank()

            || request.title().trim().length() > 200

        ) {

            throw new IllegalArgumentException(
                "Enter a valid holiday or event title"
            );
        }

        if (request.date() == null) {

            throw new IllegalArgumentException(
                "Calendar date is required"
            );
        }

        normalizeType(request.type());

        if (

            request.note() != null

            && request.note().length() > 3000

        ) {

            throw new IllegalArgumentException(
                "Note is too long"
            );
        }
    }

    // ==========================================
    // COPY CALENDAR FORM DETAILS
    // ==========================================

    private void applyDetails(

        CalendarEntry entry,

        CalendarRequest request

    ) {

        entry.setTitle(
            request.title().trim()
        );

        entry.setDate(
            request.date()
        );

        entry.setType(
            normalizeType(request.type())
        );

        entry.setNote(

            request.note() == null

                ? ""

                : request.note().trim()
        );
    }

    // ==========================================
    // FIND CALENDAR ENTRY
    // ==========================================

    private CalendarEntry findEntry(Long id) {

        return calendarRepository

            .findById(id)

            .orElseThrow(() ->

                new ResponseStatusException(

                    HttpStatus.NOT_FOUND,

                    "Calendar entry not found"
                )
            );
    }

    // ==========================================
    // GET ALL CALENDAR ENTRIES
    // ==========================================

    @Transactional(readOnly = true)
    public List<CalendarEntry> getCalendar() {

        return calendarRepository

            .findAllByOrderByDateAscIdAsc();
    }

    // ==========================================
    // GET SINGLE CALENDAR ENTRY
    // ==========================================

    @Transactional(readOnly = true)
    public CalendarEntry getCalendarById(Long id) {

        return findEntry(id);
    }

    // ==========================================
    // GET UPCOMING HOLIDAYS AND EVENTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<CalendarEntry> getUpcoming() {

        LocalDate today =
            LocalDate.now(INDIA_ZONE);

        return calendarRepository

            .findByDateGreaterThanEqualOrderByDateAscIdAsc(
                today
            );
    }

    // ==========================================
    // GET MONTHLY CALENDAR
    // ==========================================

    @Transactional(readOnly = true)
    public List<CalendarEntry> getMonthlyCalendar(

        int year,

        int month

    ) {

        if (

            year < 1900

            || year > 9999

            || month < 1

            || month > 12

        ) {

            throw new IllegalArgumentException(
                "Invalid year or month"
            );
        }

        YearMonth selectedMonth =
            YearMonth.of(year, month);

        return calendarRepository

            .findByDateBetweenOrderByDateAscIdAsc(

                selectedMonth.atDay(1),

                selectedMonth.atEndOfMonth()
            );
    }

    // ==========================================
    // CREATE HOLIDAY OR EVENT
    // ==========================================

    @Transactional
    public CalendarEntry createCalendar(

        CalendarRequest request,

        String email

    ) {

        User admin = requireAdmin(email);

        validate(request);

        String title =
            request.title().trim();

        String type =
            normalizeType(request.type());

        boolean duplicate = calendarRepository

            .existsByTitleIgnoreCaseAndDateAndType(

                title,

                request.date(),

                type
            );

        if (duplicate) {

            throw new IllegalArgumentException(

                "This holiday or event already exists"
            );
        }

        CalendarEntry entry =
            new CalendarEntry();

        applyDetails(entry, request);

        entry.setCreatedById(
            admin.getId()
        );

        entry.setCreatedBy(
            admin.getName()
        );

        CalendarEntry saved =
            calendarRepository.saveAndFlush(entry);

        // SEND NOTIFICATION AFTER DATABASE SAVE

        notifyWebUsers(

            saved,

            admin.getId(),

            "CREATED"
        );

        return saved;
    }

    // ==========================================
    // EDIT HOLIDAY OR EVENT
    // ==========================================

    @Transactional
    public CalendarEntry updateCalendar(

        Long id,

        CalendarRequest request,

        String email

    ) {

        User admin = requireAdmin(email);

        validate(request);

        CalendarEntry entry = findEntry(id);

        if (

            request.version() == null

            || !request.version().equals(
                entry.getVersion()
            )

        ) {

            throw new ResponseStatusException(

                HttpStatus.CONFLICT,

                "Calendar entry was updated. Refresh and try again."
            );
        }

        boolean duplicate = calendarRepository

            .existsByTitleIgnoreCaseAndDateAndTypeAndIdNot(

                request.title().trim(),

                request.date(),

                normalizeType(request.type()),

                id
            );

        if (duplicate) {

            throw new IllegalArgumentException(

                "This holiday or event already exists"
            );
        }

        String newTitle =
            request.title().trim();

        String newType =
            normalizeType(request.type());

        String newNote = request.note() == null
            ? ""
            : request.note().trim();

        boolean changed =

            !java.util.Objects.equals(
                entry.getTitle(),
                newTitle
            )

            || !java.util.Objects.equals(
                entry.getDate(),
                request.date()
            )

            || !java.util.Objects.equals(
                entry.getType(),
                newType
            )

            || !java.util.Objects.equals(
                entry.getNote(),
                newNote
            );

        if (!changed) {

            return entry;
        }

        applyDetails(entry, request);

        CalendarEntry saved =
            calendarRepository.saveAndFlush(entry);

        notifyWebUsers(

            saved,

            admin.getId(),

            "UPDATED"
        );

        return saved;
    }

    // ==========================================
    // DELETE HOLIDAY OR EVENT
    // ==========================================

    @Transactional
    public void deleteCalendar(

        Long id,

        String email

    ) {

        User admin = requireAdmin(email);

        CalendarEntry entry = findEntry(id);

        notifyWebUsers(

            entry,

            admin.getId(),

            "REMOVED"
        );

        calendarRepository.delete(entry);

        calendarRepository.flush();
    }

    // ==========================================
    // SEND CALENDAR NOTIFICATIONS
    // ADMIN AND SUPER ADMIN WEB ACCOUNTS
    // ==========================================

    private void notifyWebUsers(

        CalendarEntry entry,

        Long senderId,

        String action

    ) {

        String title = switch (action) {

            case "UPDATED" ->

                entry.getType() + " Updated";

            case "REMOVED" ->

                entry.getType() + " Removed";

            default ->

                "New " + entry.getType() + " Published";
        };

        String message = switch (action) {

            case "UPDATED" ->

                "Admin updated: " + entry.getTitle();

            case "REMOVED" ->

                "Admin removed: " + entry.getTitle();

            default ->

                "Admin published: " + entry.getTitle();
        };

        message +=

            "\nDate: "

            + entry.getDate().format(DATE_FORMAT);

        final String notificationMessage = message;

        userRepository.findAll()

            .stream()

            .filter(User::isActive)

            .filter(user ->

                "admin".equalsIgnoreCase(user.getRole())

                || "superadmin".equalsIgnoreCase(
                    user.getRole()
                )
            )

            // DO NOT NOTIFY THE PERSON WHO POSTED

            .filter(user ->

                !user.getId().equals(senderId)
            )

            .forEach(user ->

                notificationService.createNotification(

                    user.getId(),

                    senderId,

                    title,

                    notificationMessage,

                    "CALENDAR",

                    entry.getId(),

                    "/calendar"
                )
            );
    }
}
