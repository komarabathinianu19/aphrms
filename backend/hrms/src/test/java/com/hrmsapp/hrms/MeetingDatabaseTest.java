package com.hrmsapp.hrms;
import com.hrmsapp.hrms.entity.User;
import com.hrmsapp.hrms.repository.UserRepository;
import com.hrmsapp.hrms.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import com.fasterxml.jackson.databind.ObjectMapper;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(named="SPRING_DATASOURCE_URL", matches="jdbc:mysql://127[.]0[.]0[.]1:33379/hrms_test")
class MeetingDatabaseTest {
 @Autowired MockMvc mvc;
 @Autowired JwtService jwt;
 @Autowired UserRepository users;
 @Autowired ObjectMapper json;
 @Test void scheduleAndReadBack() throws Exception {
   String key=java.util.UUID.randomUUID().toString();
   User admin=null;
   for(int n=1;n<=2;n++){
     User user=new User(); user.setPasswordSetupRequired(false);
     user.setName("Tester "+n); user.setRole("ADMIN"); user.setEmail(key+n+"@example.invalid");
     user.setMobile("999999999"+n);user.setPassword("disabled");
     admin=users.saveAndFlush(user);
   }
   String auth="Bearer "+jwt.generateToken(admin);
   String body="""
     {"title":"Check-in","date":"2099-05-20","startTime":"10:00","endTime":"11:00",
      "audience":"ALL","requestKey":"%s","confirmConflicts":true}
     """.formatted(key);
   mvc.perform(post("/api/meetings/preview").header("Authorization",auth).contentType("application/json").content(body))
     .andExpect(status().isOk());
   var result=mvc.perform(post("/api/meetings").header("Authorization",auth).contentType("application/json").content(body))
     .andExpect(status().isCreated()).andReturn();
   long id=json.readTree(result.getResponse().getContentAsString()).get("id").asLong();
   mvc.perform(get("/api/meetings/"+id).header("Authorization",auth)).andExpect(status().isOk())
     .andExpect(jsonPath("$.title").value("Check-in")).andExpect(jsonPath("$.agenda").value(""));
 }
}
