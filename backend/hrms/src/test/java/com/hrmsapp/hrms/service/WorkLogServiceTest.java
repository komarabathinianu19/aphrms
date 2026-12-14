package com.hrmsapp.hrms.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import java.time.LocalDate;
import java.util.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.web.server.ResponseStatusException;

class WorkLogServiceTest {
    WorkLogRepository logs = mock(WorkLogRepository.class);
    WorkLogFileRepository files = mock(WorkLogFileRepository.class);
    EmployeeRepository employees = mock(EmployeeRepository.class);
    UserRepository users = mock(UserRepository.class);
    UrgentTaskRepository tasks = mock(UrgentTaskRepository.class);
    NotificationService notifications = mock(NotificationService.class);
    CalendarService calendar = mock(CalendarService.class);
    WorkLogService service;
    List<Employee> staff = new ArrayList<>();

    private Employee emp(long id, String role, long dept) {
        Employee e = mock(Employee.class);
        when(e.getId()).thenReturn(id); when(e.getName()).thenReturn("Emp" + id); when(e.getRole()).thenReturn(role);
        when(e.getDeptId()).thenReturn(dept); when(e.isActive()).thenReturn(true); when(e.getRegStatus()).thenReturn("APPROVED");
        when(employees.findById(id)).thenReturn(Optional.of(e));
        staff.add(e);
        return e;
    }

    @BeforeEach
    void setUp() {
        emp(1, "Department Head", 10); emp(2, "Team Leader", 10); emp(3, "Employee", 10);
        emp(4, "Department Head", 20); emp(5, "Employee", 20);
        User admin = mock(User.class);
        when(admin.getId()).thenReturn(2L); when(admin.getName()).thenReturn("Admin"); when(admin.getRole()).thenReturn("ADMIN");
        when(admin.isActive()).thenReturn(true);
        when(users.findByEmailIgnoreCase("ad@test")).thenReturn(Optional.of(admin));
        when(employees.findAll()).thenReturn(staff);
        when(logs.saveAndFlush(any(WorkLog.class))).thenAnswer(i -> { WorkLog w = i.getArgument(0); w.id = 50L; return w; });
        when(logs.findByOwnerTypeAndOwnerIdAndRequestKey(any(), any(), any())).thenReturn(Optional.empty());
        when(files.info(any())).thenReturn(List.of());
        when(calendar.nonWorkingEmployees(any(),any())).thenReturn(Set.of());
        service = new WorkLogService(logs, files, employees, users, tasks, notifications, calendar);
    }

    private static WorkLogService.Request req(Long taskId) {
        return new WorkLogService.Request("key-1", null, "Title", "Desc", "", "", "", "", "IN_PROGRESS", taskId, null);
    }

    private static void assertStatus(int code, Runnable r) {
        assertEquals(code, assertThrows(ResponseStatusException.class, r::run).getStatusCode().value());
    }

    @Test
    void employeeUpdateNotifiesHodAndTlOfOwnDepartmentOnly() {
        service.create("emp:3", req(null), null);
        var id = ArgumentCaptor.forClass(Long.class);
        verify(notifications, times(2)).notifyRecipient(eq("EMPLOYEE"), id.capture(), eq(3L), any(), any(), eq("WORK_UPDATE"), eq(50L));
        assertEquals(Set.of(1L, 2L), new HashSet<>(id.getAllValues()));
        verify(notifications, never()).notifyRecipient(eq("USER"), any(), any(), any(), any(), any(), any());
    }

    @Test
    void duplicateSubmissionReturnsFirstRecordWithoutSecondSave() {
        WorkLog first = new WorkLog();
        first.id = 7L; first.ownerType = "EMPLOYEE"; first.ownerId = 3L; first.sheetLinks = ""; first.title = "t";
        first.status = "IN_PROGRESS"; first.workDate = LocalDate.now();
        when(logs.findByOwnerTypeAndOwnerIdAndRequestKey("EMPLOYEE", 3L, "key-1")).thenReturn(Optional.of(first));
        assertEquals(7L, service.create("emp:3", req(null), null).get("id"));
        verify(logs, never()).saveAndFlush(any(WorkLog.class));
        verify(notifications, never()).notifyRecipient(any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void taskReferenceMustBeTheCallersOwnTask() {
        UrgentTask other = new UrgentTask();
        other.id = 9L; other.assignedTo = 5L; other.assignedToType = "EMPLOYEE";
        when(tasks.findById(9L)).thenReturn(Optional.of(other));
        assertStatus(400, () -> service.create("emp:3", req(9L), null));
        assertStatus(400, () -> service.create("emp:3", req(12345L), null));
    }

    @Test
    void teamViewIsManagersOnlyAndAdminsGetCountsOnly() {
        LocalDate d = LocalDate.now();
        assertStatus(403, () -> service.team("emp:3", d, d));
        assertStatus(403, () -> service.team("ad@test", d, d));
        assertStatus(403, () -> service.summary("emp:1", d));
        var summary = service.summary("ad@test", d);
        assertTrue(summary.stream().allMatch(r -> r.keySet().equals(Set.of("departmentId", "employees", "submitted", "notSubmitted", "notRequired"))));
    }

    @Test
    void fileDownloadAuthorization() {
        WorkLog w = new WorkLog();
        w.id = 50L; w.ownerType = "EMPLOYEE"; w.ownerId = 3L; w.ownerRank = 1; w.deptId = 10L;
        when(logs.findById(50L)).thenReturn(Optional.of(w));
        WorkLogFile f = new WorkLogFile();
        f.id = 8L; f.logId = 50L; f.fileName = "a.pdf"; f.contentType = "application/pdf";
        when(files.findById(8L)).thenReturn(Optional.of(f));
        for (String ok : List.of("emp:3", "emp:1", "emp:2")) assertNotNull(service.download(ok, 50L, 8L), ok);
        for (String denied : List.of("emp:4", "emp:5", "ad@test")) assertStatus(404, () -> service.download(denied, 50L, 8L));
        assertStatus(404, () -> service.download("emp:3", 50L, 999L));
        // a manager's own log is private even to a peer manager
        w.ownerId = 1L; w.ownerRank = 3;
        assertStatus(404, () -> service.download("emp:2", 50L, 8L));
        assertNotNull(service.download("emp:1", 50L, 8L));
    }
}
