import com.hrmsapp.hrms.service.AnnouncementRules;
import com.hrmsapp.hrms.service.AnnouncementRules.*;
import com.hrmsapp.hrms.service.AnnouncementFileRules;
import java.time.LocalDateTime;
import java.util.*;
import java.io.*;
import java.util.zip.*;
public class AnnouncementRulesSmoke {
    static int passed;
    static void check(boolean ok,String label){if(!ok)throw new AssertionError(label);passed++;System.out.println("PASS: "+label);}
    static Audience scope(String mode,Set<Long> d,Set<String> r,Set<String> i){return new Audience(mode,d,r,i);}
    static byte[] office(String... paths)throws IOException{ByteArrayOutputStream out=new ByteArrayOutputStream();try(ZipOutputStream zip=new ZipOutputStream(out)){for(String path:paths){zip.putNextEntry(new ZipEntry(path));zip.write("sample".getBytes());zip.closeEntry();}}return out.toByteArray();}
    static void rejected(String n,byte[] b,String label){try{AnnouncementFileRules.check(n,b);throw new AssertionError(label);}catch(IllegalArgumentException expected){check(true,label);}}
    public static void main(String[] args)throws Exception{
        Account admin=new Account("USER",1L,"Admin",null,"ADMIN",null),emp=new Account("EMPLOYEE",1L,"Employee","E1","EMPLOYEE",1L),hod=new Account("EMPLOYEE",2L,"Head","E2","HOD",1L),lead=new Account("EMPLOYEE",3L,"Lead","E3","TEAM_LEADER",2L);
        check(scope("ALL",Set.of(),Set.of(),Set.of()).matches(admin),"entire company includes Admin");
        check(scope("ALL",Set.of(),Set.of(),Set.of()).matches(hod),"entire company includes HOD");
        check(scope("EMPLOYEES",Set.of(),Set.of(),Set.of()).matches(emp)&&!scope("EMPLOYEES",Set.of(),Set.of(),Set.of()).matches(hod),"Employee-role audience excludes heads");
        Audience sales=scope("DEPARTMENT",Set.of(1L),Set.of(),Set.of());check(sales.matches(emp)&&sales.matches(hod)&&!sales.matches(admin)&&!sales.matches(lead),"department includes staff and heads only");
        check(scope("DEPARTMENTS",Set.of(1L,2L),Set.of(),Set.of()).matches(lead),"multiple departments");
        check(scope("ROLES",Set.of(),Set.of("TEAM_LEADER"),Set.of()).matches(lead),"role audience");
        check(!scope("ROLES",Set.of(1L),Set.of("TEAM_LEADER"),Set.of()).matches(lead),"department-filtered roles");
        check(scope("INDIVIDUALS",Set.of(),Set.of(),Set.of("EMPLOYEE:1")).matches(emp)&&!scope("INDIVIDUALS",Set.of(),Set.of(),Set.of("EMPLOYEE:1")).matches(admin),"account-type ID collision isolated");
        check(admin.admin()&&!emp.admin()&&!hod.admin()&&!lead.admin(),"admin role distinction");
        check(AnnouncementRules.normalizeRole("Department Head").equals("HOD")&&AnnouncementRules.normalizeRole("Team Leader").equals("TEAM_LEADER"),"existing HRMS role normalization");
        LocalDateTime now=LocalDateTime.of(2026,12,14,14,0);check(AnnouncementRules.status("PUBLISHED",true,now,now).equals("EXPIRED"),"expiry at boundary");
        check(AnnouncementRules.status("PUBLISHED",true,now.plusMinutes(1),now).equals("PUBLISHED"),"future expiry");
        check(AnnouncementRules.status(null,true,null,now).equals("LEGACY"),"old record requires administrator review");
        check(AnnouncementRules.acknowledgeCurrent(1,1,now)&&!AnnouncementRules.acknowledgeCurrent(2,1,now),"acknowledgement bound to revision");
        check(!AnnouncementRules.acknowledgeCurrent(1,1,null),"missing acknowledgement timestamp rejected");
        check(AnnouncementFileRules.check("test.pdf","%PDF-1.7\n".getBytes()).equals("application/pdf"),"PDF signature");
        rejected("bad.pdf","not a pdf".getBytes(),"renamed non-PDF rejected");
        rejected("active.pdf","%PDF-1.7 /JavaScript".getBytes(),"visible active PDF marker rejected");
        check(AnnouncementFileRules.check("notice.docx",office("[Content_Types].xml","word/document.xml")).endsWith("document"),"DOCX structural check");
        check(AnnouncementFileRules.check("notice.xlsx",office("[Content_Types].xml","xl/workbook.xml")).endsWith("sheet"),"XLSX structural check");
        rejected("macro.docx",office("[Content_Types].xml","word/document.xml","word/vbaProject.bin"),"Office macro rejected");
        rejected("fake.xlsx",office("[Content_Types].xml","not-workbook.txt"),"invalid Office structure rejected");
        rejected("bad.exe",new byte[]{1,2,3},"executable extension rejected");
        System.out.println("TOTAL: "+passed+" checks passed");
    }
}
