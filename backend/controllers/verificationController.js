// backend/controllers/verificationController.js
// =====================================================================
// When Faculty VERIFIES a document, the workflow starts.
// We need to notify:
//  - The FIRST approver in the workflow (e.g., Faculty for Internship,
//    NSSOfficer for NSS events) — they need to approve next.
//  - The student can also optionally be notified that verification passed.
// =====================================================================

const PermissionRequest = require("../models/PermissionRequest");
const User = require("../models/User");
const {
  sendVerificationCompleteToApprover,
} = require("../utils/emailService");

// ─────────────────────────────────────────────
// Map: workflow role → which collection of
// users to notify (identified by their role)
// ─────────────────────────────────────────────

// @desc    Get all requests pending verification
// @route   GET /api/verification/pending
// @access  Private (Faculty, Admin)
const getPendingVerifications = async (req, res) => {
  try {
    const role = req.user.role;

    // Construct search filter
    let filter = { verificationStatus: "Pending" };

    // If Faculty, restrict to requests from their department
    if (role === "Faculty") {
      filter.department = req.user.department;
    }

    const requests = await PermissionRequest.find(filter)
      .populate("student", "name email department")
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    res.status(500).json({
      message: "Server Error fetching pending verifications",
      error: error.message,
    });
  }
};

// @desc    Verify student document & initiate approval workflow
// @route   PUT /api/verification/verify/:id
// @access  Private (Faculty, Admin)
const verifyRequest = async (req, res) => {
  try {
    const { remarks } = req.body;
    const request = await PermissionRequest.findById(req.params.id).populate(
      "student",
      "name email department"
    );

    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (request.verificationStatus !== "Pending") {
      return res.status(400).json({
        message: `Request is already verified or rejected (Current status: ${request.verificationStatus})`,
      });
    }

    // Update verification details
    request.verificationStatus = "Verified";
    request.verificationRemarks = remarks || "Document verified successfully.";

    // Log in verification history
    request.verificationHistory.push({
      verifiedBy: req.user._id,
      status: "Verified",
      remarks: remarks || "Document verified successfully.",
      date: new Date(),
    });

    // ─────────────────────────────────────────────
    // START WORKFLOW ENGINE
    // Set currentApprover to workflow[0] so the
    // right person sees it in their dashboard.
    // ─────────────────────────────────────────────
    let firstApproverRole = null;
    if (request.workflow && request.workflow.length > 0) {
      request.currentStep = 0;
      request.currentApprover = request.workflow[0];
      request.status = `Pending ${request.workflow[0]}`;
      firstApproverRole = request.workflow[0];
    } else {
      // Fallback: If no workflow was assigned, auto-approve upon successful verification
      request.status = "Approved";
      request.currentApprover = null;
    }

    await request.save();

    // ─────────────────────────────────────────────
    // SEND EMAIL: Notify first workflow approver
    // This is CRITICAL — the NSSOfficer, Faculty,
    // HOD, etc. now need to know to take action.
    // ─────────────────────────────────────────────
    if (firstApproverRole) {
      const sendEmailNotifications = async () => {
        try {
          const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

          // Find the relevant approver users by role
          // For dept-specific roles (Faculty, HOD): filter by same department
          // For institution-wide roles (NSSOfficer, Principal etc.): no dept filter
          const deptScopedRoles = ["Faculty", "HOD"];
          const approverQuery = deptScopedRoles.includes(firstApproverRole)
            ? { role: firstApproverRole, department: request.department }
            : { role: firstApproverRole };

          const approvers = await User.find(approverQuery).select("name email").limit(5);

          for (const approver of approvers) {
            await sendVerificationCompleteToApprover({
              approverEmail: approver.email,
              approverName: approver.name,
              approverRole: firstApproverRole,
              studentName: request.student?.name || "Student",
              requestTitle: request.title,
              dashboardUrl: `${frontendUrl}/approval`,
            });
          }
        } catch (emailErr) {
          console.error("[VerifyRequest] Email notification error:", emailErr.message);
        }
      };

      sendEmailNotifications();
    }

    res.json({
      message: "Request verified successfully and workflow initiated.",
      request,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server Error during verification",
      error: error.message,
    });
  }
};

// @desc    Reject student document, halting workflow
// @route   PUT /api/verification/reject/:id
// @access  Private (Faculty, Admin)
const rejectVerification = async (req, res) => {
  try {
    const { remarks } = req.body;
    const request = await PermissionRequest.findById(req.params.id).populate(
      "student",
      "name email department"
    );

    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (request.verificationStatus !== "Pending") {
      return res.status(400).json({
        message: `Request is already processed (Current status: ${request.verificationStatus})`,
      });
    }

    // Update verification details
    request.verificationStatus = "Rejected";
    request.verificationRemarks = remarks || "Document rejected by verifier.";

    // Log in verification history
    request.verificationHistory.push({
      verifiedBy: req.user._id,
      status: "Rejected",
      remarks: remarks || "Document verification rejected.",
      date: new Date(),
    });

    // Halting workflow
    request.status = "Rejected";
    request.currentApprover = null;

    await request.save();

    // Notify student their doc was rejected
    const { sendRejectionToStudent } = require("../utils/emailService");
    const sendEmailNotifications = async () => {
      try {
        if (request.student?.email) {
          await sendRejectionToStudent({
            studentEmail: request.student.email,
            studentName: request.student.name,
            requestTitle: request.title,
            rejectedBy: "Document Verifier (Faculty)",
            remarks: remarks || "Document did not meet verification standards.",
          });
        }
      } catch (emailErr) {
        console.error("[RejectVerification] Email error:", emailErr.message);
      }
    };
    sendEmailNotifications();

    res.json({
      message: "Request verification rejected, workflow halted.",
      request,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server Error during verification rejection",
      error: error.message,
    });
  }
};

// @desc    Get all approved duty leaves awaiting addition
// @route   GET /api/verification/duty-leave/pending
// @access  Private (Faculty, Admin)
const getPendingDutyLeaves = async (req, res) => {
  try {
    const role = req.user.role;

    // Filter for approved Duty Leave requests awaiting addition
    let filter = {
      requestType: { $regex: /Duty Leave$/ },
      status: "Approved",
      dutyLeaveStatus: "Awaiting Addition"
    };

    // Restrict Faculty to their department
    if (role === "Faculty") {
      filter.department = req.user.department;
    }

    const requests = await PermissionRequest.find(filter)
      .populate("student", "name email department")
      .sort({ updatedAt: -1 });

    res.json(requests);
  } catch (error) {
    res.status(500).json({
      message: "Server Error fetching pending duty leave addition",
      error: error.message,
    });
  }
};

// @desc    Mark duty leave as added to attendance
// @route   PUT /api/verification/duty-leave/add/:id
// @access  Private (Faculty, Admin)
const addDutyLeave = async (req, res) => {
  try {
    const request = await PermissionRequest.findById(req.params.id).populate(
      "student",
      "name email department"
    );

    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (request.dutyLeaveStatus !== "Awaiting Addition") {
      return res.status(400).json({
        message: `Duty leave is not awaiting addition (Current status: ${request.dutyLeaveStatus})`,
      });
    }

    // Update duty leave status
    request.dutyLeaveStatus = "Added";
    request.dutyLeaveAddedBy = req.user._id;
    request.dutyLeaveAddedAt = new Date();

    // Log in verification history
    request.verificationHistory.push({
      verifiedBy: req.user._id,
      status: "Verified",
      remarks: req.body.remarks || "Duty leave successfully added to college attendance records.",
      date: new Date(),
    });

    await request.save();

    // Send email notification to student (non-blocking)
    const { sendDutyLeaveAddedNotificationToStudent } = require("../utils/emailService");
    const sendEmailNotifications = async () => {
      try {
        if (request.student?.email) {
          await sendDutyLeaveAddedNotificationToStudent({
            studentEmail: request.student.email,
            studentName: request.student.name,
            requestTitle: request.title,
            advisorName: req.user.name,
          });
        }
      } catch (emailErr) {
        console.error("[AddDutyLeave] Email error:", emailErr.message);
      }
    };
    sendEmailNotifications();

    res.json({
      message: "Duty leave marked as added and attendance updated successfully.",
      request,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server Error during duty leave addition",
      error: error.message,
    });
  }
};

module.exports = {
  getPendingVerifications,
  verifyRequest,
  rejectVerification,
  getPendingDutyLeaves,
  addDutyLeave,
};