// backend/controllers/approvalController.js
// =====================================================================
// EMAIL LOGIC:
// - When someone APPROVES and there's a NEXT step:
//   → Email the next approver role (e.g., HOD after Faculty, Principal after NSSOfficer)
// - When someone APPROVES the FINAL step:
//   → Email the student with their clearance certificate
// - When someone REJECTS:
//   → Email the student immediately with the rejection remarks
// =====================================================================

const PermissionRequest = require("../models/PermissionRequest");
const User = require("../models/User");
const QRCode = require("qrcode");
const {
  sendNextApproverNotification,
  sendFinalApprovalToStudent,
  sendRejectionToStudent,
  sendDutyLeaveApprovedNotificationToFaculty,
} = require("../utils/emailService");

// @desc    GET Pending Requests for Approver
// @route   GET /api/approval/pending
// @access  Private (Faculty, HOD, Principal, NSSOfficer, NCCOfficer, etc.)
const getPendingRequests = async (req, res) => {
  try {
    const role = req.user.role;

    // Construct search filter
    let filter = { currentApprover: role };

    // Department segregation: ONLY Faculty and HOD are restricted to their own dept.
    // Principal, NSSOfficer, NCCOfficer, CSI/IEEE/SAE Coordinators, Bursar, Admin
    // are institution-wide authorities and see ALL matching requests.
    const deptScopedRoles = ["Faculty", "HOD"];
    if (deptScopedRoles.includes(role) && req.user.department) {
      filter.department = req.user.department;
    }

    const requests = await PermissionRequest.find(filter)
      .populate("student", "name email department")
      .sort({ createdAt: -1 });

    res.status(200).json(requests);
  } catch (error) {
    res.status(500).json({
      message: "Server Error fetching pending approvals",
      error: error.message,
    });
  }
};

// @desc    APPROVE REQUEST & STAMP DIGITAL SIGNATURE
// @route   PUT /api/approval/approve/:id
// @access  Private (Faculty, HOD, Principal, NSSOfficer, NCCOfficer, etc.)
const approveRequest = async (req, res) => {
  try {
    const request = await PermissionRequest.findById(req.params.id).populate(
      "student",
      "name email department"
    );

    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    // Security Gate: Ensure document is verified before allowing approval action
    if (request.verificationStatus !== "Verified") {
      return res.status(400).json({
        message: "Forbidden: Backing document must be verified before approval.",
      });
    }

    // Fetch the approver profile to get their digital signature
    const approver = await User.findById(req.user.id);
    if (!approver) {
      return res.status(404).json({ message: "Approver profile not found" });
    }

    // Auto-generate digital seal if not configured
    const signatureToStamp = approver.signature || `TEXT_SEAL: Digitally Signed by ${approver.name}, ${approver.role}`;

    const step = request.currentStep;
    const workflow = request.workflow;
    const remarks = req.body?.remarks || "Approved";
    const currentApproverRole = req.user.role;

    // Add approval log with digital signature stamp snapshot
    request.approvalHistory.push({
      approvedBy: currentApproverRole,
      action: "Approved",
      remarks: remarks,
      signature: signatureToStamp,
      date: new Date(),
    });

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    let nextApproverRole = null;

    // Move to next step
    if (step < workflow.length - 1) {
      request.currentStep += 1;
      nextApproverRole = workflow[step + 1];
      request.currentApprover = nextApproverRole;
      request.status = `Pending ${nextApproverRole}`;
    } else {
      // ─────────────────────────────────────────────
      // FINAL APPROVAL: Generate clearance certificate
      // ─────────────────────────────────────────────
      request.status = "Approved";
      request.currentApprover = null;
      request.approvedAt = new Date();

      const uniqueSuffix = Math.floor(100000 + Math.random() * 900000);
      request.approvalId = `CE-${new Date().getFullYear()}-${uniqueSuffix}`;

      // Generate verification QR code pointing to the public verify page
      const verificationUrl = `${frontendUrl}/verify-request/${request._id}`;
      const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, {
        errorCorrectionLevel: "H",
        margin: 1,
        width: 250,
      });
      request.qrCode = qrCodeDataUrl;

      // Automatically transition Duty Leave to post-approval verification
      if (request.requestType.endsWith("Duty Leave")) {
        request.dutyLeaveStatus = "Awaiting Addition";
      }
    }

    await request.save();

    // ─────────────────────────────────────────────
    // SEND EMAIL NOTIFICATIONS (fire-and-forget)
    // ─────────────────────────────────────────────
    const sendEmailNotifications = async () => {
      try {
        if (nextApproverRole) {
          // ── Intermediate Step: notify next approver ──
          // For dept-scoped roles (Faculty, HOD), find by dept
          const deptScopedRoles = ["Faculty", "HOD"];
          const nextApproverQuery = deptScopedRoles.includes(nextApproverRole)
            ? { role: nextApproverRole, department: request.department }
            : { role: nextApproverRole };

          const nextApprovers = await User.find(nextApproverQuery).select("name email").limit(5);
          for (const na of nextApprovers) {
            await sendNextApproverNotification({
              approverEmail: na.email,
              approverName: na.name,
              approverRole: nextApproverRole,
              studentName: request.student?.name || "Student",
              requestTitle: request.title,
              previousApproverRole: currentApproverRole,
              dashboardUrl: `${frontendUrl}/approval`,
            });
          }
        } else {
          // ── Final Approval: notify student ──
          if (request.student?.email) {
            await sendFinalApprovalToStudent({
              studentEmail: request.student.email,
              studentName: request.student.name,
              requestTitle: request.title,
              requestType: request.requestType,
              approvalId: request.approvalId,
              verifyUrl: `${frontendUrl}/verify-request/${request._id}`,
            });
          }

          // If Duty Leave, also notify department Faculty Advisors to verify & add it
          if (request.requestType.endsWith("Duty Leave")) {
            const advisors = await User.find({
              role: "Faculty",
              department: request.department,
            }).select("name email").limit(5);

            for (const advisor of advisors) {
              await sendDutyLeaveApprovedNotificationToFaculty({
                advisorEmail: advisor.email,
                advisorName: advisor.name,
                studentName: request.student?.name || "Student",
                requestTitle: request.title,
                dashboardUrl: `${frontendUrl}/verification`,
              });
            }
          }
        }
      } catch (emailErr) {
        console.error("[ApproveRequest] Email notification error:", emailErr.message);
      }
    };

    sendEmailNotifications();

    res.status(200).json({
      message: "Request approved and signed successfully.",
      request,
    });
  } catch (error) {
    console.error("Approve Request Error:", error);
    res.status(500).json({
      message: "Server Error during approval action",
      error: error.message,
    });
  }
};

// @desc    REJECT REQUEST
// @route   PUT /api/approval/reject/:id
// @access  Private (Faculty, HOD, Principal, NSSOfficer, NCCOfficer, etc.)
const rejectRequest = async (req, res) => {
  try {
    const request = await PermissionRequest.findById(req.params.id).populate(
      "student",
      "name email department"
    );

    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    // Fetch the approver profile to get their digital signature
    const approver = await User.findById(req.user.id);
    if (!approver) {
      return res.status(404).json({ message: "Approver profile not found" });
    }

    // Auto-generate digital seal if not configured
    const signatureToStamp = approver.signature || `TEXT_SEAL: Digitally Signed by ${approver.name}, ${approver.role}`;

    const remarks = req.body?.remarks || "Rejected";
    const currentApproverRole = req.user.role;

    request.status = "Rejected";
    request.currentApprover = null;

    // Log rejection with signature stamp snapshot
    request.approvalHistory.push({
      approvedBy: currentApproverRole,
      action: "Rejected",
      remarks: remarks,
      signature: signatureToStamp,
      date: new Date(),
    });

    await request.save();

    // ─────────────────────────────────────────────
    // SEND REJECTION EMAIL to student (fire-and-forget)
    // ─────────────────────────────────────────────
    const sendEmailNotifications = async () => {
      try {
        if (request.student?.email) {
          await sendRejectionToStudent({
            studentEmail: request.student.email,
            studentName: request.student.name,
            requestTitle: request.title,
            rejectedBy: currentApproverRole,
            remarks: remarks,
          });
        }
      } catch (emailErr) {
        console.error("[RejectRequest] Email notification error:", emailErr.message);
      }
    };

    sendEmailNotifications();

    res.status(200).json({
      message: "Request rejected and logged successfully.",
      request,
    });
  } catch (error) {
    console.error("Reject Request Error:", error);
    res.status(500).json({
      message: "Server Error during rejection action",
      error: error.message,
    });
  }
};

module.exports = {
  getPendingRequests,
  approveRequest,
  rejectRequest,
};