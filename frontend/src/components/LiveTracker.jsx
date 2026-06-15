// frontend/src/components/LiveTracker.jsx
// ======================================================
// PURPOSE: Shows the student WHERE their request is
// in the approval pipeline RIGHT NOW — always visible,
// no clicking needed. It renders a horizontal progress
// stepper with color-coded nodes for each step.
//
// States per node:
//  ✅ completed  = green check      (step already approved)
//  ⏳ active     = blue pulsing     (current pending step)
//  ❌ rejected   = red X            (step was rejected)
//  ○  upcoming   = gray ring        (not reached yet)
// ======================================================

export default function LiveTracker({ request }) {
  if (!request) return null;

  const { workflow = [], currentStep, currentApprover, status, verificationStatus, approvalHistory = [] } = request;

  // Build the full pipeline including the verification node (Step 0)
  // then all workflow approval steps
  const pipeline = [
    { key: "verify", label: "Doc Verify", sublabel: "Faculty" },
    ...workflow.map((role, idx) => ({
      key: `step-${idx}`,
      label: role,
      sublabel: role,
      stepIndex: idx,
    })),
  ];

  // ──────────────────────────────────────────
  // Determine the status of each pipeline node
  // ──────────────────────────────────────────
  const getNodeState = (node) => {
    if (node.key === "verify") {
      if (verificationStatus === "Rejected") return "rejected";
      if (verificationStatus === "Verified") return "completed";
      return "active"; // Still pending verification
    }

    // It's an approval step
    const idx = node.stepIndex;

    // Check if this step has a history entry (was acted upon)
    const historyEntry = approvalHistory.find(
      (h) => h.approvedBy?.toLowerCase() === node.sublabel?.toLowerCase()
    );

    if (historyEntry) {
      return historyEntry.action === "Rejected" ? "rejected" : "completed";
    }

    // No history yet — check if it's the current step
    if (verificationStatus !== "Verified") return "upcoming"; // Blocked
    if (status === "Approved") return "completed"; // All done
    if (status === "Rejected") return "upcoming";  // Blocked by earlier rejection

    if (currentApprover === node.sublabel) return "active";
    if (idx < currentStep) return "completed";

    return "upcoming";
  };

  // ──────────────────────────────────────────
  // Visual config per state
  // ──────────────────────────────────────────
  const NODE_CONFIG = {
    completed: {
      circle: "bg-emerald-500 border-emerald-500 text-white",
      icon: "✓",
      label: "text-emerald-700 font-bold",
      connector: "bg-emerald-400",
    },
    active: {
      circle: "bg-indigo-600 border-indigo-600 text-white ring-4 ring-indigo-100 animate-pulse",
      icon: "●",
      label: "text-indigo-700 font-bold",
      connector: "bg-slate-200",
    },
    rejected: {
      circle: "bg-rose-500 border-rose-500 text-white",
      icon: "✕",
      label: "text-rose-600 font-bold",
      connector: "bg-rose-200",
    },
    upcoming: {
      circle: "bg-white border-2 border-slate-300 text-slate-400",
      icon: "○",
      label: "text-slate-400",
      connector: "bg-slate-200",
    },
  };

  // Find who approved a step + when
  const getStepMeta = (node) => {
    if (node.key === "verify") {
      if (verificationStatus === "Verified") {
        return { note: "Verified ✓" };
      }
      return null;
    }
    const entry = approvalHistory.find(
      (h) => h.approvedBy?.toLowerCase() === node.sublabel?.toLowerCase()
    );
    if (!entry) return null;
    return {
      note: `${entry.action} on ${new Date(entry.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`,
    };
  };

  return (
    <div className="mt-4 pt-4 border-t border-slate-100">
      {/* Header row */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          📍 Live Approval Status
        </span>
        {status === "Approved" && (
          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
            🎉 Fully Approved
          </span>
        )}
        {status === "Rejected" && (
          <span className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-full">
            ❌ Rejected
          </span>
        )}
        {status !== "Approved" && status !== "Rejected" && currentApprover && (
          <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full animate-pulse">
            ⏳ With {currentApprover}
          </span>
        )}
        {status === "Pending Verification" && (
          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-full">
            🔍 Awaiting Document Verification
          </span>
        )}
      </div>

      {/* Horizontal Stepper */}
      <div className="flex items-start w-full overflow-x-auto pb-1">
        {pipeline.map((node, idx) => {
          const state = getNodeState(node);
          const config = NODE_CONFIG[state];
          const meta = getStepMeta(node);
          const isLast = idx === pipeline.length - 1;

          return (
            <div key={node.key} className="flex items-start flex-1 min-w-0">
              {/* Node + Label column */}
              <div className="flex flex-col items-center flex-shrink-0" style={{ minWidth: "56px" }}>
                {/* Circle node */}
                <div
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-black transition-all ${config.circle}`}
                >
                  {config.icon}
                </div>
                {/* Step label */}
                <span className={`mt-1 text-[9px] text-center leading-tight max-w-[56px] ${config.label}`}>
                  {node.label}
                </span>
                {/* Meta (date / action) */}
                {meta && (
                  <span className="mt-0.5 text-[8px] text-slate-400 text-center leading-tight max-w-[56px]">
                    {meta.note}
                  </span>
                )}
              </div>

              {/* Connector line (not after last) */}
              {!isLast && (
                <div className="flex-1 h-0.5 mt-4 mx-1" style={{ minWidth: "12px" }}>
                  <div
                    className={`h-full rounded transition-all ${
                      getNodeState(pipeline[idx + 1]) === "upcoming" &&
                      getNodeState(node) !== "completed"
                        ? "bg-slate-200"
                        : state === "completed" || state === "rejected"
                        ? config.connector
                        : "bg-slate-200"
                    }`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
