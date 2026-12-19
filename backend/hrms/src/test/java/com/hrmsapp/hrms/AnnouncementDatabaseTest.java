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
class AnnouncementDatabaseTest {
 @Autowired MockMvc mvc;
 @Autowired JwtService jwt;
 @Autowired UserRepository users;
 @Autowired ObjectMapper json;
 @Test void publishNotifyReadAndArchive() throws Exception {
   String key=java.util.UUID.randomUUID().toString();
   User admin=null, recipient=null;
   for(int n=1;n<=2;n++){
     User user=new User(); user.setPasswordSetupRequired(false);
     user.setName("Tester "+n); user.setRole("ADMIN"); user.setEmail(key+n+"@example.invalid");
     user.setMobile("999999999"+n);user.setPassword("disabled");
     admin=users.saveAndFlush(user);
     if(n==1)recipient=admin;
   }
   String auth="Bearer "+jwt.generateToken(admin);
   String reader="Bearer "+jwt.generateToken(recipient);
   String url="/api/announcements";
   String body="""
     {"title":"Office update","message":"Review the new hours","category":"GENERAL",
      "priority":"NORMAL","audience":"ALL","requestKey":"%s"}
     """.formatted(key);
   mvc.perform(post(url+"/audience/preview").header("Authorization",auth).contentType("application/json").content(body))
      .andExpect(status().isOk());
   var draft=mvc.perform(post(url).header("Authorization",auth).contentType("application/json").content(body))
      .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("DRAFT")).andReturn();
   var row=json.readTree(draft.getResponse().getContentAsString());
   String path=url+"/"+row.get("id").asLong();
   var result=mvc.perform(post(path+"/publish").header("Authorization",auth).contentType("application/json")
      .content(json.writeValueAsString(java.util.Map.of("version",row.get("version").asLong()))))
      .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PUBLISHED"))
      .andExpect(jsonPath("$.expiresAt").doesNotExist()).andExpect(jsonPath("$.scheduledAt").doesNotExist())
      .andExpect(jsonPath("$.notificationCount").value(org.hamcrest.Matchers.greaterThan(0))).andReturn();
   mvc.perform(post(path+"/read").header("Authorization",reader)).andExpect(status().isOk())
      .andExpect(jsonPath("$.readAt").exists());
   mvc.perform(get(path+"/statistics").header("Authorization",auth)).andExpect(status().isOk())
      .andExpect(jsonPath("$.readCount").value(1)).andExpect(jsonPath("$.pendingAcknowledgementCount").doesNotExist());
   long version=json.readTree(result.getResponse().getContentAsString()).get("version").asLong();
   mvc.perform(post(path+"/archive").header("Authorization",auth).contentType("application/json")
      .content(json.writeValueAsString(java.util.Map.of("version",version))))
      .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ARCHIVED"));
 }
}
