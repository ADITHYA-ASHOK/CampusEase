const express = require("express");
const router = express.Router();

const {
  protect,
} = require("../middleware/authMiddleware");

const User = require("../models/User");

// Get logged-in user profile
router.get(
  "/profile",
  protect,
  (req, res) => {
    res.json(req.user);
  }
);

// Update user profile (including digital signature)
router.put(
  "/profile",
  protect,
  async (req, res) => {
    try {
      const user = await User.findById(req.user._id);

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      // Update allowed fields
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email;
      
      // Principal/Admin do not require department
      if (req.body.department !== undefined) {
        user.department = req.body.department;
      }
      
      if (req.body.signature !== undefined) {
        user.signature = req.body.signature;
      }

      await user.save();

      // Return user without password
      const updatedUser = {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        signature: user.signature,
      };

      res.json({
        message: "Profile updated successfully.",
        user: updatedUser,
      });
    } catch (error) {
      console.error("Profile Update Error:", error);
      res.status(500).json({
        message: "Server Error updating profile",
        error: error.message,
      });
    }
  }
);

module.exports = router;