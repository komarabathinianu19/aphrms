package com.hrmsapp.hrms.service;

import static org.junit.jupiter.api.Assertions.*;

import com.hrmsapp.hrms.service.TaskPolicy.Person;
import java.util.List;
import org.junit.jupiter.api.Test;

class TaskPolicyTest {
    static final Person SA = new Person(false, 1L, 5, null), SA2 = new Person(false, 2L, 5, null),
            AD = new Person(false, 3L, 4, null), AD2 = new Person(false, 4L, 4, null),
            HOD = new Person(true, 1L, 3, 10L), TL = new Person(true, 2L, 2, 10L), EMP = new Person(true, 3L, 1, 10L),
            HOD_B = new Person(true, 4L, 3, 20L), TL_B = new Person(true, 5L, 2, 20L), EMP_B = new Person(true, 6L, 1, 20L);
    static final List<Person> ALL = List.of(SA, SA2, AD, AD2, HOD, TL, EMP, HOD_B, TL_B, EMP_B);

    private static List<Person> targets(Person from) {
        return ALL.stream().filter(to -> TaskPolicy.mayAssign(from, to)).toList();
    }

    @Test
    void assignmentMatrixAcrossTwoDepartments() {
        assertEquals(ALL.stream().filter(p -> p != SA).toList(), targets(SA));
        assertEquals(List.of(AD2, HOD, TL, EMP, HOD_B, TL_B, EMP_B), targets(AD));
        assertEquals(List.of(TL, EMP), targets(HOD));
        assertEquals(List.of(EMP), targets(TL));
        assertEquals(List.of(), targets(EMP));
        assertEquals(List.of(TL_B, EMP_B), targets(HOD_B));
    }

    private static List<Person> detailViewers(Person worker) {
        return ALL.stream().filter(v -> TaskPolicy.seesDetail(v, worker)).toList();
    }

    @Test
    void progressDetailPrivacy() {
        assertEquals(List.of(HOD, TL, EMP), detailViewers(EMP));
        assertEquals(List.of(HOD, TL), detailViewers(TL));
        assertEquals(List.of(HOD_B, TL_B, EMP_B), detailViewers(EMP_B));
        assertEquals(List.of(SA, SA2, AD, AD2), detailViewers(AD));
    }

    @Test
    void overlappingUserAndEmployeeIdsAreDifferentPeople() {
        Person userOne = new Person(false, 1L, 4, null), empOne = new Person(true, 1L, 1, 10L);
        assertTrue(TaskPolicy.mayAssign(userOne, empOne));
        assertTrue(TaskPolicy.mayAssign(HOD, new Person(true, 2L, 1, 10L)));
        assertFalse(TaskPolicy.mayAssign(new Person(true, 1L, 3, 10L), new Person(true, 1L, 3, 10L)));
    }

    @Test
    void logSharingFollowsDepartmentAndRank() {
        assertTrue(TaskPolicy.canReadLog(HOD, false, 1, 10L));
        assertTrue(TaskPolicy.canReadLog(TL, false, 1, 10L));
        assertFalse(TaskPolicy.canReadLog(HOD_B, false, 1, 10L));
        assertFalse(TaskPolicy.canReadLog(AD, false, 1, 10L));
        assertFalse(TaskPolicy.canReadLog(SA, false, 1, 10L));
        assertFalse(TaskPolicy.canReadLog(TL, false, 3, 10L));      // HOD's own log stays private
        assertTrue(TaskPolicy.canReadLog(AD, true, 4, null));       // own log is always readable
    }
}
