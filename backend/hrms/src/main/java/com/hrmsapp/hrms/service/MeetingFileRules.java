package com.hrmsapp.hrms.service;
import java.util.*;
import java.util.zip.*;
import java.io.*;
public final class MeetingFileRules {
 private MeetingFileRules(){}
 public static String check(String name,byte[] bytes){if(!name.toLowerCase(Locale.ROOT).endsWith(".pptx"))return AnnouncementFileRules.check(name,bytes);boolean main=false,types=false;long total=0;int count=0;try(ZipInputStream zip=new ZipInputStream(new ByteArrayInputStream(bytes))){byte[] buf=new byte[8192];for(ZipEntry e;(e=zip.getNextEntry())!=null;){String n=e.getName().toLowerCase(Locale.ROOT);if(++count>2000||n.startsWith("/")||n.contains("..")||n.contains("\\")||n.contains("vbaproject")||n.contains("activex")||n.contains("embeddings"))throw new IllegalArgumentException("Unsafe presentation");main|=n.equals("ppt/presentation.xml");types|=n.equals("[content_types].xml");for(int read;(read=zip.read(buf))!=-1;){total+=read;if(total>80L*1024*1024)throw new IllegalArgumentException("Presentation expands beyond safe limit");}}}catch(IOException e){throw new IllegalArgumentException("Invalid presentation");}if(!main||!types)throw new IllegalArgumentException("Invalid presentation");return "application/vnd.openxmlformats-officedocument.presentationml.presentation";}
}
