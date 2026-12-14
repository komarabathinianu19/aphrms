package com.hrmsapp.hrms.service;
import java.io.*;
import java.util.*;
import java.util.zip.*;
/** Bounded signature and OOXML structure checks, not a substitute for malware scanning. */
public final class AnnouncementFileRules {
 private AnnouncementFileRules(){}
 public static String check(String name,byte[] bytes){
  String ext=name.substring(name.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
  if(!Set.of("docx","xlsx").contains(ext))return EvidenceRules.check(name,bytes);
  String required=ext.equals("docx")?"word/document.xml":"xl/workbook.xml";boolean main=false,types=false;long total=0;int count=0;
  try(ZipInputStream zip=new ZipInputStream(new ByteArrayInputStream(bytes))){byte[] buffer=new byte[8192];for(ZipEntry e;(e=zip.getNextEntry())!=null;){String n=e.getName().toLowerCase(Locale.ROOT);if(++count>2000||n.startsWith("/")||n.contains("..")||n.contains("\\")||n.contains("vbaproject")||n.contains("macrosheets")||n.contains("activex")||n.contains("embeddings"))throw new IllegalArgumentException("Unsafe office file");main|=n.equals(required);types|=n.equals("[content_types].xml");for(int read;(read=zip.read(buffer))!=-1;){total+=read;if(total>80L*1024*1024)throw new IllegalArgumentException("Office file expands beyond safe limit");}}}catch(IOException e){throw new IllegalArgumentException("Invalid Office file");}
  if(!main||!types)throw new IllegalArgumentException("Invalid Office document");return ext.equals("docx")?"application/vnd.openxmlformats-officedocument.wordprocessingml.document":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
 }
}
