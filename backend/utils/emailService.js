// backend/utils/emailService.js
// =====================================================================
// WHY THIS FILE EXISTS:
// Nodemailer is an npm package that lets Node.js send emails via SMTP.
// We wrap all email logic here so controllers stay clean and focused.
// This is the "Service Layer" pattern — separate concerns properly.
// =====================================================================

const nodemailer = require("nodemailer");

// ─────────────────────────────────────────────
// TRANSPORTER SETUP
// A "transporter" is Nodemailer's SMTP client.
// We create it once and reuse it for all emails.
// ─────────────────────────────────────────────
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT) || 587,
    // "secure: false" with port 587 uses STARTTLS (industry standard).
    // "secure: true" with port 465 uses SSL (older approach).
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

// ─────────────────────────────────────────────
// HELPER: Send a single email
// ─────────────────────────────────────────────
const sendEmail = async ({ to, subject, html }) => {
  // Guard: If email credentials are not configured, log a warning and skip.
  // This prevents the server from crashing in development/testing.
  if (!process.env.SMTP_USER || process.env.SMTP_USER === "your_gmail@gmail.com") {
    console.warn(`[EmailService] ⚠️  SMTP not configured — skipping email to: ${to}`);
    console.warn(`[EmailService] Subject: ${subject}`);
    return;
  }

  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"CampusEase" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`[EmailService] ✅ Email sent to ${to} | Message ID: ${info.messageId}`);
  } catch (error) {
    // IMPORTANT: We catch and log errors instead of throwing them.
    // We do NOT want email failures to crash the main request/approval flow.
    console.error(`[EmailService] ❌ Failed to send email to ${to}:`, error.message);
  }
};

// ═══════════════════════════════════════════════
//  EMAIL TEMPLATE FUNCTIONS
//  Each function returns an HTML email string.
//  We use inline CSS because email clients have
//  very limited CSS support (no external stylesheets).
// ═══════════════════════════════════════════════

// ──────────────────────────────────────────────────────────────────
// SHARED: HTML email wrapper for consistent branding
// ──────────────────────────────────────────────────────────────────
const wrapEmail = (content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
          <!-- HEADER -->
          <tr>
            <td style="background:linear-gradient(135deg,#4f46e5,#6366f1);padding:28px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">🎓 CampusEase</h1>
              <p style="margin:4px 0 0;color:#c7d2fe;font-size:12px;text-transform:uppercase;letter-spacing:1.5px;font-weight:600;">Smart Campus Authorization Portal</p>
            </td>
          </tr>
          <!-- BODY -->
          <tr>
            <td style="padding:32px;">
              ${content}
            </td>
          </tr>
          <!-- FOOTER -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 32px;text-align:center;">
              <p style="margin:0;color:#94a3b8;font-size:11px;">This is an automated email from CampusEase. Do not reply to this email.</p>
              <p style="margin:6px 0 0;color:#94a3b8;font-size:11px;">© ${new Date().getFullYear()} CampusEase — Smart College Management System</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

// ──────────────────────────────────────────────────────────────────
// EMAIL 1: Student Submission Confirmation
// Sent to: Student (when they submit a new request)
// ──────────────────────────────────────────────────────────────────
const sendStudentSubmissionConfirmation = async ({ studentEmail, studentName, requestTitle, requestType, department, workflow }) => {
  const workflowStr = workflow.join(" → ");
  const html = wrapEmail(`
    <h2 style="margin:0 0 8px;color:#1e293b;font-size:20px;">Request Submitted Successfully! ✅</h2>
    <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">
      Hi <strong>${studentName}</strong>, your permission request has been received and is now in the document verification queue.
    </p>

    <!-- REQUEST DETAILS CARD -->
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:24px;">
      <tr><td style="padding:20px;">
        <h3 style="margin:0 0 16px;color:#4f46e5;font-size:14px;text-transform:uppercase;letter-spacing:1px;font-weight:700;">📋 Request Details</h3>
        <table width="100%" cellpadding="4" cellspacing="0">
          <tr>
            <td style="color:#64748b;font-size:13px;width:40%;">Request Title:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${requestTitle}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">Request Type:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${requestType}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">Department:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${department}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">Submitted:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${new Date().toLocaleDateString("en-IN", { dateStyle: "full" })}</td>
          </tr>
        </table>
      </td></tr>
    </table>

    <!-- WORKFLOW STEPS -->
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;margin-bottom:24px;">
      <tr><td style="padding:20px;">
        <h3 style="margin:0 0 10px;color:#1d4ed8;font-size:14px;text-transform:uppercase;letter-spacing:1px;font-weight:700;">🔄 Approval Workflow</h3>
        <p style="margin:0;color:#3730a3;font-size:14px;font-weight:600;">
          Document Verification → ${workflowStr}
        </p>
        <p style="margin:8px 0 0;color:#64748b;font-size:12px;">
          Your request will move through each stage once the previous step is approved.
        </p>
      </td></tr>
    </table>

    <p style="margin:0;color:#64748b;font-size:13px;line-height:1.6;">
      You will receive email updates at each stage of the approval process. You can also track the status in real-time on your 
      <a href="${process.env.FRONTEND_URL}/student" style="color:#4f46e5;font-weight:600;">Student Dashboard</a>.
    </p>
  `);

  await sendEmail({
    to: studentEmail,
    subject: `✅ Request Submitted: ${requestTitle} — CampusEase`,
    html,
  });
};

// ──────────────────────────────────────────────────────────────────
// EMAIL 2: Notification to First Approver (Faculty / NSSOfficer etc.)
// Sent to: The authority whose email matches the first workflow step
// ──────────────────────────────────────────────────────────────────
const sendApproverNotification = async ({ approverEmail, approverName, approverRole, studentName, requestTitle, requestType, department, dashboardUrl }) => {
  const html = wrapEmail(`
    <h2 style="margin:0 0 8px;color:#1e293b;font-size:20px;">New Request Awaiting Your Action 🔔</h2>
    <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">
      Hi <strong>${approverName}</strong>, a new permission request has been routed to you for review. Please log in to the portal to take action.
    </p>

    <!-- REQUEST DETAILS CARD -->
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:24px;">
      <tr><td style="padding:20px;">
        <h3 style="margin:0 0 16px;color:#4f46e5;font-size:14px;text-transform:uppercase;letter-spacing:1px;font-weight:700;">📋 Request Details</h3>
        <table width="100%" cellpadding="4" cellspacing="0">
          <tr>
            <td style="color:#64748b;font-size:13px;width:40%;">Request Title:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${requestTitle}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">Request Type:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${requestType}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">From Student:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${studentName}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">Department:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${department}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">Assigned To:</td>
            <td style="color:#059669;font-size:13px;font-weight:700;">${approverRole}</td>
          </tr>
        </table>
      </td></tr>
    </table>

    <!-- IMPORTANT NOTICE -->
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef9c3;border:1px solid #fde047;border-radius:10px;margin-bottom:24px;">
      <tr><td style="padding:16px 20px;">
        <p style="margin:0;color:#92400e;font-size:13px;">
          ⚠️ <strong>Action Required:</strong> This request is waiting for your review. Please check the backing document before approving or rejecting. Make sure your digital signature is configured on your Profile page.
        </p>
      </td></tr>
    </table>

    <div style="text-align:center;margin-top:24px;">
      <a href="${dashboardUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:14px;font-weight:700;padding:14px 32px;border-radius:8px;text-decoration:none;letter-spacing:0.5px;">
        Open Approval Dashboard →
      </a>
    </div>
  `);

  await sendEmail({
    to: approverEmail,
    subject: `🔔 Action Required: New ${requestType} Request from ${studentName} — CampusEase`,
    html,
  });
};

// ──────────────────────────────────────────────────────────────────
// EMAIL 3: Step Approved - Notify Next Approver
// Sent to: The next approver in the workflow chain
// ──────────────────────────────────────────────────────────────────
const sendNextApproverNotification = async ({ approverEmail, approverName, approverRole, studentName, requestTitle, previousApproverRole, dashboardUrl }) => {
  const html = wrapEmail(`
    <h2 style="margin:0 0 8px;color:#1e293b;font-size:20px;">Request Passed to You for Review 🔄</h2>
    <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">
      Hi <strong>${approverName}</strong>, a permission request has been approved by <strong>${previousApproverRole}</strong> and is now assigned to you for the next approval step.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;margin-bottom:20px;">
      <tr><td style="padding:16px 20px;">
        <p style="margin:0;color:#166534;font-size:13px;font-weight:600;">✅ Previous Step: Approved by ${previousApproverRole}</p>
        <p style="margin:6px 0 0;color:#166534;font-size:13px;">Now awaiting your review as: <strong>${approverRole}</strong></p>
      </td></tr>
    </table>

    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:24px;">
      <tr><td style="padding:20px;">
        <table width="100%" cellpadding="4" cellspacing="0">
          <tr>
            <td style="color:#64748b;font-size:13px;width:40%;">Request:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${requestTitle}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">From Student:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${studentName}</td>
          </tr>
        </table>
      </td></tr>
    </table>

    <div style="text-align:center;margin-top:24px;">
      <a href="${dashboardUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:14px;font-weight:700;padding:14px 32px;border-radius:8px;text-decoration:none;">
        Review & Approve →
      </a>
    </div>
  `);

  await sendEmail({
    to: approverEmail,
    subject: `🔄 Action Required: ${requestTitle} — CampusEase`,
    html,
  });
};

// ──────────────────────────────────────────────────────────────────
// EMAIL 4: Final Approval — Student Notification
// Sent to: Student (when their request is fully approved)
// ──────────────────────────────────────────────────────────────────
const sendFinalApprovalToStudent = async ({ studentEmail, studentName, requestTitle, requestType, approvalId, verifyUrl }) => {
  const html = wrapEmail(`
    <h2 style="margin:0 0 8px;color:#059669;font-size:20px;">🎉 Request Fully Approved!</h2>
    <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">
      Congratulations <strong>${studentName}</strong>! Your permission request has been reviewed and approved by all authorities. Your official clearance certificate has been issued.
    </p>

    <!-- APPROVAL CERTIFICATE CARD -->
    <table width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#f0fdf4,#dcfce7);border:2px solid #86efac;border-radius:12px;margin-bottom:24px;">
      <tr><td style="padding:24px;text-align:center;">
        <p style="margin:0 0 4px;color:#166534;font-size:11px;text-transform:uppercase;letter-spacing:2px;font-weight:700;">Official Clearance Certificate</p>
        <h2 style="margin:8px 0;color:#166534;font-size:28px;font-weight:800;letter-spacing:-1px;">${approvalId}</h2>
        <p style="margin:0;color:#15803d;font-size:13px;">Certificate ID — Keep this for your records</p>
      </td></tr>
    </table>

    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:24px;">
      <tr><td style="padding:20px;">
        <table width="100%" cellpadding="4" cellspacing="0">
          <tr>
            <td style="color:#64748b;font-size:13px;width:40%;">Request Title:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${requestTitle}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">Request Type:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${requestType}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">Approval Date:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${new Date().toLocaleDateString("en-IN", { dateStyle: "full" })}</td>
          </tr>
        </table>
      </td></tr>
    </table>

    <p style="margin:0 0 20px;color:#64748b;font-size:13px;line-height:1.6;">
      You can view and download your official digital clearance certificate using the link below. The QR code on your dashboard can be scanned by any authority to verify authenticity.
    </p>

    <div style="text-align:center;">
      <a href="${verifyUrl}" style="display:inline-block;background:#059669;color:#ffffff;font-size:14px;font-weight:700;padding:14px 32px;border-radius:8px;text-decoration:none;">
        View Verification Certificate →
      </a>
    </div>
  `);

  await sendEmail({
    to: studentEmail,
    subject: `🎉 Approved! ${requestTitle} — Certificate ID: ${approvalId}`,
    html,
  });
};

// ──────────────────────────────────────────────────────────────────
// EMAIL 5: Rejection Notification to Student
// Sent to: Student (when their request is rejected at any stage)
// ──────────────────────────────────────────────────────────────────
const sendRejectionToStudent = async ({ studentEmail, studentName, requestTitle, rejectedBy, remarks }) => {
  const html = wrapEmail(`
    <h2 style="margin:0 0 8px;color:#dc2626;font-size:20px;">Request Decision: Not Approved</h2>
    <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">
      Hi <strong>${studentName}</strong>, we regret to inform you that your permission request has been reviewed and not approved at this time.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;margin-bottom:24px;">
      <tr><td style="padding:20px;">
        <h3 style="margin:0 0 12px;color:#dc2626;font-size:14px;font-weight:700;">📋 Decision Details</h3>
        <table width="100%" cellpadding="4" cellspacing="0">
          <tr>
            <td style="color:#64748b;font-size:13px;width:40%;">Request:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${requestTitle}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">Decision By:</td>
            <td style="color:#dc2626;font-size:13px;font-weight:700;">${rejectedBy}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;vertical-align:top;">Remarks:</td>
            <td style="color:#7f1d1d;font-size:13px;font-style:italic;">"${remarks || "No specific remarks provided."}"</td>
          </tr>
        </table>
      </td></tr>
    </table>

    <p style="margin:0 0 16px;color:#64748b;font-size:13px;line-height:1.6;">
      If you believe this decision was made in error, or if you need to resubmit with additional documentation, please contact the relevant authority directly or visit the CampusEase portal to raise a new request.
    </p>

    <div style="text-align:center;">
      <a href="${process.env.FRONTEND_URL}/student" style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:14px;font-weight:700;padding:14px 32px;border-radius:8px;text-decoration:none;">
        Go to Student Dashboard →
      </a>
    </div>
  `);

  await sendEmail({
    to: studentEmail,
    subject: `❌ Request Update: ${requestTitle} — CampusEase`,
    html,
  });
};

// ──────────────────────────────────────────────────────────────────
// EMAIL 6: Document Verified — Notify First Approver in Workflow
// Sent to: The first workflow approver after doc is verified
// ──────────────────────────────────────────────────────────────────
const sendVerificationCompleteToApprover = async ({ approverEmail, approverName, approverRole, studentName, requestTitle, dashboardUrl }) => {
  const html = wrapEmail(`
    <h2 style="margin:0 0 8px;color:#1e293b;font-size:20px;">Document Verified — Your Approval Needed 📄</h2>
    <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">
      Hi <strong>${approverName}</strong>, the backing document for a permission request has been verified. The request is now assigned to you for approval.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;margin-bottom:20px;">
      <tr><td style="padding:16px 20px;">
        <p style="margin:0;color:#166534;font-size:13px;">
          ✅ <strong>Document Status:</strong> Verified and cleared for approval workflow.
        </p>
      </td></tr>
    </table>

    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:24px;">
      <tr><td style="padding:20px;">
        <table width="100%" cellpadding="4" cellspacing="0">
          <tr>
            <td style="color:#64748b;font-size:13px;width:40%;">Request:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${requestTitle}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">From Student:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${studentName}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">Assigned To:</td>
            <td style="color:#4f46e5;font-size:13px;font-weight:700;">${approverRole}</td>
          </tr>
        </table>
      </td></tr>
    </table>

    <div style="text-align:center;">
      <a href="${dashboardUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:14px;font-weight:700;padding:14px 32px;border-radius:8px;text-decoration:none;">
        Approve or Reject →
      </a>
    </div>
  `);

  await sendEmail({
    to: approverEmail,
    subject: `📄 Doc Verified — Action Required: ${requestTitle}`,
    html,
  });
};

const sendDutyLeaveApprovedNotificationToFaculty = async ({
  advisorEmail,
  advisorName,
  studentName,
  requestTitle,
  dashboardUrl,
}) => {
  const html = wrapEmail(`
    <h2 style="margin:0 0 8px;color:#1e293b;font-size:20px;">Approved Duty Leave Awaiting Addition 📅</h2>
    <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">
      Hi <strong>${advisorName}</strong>, a duty leave request from <strong>${studentName}</strong> has been fully approved by the department and HOD. 
      It is now awaiting your action to verify and record the duty leave in the college attendance system.
    </p>

    <!-- REQUEST DETAILS CARD -->
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:24px;">
      <tr><td style="padding:20px;">
        <h3 style="margin:0 0 16px;color:#4f46e5;font-size:14px;text-transform:uppercase;letter-spacing:1px;font-weight:700;">📋 Request Details</h3>
        <table width="100%" cellpadding="4" cellspacing="0">
          <tr>
            <td style="color:#64748b;font-size:13px;width:40%;">Request:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${requestTitle}</td>
          </tr>
          <tr>
            <td style="color:#64748b;font-size:13px;">From Student:</td>
            <td style="color:#1e293b;font-size:13px;font-weight:600;">${studentName}</td>
          </tr>
        </table>
      </td></tr>
    </table>

    <p style="margin:0 0 20px;color:#64748b;font-size:13px;line-height:1.6;">
      Please log in to your dashboard, review the approved request, and update the attendance records.
    </p>

    <div style="text-align:center;">
      <a href="${dashboardUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;font-size:14px;font-weight:700;padding:14px 32px;border-radius:8px;text-decoration:none;">
        Open Verification Queue →
      </a>
    </div>
  `);

  await sendEmail({
    to: advisorEmail,
    subject: `📅 Duty Leave Verification: ${studentName} — CampusEase`,
    html,
  });
};

const sendDutyLeaveAddedNotificationToStudent = async ({
  studentEmail,
  studentName,
  requestTitle,
  advisorName,
}) => {
  const html = wrapEmail(`
    <h2 style="margin:0 0 8px;color:#059669;font-size:20px;">✅ Duty Leave Added to Attendance!</h2>
    <p style="margin:0 0 24px;color:#64748b;font-size:14px;line-height:1.6;">
      Hi <strong>${studentName}</strong>, your duty leave for <strong>"${requestTitle}"</strong> has been officially verified and added to the college attendance records by your Faculty Advisor (<strong>${advisorName}</strong>).
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;margin-bottom:20px;">
      <tr><td style="padding:16px 20px;">
        <p style="margin:0;color:#166534;font-size:13px;font-weight:600;">
          🎉 Attendance Updated Successfully
        </p>
        <p style="margin:4px 0 0;color:#166534;font-size:12px;">
          The duty leave hours have been registered in the system.
        </p>
      </td></tr>
    </table>

    <p style="margin:0;color:#64748b;font-size:13px;line-height:1.6;">
      You can track all updates and view the final status on your 
      <a href="${process.env.FRONTEND_URL || "http://localhost:5173"}/student" style="color:#4f46e5;font-weight:600;">Student Dashboard</a>.
    </p>
  `);

  await sendEmail({
    to: studentEmail,
    subject: `✅ Duty Leave Attendance Added — CampusEase`,
    html,
  });
};

module.exports = {
  sendStudentSubmissionConfirmation,
  sendApproverNotification,
  sendNextApproverNotification,
  sendFinalApprovalToStudent,
  sendRejectionToStudent,
  sendVerificationCompleteToApprover,
  sendDutyLeaveApprovedNotificationToFaculty,
  sendDutyLeaveAddedNotificationToStudent,
};
