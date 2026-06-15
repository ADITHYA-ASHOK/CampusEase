// backend/controllers/requestController.js
// =====================================================================
// WORKFLOW ROUTING LOGIC:
//
// TWO types of requests exist:
//
// 1. DEPT-TYPE (Internship, Duty Leave, Hall Booking, Meeting Request):
//    → Require FACULTY VERIFICATION first (Faculty checks the physical
//      document/offer letter is genuine), THEN the approval chain starts.
//    → Status starts as "Pending Verification", currentApprover = null
//
// 2. ORG-TYPE (NSS, NCC, CSI, IEEE, SAE Events):
//    → The Organization Officer (NSSOfficer, NCCOfficer etc.) ALREADY
//      KNOWS about their own events. No Faculty doc verification needed.
//    → Status IMMEDIATELY becomes "Pending NSSOfficer" etc.
//    → currentApprover is set RIGHT AWAY to the first workflow step.
//
// This is the key architectural decision that makes the NSS PO see
// the request instantly without waiting for Faculty to act first.
// =====================================================================

const PermissionRequest = require("../models/PermissionRequest");
const User = require("../models/User");
const {
  sendStudentSubmissionConfirmation,
  sendApproverNotification,
} = require("../utils/emailService");

// ─────────────────────────────────────────────
// Request types that DO NOT need Faculty
// document verification first.
// ─────────────────────────────────────────────
const ORG_TYPE_REQUESTS = [
  "NSS Event",
  "NCC Event",
  "CSI Event",
  "IEEE Event",
  "SAE Event",
  "NSS Duty Leave",
  "NCC Duty Leave",
  "CSI Duty Leave",
  "IEEE Duty Leave",
  "SAE Duty Leave",
];

// Create Request
const createRequest = async (req, res) => {
  try {
    console.log("BODY:", req.body);
    console.log("FILE:", req.file);

    const {
      title,
      description,
      requestType,
      department,
      priority,
      admissionNumber,
      preferredDate,
      timeSlot,
      templateSubject,
      templateBody,
      templateRecipient,
      templateDateOfEvent,
    } = req.body;

    const letterFile = req.file ? req.file.filename : null;

    if (!letterFile) {
      return res.status(400).json({
        message: "Backing document (PDF) is required to submit a permission request.",
      });
    }

    // ─────────────────────────────────────────────
    // WORKFLOW ENGINE: Assign approval chain
    // based on the type of request.
    // ─────────────────────────────────────────────
    let workflow = [];

    switch (requestType) {
      case "Internship":
      case "Duty Leave":
        workflow = ["Faculty", "HOD", "Principal"];
        break;
      case "NSS Event":
      case "NSS Duty Leave":
        workflow = ["NSSOfficer", "Principal"];
        break;
      case "NCC Event":
      case "NCC Duty Leave":
        workflow = ["NCCOfficer", "Principal"];
        break;
      case "CSI Event":
      case "CSI Duty Leave":
        workflow = ["CSICoordinator", "Principal"];
        break;
      case "IEEE Event":
      case "IEEE Duty Leave":
        workflow = ["IEEECoordinator", "Principal"];
        break;
      case "SAE Event":
      case "SAE Duty Leave":
        workflow = ["SAECoordinator", "Principal"];
        break;
      case "Hall Booking":
        workflow = ["HOD"];
        break;
      case "Meeting Request":
        workflow = ["Faculty"];
        break;
      default:
        workflow = ["Faculty"];
    }

    // ─────────────────────────────────────────────
    // DECIDE: Does this request need Faculty
    // verification, or does it go directly to
    // the org officer?
    // ─────────────────────────────────────────────
    const isOrgType = ORG_TYPE_REQUESTS.includes(requestType);

    // For org-type: skip verification, go direct to first approver
    let initialStatus, initialCurrentApprover, initialVerificationStatus, initialCurrentStep;

    if (isOrgType) {
      // ORG REQUESTS: Bypass verification → assign directly to first approver
      initialStatus = `Pending ${workflow[0]}`;
      initialCurrentApprover = workflow[0];
      initialVerificationStatus = "Verified"; // Mark as auto-verified (no doc check needed)
      initialCurrentStep = 0;
    } else {
      // DEPT REQUESTS: Must go through Faculty verification first
      initialStatus = "Pending Verification";
      initialCurrentApprover = null;
      initialVerificationStatus = "Pending";
      initialCurrentStep = 0;
    }

    // Capture template variables if generated from client template builder
    const letterTemplateData = templateSubject
      ? {
          subject: templateSubject,
          body: templateBody,
          recipient: templateRecipient,
          dateOfEvent: templateDateOfEvent ? new Date(templateDateOfEvent) : null,
        }
      : undefined;

    const request = await PermissionRequest.create({
      title,
      description,
      requestType,
      department,
      admissionNumber,
      student: req.user._id,
      workflow,
      status: initialStatus,
      currentStep: initialCurrentStep,
      currentApprover: initialCurrentApprover,
      priority: priority || "Normal",
      preferredDate: preferredDate ? new Date(preferredDate) : undefined,
      timeSlot,
      letterFile,
      letterTemplateData,
      verificationStatus: initialVerificationStatus,
    });

    // ─────────────────────────────────────────────
    // SEND EMAILS (non-blocking, fire-and-forget)
    // ─────────────────────────────────────────────
    const student = req.user;
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

    const sendNotifications = async () => {
      try {
        // 1. Confirmation email to student
        await sendStudentSubmissionConfirmation({
          studentEmail: student.email,
          studentName: student.name,
          requestTitle: title,
          requestType,
          department,
          workflow,
        });

        if (isOrgType) {
          // 2a. ORG TYPE: Notify the first org officer directly
          //     NSSOfficer, NCCOfficer, etc. — institution-wide, no dept filter
          const firstApproverRole = workflow[0];
          const orgOfficers = await User.find({ role: firstApproverRole })
            .select("name email")
            .limit(5);

          for (const officer of orgOfficers) {
            await sendApproverNotification({
              approverEmail: officer.email,
              approverName: officer.name,
              approverRole: firstApproverRole,
              studentName: student.name,
              requestTitle: title,
              requestType,
              department,
              dashboardUrl: `${frontendUrl}/approval`,
            });
          }
        } else {
          // 2b. DEPT TYPE: Notify Faculty in the same dept to verify document
          const faculties = await User.find({
            role: "Faculty",
            department: department,
          })
            .select("name email")
            .limit(5);

          for (const faculty of faculties) {
            await sendApproverNotification({
              approverEmail: faculty.email,
              approverName: faculty.name,
              approverRole: "Faculty (Document Verifier)",
              studentName: student.name,
              requestTitle: title,
              requestType,
              department,
              dashboardUrl: `${frontendUrl}/verification`,
            });
          }
        }
      } catch (emailErr) {
        console.error("[RequestCreate] Email notification error:", emailErr.message);
      }
    };

    // Fire and forget — never block the API response
    sendNotifications();

    const responseMessage = isOrgType
      ? `Request submitted successfully. Awaiting ${workflow[0]} approval.`
      : "Request submitted successfully. Pending document verification by Faculty.";

    res.status(201).json({
      message: responseMessage,
      request,
    });
  } catch (error) {
    console.error("Create Request Error:", error);
    res.status(500).json({
      message: "Server Error creating request",
      error: error.message,
    });
  }
};

// Get My Requests
const getMyRequests = async (req, res) => {
  try {
    const requests = await PermissionRequest.find({
      student: req.user._id,
    })
      .populate("student", "name email department")
      .sort({ createdAt: -1 });

    res.status(200).json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Public Lookup for QR Authenticity Scans
const getRequestForVerification = async (req, res) => {
  try {
    const request = await PermissionRequest.findById(req.params.id).populate(
      "student",
      "name email department"
    );

    if (!request) {
      return res.status(404).json({
        message: "Authenticity check failed. Clearance certificate not found.",
      });
    }

    res.status(200).json(request);
  } catch (error) {
    console.error("QR Code Verification Lookup Error:", error);
    res.status(500).json({
      message: "Server Error during certificate lookup",
      error: error.message,
    });
  }
};

module.exports = {
  createRequest,
  getMyRequests,
  getRequestForVerification,
};