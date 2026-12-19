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
class DashboardDatabaseTest {
 @Autowired MockMvc mvc;
 @Autowired JwtService jwt;
 @Autowired UserRepository users;
 @Autowired ObjectMapper json;
 @Test
 @org.springframework.transaction.annotation.Transactional
 void overviewAndOfficeSettings() throws Exception {
   String date = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Kolkata")).toString();
   for (String role : java.util.List.of("ADMIN", "SUPERADMIN")) {
     User user = new User(); user.setPasswordSetupRequired(false);
     user.setName("Dashboard tester");
     user.setRole(role);
     user.setEmail(java.util.UUID.randomUUID() + "@example.invalid");
     user.setMobile(role.equals("ADMIN") ? "9999999980" : "9999999981");
     user.setPassword("disabled");
     String auth = "Bearer " + jwt.generateToken(users.saveAndFlush(user));
     for (String url : java.util.List.of("/employees","/attendance?date="+date,
          "/leaves","/tasks/team","/work-logs/summary?date="+date,
          "/payroll?month="+date.substring(0,7))) {
       mvc.perform(get("/api"+url).header("Authorization",auth))
         .andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
     }
     if (role.equals("SUPERADMIN")) {
       mvc.perform(get("/api/admins").header("Authorization",auth))
           .andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
     }
     var office = java.util.Map.of("latitude",17.45,"longitude",78.4,"radiusMeters",150);
     mvc.perform(put("/api/attendance/office").header("Authorization",auth)
        .contentType("application/json").content(json.writeValueAsString(office)))
        .andExpect(status().isOk());
     mvc.perform(get("/api/attendance/office").header("Authorization",auth))
        .andExpect(status().isOk()).andExpect(jsonPath("$.radiusMeters").value(150))
        .andExpect(jsonPath("$.latitude").value(17.45));
   }
 }
}
