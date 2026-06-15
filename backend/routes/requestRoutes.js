const express = require("express");

const router = express.Router();

const {
  protect,
} = require("../middleware/authMiddleware");

const upload = require(
  "../middleware/uploadMiddleware"
);

const {
  createRequest,
  getMyRequests,
  getRequestForVerification,
} = require(
  "../controllers/requestController"
);

// Create Request with PDF Upload
router.post(
  "/create",
  protect,
  upload.single("letterFile"),
  createRequest
);

// Get My Requests
router.get(
  "/myrequests",
  protect,
  getMyRequests
);

// Public verification lookup by request ID (QR scans)
router.get(
  "/verify/:id",
  getRequestForVerification
);

module.exports = router;