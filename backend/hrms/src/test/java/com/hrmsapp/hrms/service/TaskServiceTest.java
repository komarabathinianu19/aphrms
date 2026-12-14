package com.hrmsapp.hrms.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.hrmsapp.hrms.dto.TaskRequest;
import com.hrmsapp.hrms.dto.TaskUpdateRequest;
import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

/** Authorization / notification rules of TaskService on isolated mocks (no database, no production data). */
class TaskServiceTest {
    static final String SA = "sa@test", AD = "ad@test";
    UrgentTaskRepository tasks = mock(UrgentTaskRepository.class);
    TaskAttachmentRepository attachments = mock(TaskAttachmentRepository.class);
    UserRepository users = mock(UserRepository.class);
    EmployeeRepository employees = mock(EmployeeRepository.class);
    TaskUpdateRepository updates = mock(TaskUpdateRepository.class);
    TaskUpdateFileRepository updateFiles = mock(TaskUpdateFileRepository.class);
    NotificationService notifications = mock(NotificationService.class);
    TaskService service;
    List<Employee> staff = new ArrayList<>();

    private Employee emp(long id, String role, Long dept, boolean active, String reg) {
        Employee e = mock(Employee.class);
        when(e.getId()).thenReturn(id);
        when(e.getName()).thenReturn("Emp" + id);
        when(e.getEmployeeId()).thenReturn("E" + id);
        when(e.getRole()).thenReturn(role);
        when(e.getDeptId()).thenReturn(dept);
        when(e.isActive()).thenReturn(active);
        when(e.getRegStatus()).thenReturn(reg);
        when(employees.findById(id)).thenReturn(Optional.of(e));
        staff.add(e);
        return e;
    }

    private User user(long id, String email, String role) {
        User u = mock(User.class);
        when(u.getId()).thenReturn(id);
        when(u.getName()).thenReturn("User" + id);
        when(u.getRole()).thenReturn(role);
        when(u.isActive()).thenReturn(true);
        when(users.findById(id)).thenReturn(Optional.of(u));
        when(users.findByEmailIgnoreCase(email)).thenReturn(Optional.of(u));
        return u;
    }

    @BeforeEach
    void setUp() {
        User superAdmin = user(1, SA, "SUPERADMIN");   // USER id 1 and EMPLOYEE id 1 deliberately overlap
        User admin = user(2, AD, "ADMIN");
        emp(1, "Department Head", 10L, true, "APPROVED");
        emp(2, "Team Leader", 10L, true, "APPROVED");
        emp(3, "Employee", 10L, true, "APPROVED");
        emp(4, "Department Head", 20L, true, "APPROVED");
        emp(5, "Team Leader", 20L, true, "APPROVED");
        emp(6, "Employee", 20L, true, "APPROVED");
        emp(7, "Employee", 10L, false, "APPROVED");
        emp(8, "Employee", 10L, true, "PENDING");
        emp(9, "Employee", 30L, true, "APPROVED");      // department 30 has a head but no team leader
        emp(10, "Department Head", 30L, true, "APPROVED");
        when(employees.findAll()).thenReturn(staff);
        when(users.findAll()).thenReturn(List.of(superAdmin, admin));
        when(tasks.findAssignedBy(any(), any())).thenReturn(List.of());
        when(attachments.findAttachmentInfo(any())).thenReturn(List.of());
        when(updateFiles.info(any())).thenReturn(List.of());
        when(tasks.saveAndFlush(any(UrgentTask.class))).thenAnswer(i -> { UrgentTask t = i.getArgument(0); t.id = 100L; return t; });
        when(updates.saveAndFlush(any(TaskUpdate.class))).thenAnswer(i -> { TaskUpdate u = i.getArgument(0); u.id = 5L; return u; });
        service = new TaskService(tasks, attachments, users, employees, updates, notifications, updateFiles);
    }

    private static TaskRequest req(long to, String type) {
        return new TaskRequest("Title", "Do it", to, type, "HIGH", LocalDate.now().plusDays(2));
    }

    private static void assertStatus(int code, Runnable r) {
        var ex = assertThrows(ResponseStatusException.class, r::run);
        assertEquals(code, ex.getStatusCode().value());
    }

    // ---------- assignment ----------

    @Test
    void employeeCannotAssign() {
        assertStatus(403, () -> service.createTask("emp:3", req(6, "EMPLOYEE"), null));
    }

    @Test
    void crossDepartmentAndSelfAssignmentRejected() {
        assertStatus(403, () -> service.createTask("emp:2", req(6, "EMPLOYEE"), null));   // TL -> other dept
        assertStatus(403, () -> service.createTask("emp:1", req(6, "EMPLOYEE"), null));   // HOD -> other dept
        assertStatus(403, () -> service.createTask("emp:2", req(2, "EMPLOYEE"), null));   // self
        assertStatus(403, () -> service.createTask("emp:2", req(1, "EMPLOYEE"), null));   // TL -> own HOD (upwards)
        assertStatus(403, () -> service.createTask("emp:1", req(2, "USER"), null));       // HOD -> Admin account
        assertStatus(403, () -> service.createTask(AD, req(1, "USER"), null));            // Admin -> Super Admin
        assertStatus(403, () -> service.createTask(SA, req(1, "USER"), null));            // Super Admin -> self
    }

    @Test
    void inactiveOrUnapprovedTargetRejected() {
        assertStatus(400, () -> service.createTask("emp:2", req(7, "EMPLOYEE"), null));
        assertStatus(400, () -> service.createTask("emp:2", req(8, "EMPLOYEE"), null));
        assertStatus(400, () -> service.createTask("emp:2", req(999, "EMPLOYEE"), null));
        assertStatus(400, () -> service.createTask("emp:2", req(0, "EMPLOYEE"), null));
    }

    @Test
    void permittedAssignmentsNotifyTheAssigneeAndKeepIdsApart() {
        var saved = service.createTask("emp:2", req(3, "EMPLOYEE"), null);
        assertEquals("EMPLOYEE", saved.get("assignedToType"));
        verify(notifications).notifyRecipient(eq("EMPLOYEE"), eq(3L), eq(2L), eq("New task assigned"), anyString(), eq("TASK"), eq(100L));

        // Admin assigns to EMPLOYEE id 1 (the HOD) - must not be confused with USER id 1 (Super Admin)
        var toHod = service.createTask(AD, req(1, "EMPLOYEE"), null);
        assertEquals("Emp1", toHod.get("employeeName"));
        assertEquals("EMPLOYEE", toHod.get("assignedToType"));
        // Super Admin assigns to USER id 2 (Admin)
        assertEquals("User2", service.createTask(SA, req(2, "USER"), null).get("employeeName"));
    }

    @Test
    void assignablePeoplePerRole() {
        assertEquals(Set.of("EMPLOYEE:2", "EMPLOYEE:3"), ids(service.getAssignable("emp:1")));
        assertEquals(Set.of("EMPLOYEE:3"), ids(service.getAssignable("emp:2")));
        assertEquals(Set.of(), ids(service.getAssignable("emp:3")));
        Set<String> admin = ids(service.getAssignable(AD));
        assertFalse(admin.contains("USER:1"));
        assertTrue(admin.contains("EMPLOYEE:1") && admin.contains("EMPLOYEE:6"));
        assertFalse(admin.contains("EMPLOYEE:7") || admin.contains("EMPLOYEE:8"));
        assertTrue(ids(service.getAssignable(SA)).containsAll(Set.of("USER:2", "EMPLOYEE:1", "EMPLOYEE:6")));
    }

    private static Set<String> ids(List<Map<String, Object>> rows) {
        Set<String> s = new TreeSet<>();
        rows.forEach(r -> s.add(r.get("type") + ":" + r.get("id")));
        return s;
    }

    // ---------- progress, completion, notifications ----------

    private UrgentTask task(long assignee, String assignedByType, long assignedBy, String status) {
        UrgentTask t = new UrgentTask();
        t.id = 100L; t.title = "Audit"; t.description = "d"; t.assignedTo = assignee; t.assignedToType = "EMPLOYEE";
        t.employeeName = "Emp" + assignee; t.assignedById = assignedBy; t.assignedByType = assignedByType;
        t.assignedByName = "Boss"; t.assignedByRole = "ADMIN"; t.priority = "HIGH"; t.dueDate = LocalDate.now().plusDays(1);
        t.status = status; t.startedAt = LocalDateTime.now().minusHours(1);
        when(tasks.findById(100L)).thenReturn(Optional.of(t));
        return t;
    }

    private Set<String> notified() {
        var type = ArgumentCaptor.forClass(String.class);
        var id = ArgumentCaptor.forClass(Long.class);
        verify(notifications, atLeast(0)).notifyRecipient(type.capture(), id.capture(), any(), any(), any(), any(), any());
        Set<String> out = new TreeSet<>();
        for (int i = 0; i < type.getAllValues().size(); i++) out.add(type.getAllValues().get(i) + ":" + id.getAllValues().get(i));
        return out;
    }

    @Test
    void onlyTheAssigneeMayUpdateAndCompletionIsOnce() {
        task(3, "USER", 2, "IN_PROGRESS");
        assertStatus(403, () -> service.addUpdate("emp:2", 100L, new TaskUpdateRequest("x", "COMPLETED")));   // TL
        assertStatus(403, () -> service.addUpdate(AD, 100L, new TaskUpdateRequest("x", "COMPLETED")));        // assigner
        assertStatus(403, () -> service.addUpdate("emp:6", 100L, new TaskUpdateRequest("x", "COMPLETED")));   // other dept
        service.addUpdate("emp:3", 100L, new TaskUpdateRequest("done", "COMPLETED"));
        assertStatus(400, () -> service.addUpdate("emp:3", 100L, new TaskUpdateRequest("again", "COMPLETED")));
        verify(updates, times(1)).saveAndFlush(any(TaskUpdate.class));
    }

    @Test
    void pendingTaskCannotBeCompletedDirectly() {
        task(3, "USER", 2, "PENDING");
        assertStatus(400, () -> service.addUpdate("emp:3", 100L, new TaskUpdateRequest("x", "COMPLETED")));
    }

    @Test
    void employeeProgressNotifiesHodAndTlButNotAdmin() {
        task(3, "USER", 2, "IN_PROGRESS");
        service.addUpdate("emp:3", 100L, new TaskUpdateRequest("half done, secret-detail", null));
        assertEquals(Set.of("EMPLOYEE:1", "EMPLOYEE:2"), notified());
    }

    @Test
    void completionOfAdminTaskNotifiesManagersAndOnlyTheSeniorAssignerWithSummary() {
        task(3, "USER", 2, "IN_PROGRESS");
        service.addUpdate("emp:3", 100L, new TaskUpdateRequest("finished, secret-detail", "COMPLETED"));
        assertEquals(Set.of("EMPLOYEE:1", "EMPLOYEE:2", "USER:2"), notified());
        var body = ArgumentCaptor.forClass(String.class);
        verify(notifications).notifyRecipient(eq("USER"), eq(2L), any(), any(), body.capture(), any(), any());
        assertFalse(body.getValue().contains("secret-detail"));
        assertTrue(body.getValue().contains("COMPLETED"));
    }

    @Test
    void missingTeamLeaderOrManagerDoesNotBreakNotification() {
        task(9, "USER", 2, "IN_PROGRESS");                    // department 30: head, no team leader
        service.addUpdate("emp:9", 100L, new TaskUpdateRequest("x", null));
        assertEquals(Set.of("EMPLOYEE:10"), notified());
    }

    @Test
    void completionByManagerAssigneeNeverShowsDetailToAdmin() {
        task(2, "USER", 2, "IN_PROGRESS");                    // TL is the assignee; Admin assigned it
        service.addUpdate("emp:2", 100L, new TaskUpdateRequest("secret-detail", "COMPLETED"));
        var body = ArgumentCaptor.forClass(String.class);
        verify(notifications).notifyRecipient(eq("USER"), eq(2L), any(), any(), body.capture(), any(), any());
        assertFalse(body.getValue().contains("secret-detail"));
    }

    // ---------- evidence validation and rollback ----------

    @Test
    void unsafeEvidenceIsRejectedBeforeAnythingIsSaved() {
        task(3, "USER", 2, "IN_PROGRESS");
        var exe = new MockMultipartFile("files", "run.exe", "application/octet-stream", new byte[] {'M', 'Z', 1});
        assertStatus(400, () -> service.addUpdate("emp:3", 100L, new TaskUpdateRequest("x", null), List.of(exe)));
        var badLink = new TaskUpdateRequest("x", null, List.of(new TaskUpdateRequest.Link("sheet", "http://docs.google.com/spreadsheets/d/1")));
        assertStatus(400, () -> service.addUpdate("emp:3", 100L, badLink, null));
        var evil = new TaskUpdateRequest("x", null, List.of(new TaskUpdateRequest.Link("sheet", "https://docs.google.com.evil.io/spreadsheets/d/1")));
        assertStatus(400, () -> service.addUpdate("emp:3", 100L, evil, null));
        verify(tasks, never()).saveAndFlush(any(UrgentTask.class));
        verify(updates, never()).saveAndFlush(any(TaskUpdate.class));
        verify(updateFiles, never()).save(any(TaskUpdateFile.class));
    }

    @Test
    void validEvidenceAndSheetLinkAreStored() {
        task(3, "USER", 2, "IN_PROGRESS");
        byte[] pdf = "%PDF-1.4\n%%EOF".getBytes();
        var file = new MockMultipartFile("files", "../proof.pdf", "application/pdf", pdf);
        var link = new TaskUpdateRequest.Link("Tracker", "https://docs.google.com/spreadsheets/d/abc/edit");
        service.addUpdate("emp:3", 100L, new TaskUpdateRequest("x", null, List.of(link)), List.of(file));
        var saved = ArgumentCaptor.forClass(TaskUpdateFile.class);
        verify(updateFiles).save(saved.capture());
        assertEquals("proof.pdf", saved.getValue().fileName);
        assertEquals(5L, saved.getValue().updateId);
    }

    @Test
    void assignmentPdfWithActiveContentIsRejected() {
        var js = new MockMultipartFile("files", "a.pdf", "application/pdf", "%PDF-1.4 /JavaScript (app.alert)".getBytes());
        assertStatus(400, () -> service.createTask("emp:2", req(3, "EMPLOYEE"), List.of(js)));
    }

    // ---------- privacy / access ----------

    private TaskUpdate update() {
        TaskUpdate u = new TaskUpdate();
        u.id = 5L; u.taskId = 100L; u.message = "secret-detail"; u.statusAfter = "COMPLETED"; u.authorName = "Emp3";
        when(updates.findById(5L)).thenReturn(Optional.of(u));
        when(updates.findByTaskIdOrderByCreatedAtAscIdAsc(100L)).thenReturn(List.of(u));
        TaskUpdateFile f = new TaskUpdateFile();
        f.id = 9L; f.updateId = 5L; f.fileName = "p.pdf"; f.contentType = "application/pdf"; f.fileData = new byte[] {1};
        when(updateFiles.findById(9L)).thenReturn(Optional.of(f));
        return u;
    }

    @Test
    void adminsSeeOnlySummaryOfEmployeeTasks() {
        UrgentTask t = task(3, "USER", 2, "COMPLETED");
        t.completionNote = "secret-detail";
        update();
        when(tasks.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(t));
        for (String admin : List.of(AD, SA)) {
            var view = service.getTask(admin, 100L);
            assertFalse(view.containsKey("completionNote"), admin);
            assertEquals(List.of(), view.get("updates"), admin);
            assertEquals(false, view.get("detailVisible"), admin);
            assertStatus(403, () -> service.getUpdates(admin, 100L));
            assertStatus(404, () -> service.downloadUpdateFile(admin, 100L, 5L, 9L));
            assertFalse(service.getTeamTasks(admin).get(0).containsKey("completionNote"));
        }
    }

    @Test
    void ownDepartmentManagersAndAssigneeSeeDetailOthersDoNot() {
        task(3, "USER", 2, "COMPLETED").completionNote = "secret-detail";
        update();
        for (String ok : List.of("emp:1", "emp:2", "emp:3")) {
            assertEquals("secret-detail", ((Map<?, ?>) service.getUpdates(ok, 100L).get(0)).get("message"), ok);
            assertNotNull(service.downloadUpdateFile(ok, 100L, 5L, 9L), ok);
        }
        for (String denied : List.of("emp:4", "emp:5", "emp:6", "emp:9")) {           // other departments / peers
            assertStatus(404, () -> service.getTask(denied, 100L));
            assertStatus(404, () -> service.downloadUpdateFile(denied, 100L, 5L, 9L));
        }
        // altered ids: file belongs to another update / task
        assertStatus(404, () -> service.downloadUpdateFile("emp:3", 100L, 5L, 777L));
        assertStatus(404, () -> service.downloadUpdateFile("emp:3", 100L, 6L, 9L));
    }

    @Test
    void roleChangeRemovesAccess() {
        task(3, "USER", 2, "COMPLETED");
        update();
        when(employees.findById(2L).get().getRole()).thenReturn("Employee");              // TL demoted
        assertStatus(404, () -> service.getTask("emp:2", 100L));
        when(employees.findById(1L).get().getDeptId()).thenReturn(20L);                  // HOD moved department
        assertStatus(404, () -> service.getTask("emp:1", 100L));
    }

    @Test
    void myTasksIsScopedToTheCaller() {
        service.getMyTasks("emp:3");
        service.getMyTasks(AD);
        verify(tasks).findAssignedTo(3L, "EMPLOYEE");
        verify(tasks).findAssignedTo(2L, "USER");
    }
}
