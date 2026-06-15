// Run: node scripts/checkApprovalHistory.js
require("dotenv").config();
const mongoose = require("mongoose");
const PermissionRequest = require("../models/PermissionRequest");

const check = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("✅ Connected\n");

  // Find approved requests and dump their approvalHistory
  const requests = await PermissionRequest.find({ status: "Approved" }).populate("student", "name email");

  if (!requests.length) {
    console.log("No approved requests found.");
  }

  for (const req of requests) {
    console.log(`\n📄 Request: "${req.title}" (${req.requestType})`);
    console.log(`   Student: ${req.student?.name}`);
    console.log(`   Approval ID: ${req.approvalId || "NONE"}`);
    console.log(`   Approval History (${req.approvalHistory?.length || 0} entries):`);

    for (const h of (req.approvalHistory || [])) {
      const sigType = !h.signature
        ? "❌ NO SIGNATURE"
        : h.signature.startsWith("TEXT_SEAL:")
        ? "📝 TEXT_SEAL"
        : h.signature.startsWith("data:image")
        ? "🖊️  CANVAS PNG"
        : "❓ UNKNOWN FORMAT";

      console.log(`     → approvedBy: "${h.approvedBy}" | action: ${h.action} | sig: ${sigType}`);
    }
  }

  // Also check pending requests
  const pending = await PermissionRequest.find({ currentApprover: { $ne: null } }).populate("student", "name");
  console.log(`\n\n📋 Pending Requests (${pending.length}):`);
  for (const req of pending) {
    console.log(`   "${req.title}" → currentApprover: ${req.currentApprover} | status: ${req.status}`);
  }

  await mongoose.disconnect();
  console.log("\n🔌 Done.");
};

check().catch(console.error);
