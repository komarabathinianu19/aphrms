// package com.hrmsapp.hrms.service;

// import org.springframework.beans.factory.annotation.Value;

// import org.springframework.mail.SimpleMailMessage;
// import org.springframework.mail.javamail.JavaMailSender;

// import org.springframework.stereotype.Service;

// @Service
// public class EmailService {

//     private final JavaMailSender mailSender;

//     @Value("${spring.mail.username}")
//     private String senderEmail;

//     @Value("${app.frontend-url}")
//     private String frontendUrl;

//     public EmailService(JavaMailSender mailSender) {
//         this.mailSender = mailSender;
//     }

//     // ==========================================
//     // COMMON EMAIL SENDING METHOD
//     // ==========================================

//     private void sendEmail(
//             String to,
//             String subject,
//             String content
//     ) {

//         SimpleMailMessage message =
//                 new SimpleMailMessage();

//         message.setFrom(senderEmail);

//         message.setTo(to);

//         message.setSubject(subject);

//         message.setText(content);

//         mailSender.send(message);
//     }

//     // ==========================================
//     // REGISTRATION PASSWORD EMAIL
//     // ==========================================

//     public void sendRegistrationEmail(
//             String email,
//             String name,
//             String password
//     ) {

//         String subject =
//                 "AUROV HRMS - Registration Successful";

//         String content =
//                 "Dear " + name + ",\n\n"

//                 + "Welcome to AUROV Projects HRMS.\n\n"

//                 + "Your account registration is successful.\n\n"

//                 + "Login Email: " + email + "\n"

//                 + "Password: " + password + "\n"

//                 + "Role: Super Admin\n\n"

//                 + "You can log in using the above credentials.\n\n"

//                 + "Login URL: " + frontendUrl + "\n\n"

//                 + "For security, please change your generated "
//                 + "password using Forgot Password after login.\n\n"

//                 + "Do not share your password with anyone.\n\n"

//                 + "Regards,\n"

//                 + "AUROV Projects\n"

//                 + "HRMS Administration";

//         sendEmail(
//                 email,
//                 subject,
//                 content
//         );
//     }

//     // ==========================================
//     // REAL SIX DIGIT EMAIL OTP
//     // ==========================================

//     public void sendOtpEmail(
//             String email,
//             String name,
//             String otp
//     ) {

//         String subject =
//                 "AUROV HRMS - Login OTP";

//         String content =
//                 "Dear " + name + ",\n\n"

//                 + "Your AUROV HRMS login OTP is:\n\n"

//                 + otp + "\n\n"

//                 + "This OTP is valid for 5 minutes.\n\n"

//                 + "Do not share this OTP with anyone.\n\n"

//                 + "If you did not request this OTP, "
//                 + "please ignore this email.\n\n"

//                 + "Regards,\n"

//                 + "AUROV Projects";

//         sendEmail(
//                 email,
//                 subject,
//                 content
//         );
//     }

//     // ==========================================
//     // FORGOT PASSWORD EMAIL
//     // ==========================================

//     public void sendResetEmail(
//             String email,
//             String token
//     ) {

//         String resetLink =
//                 frontendUrl + "/?resetToken=" + token;

//         String subject =
//                 "AUROV HRMS - Reset Password";

//         String content =
//                 "You requested a password reset.\n\n"

//                 + "Click the following link:\n\n"

//                 + resetLink + "\n\n"

//                 + "This link is valid for 15 minutes.\n\n"

//                 + "If you did not request a password reset, "
//                 + "ignore this email.\n\n"

//                 + "Regards,\n"

//                 + "AUROV Projects";

//         sendEmail(
//                 email,
//                 subject,
//                 content
//         );
//     }
// }



// package com.hrmsapp.hrms.service;

// import jakarta.mail.MessagingException;
// import jakarta.mail.internet.MimeMessage;

// import org.springframework.beans.factory.annotation.Value;
// import org.springframework.mail.javamail.JavaMailSender;
// import org.springframework.mail.javamail.MimeMessageHelper;
// import org.springframework.stereotype.Service;

// import java.io.UnsupportedEncodingException;
// import java.net.URLEncoder;
// import java.nio.charset.StandardCharsets;
// import java.time.Year;

// @Service
// public class EmailService {

//     private final JavaMailSender mailSender;

//     @Value("${spring.mail.username}")
//     private String fromEmail;

//     @Value("${app.frontend-url}")
//     private String frontendUrl;

//     private static final String NAVY = "#08475A";
//     private static final String GREEN = "#087D69";
//     private static final String SILVER = "#EDF2F5";

//     public EmailService(JavaMailSender mailSender) {
//         this.mailSender = mailSender;
//     }

//     // =================================================
//     // 1. SUPER ADMIN REGISTRATION EMAIL
//     // =================================================

//     public void sendRegistrationEmail(
//             String email,
//             String name,
//             String password
//     ) {

//         String content = """
//             <div style="text-align:center;margin-bottom:26px;">

//                 %s

//                 <h1 style="
//                     font-size:27px;
//                     color:#08475A;
//                     margin:16px 0 8px;
//                     line-height:1.3;">
//                     Welcome to AUROV HRMS
//                 </h1>

//                 <p style="
//                     color:#64748B;
//                     font-size:14px;
//                     margin:0;">
//                     Your account has been created successfully.
//                 </p>

//             </div>

//             <p style="font-size:15px;">
//                 Dear <strong>%s</strong>,
//             </p>

//             <p style="font-size:14px;line-height:1.8;">
//                 Welcome to AUROV Projects Human Resource
//                 Management System. Your Super Admin account
//                 is ready. You can now securely access and
//                 manage your HRMS dashboard.
//             </p>

//             <table role="presentation" width="100%%"
//                 cellpadding="0" cellspacing="0"
//                 style="
//                     background:#F4F9FA;
//                     border:1px solid #D5E4E6;
//                     border-radius:12px;
//                     margin:24px 0;">

//                 <tr>
//                     <td style="padding:24px;">

//                         <p style="
//                             color:#087D69;
//                             font-size:11px;
//                             font-weight:bold;
//                             letter-spacing:2px;
//                             margin:0 0 16px;">
//                             YOUR ACCOUNT DETAILS
//                         </p>

//                         <p style="
//                             color:#64748B;
//                             font-size:12px;
//                             margin:0 0 6px;">
//                             REGISTERED EMAIL
//                         </p>

//                         <p style="
//                             color:#08475A;
//                             font-size:16px;
//                             font-weight:bold;
//                             word-break:break-all;
//                             margin:0 0 18px;">
//                             %s
//                         </p>

//                         <div style="
//                             border-top:1px solid #DCE7E8;
//                             padding-top:16px;">

//                             <p style="
//                                 color:#64748B;
//                                 font-size:12px;
//                                 margin:0 0 8px;">
//                                 TEMPORARY PASSWORD
//                             </p>

//                             <div style="
//                                 background:#FFFFFF;
//                                 border:1px dashed #A7C6C2;
//                                 padding:16px;
//                                 border-radius:8px;
//                                 color:#08475A;
//                                 font-family:monospace;
//                                 font-size:21px;
//                                 font-weight:bold;
//                                 word-break:break-all;
//                                 text-align:center;">
//                                 %s
//                             </div>

//                         </div>

//                         <p style="
//                             color:#64748B;
//                             font-size:12px;
//                             margin:20px 0 8px;">
//                             ACCOUNT ROLE
//                         </p>

//                         <span style="
//                             display:inline-block;
//                             background:#DDF2E8;
//                             color:#087D69;
//                             font-size:13px;
//                             font-weight:bold;
//                             padding:8px 16px;
//                             border-radius:20px;">
//                             SUPER ADMIN
//                         </span>

//                     </td>
//                 </tr>

//             </table>

//             %s

//             %s

//             <p style="
//                 font-size:14px;
//                 line-height:1.8;
//                 margin-top:26px;">
//                 We are pleased to welcome you to the
//                 AUROV Projects digital workplace.
//             </p>

//             """.formatted(
//                 icon("&#10003;"),
//                 escapeHtml(name),
//                 escapeHtml(email),
//                 escapeHtml(password),
//                 button(
//                     "Access HRMS Dashboard",
//                     frontendUrl
//                 ),
//                 notice(
//                     "Security Recommendation",
//                     "Please change your temporary password "
//                     + "using Forgot Password. Never share "
//                     + "your login credentials with anyone."
//                 )
//             );

//         sendEmail(
//             email,
//             "Welcome to AUROV HRMS | Your Account is Ready",
//             layout(
//                 "ACCOUNT ACTIVATED",
//                 content
//             )
//         );
//     }

//     // =================================================
//     // 2. LOGIN OTP EMAIL
//     // =================================================

//     public void sendOtpEmail(
//             String email,
//             String name,
//             String otp
//     ) {

//         String content = """
//             <div style="
//                 text-align:center;
//                 margin-bottom:24px;">

//                 %s

//                 <h1 style="
//                     color:#08475A;
//                     font-size:27px;
//                     margin:16px 0 8px;">
//                     Verify Your Identity
//                 </h1>

//                 <p style="
//                     color:#64748B;
//                     font-size:14px;">
//                     Secure login verification
//                 </p>

//             </div>

//             <p style="font-size:15px;">
//                 Dear <strong>%s</strong>,
//             </p>

//             <p style="
//                 font-size:14px;
//                 line-height:1.8;">
//                 We received a request to sign in to your
//                 AUROV HRMS account. Please use the
//                 verification code below to continue.
//             </p>

//             <div style="
//                 background:#F1F8F6;
//                 border:1px solid #CDE4DD;
//                 border-radius:14px;
//                 padding:26px 8px;
//                 text-align:center;
//                 margin:26px 0;">

//                 <p style="
//                     font-size:11px;
//                     font-weight:bold;
//                     letter-spacing:2px;
//                     color:#087D69;
//                     margin:0 0 20px;">
//                     YOUR VERIFICATION CODE
//                 </p>

//                 %s

//                 <p style="
//                     font-size:13px;
//                     color:#64748B;
//                     margin:20px 0 0;">
//                     Valid for <strong>5 minutes</strong>
//                 </p>

//             </div>

//             <p style="
//                 color:#475569;
//                 font-size:14px;
//                 text-align:center;
//                 line-height:1.7;">
//                 Enter this code on your HRMS login
//                 screen to securely access your account.
//             </p>

//             %s

//             <p style="
//                 color:#64748B;
//                 font-size:13px;
//                 line-height:1.8;">
//                 If you did not request this verification code,
//                 you can safely ignore this email.
//             </p>

//             """.formatted(
//                 icon("&#128274;"),
//                 escapeHtml(name),
//                 otpBoxes(otp),
//                 notice(
//                     "Keep Your Account Secure",
//                     "Never share your OTP with anyone. "
//                     + "AUROV HRMS will never ask you to "
//                     + "disclose your verification code."
//                 )
//             );

//         sendEmail(
//             email,
//             "AUROV HRMS | Your Secure Login Verification Code",
//             layout(
//                 "SECURE AUTHENTICATION",
//                 content
//             )
//         );
//     }

//     // =================================================
//     // 3. RESET PASSWORD EMAIL
//     // =================================================

//     public void sendResetEmail(
//             String email,
//             String token
//     ) {

//         String resetUrl =
//                 frontendUrl
//                 + "/?resetToken="
//                 + URLEncoder.encode(
//                     token,
//                     StandardCharsets.UTF_8
//                 );

//         String content = """
//             <div style="
//                 text-align:center;
//                 margin-bottom:24px;">

//                 %s

//                 <h1 style="
//                     color:#08475A;
//                     font-size:27px;
//                     margin:16px 0 8px;">
//                     Reset Your Password
//                 </h1>

//                 <p style="
//                     font-size:14px;
//                     color:#64748B;">
//                     Secure account recovery
//                 </p>

//             </div>

//             <p style="font-size:15px;">
//                 Dear AUROV HRMS User,
//             </p>

//             <p style="
//                 font-size:14px;
//                 line-height:1.8;">
//                 We received a request to reset your
//                 AUROV Projects HRMS account password.
//             </p>

//             <p style="
//                 font-size:14px;
//                 line-height:1.8;">
//                 Click the secure button below to create
//                 a new password and restore access
//                 to your account.
//             </p>

//             %s

//             <div style="
//                 background:#F1F7FA;
//                 border:1px solid #D8E6EB;
//                 padding:18px;
//                 border-radius:10px;
//                 margin:24px 0;">

//                 <p style="
//                     color:#08475A;
//                     font-weight:bold;
//                     font-size:14px;
//                     margin:0 0 8px;">
//                     &#9201; Link expires in 15 minutes
//                 </p>

//                 <p style="
//                     color:#64748B;
//                     font-size:13px;
//                     line-height:1.7;
//                     margin:0;">
//                     For your security, this password reset
//                     link can only be used once.
//                 </p>

//             </div>

//             <p style="
//                 color:#64748B;
//                 font-size:12px;
//                 line-height:1.8;">
//                 If the button does not work, copy and paste
//                 the following link into your browser:
//             </p>

//             <p style="
//                 background:#F6F8FA;
//                 border-radius:8px;
//                 padding:14px;
//                 font-size:11px;
//                 line-height:1.7;
//                 word-break:break-all;">

//                 <a href="%s"
//                    style="color:#087D69;">
//                     %s
//                 </a>

//             </p>

//             %s

//             """.formatted(
//                 icon("&#128273;"),
//                 button(
//                     "Reset My Password",
//                     resetUrl
//                 ),
//                 escapeHtml(resetUrl),
//                 escapeHtml(resetUrl),
//                 notice(
//                     "Didn't Request This?",
//                     "If you did not request a password reset, "
//                     + "ignore this email. Your current password "
//                     + "will remain unchanged."
//                 )
//             );

//         sendEmail(
//             email,
//             "AUROV HRMS | Secure Password Reset Request",
//             layout(
//                 "ACCOUNT SECURITY",
//                 content
//             )
//         );
//     }

//     // =================================================
//     // 4. COMMON PREMIUM EMAIL LAYOUT
//     // =================================================

//     private String layout(
//             String category,
//             String content
//     ) {

//         return """
//             <!DOCTYPE html>

//             <html lang="en">

//             <head>

//                 <meta charset="UTF-8">

//                 <meta name="viewport"
//                     content="width=device-width,
//                     initial-scale=1.0">

//                 <title>AUROV Projects HRMS</title>

//             </head>

//             <body style="
//                 margin:0;
//                 padding:0;
//                 background:#EDF2F5;
//                 font-family:Arial,Helvetica,sans-serif;
//                 color:#334155;">

//                 <table role="presentation"
//                     width="100%%"
//                     cellpadding="0"
//                     cellspacing="0"
//                     style="background:#EDF2F5;">

//                     <tr>

//                         <td align="center"
//                             style="padding:30px 12px;">

//                             <table role="presentation"
//                                 width="100%%"
//                                 cellpadding="0"
//                                 cellspacing="0"
//                                 style="
//                                     max-width:600px;
//                                     background:#FFFFFF;
//                                     border:1px solid #DDE5E8;
//                                     border-radius:16px;
//                                     overflow:hidden;">

//                                 <!-- PREMIUM HEADER -->

//                                 <tr>

//                                     <td align="center"
//                                         bgcolor="#08475A"
//                                         style="
//                                             background:#08475A;
//                                             background-image:
//                                             linear-gradient(
//                                                 135deg,
//                                                 #073B5C,
//                                                 #087D69
//                                             );
//                                             padding:36px 24px;">

//                                         <div style="
//                                             color:#FFFFFF;
//                                             font-size:30px;
//                                             font-weight:bold;
//                                             letter-spacing:4px;">
//                                             AUROV
//                                         </div>

//                                         <div style="
//                                             color:#DDEDEB;
//                                             font-size:12px;
//                                             letter-spacing:7px;
//                                             margin-top:6px;">
//                                             PROJECTS
//                                         </div>

//                                         <div style="
//                                             color:#C4DCD9;
//                                             font-size:9px;
//                                             letter-spacing:2px;
//                                             margin-top:16px;">
//                                             BUILD &nbsp; &bull;
//                                             &nbsp; MANAGE
//                                             &nbsp; &bull;
//                                             &nbsp; DELIVER
//                                         </div>

//                                         <div style="
//                                             background:#C2D5D7;
//                                             height:1px;
//                                             margin:20px auto;
//                                             max-width:300px;">
//                                         </div>

//                                         <div style="
//                                             color:#FFFFFF;
//                                             font-size:14px;
//                                             font-weight:bold;">
//                                             Human Resource
//                                             Management System
//                                         </div>

//                                     </td>

//                                 </tr>

//                                 <!-- BRAND ACCENT -->

//                                 <tr>

//                                     <td height="5"
//                                         bgcolor="#23A884"
//                                         style="
//                                             background:#23A884;
//                                             background-image:
//                                             linear-gradient(
//                                                 90deg,
//                                                 #1678AD,
//                                                 #23A884,
//                                                 #B8CDD1
//                                             );">

//                                     </td>

//                                 </tr>

//                                 <!-- EMAIL CATEGORY -->

//                                 <tr>

//                                     <td align="center"
//                                         style="
//                                             padding:20px 16px 0;">

//                                         <span style="
//                                             background:#E7F4F0;
//                                             color:#087D69;
//                                             display:inline-block;
//                                             border-radius:30px;
//                                             padding:8px 18px;
//                                             font-size:10px;
//                                             font-weight:bold;
//                                             letter-spacing:1.5px;">

//                                             %s

//                                         </span>

//                                     </td>

//                                 </tr>

//                                 <!-- EMAIL CONTENT -->

//                                 <tr>

//                                     <td style="
//                                         padding:26px 28px 32px;">

//                                         %s

//                                         <div style="
//                                             border-top:
//                                             1px solid #E2E8F0;
//                                             margin-top:28px;
//                                             padding-top:22px;">

//                                             <p style="
//                                                 color:#64748B;
//                                                 font-size:13px;
//                                                 margin:0 0 7px;">
//                                                 Warm regards,
//                                             </p>

//                                             <p style="
//                                                 color:#08475A;
//                                                 font-weight:bold;
//                                                 font-size:15px;
//                                                 margin:0 0 5px;">
//                                                 AUROV Projects
//                                             </p>

//                                             <p style="
//                                                 color:#087D69;
//                                                 font-size:12px;
//                                                 margin:0;">
//                                                 HRMS Administration
//                                             </p>

//                                         </div>

//                                     </td>

//                                 </tr>

//                                 <!-- PREMIUM FOOTER -->

//                                 <tr>

//                                     <td align="center"
//                                         bgcolor="#F0F4F6"
//                                         style="
//                                             background:#F0F4F6;
//                                             border-top:
//                                             1px solid #DCE5E9;
//                                             padding:24px 18px;">

//                                         <p style="
//                                             color:#08475A;
//                                             font-size:11px;
//                                             font-weight:bold;
//                                             letter-spacing:1px;
//                                             margin:0 0 10px;">

//                                             SECURE
//                                             &bull; CONNECTED
//                                             &bull; PROFESSIONAL

//                                         </p>

//                                         <p style="
//                                             color:#64748B;
//                                             font-size:11px;
//                                             margin:8px 0;">

//                                             &copy; %s AUROV Projects.
//                                             All rights reserved.

//                                         </p>

//                                         <p style="
//                                             color:#94A3B8;
//                                             font-size:10px;
//                                             line-height:1.7;
//                                             margin:6px 0;">

//                                             This is an automated
//                                             system-generated email.
//                                             Please do not reply.

//                                         </p>

//                                     </td>

//                                 </tr>

//                             </table>

//                         </td>

//                     </tr>

//                 </table>

//             </body>

//             </html>

//             """.formatted(
//                 escapeHtml(category),
//                 content,
//                 Year.now().getValue()
//             );
//     }

//     // =================================================
//     // 5. PREMIUM CIRCULAR ICON
//     // =================================================

//     private String icon(String symbol) {

//         return """
//             <div style="
//                 width:66px;
//                 height:66px;
//                 line-height:66px;
//                 border-radius:50%%;
//                 background:#E6F4EF;
//                 border:1px solid #CDE8DD;
//                 color:#087D69;
//                 font-size:29px;
//                 font-weight:bold;
//                 text-align:center;
//                 margin:0 auto;">

//                 %s

//             </div>
//             """.formatted(symbol);
//     }

//     // =================================================
//     // 6. PREMIUM BUTTON
//     // =================================================

//     private String button(
//             String text,
//             String url
//     ) {

//         return """
//             <table role="presentation"
//                 width="100%%"
//                 cellpadding="0"
//                 cellspacing="0"
//                 style="margin:26px 0;">

//                 <tr>

//                     <td align="center"
//                         bgcolor="#087D69"
//                         style="
//                             background:#087D69;
//                             background-image:
//                             linear-gradient(
//                                 135deg,
//                                 #086B93,
//                                 #087D69
//                             );
//                             border-radius:10px;">

//                         <a href="%s"
//                             style="
//                                 display:block;
//                                 padding:17px 20px;
//                                 color:#FFFFFF;
//                                 text-decoration:none;
//                                 font-weight:bold;
//                                 font-size:15px;
//                                 border-radius:10px;">

//                             %s &nbsp; &#8594;

//                         </a>

//                     </td>

//                 </tr>

//             </table>

//             """.formatted(
//                 escapeHtml(url),
//                 escapeHtml(text)
//             );
//     }

//     // =================================================
//     // 7. SECURITY NOTICE
//     // =================================================

//     private String notice(
//             String title,
//             String message
//     ) {

//         return """
//             <table role="presentation"
//                 width="100%%"
//                 cellpadding="0"
//                 cellspacing="0"
//                 style="
//                     margin:24px 0;
//                     background:#F1F6F8;
//                     border-left:4px solid #087D69;
//                     border-radius:8px;">

//                 <tr>

//                     <td style="padding:18px;">

//                         <p style="
//                             color:#08475A;
//                             font-size:13px;
//                             font-weight:bold;
//                             margin:0 0 8px;">

//                             %s

//                         </p>

//                         <p style="
//                             color:#64748B;
//                             font-size:12px;
//                             line-height:1.8;
//                             margin:0;">

//                             %s

//                         </p>

//                     </td>

//                 </tr>

//             </table>

//             """.formatted(
//                 escapeHtml(title),
//                 escapeHtml(message)
//             );
//     }

//     // =================================================
//     // 8. SIX SEPARATE OTP BOXES
//     // =================================================

//     private String otpBoxes(String otp) {

//         if (otp == null || !otp.matches("\\d{6}")) {
//             throw new IllegalArgumentException(
//                 "OTP must contain six digits"
//             );
//         }

//         StringBuilder html = new StringBuilder();

//         html.append("""
//             <table role="presentation"
//                 cellpadding="0"
//                 cellspacing="4"
//                 align="center"
//                 style="margin:0 auto;">
//                 <tr>
//             """);

//         for (char digit : otp.toCharArray()) {

//             html.append("""
//                 <td align="center"
//                     width="38"
//                     height="54"
//                     bgcolor="#FFFFFF"
//                     style="
//                         background:#FFFFFF;
//                         border:1px solid #B5D8CD;
//                         border-radius:8px;
//                         color:#08475A;
//                         font-size:27px;
//                         font-weight:bold;
//                         font-family:Arial,Helvetica,sans-serif;">

//                     %s

//                 </td>
//                 """.formatted(digit));

//         }

//         html.append("</tr></table>");

//         return html.toString();
//     }

//     // =================================================
//     // 9. HTML SECURITY
//     // =================================================

//     private String escapeHtml(String value) {

//         if (value == null) {
//             return "";
//         }

//         return value
//                 .replace("&", "&amp;")
//                 .replace("<", "&lt;")
//                 .replace(">", "&gt;")
//                 .replace("\"", "&quot;")
//                 .replace("'", "&#39;");
//     }

//     // =================================================
//     // 10. SEND PROFESSIONAL HTML EMAIL
//     // =================================================

//     private void sendEmail(
//             String to,
//             String subject,
//             String content
//     ) {

//         try {

//             MimeMessage message =
//                     mailSender.createMimeMessage();

//             MimeMessageHelper helper =
//                     new MimeMessageHelper(
//                         message,
//                         false,
//                         StandardCharsets.UTF_8.name()
//                     );

//             helper.setFrom(
//                 fromEmail,
//                 "AUROV Projects HRMS"
//             );

//             helper.setTo(to);

//             helper.setSubject(subject);

//             // TRUE ENABLES HTML EMAIL DESIGN

//             helper.setText(content, true);

//             mailSender.send(message);

//         } catch (
//                 MessagingException |
//                 UnsupportedEncodingException e
//         ) {

//             throw new IllegalStateException(
//                 "Unable to send HRMS email.",
//                 e
//             );
//         }
//     }
// }



package com.hrmsapp.hrms.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.mail.MailPreparationException;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Year;
import java.util.Locale;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    // =================================================
    // ROLE DISPLAY NAME
    // =================================================

    private String getRoleName(String role) {

        if (role == null) {
            throw new IllegalArgumentException(
                "Account role is required"
            );
        }

        return switch (role.trim().toLowerCase(Locale.ROOT)) {

            case "admin" -> "Admin";

            case "superadmin" -> "Super Admin";

            default -> throw new IllegalArgumentException(
                "Invalid account role"
            );
        };
    }

    // =================================================
    // BACKWARD COMPATIBILITY
    // EXISTING SUPER ADMIN REGISTRATION
    // =================================================

    public void sendRegistrationEmail(
            String email,
            String name,
            String password
    ) {

        sendRegistrationEmail(
            email,
            name,
            password,
            "superadmin"
        );
    }

    // =================================================
    // 1. ADMIN / SUPER ADMIN REGISTRATION EMAIL
    // =================================================

    public void sendRegistrationEmail(
            String email,
            String name,
            String password,
            String role
    ) {

        String roleName = getRoleName(role);

        String content = """

            <div style="text-align:center;margin-bottom:26px;">

                %s

                <h1 style="
                    font-size:27px;
                    color:#08475A;
                    margin:16px 0 8px;
                    line-height:1.3;">

                    Welcome to AUROV HRMS

                </h1>

                <p style="
                    color:#64748B;
                    font-size:14px;
                    margin:0;">

                    Your account has been created successfully.

                </p>

            </div>

            <p style="font-size:15px;">

                Dear <strong>%s</strong>,

            </p>

            <p style="font-size:14px;line-height:1.8;">

                Welcome to AUROV Projects Human Resource
                Management System.

                Your <strong>%s</strong> account is ready.

                You can now securely access and manage
                your HRMS dashboard.

            </p>

            <table role="presentation"
                width="100%%"
                cellpadding="0"
                cellspacing="0"
                style="
                    background:#F4F9FA;
                    border:1px solid #D5E4E6;
                    border-radius:12px;
                    margin:24px 0;">

                <tr>

                    <td style="padding:24px;">

                        <p style="
                            color:#087D69;
                            font-size:11px;
                            font-weight:bold;
                            letter-spacing:2px;
                            margin:0 0 16px;">

                            YOUR ACCOUNT DETAILS

                        </p>

                        <p style="
                            color:#64748B;
                            font-size:12px;
                            margin:0 0 6px;">

                            REGISTERED EMAIL

                        </p>

                        <p style="
                            color:#08475A;
                            font-size:16px;
                            font-weight:bold;
                            word-break:break-all;
                            margin:0 0 18px;">

                            %s

                        </p>

                        <div style="
                            border-top:1px solid #DCE7E8;
                            padding-top:16px;">

                            <p style="
                                color:#64748B;
                                font-size:12px;
                                margin:0 0 8px;">

                                TEMPORARY PASSWORD

                            </p>

                            <div style="
                                background:#FFFFFF;
                                border:1px dashed #A7C6C2;
                                padding:16px;
                                border-radius:8px;
                                color:#08475A;
                                font-family:monospace;
                                font-size:21px;
                                font-weight:bold;
                                word-break:break-all;
                                text-align:center;">

                                %s

                            </div>

                        </div>

                        <p style="
                            color:#64748B;
                            font-size:12px;
                            margin:20px 0 8px;">

                            ACCOUNT ROLE

                        </p>

                        <span style="
                            display:inline-block;
                            background:#DDF2E8;
                            color:#087D69;
                            font-size:13px;
                            font-weight:bold;
                            padding:8px 16px;
                            border-radius:20px;">

                            %s

                        </span>

                        <p style="
                            color:#087D69;
                            font-size:12px;
                            margin:18px 0 0;">

                            &#10003; Account Active

                        </p>

                    </td>

                </tr>

            </table>

            %s

            %s

            <p style="
                font-size:14px;
                line-height:1.8;
                margin-top:26px;">

                We are pleased to welcome you to the
                AUROV Projects digital workplace.

            </p>

            """.formatted(

                icon("&#10003;"),

                escapeHtml(name),

                escapeHtml(roleName),

                escapeHtml(email),

                escapeHtml(password),

                escapeHtml(
                    roleName.toUpperCase(Locale.ROOT)
                ),

                button(
                    "Access " + roleName + " Dashboard",
                    frontendUrl
                ),

                notice(
                    "Security Recommendation",
                    "Please change your generated password "
                    + "using the Forgot Password option. "
                    + "Never share your login credentials "
                    + "with anyone."
                )
            );

        sendEmail(

            email,

            "Welcome to AUROV HRMS | "
                + roleName
                + " Account Activated",

            layout(
                "ACCOUNT ACTIVATED",
                content
            )
        );
    }

    // =================================================
    // 2. LOGIN OTP EMAIL
    // COMMON FOR ADMIN AND SUPER ADMIN
    // =================================================

    public void sendOtpEmail(
            String email,
            String name,
            String otp
    ) {

        String content = """

            <div style="
                text-align:center;
                margin-bottom:24px;">

                %s

                <h1 style="
                    color:#08475A;
                    font-size:27px;
                    margin:16px 0 8px;">

                    Verify Your Identity

                </h1>

                <p style="
                    color:#64748B;
                    font-size:14px;">

                    Secure login verification

                </p>

            </div>

            <p style="font-size:15px;">

                Dear <strong>%s</strong>,

            </p>

            <p style="
                font-size:14px;
                line-height:1.8;">

                We received a request to sign in to your
                AUROV HRMS account.

                Please use the verification code below
                to continue.

            </p>

            <div style="
                background:#F1F8F6;
                border:1px solid #CDE4DD;
                border-radius:14px;
                padding:26px 8px;
                text-align:center;
                margin:26px 0;">

                <p style="
                    font-size:11px;
                    font-weight:bold;
                    letter-spacing:2px;
                    color:#087D69;
                    margin:0 0 20px;">

                    YOUR VERIFICATION CODE

                </p>

                %s

                <p style="
                    font-size:13px;
                    color:#64748B;
                    margin:20px 0 0;">

                    Valid for <strong>5 minutes</strong>

                </p>

            </div>

            <p style="
                color:#475569;
                font-size:14px;
                text-align:center;
                line-height:1.7;">

                Enter this code on your HRMS login
                screen to securely access your account.

            </p>

            %s

            <p style="
                color:#64748B;
                font-size:13px;
                line-height:1.8;">

                If you did not request this verification code,
                you can safely ignore this email.

            </p>

            """.formatted(

                icon("&#128274;"),

                escapeHtml(name),

                otpBoxes(otp),

                notice(
                    "Keep Your Account Secure",
                    "Never share your OTP with anyone. "
                    + "AUROV HRMS will never ask you "
                    + "to disclose your verification code."
                )
            );

        sendEmail(

            email,

            "AUROV HRMS | Your Secure Login Verification Code",

            layout(
                "SECURE AUTHENTICATION",
                content
            )
        );
    }

    // =================================================
    // 3. RESET PASSWORD EMAIL
    // COMMON FOR ADMIN AND SUPER ADMIN
    // =================================================

    public void sendResetEmail(
            String email,
            String token
    ) {

        String resetUrl =

                frontendUrl.replaceAll("/+$", "")

                + "/?resetToken="

                + URLEncoder.encode(
                    token,
                    StandardCharsets.UTF_8
                );

        String content = """

            <div style="
                text-align:center;
                margin-bottom:24px;">

                %s

                <h1 style="
                    color:#08475A;
                    font-size:27px;
                    margin:16px 0 8px;">

                    Reset Your Password

                </h1>

                <p style="
                    font-size:14px;
                    color:#64748B;">

                    Secure account recovery

                </p>

            </div>

            <p style="font-size:15px;">

                Dear AUROV HRMS User,

            </p>

            <p style="
                font-size:14px;
                line-height:1.8;">

                We received a request to reset your
                AUROV Projects HRMS account password.

            </p>

            <p style="
                font-size:14px;
                line-height:1.8;">

                Click the secure button below to create
                a new password and restore access
                to your account.

            </p>

            %s

            <div style="
                background:#F1F7FA;
                border:1px solid #D8E6EB;
                padding:18px;
                border-radius:10px;
                margin:24px 0;">

                <p style="
                    color:#08475A;
                    font-weight:bold;
                    font-size:14px;
                    margin:0 0 8px;">

                    &#9201; Link expires in 15 minutes

                </p>

                <p style="
                    color:#64748B;
                    font-size:13px;
                    line-height:1.7;
                    margin:0;">

                    For your security, this password reset
                    link can only be used once.

                </p>

            </div>

            <p style="
                color:#64748B;
                font-size:12px;
                line-height:1.8;">

                If the button does not work, copy and paste
                the following link into your browser:

            </p>

            <p style="
                background:#F6F8FA;
                border-radius:8px;
                padding:14px;
                font-size:11px;
                line-height:1.7;
                word-break:break-all;">

                <a href="%s"
                   style="color:#087D69;">

                    %s

                </a>

            </p>

            %s

            """.formatted(

                icon("&#128273;"),

                button(
                    "Reset My Password",
                    resetUrl
                ),

                escapeHtml(resetUrl),

                escapeHtml(resetUrl),

                notice(
                    "Didn't Request This?",
                    "If you did not request a password reset, "
                    + "ignore this email. Your current password "
                    + "will remain unchanged."
                )
            );

        sendEmail(

            email,

            "AUROV HRMS | Secure Password Reset Request",

            layout(
                "ACCOUNT SECURITY",
                content
            )
        );
    }

    // =================================================
    // 4. COMMON PREMIUM EMAIL LAYOUT
    // =================================================

    private String layout(
            String category,
            String content
    ) {

        return """

            <!DOCTYPE html>

            <html lang="en">

            <head>

                <meta charset="UTF-8">

                <meta name="viewport"
                    content="width=device-width,
                    initial-scale=1.0">

                <title>AUROV Projects HRMS</title>

            </head>

            <body style="
                margin:0;
                padding:0;
                background:#EDF2F5;
                font-family:Arial,Helvetica,sans-serif;
                color:#334155;">

                <table role="presentation"
                    width="100%%"
                    cellpadding="0"
                    cellspacing="0"
                    style="background:#EDF2F5;">

                    <tr>

                        <td align="center"
                            style="padding:30px 12px;">

                            <table role="presentation"
                                width="100%%"
                                cellpadding="0"
                                cellspacing="0"
                                style="
                                    max-width:600px;
                                    background:#FFFFFF;
                                    border:1px solid #DDE5E8;
                                    border-radius:16px;
                                    overflow:hidden;">

                                <!-- BRAND HEADER -->

                                <tr>

                                    <td align="center"
                                        bgcolor="#08475A"
                                        style="
                                            background:#08475A;
                                            background-image:
                                            linear-gradient(
                                                135deg,
                                                #073B5C,
                                                #087D69
                                            );
                                            padding:36px 24px;">

                                        <div style="
                                            color:#FFFFFF;
                                            font-size:30px;
                                            font-weight:bold;
                                            letter-spacing:4px;">

                                            AUROV

                                        </div>

                                        <div style="
                                            color:#DDEDEB;
                                            font-size:12px;
                                            letter-spacing:7px;
                                            margin-top:6px;">

                                            PROJECTS

                                        </div>

                                        <div style="
                                            color:#C4DCD9;
                                            font-size:9px;
                                            letter-spacing:2px;
                                            margin-top:16px;">

                                            BUILD &nbsp; &bull;
                                            &nbsp; MANAGE
                                            &nbsp; &bull;
                                            &nbsp; DELIVER

                                        </div>

                                        <div style="
                                            background:#C2D5D7;
                                            height:1px;
                                            margin:20px auto;
                                            max-width:300px;">
                                        </div>

                                        <div style="
                                            color:#FFFFFF;
                                            font-size:14px;
                                            font-weight:bold;">

                                            Human Resource
                                            Management System

                                        </div>

                                    </td>

                                </tr>

                                <!-- BRAND ACCENT -->

                                <tr>

                                    <td height="5"
                                        bgcolor="#23A884"
                                        style="
                                            background:#23A884;
                                            background-image:
                                            linear-gradient(
                                                90deg,
                                                #1678AD,
                                                #23A884,
                                                #B8CDD1
                                            );">
                                    </td>

                                </tr>

                                <!-- EMAIL CATEGORY -->

                                <tr>

                                    <td align="center"
                                        style="
                                            padding:20px 16px 0;">

                                        <span style="
                                            background:#E7F4F0;
                                            color:#087D69;
                                            display:inline-block;
                                            border-radius:30px;
                                            padding:8px 18px;
                                            font-size:10px;
                                            font-weight:bold;
                                            letter-spacing:1.5px;">

                                            %s

                                        </span>

                                    </td>

                                </tr>

                                <!-- EMAIL CONTENT -->

                                <tr>

                                    <td style="
                                        padding:26px 28px 32px;">

                                        %s

                                        <div style="
                                            border-top:
                                            1px solid #E2E8F0;
                                            margin-top:28px;
                                            padding-top:22px;">

                                            <p style="
                                                color:#64748B;
                                                font-size:13px;
                                                margin:0 0 7px;">

                                                Warm regards,

                                            </p>

                                            <p style="
                                                color:#08475A;
                                                font-weight:bold;
                                                font-size:15px;
                                                margin:0 0 5px;">

                                                AUROV Projects

                                            </p>

                                            <p style="
                                                color:#087D69;
                                                font-size:12px;
                                                margin:0;">

                                                HRMS Administration

                                            </p>

                                        </div>

                                    </td>

                                </tr>

                                <!-- PREMIUM FOOTER -->

                                <tr>

                                    <td align="center"
                                        bgcolor="#F0F4F6"
                                        style="
                                            background:#F0F4F6;
                                            border-top:
                                            1px solid #DCE5E9;
                                            padding:24px 18px;">

                                        <p style="
                                            color:#08475A;
                                            font-size:11px;
                                            font-weight:bold;
                                            letter-spacing:1px;
                                            margin:0 0 10px;">

                                            SECURE
                                            &bull; CONNECTED
                                            &bull; PROFESSIONAL

                                        </p>

                                        <p style="
                                            color:#64748B;
                                            font-size:11px;
                                            margin:8px 0;">

                                            &copy; %s AUROV Projects.
                                            All rights reserved.

                                        </p>

                                        <p style="
                                            color:#94A3B8;
                                            font-size:10px;
                                            line-height:1.7;
                                            margin:6px 0;">

                                            This is an automated
                                            system-generated email.
                                            Please do not reply.

                                        </p>

                                    </td>

                                </tr>

                            </table>

                        </td>

                    </tr>

                </table>

            </body>

            </html>

            """.formatted(

                escapeHtml(category),

                content,

                Year.now().getValue()
            );
    }

    // =================================================
    // 5. PREMIUM CIRCULAR ICON
    // =================================================

    private String icon(String symbol) {

        return """

            <div style="
                width:66px;
                height:66px;
                line-height:66px;
                border-radius:50%%;
                background:#E6F4EF;
                border:1px solid #CDE8DD;
                color:#087D69;
                font-size:29px;
                font-weight:bold;
                text-align:center;
                margin:0 auto;">

                %s

            </div>

            """.formatted(symbol);
    }

    // =================================================
    // 6. PREMIUM EMAIL BUTTON
    // =================================================

    private String button(
            String text,
            String url
    ) {

        return """

            <table role="presentation"
                width="100%%"
                cellpadding="0"
                cellspacing="0"
                style="margin:26px 0;">

                <tr>

                    <td align="center"
                        bgcolor="#087D69"
                        style="
                            background:#087D69;
                            background-image:
                            linear-gradient(
                                135deg,
                                #086B93,
                                #087D69
                            );
                            border-radius:10px;">

                        <a href="%s"
                            style="
                                display:block;
                                padding:17px 20px;
                                color:#FFFFFF;
                                text-decoration:none;
                                font-weight:bold;
                                font-size:15px;
                                border-radius:10px;">

                            %s &nbsp; &#8594;

                        </a>

                    </td>

                </tr>

            </table>

            """.formatted(

                escapeHtml(url),

                escapeHtml(text)
            );
    }

    // =================================================
    // 7. SECURITY NOTICE
    // =================================================

    private String notice(
            String title,
            String message
    ) {

        return """

            <table role="presentation"
                width="100%%"
                cellpadding="0"
                cellspacing="0"
                style="
                    margin:24px 0;
                    background:#F1F6F8;
                    border-left:4px solid #087D69;
                    border-radius:8px;">

                <tr>

                    <td style="padding:18px;">

                        <p style="
                            color:#08475A;
                            font-size:13px;
                            font-weight:bold;
                            margin:0 0 8px;">

                            %s

                        </p>

                        <p style="
                            color:#64748B;
                            font-size:12px;
                            line-height:1.8;
                            margin:0;">

                            %s

                        </p>

                    </td>

                </tr>

            </table>

            """.formatted(

                escapeHtml(title),

                escapeHtml(message)
            );
    }

    // =================================================
    // 8. SIX SEPARATE OTP BOXES
    // =================================================

    private String otpBoxes(String otp) {

        if (otp == null || !otp.matches("[0-9]{6}")) {

            throw new IllegalArgumentException(
                "OTP must contain six digits"
            );
        }

        StringBuilder html = new StringBuilder();

        html.append("""

            <table role="presentation"
                cellpadding="0"
                cellspacing="4"
                align="center"
                style="margin:0 auto;">

                <tr>

            """);

        for (char digit : otp.toCharArray()) {

            html.append("""

                <td align="center"
                    width="32"
                    height="54"
                    bgcolor="#FFFFFF"
                    style="
                        background:#FFFFFF;
                        border:1px solid #B5D8CD;
                        border-radius:8px;
                        color:#08475A;
                        font-size:25px;
                        font-weight:bold;
                        font-family:Arial,Helvetica,sans-serif;">

                    %s

                </td>

                """.formatted(digit));
        }

        html.append("</tr></table>");

        return html.toString();
    }

    // =================================================
    // 9. HTML SECURITY
    // =================================================

    private String escapeHtml(String value) {

        if (value == null) {
            return "";
        }

        return value

                .replace("&", "&amp;")

                .replace("<", "&lt;")

                .replace(">", "&gt;")

                .replace("\"", "&quot;")

                .replace("'", "&#39;");
    }

    // =================================================
    // 10. SEND PROFESSIONAL HTML EMAIL
    // =================================================

    private void sendEmail(
            String to,
            String subject,
            String content
    ) {

        try {

            MimeMessage message =
                    mailSender.createMimeMessage();

            MimeMessageHelper helper =

                    new MimeMessageHelper(

                        message,

                        false,

                        StandardCharsets.UTF_8.name()
                    );

            helper.setFrom(

                fromEmail,

                "AUROV Projects HRMS"
            );

            helper.setTo(to);

            helper.setSubject(subject);

            // ENABLE HTML EMAIL DESIGN

            helper.setText(content, true);

            // SEND ACTUAL EMAIL

            mailSender.send(message);

        } catch (
                MessagingException |
                UnsupportedEncodingException e
        ) {

            throw new MailPreparationException(
                "Unable to prepare HRMS email.",
                e
            );
        }
    }

// =================================================
// EMPLOYEE / TEAM LEADER / DEPARTMENT HEAD
// PROFESSIONAL REGISTRATION EMAIL
// =================================================

public void sendEmployeeRegistrationEmail(

    String email,

    String name,

    String employeeId,

    String password,

    String role,

    String designation

) {

    String content = """

        <div style="
            text-align:center;
            margin-bottom:26px;">

            %s

            <h1 style="
                color:#08475A;
                font-size:27px;
                line-height:1.3;
                margin:16px 0 8px;">

                Welcome to AUROV Projects

            </h1>

            <p style="
                color:#64748B;
                font-size:14px;">

                Your HRMS employee account is ready.

            </p>

        </div>

        <p style="font-size:15px;">

            Dear <strong>%s</strong>,

        </p>

        <p style="
            font-size:14px;
            line-height:1.8;">

            Welcome to the AUROV Projects team.

            Your employee account has been successfully
            created by our HRMS Administration team.

            Please find your account details below.

        </p>

        <table role="presentation"
            width="100%%"
            cellpadding="0"
            cellspacing="0"
            style="
                background:#F4F9FA;
                border:1px solid #D5E4E6;
                border-radius:12px;
                margin:24px 0;">

            <tr>

                <td style="padding:24px;">

                    <p style="
                        font-size:11px;
                        font-weight:bold;
                        color:#087D69;
                        letter-spacing:2px;
                        margin:0 0 20px;">

                        YOUR EMPLOYEE CREDENTIALS

                    </p>

                    <p style="
                        font-size:12px;
                        color:#64748B;
                        margin:0 0 6px;">

                        EMPLOYEE ID

                    </p>

                    <div style="
                        background:#E4F3EF;
                        color:#08475A;
                        border:1px solid #C5DDD7;
                        padding:16px;
                        border-radius:8px;
                        font-size:25px;
                        letter-spacing:2px;
                        font-weight:bold;
                        text-align:center;">

                        %s

                    </div>

                    <p style="
                        color:#64748B;
                        font-size:12px;
                        margin:20px 0 6px;">

                        REGISTERED EMAIL

                    </p>

                    <p style="
                        color:#08475A;
                        font-size:15px;
                        font-weight:bold;
                        word-break:break-all;
                        margin:0;">

                        %s

                    </p>

                    <p style="
                        color:#64748B;
                        font-size:12px;
                        margin:20px 0 8px;">

                        GENERATED PASSWORD

                    </p>

                    <div style="
                        background:#FFFFFF;
                        border:1px dashed #A7C6C2;
                        padding:16px;
                        border-radius:8px;
                        font-size:21px;
                        color:#08475A;
                        font-family:monospace;
                        font-weight:bold;
                        text-align:center;
                        word-break:break-all;">

                        %s

                    </div>

                    <p style="
                        color:#64748B;
                        font-size:12px;
                        margin:20px 0 8px;">

                        ACCOUNT ROLE

                    </p>

                    <span style="
                        display:inline-block;
                        padding:8px 16px;
                        border-radius:20px;
                        color:#087D69;
                        background:#DDF2E8;
                        font-size:13px;
                        font-weight:bold;">

                        %s

                    </span>

                    <p style="
                        color:#64748B;
                        font-size:12px;
                        margin:20px 0 6px;">

                        DESIGNATION

                    </p>

                    <p style="
                        color:#08475A;
                        font-size:15px;
                        font-weight:bold;">

                        %s

                    </p>

                </td>

            </tr>

        </table>

        %s

        <p style="
            color:#475569;
            font-size:14px;
            line-height:1.8;">

            We look forward to your contribution
            to AUROV Projects and wish you a
            successful professional journey.

        </p>

        """.formatted(

            icon("&#10003;"),

            escapeHtml(name),

            escapeHtml(employeeId),

            escapeHtml(email),

            escapeHtml(password),

            escapeHtml(role),

            escapeHtml(designation),

            notice(

                "Important Security Instructions",

                "To log in, open the HRMS login page and choose Employee. "
                + "You can change this password after logging in. "
                + "Keep your employee ID and password confidential. "
                + "Contact HRMS Administration if you need "
                + "assistance with your account."
            )
        );

    sendEmail(

        email,

        "Welcome to AUROV Projects | HRMS Employee Credentials",

        layout(

            "EMPLOYEE ONBOARDING",

            content
        )
    );
}

}
