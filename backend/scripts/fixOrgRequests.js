// backend/scripts/fixOrgRequests.js
// =====================================================================
// ONE-TIME MIGRATION SCRIPT
// Run this to fix existing NSS/NCC/Org requests that are stuck at
// "Pending Verification" status because the old code incorrectly
// required Faculty verification for org-type requests.
//
// Run with: node scripts/fixOrgRequests.js
// =====================================================================

require("dotenv").config();
const mongoose = require("mongoose");
const PermissionRequest = require("../models/PermissionRequest");

const ORG_TYPE_WORKFLOWS = {
  "NSS Event": ["NSSOfficer", "Principal"],
  "NCC Event": ["NCCOfficer", "Principal"],
  "CSI Event": ["CSICoordinator", "Principal"],
  "IEEE Event": ["IEEECoordinator", "Principal"],
  "SAE Event": ["SAECoordinator", "Principal"],
};

const fixOrgRequests = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    // Find all org-type requests that are wrongly stuck at "Pending Verification"
    const stuckRequests = await PermissionRequest.find({
      requestType: { $in: Object.keys(ORG_TYPE_WORKFLOWS) },
      status: "Pending Verification",
      verificationStatus: "Pending",
    });

    console.log(`\n📋 Found ${stuckRequests.length} stuck org request(s) to fix:\n`);

    for (const req of stuckRequests) {
      const correctWorkflow = ORG_TYPE_WORKFLOWS[req.requestType];
      const firstApprover = correctWorkflow[0];

      console.log(`  🔧 Fixing: "${req.title}" (${req.requestType})`);
      console.log(`     Old status: ${req.status} | currentApprover: ${req.currentApprover}`);

      req.status = `Pending ${firstApprover}`;
      req.currentApprover = firstApprover;
      req.verificationStatus = "Verified"; // Auto-verified (no doc check needed for org events)
      req.currentStep = 0;
      req.workflow = correctWorkflow; // Ensure workflow is correct
      req.verificationRemarks = "Auto-verified: Org event requests do not require Faculty document verification.";

      await req.save();

      console.log(`     ✅ Fixed  → status: ${req.status} | currentApprover: ${req.currentApprover}`);
    }

    if (stuckRequests.length === 0) {
      console.log("  ℹ️  No stuck org requests found. Everything looks good!");
    } else {
      console.log(`\n✅ Successfully fixed ${stuckRequests.length} request(s).`);
      console.log("   NSSOfficer/NCCOfficer etc. can now see these in their approval dashboard.");
    }

    await mongoose.disconnect();
    console.log("\n🔌 Disconnected from MongoDB. Done!");
  } catch (error) {
    console.error("❌ Migration Error:", error.message);
    process.exit(1);
  }
};

fixOrgRequests();
