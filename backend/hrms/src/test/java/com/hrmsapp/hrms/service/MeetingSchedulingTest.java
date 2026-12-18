package com.hrmsapp.hrms.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hrmsapp.hrms.controller.MeetingController;
import com.hrmsapp.hrms.entity.*;
import com.hrmsapp.hrms.repository.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class MeetingSchedulingTest {
    private MockMvc mvc;
    private final MeetingRepository meetings = mock(MeetingRepository.class);
    private final TestingAuthenticationToken admin = new TestingAuthenticationToken("organizer","", "ROLE_ADMIN");
    private static final String BODY = """
        {"title":" Review ","date":"2099-05-20","startTime":"10:00","endTime":"11:00",
         "audience":"ALL","requestKey":"test-1"}
        """;

    @BeforeEach void setup() {
        var users = mock(UserRepository.class);
        User owner = account(1L), guest = account(2L);
        when(users.findByEmailIgnoreCase("organizer")).thenReturn(Optional.of(owner));
        when(users.findAll()).thenReturn(List.of(owner,guest));
        var service = new MeetingService(meetings,users,mock(EmployeeRepository.class),
            mock(NotificationService.class),mock(CalendarService.class),mock(MeetingRevisionRepository.class),
            new ObjectMapper().findAndRegisterModules(),null,null,null,null);
        mvc = MockMvcBuilders.standaloneSetup(new MeetingController(service,null)).build();
    }

    private User account(long id) {
        User user = mock(User.class);
        when(user.isActive()).thenReturn(true);
        when(user.getId()).thenReturn(id);
        when(user.getRole()).thenReturn("ADMIN");
        when(user.getName()).thenReturn("Admin "+id);
        return user;
    }

    @Test void previewAndScheduleWithoutOptionalFields() throws Exception {
        mvc.perform(post("/api/meetings/preview").principal(admin).contentType("application/json").content(BODY))
            .andExpect(status().isOk()).andExpect(jsonPath("$.count").value(1));
        mvc.perform(post("/api/meetings").principal(admin).contentType("application/json").content(BODY))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.title").value("Review"))
            .andExpect(jsonPath("$.description").value("")).andExpect(jsonPath("$.agenda").value(""))
            .andExpect(jsonPath("$.location").doesNotExist()).andExpect(jsonPath("$.rsvpRequired").doesNotExist());
        verify(meetings).saveAndFlush(argThat(m -> Boolean.FALSE.equals(m.rsvpRequired)));
    }

    @Test void editingPreservesPrivateMeetingAndOptionalText() throws Exception {
        Meeting meeting = new Meeting();
        meeting.setCreatedById(1L);
        meeting.setCreatedBy("Admin 1");
        meeting.setDate(java.time.LocalDate.of(2099,5,20));
        meeting.setStartTime(java.time.LocalTime.of(10,0));
        meeting.setEndTime(java.time.LocalTime.of(11,0));
        meeting.confidential=true;
        meeting.lifecycle="SCHEDULED";
        when(meetings.lock(7L)).thenReturn(Optional.of(meeting));
        var payload=new ObjectMapper().readTree(BODY);
        ((com.fasterxml.jackson.databind.node.ObjectNode)payload).put("description","Status")
            .put("agenda","Review goals").putPOJO("version",meeting.getVersion());
        mvc.perform(put("/api/meetings/7").principal(admin).contentType("application/json").content(payload.toString()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.confidential").value(true))
            .andExpect(jsonPath("$.description").value("Status")).andExpect(jsonPath("$.agenda").value("Review goals"));
    }

    @Test void rejectBlankTitleAndMissingDateBeforeSaving() throws Exception {
        for(String bad: List.of(BODY.replace("Review",""),BODY.replace("\"2099-05-20\"","null"))) {
            for(String route: List.of("/api/meetings","/api/meetings/preview"))
                mvc.perform(post(route).principal(admin).contentType("application/json").content(bad))
                    .andExpect(status().isBadRequest());
        }
        verify(meetings,never()).saveAndFlush(any());
    }
}
