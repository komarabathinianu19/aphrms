package com.hrmsapp.hrms.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import java.io.ByteArrayInputStream;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

/** Report authorization, scope, privacy and sharing on in-memory fakes (no database, no production data). */
class ReportServiceTest {
    static final String SA = "sa@test", AD = "ad@test";
    static final String[] PRIVATE = {"PRIVATE-DESC", "PRIVATE-NOTE", "SECRET", "docs.google", "proof.pdf"};

    ReportRepository reports = mock(ReportRepository.class);
    WorkLogRepository logs = mock(WorkLogRepository.class);
    WorkLogFileRepository files = mock(WorkLogFileRepository.class);
    UrgentTaskRepository tasks = mock(UrgentTaskRepository.class);
    EmployeeRepository employees = mock(EmployeeRepository.class);
    UserRepository users = mock(UserRepository.class);
    NotificationService notifications = mock(NotificationService.class);
    ReportService service;
    Map<Long, Report> store = new LinkedHashMap<>();
    List<Employee> staff = new ArrayList<>();
    Map<Long, Employee> byId = new HashMap<>();
    List<WorkLog> allLogs = new ArrayList<>();

    private Employee emp(long id, String role, long dept) {
        Employee e = mock(Employee.class);
        when(e.getId()).thenReturn(id); when(e.getName()).thenReturn("Emp" + id); when(e.getEmployeeId()).thenReturn("E" + id);
        when(e.getRole()).thenReturn(role); when(e.getDeptId()).thenReturn(dept);
        when(e.isActive()).thenReturn(true); when(e.getRegStatus()).thenReturn("APPROVED");
        when(employees.findById(id)).thenReturn(Optional.of(e));
        staff.add(e); byId.put(id, e);
        return e;
    }

    private User user(long id, String email, String role) {
        User u = mock(User.class);
        when(u.getId()).thenReturn(id); when(u.getName()).thenReturn("User" + id); when(u.getRole()).thenReturn(role);
        when(u.isActive()).thenReturn(true);
        when(users.findByEmailIgnoreCase(email)).thenReturn(Optional.of(u));
        return u;
    }

    private WorkLog log(long owner, long dept, LocalDate d, String status) {
        WorkLog w = new WorkLog();
        w.id = 1000L + allLogs.size(); w.ownerType = "EMPLOYEE"; w.ownerId = owner; w.ownerName = "Emp" + owner; w.ownerRank = 1;
        w.deptId = dept; w.workDate = d; w.title = "Work"; w.status = status; w.description = "PRIVATE-DESC";
        w.sheetLinks = "Sheet\thttps://docs.google.com/spreadsheets/d/SECRET\n"; w.createdAt = LocalDateTime.now();
        allLogs.add(w);
        return w;
    }

    @BeforeEach
    void setUp() {
        User sa = user(1, SA, "SUPERADMIN"), ad = user(2, AD, "ADMIN");
        emp(1, "Department Head", 10); emp(2, "Team Leader", 10); emp(3, "Employee", 10);
        emp(4, "Department Head", 20); emp(5, "Team Leader", 20); emp(6, "Employee", 20);
        when(employees.findAll()).thenReturn(staff);
        when(users.findAll()).thenReturn(List.of(sa, ad));
        LocalDate today = LocalDate.now(java.time.ZoneId.of("Asia/Kolkata"));
        log(3, 10, today, "COMPLETED"); log(3, 10, today, "IN_PROGRESS"); log(6, 20, today, "BLOCKED");   // two submissions, same day
        when(logs.findByOwnerRankAndWorkDateBetween(eq(1), any(), any())).thenAnswer(i -> List.copyOf(allLogs));
        when(logs.findByOwnerTypeAndOwnerIdAndWorkDateBetweenOrderByWorkDateDescIdDesc(any(), any(), any(), any()))
                .thenAnswer(i -> allLogs.stream().filter(w -> w.ownerType.equals(i.getArgument(0)) && w.ownerId.equals(i.getArgument(1))).toList());
        when(files.info(any())).thenReturn(List.of());
        UrgentTask t = new UrgentTask();
        t.id = 1L; t.title = "T"; t.description = "PRIVATE-DESC"; t.completionNote = "PRIVATE-NOTE"; t.assignedTo = 3L; t.assignedToType = "EMPLOYEE";
        t.status = "COMPLETED"; t.dueDate = today;
        when(tasks.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(t));
        long[] seq = {0};
        when(reports.save(any(Report.class))).thenAnswer(i -> keep(i.getArgument(0), seq));
        when(reports.saveAndFlush(any(Report.class))).thenAnswer(i -> keep(i.getArgument(0), seq));
        when(reports.findById(any())).thenAnswer(i -> Optional.ofNullable(store.get((Long) i.getArgument(0))));
        when(reports.findBySourceIdAndRecipientTypeAndRecipientId(any(), any(), any())).thenAnswer(i -> store.values().stream()
                .filter(r -> Objects.equals(r.sourceId, i.getArgument(0)) && Objects.equals(r.recipientType, i.getArgument(1))
                        && Objects.equals(r.recipientId, i.getArgument(2))).findFirst());
        when(reports.findByRecipientTypeAndRecipientIdOrderByIdDesc(any(), any())).thenAnswer(i -> store.values().stream()
                .filter(r -> Objects.equals(r.recipientType, i.getArgument(0)) && Objects.equals(r.recipientId, i.getArgument(1))).toList());
        when(reports.findBySenderTypeAndSenderIdOrderByIdDesc(any(), any())).thenAnswer(i -> store.values().stream()
                .filter(r -> Objects.equals(r.senderType, i.getArgument(0)) && Objects.equals(r.senderId, i.getArgument(1))).toList());
        service = new ReportService(reports, logs, files, tasks, employees, users, notifications);
        ReflectionTestUtils.setField(service, "maxDays", 366);
    }

    private Report keep(Report r, long[] seq) {
        if (r.id == null) r.id = ++seq[0];
        store.put(r.id, r);
        return r;
    }

    private static ReportService.Generate gen(String scope) { return new ReportService.Generate("TODAY", null, null, scope, null); }

    private static void assertStatus(int code, Runnable r) {
        assertEquals(code, assertThrows(ResponseStatusException.class, r::run).getStatusCode().value());
    }

    private long draft(String who, String scope) { return (Long) service.generate(who, gen(scope)).get("id"); }

    private Set<String> recipients(String who, long id) {
        Set<String> out = new TreeSet<>();
        for (Object o : (List<?>) service.recipients(who, id).get("recipients")) {
            Map<?, ?> m = (Map<?, ?>) o;
            out.add(m.get("type") + ":" + m.get("id"));
        }
        return out;
    }

    private static String flat(Object snapshotMap) {
        var s = (ReportFiles.Snapshot) snapshotMap;
        return s.title() + s.summary() + s.columns() + s.rows();
    }

    // ---------- generate ----------

    @Test
    void scopesPerRole() {
        for (String who : List.of("emp:3", "emp:2", "emp:1", AD, SA)) assertNotNull(draft(who, "MINE"), who);
        assertStatus(403, () -> service.generate("emp:3", gen("DEPARTMENT")));
        assertStatus(403, () -> service.generate("emp:3", gen("SUMMARY")));
        assertNotNull(draft("emp:2", "DEPARTMENT"));
        assertStatus(403, () -> service.generate("emp:2", gen("SUMMARY")));
        assertNotNull(draft("emp:1", "DEPARTMENT"));
        assertNotNull(draft("emp:1", "SUMMARY"));
        for (String who : List.of(AD, SA)) {
            assertNotNull(draft(who, "SUMMARY"), who);
            assertStatus(403, () -> service.generate(who, gen("DEPARTMENT")));
        }
        assertStatus(403, () -> service.generate("emp:3", gen("bogus")));
        assertStatus(400, () -> service.generate("emp:3", null));
    }

    @Test
    void invalidPeriodsAreRejected() {
        assertStatus(400, () -> service.generate("emp:3", new ReportService.Generate("NOPE", null, null, "MINE", null)));
        assertStatus(400, () -> service.generate("emp:3", new ReportService.Generate("CUSTOM", LocalDate.now(), LocalDate.now().minusDays(1), "MINE", null)));
        assertStatus(400, () -> service.generate("emp:3", new ReportService.Generate("CUSTOM", null, null, "MINE", null)));
        assertStatus(400, () -> service.generate("emp:3", new ReportService.Generate("CUSTOM", LocalDate.now().minusDays(400), LocalDate.now(), "MINE", null)));
    }

    @Test
    void countsAreUniqueAndSeparatedByDepartment() {
        var hod = (ReportFiles.Snapshot) service.get("emp:1", draft("emp:1", "SUMMARY")).get("snapshot");
        assertEquals("1 of 1", value(hod, "Employees who submitted"));
        assertEquals("2", value(hod, "Submissions"));          // two submissions, one employee
        assertEquals("1", value(hod, "Tasks COMPLETED"));      // one task, counted once
        assertFalse(flat(hod).contains("Emp6"));
        var admin = (ReportFiles.Snapshot) service.get(AD, draft(AD, "SUMMARY")).get("snapshot");
        assertEquals("2 of 2", value(admin, "Employees who submitted"));
        assertEquals("3", value(admin, "Submissions"));
    }

    private static String value(ReportFiles.Snapshot s, String key) {
        return s.summary().stream().filter(l -> l.get(0).equals(key)).findFirst().orElseThrow().get(1);
    }

    @Test
    void emptyRangeProducesEmptyReport() {
        allLogs.clear();
        when(tasks.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());
        var s = (ReportFiles.Snapshot) service.get("emp:2", draft("emp:2", "DEPARTMENT")).get("snapshot");
        assertTrue(s.rows().isEmpty());
    }

    @Test
    void departmentReportStaysInsideTheManagersDepartment() {
        var s = flat(service.get("emp:2", draft("emp:2", "DEPARTMENT")).get("snapshot"));
        assertTrue(s.contains("Emp3"));
        assertFalse(s.contains("Emp6"));
        assertTrue(s.contains("PRIVATE-DESC"));                 // a team leader may see own-department detail
    }

    // ---------- privacy of senior summaries ----------

    @Test
    void summaryReportsNeverContainPrivateData() throws Exception {
        for (String who : List.of("emp:1", AD, SA)) {
            long id = draft(who, "SUMMARY");
            var snap = (ReportFiles.Snapshot) service.get(who, id).get("snapshot");
            for (String p : PRIVATE) assertFalse(flat(snap).contains(p), who + " snapshot " + p);
            try (var book = new XSSFWorkbook(new ByteArrayInputStream(service.file(who, id, false)))) {
                StringBuilder all = new StringBuilder();
                for (Sheet sh : book) for (Row r : sh) for (Cell c : r) all.append(c.toString()).append('|');
                for (String p : PRIVATE) assertFalse(all.toString().contains(p), who + " xlsx " + p);
            }
            assertEquals("%PDF", new String(service.file(who, id, true), 0, 4));
            for (String p : PRIVATE) assertFalse(store.get(id).snapshot.contains(p), who + " stored " + p);
        }
    }

    // ---------- sharing matrix ----------

    @Test
    void recipientMatrix() {
        assertEquals(Set.of("EMPLOYEE:1", "EMPLOYEE:2"), recipients("emp:3", draft("emp:3", "MINE")));
        assertEquals(Set.of("EMPLOYEE:4", "EMPLOYEE:5"), recipients("emp:6", draft("emp:6", "MINE")));
        assertEquals(Set.of("EMPLOYEE:1"), recipients("emp:2", draft("emp:2", "DEPARTMENT")));
        assertEquals(Set.of("EMPLOYEE:1"), recipients("emp:2", draft("emp:2", "MINE")));
        assertEquals(Set.of("USER:1", "USER:2"), recipients("emp:1", draft("emp:1", "SUMMARY")));
        assertEquals(Set.of(), recipients("emp:1", draft("emp:1", "DEPARTMENT")));
        assertEquals(Set.of("USER:1"), recipients(AD, draft(AD, "SUMMARY")));
        assertEquals(Set.of("USER:2"), recipients(SA, draft(SA, "SUMMARY")));
        assertEquals(Set.of(), recipients(SA, draft(SA, "MINE")));
    }

    @Test
    void serverRejectsAlteredRecipientsAndNotes() {
        long id = draft("emp:3", "MINE");
        assertStatus(403, () -> service.send("emp:3", id, new ReportService.Send("EMPLOYEE", 4L, "")));    // other department
        assertStatus(403, () -> service.send("emp:3", id, new ReportService.Send("USER", 2L, "")));        // Admin
        assertStatus(403, () -> service.send("emp:3", id, new ReportService.Send("EMPLOYEE", 3L, "")));    // self
        assertStatus(403, () -> service.send("emp:3", id, new ReportService.Send("USER", 1L, "")));        // Super Admin
        long summary = draft("emp:1", "SUMMARY");
        assertStatus(400, () -> service.send("emp:1", summary, new ReportService.Send("USER", 2L, "free text with details")));
        assertStatus(400, () -> service.send("emp:1", summary, null));
        verifyNoInteractions(notifications);
    }

    @Test
    void sendNotifiesOnlyTheRecipientOnceWithNoContent() {
        long id = draft("emp:1", "SUMMARY");
        service.get("emp:1", id); service.file("emp:1", id, true); service.file("emp:1", id, false);
        verifyNoInteractions(notifications);                                  // preview and export never notify
        var first = service.send("emp:1", id, new ReportService.Send("USER", 2L, "For your review"));
        var again = service.send("emp:1", id, new ReportService.Send("USER", 2L, "For your review"));
        assertEquals(first.get("id"), again.get("id"));
        var body = ArgumentCaptor.forClass(String.class);
        verify(notifications, times(1)).notifyRecipient(eq("USER"), eq(2L), eq(1L), eq("Report received"), body.capture(), eq("REPORT_RECEIVED"), eq((Long) first.get("id")));
        for (String p : PRIVATE) assertFalse(body.getValue().contains(p));
        verifyNoMoreInteractions(notifications);
    }

    // ---------- access, snapshot, revocation ----------

    @Test
    void onlySenderAndRecipientCanOpenOrDownload() {
        long draft = draft("emp:3", "MINE");
        long sent = (Long) service.send("emp:3", draft, new ReportService.Send("EMPLOYEE", 1L, "")).get("id");
        for (String denied : List.of("emp:2", "emp:4", "emp:5", "emp:6", AD, SA)) {
            assertStatus(404, () -> service.get(denied, sent));
            assertStatus(404, () -> service.file(denied, sent, true));
            assertStatus(404, () -> service.get(denied, draft));
            assertStatus(404, () -> service.acknowledge(denied, sent));
        }
        assertStatus(404, () -> service.get("emp:1", draft));                  // recipient cannot open the sender's draft
        assertNull(store.get(sent).viewedAt);
        assertEquals(true, service.get("emp:1", sent).get("received"));
        assertNotNull(store.get(sent).viewedAt);
        assertNotNull(service.acknowledge("emp:1", sent).get("acknowledgedAt"));
        assertEquals("ACKNOWLEDGED", service.get("emp:1", sent).get("state"));
        assertStatus(403, () -> service.acknowledge("emp:3", sent));           // only the recipient acknowledges
    }

    @Test
    void sentCopyIsAnImmutableSnapshot() {
        long draft = draft("emp:3", "MINE");
        long sent = (Long) service.send("emp:3", draft, new ReportService.Send("EMPLOYEE", 1L, "")).get("id");
        int before = ((ReportFiles.Snapshot) service.get("emp:1", sent).get("snapshot")).rows().size();
        allLogs.clear();
        assertEquals(before, ((ReportFiles.Snapshot) service.get("emp:1", sent).get("snapshot")).rows().size());
        assertTrue(before > 0);
    }

    @Test
    void accessIsRevokedAfterRoleOrDepartmentChangeOrRevoke() {
        long sent = (Long) service.send("emp:3", draft("emp:3", "MINE"), new ReportService.Send("EMPLOYEE", 2L, "")).get("id");
        assertNotNull(service.get("emp:2", sent));
        when(byId.get(2L).getRole()).thenReturn("Employee");                    // team leader demoted
        assertStatus(404, () -> service.get("emp:2", sent));
        when(byId.get(2L).getRole()).thenReturn("Team Leader");
        when(byId.get(2L).getDeptId()).thenReturn(20L);                         // moved department
        assertStatus(404, () -> service.get("emp:2", sent));
        assertStatus(404, () -> service.file("emp:2", sent, false));
        assertEquals(List.of(), service.list("emp:2", "received"));
        when(byId.get(2L).getDeptId()).thenReturn(10L);
        assertNotNull(service.get("emp:2", sent));
        assertStatus(404, () -> service.revoke("emp:2", sent));                 // recipient cannot revoke
        service.revoke("emp:3", sent);
        assertStatus(404, () -> service.get("emp:2", sent));
        assertEquals(List.of(), service.list("emp:2", "received"));
    }

    @Test
    void boxesAreValidated() {
        draft("emp:3", "MINE");
        assertEquals(1, service.list("emp:3", "drafts").size());
        assertEquals(0, service.list("emp:3", "sent").size());
        assertStatus(400, () -> service.list("emp:3", "everything"));
    }
}
