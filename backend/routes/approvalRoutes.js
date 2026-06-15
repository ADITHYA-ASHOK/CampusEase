const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getPendingRequests,
  approveRequest,
  rejectRequest,
} = require("../controllers/approvalController");

router.get("/pending", protect, getPendingRequests);
router.put("/approve/:id", protect, approveRequest);
router.put("/reject/:id", protect, rejectRequest);

module.exports = router;