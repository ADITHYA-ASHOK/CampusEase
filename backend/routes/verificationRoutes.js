const express = require("express");

const router = express.Router();

const {
  verifyRequest,
  rejectVerification,
  getPendingVerifications,
  getPendingDutyLeaves,
  addDutyLeave,
} = require("../controllers/verificationController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

// Get all requests pending verification (Faculty and Admin only)
router.get(
  "/pending",
  protect,
  authorizeRoles("Faculty", "Admin"),
  getPendingVerifications
);

// Verify request (Faculty and Admin only)
router.put(
  "/verify/:id",
  protect,
  authorizeRoles("Faculty", "Admin"),
  verifyRequest
);

// Reject verification (Faculty and Admin only)
router.put(
  "/reject/:id",
  protect,
  authorizeRoles("Faculty", "Admin"),
  rejectVerification
);

// Get approved Duty Leave requests awaiting addition
router.get(
  "/duty-leave/pending",
  protect,
  authorizeRoles("Faculty", "Admin"),
  getPendingDutyLeaves
);

// Mark Duty Leave as added to attendance
router.put(
  "/duty-leave/add/:id",
  protect,
  authorizeRoles("Faculty", "Admin"),
  addDutyLeave
);

module.exports = router;