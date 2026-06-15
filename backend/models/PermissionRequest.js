const mongoose = require("mongoose");

const permissionRequestSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      required: true,
    },

    requestType: {
      type: String,
      enum: [
        "Internship",
        "Duty Leave",
        "NSS Duty Leave",
        "NCC Duty Leave",
        "CSI Duty Leave",
        "IEEE Duty Leave",
        "SAE Duty Leave",
        "NSS Event",
        "NCC Event",
        "IEEE Event",
        "CSI Event",
        "SAE Event",
        "Hall Booking",
        "Meeting Request",
      ],
      required: true,
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    department: {
      type: String,
      required: true,
    },

    // Request Status
    status: {
      type: String,
      enum: [
        "Pending Verification",
        "Pending Faculty",
        "Pending NSSOfficer",
        "Pending NCCOfficer",
        "Pending CSICoordinator",
        "Pending IEEECoordinator",
        "Pending SAECoordinator",
        "Pending HOD",
        "Pending Principal",
        "Pending Bursar",
        "Approved",
        "Rejected",
      ],
      default: "Pending Verification",
    },

    // Workflow
    workflow: {
      type: [String],
      default: [],
    },

    currentStep: {
      type: Number,
      default: 0,
    },

    currentApprover: {
      type: String,
      default: "Faculty",
    },

    // NEW FEATURES

    // Uploaded Letter PDF
    letterFile: {
      type: String,
      default: null,
    },

    // Verification Before Approval
    verificationStatus: {
      type: String,
      enum: [
        "Pending",
        "Verified",
        "Rejected",
      ],
      default: "Pending",
    },

    // Priority Queue
    priority: {
      type: String,
      enum: [
        "Low",
        "Normal",
        "High",
        "Urgent",
      ],
      default: "Normal",
    },

    // Meeting / Slot Booking
    preferredDate: {
      type: Date,
    },

    timeSlot: {
      type: String,
    },

    // Final Authorization
    approvalId: {
      type: String,
      unique: true,
      sparse: true,
    },

    approvedAt: {
      type: Date,
    },

    // Approval History
    approvalHistory: [
      {
        approvedBy: String,

        action: String,

        remarks: String,

        signature: String, // Digitally stamped signature copy at the moment of approval

        date: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // QR Authenticity verification (holds base64 compiled QR code)
    qrCode: {
      type: String,
      default: null,
    },

    // Verification details
    verificationRemarks: {
      type: String,
      default: "",
    },

    verificationHistory: [
      {
        verifiedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        status: {
          type: String,
          enum: ["Verified", "Rejected"],
        },
        remarks: String,
        date: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    admissionNumber: {
      type: String,
      default: "",
    },

    // Auto-generated letter template variables
    letterTemplateData: {
      subject: String,
      body: String,
      recipient: String,
      dateOfEvent: Date,
    },

    // Post-approval duty leave verification & addition
    dutyLeaveStatus: {
      type: String,
      enum: ["N/A", "Awaiting Addition", "Added"],
      default: "N/A",
    },
    dutyLeaveAddedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    dutyLeaveAddedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance optimization
permissionRequestSchema.index({ currentApprover: 1, status: 1 });
permissionRequestSchema.index({ verificationStatus: 1 });
permissionRequestSchema.index({ student: 1 });


module.exports = mongoose.model(
  "PermissionRequest",
  permissionRequestSchema
);