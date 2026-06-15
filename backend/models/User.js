const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: [
        "Student",
        "Faculty",
        "HOD",
        "Principal",
        "NSSOfficer",
        "NCCOfficer",
        "Bursar",
        "Admin",
        "CSICoordinator",
        "IEEECoordinator",
        "SAECoordinator",
      ],
      default: "Student",
    },

    department: {
      type: String,
    },

    // Secure digital signature (Base64 signature canvas or textual digital seal)
    signature: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);