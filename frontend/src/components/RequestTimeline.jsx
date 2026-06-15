import { FaCheckCircle, FaExclamationCircle, FaHourglassHalf, FaInfoCircle, FaRegCircle } from "react-icons/fa";

export default function RequestTimeline({ request }) {
  if (!request) return null;

  const workflowSteps = request.workflow || [];
  const currentStep = request.currentStep;
  const isRejected = request.status === "Rejected";

  // Build the complete path: Verification node followed by approval workflow nodes
  const timeline = [
    { id: "verification", label: "Document Verification" },
    ...workflowSteps.map((step, idx) => ({ id: `step-${idx}`, label: step, stepIndex: idx }))
  ];

  const getTimelineNodeStatus = (node) => {
    if (node.id === "verification") {
      if (request.verificationStatus === "Rejected") return "rejected";
      if (request.verificationStatus === "Verified") return "approved";
      return "active";
    }

    // Workflow steps
    const idx = node.stepIndex;
    if (request.verificationStatus !== "Verified") {
      return "upcoming"; // Blocked until verification completes
    }

    if (isRejected && idx === currentStep) return "rejected";
    if (idx < currentStep) return "approved";
    if (idx === currentStep && request.status !== "Approved") return "active";
    if (request.status === "Approved") return "approved";
    return "upcoming";
  };

  return (
    <div className="mt-4 pt-4 border-t border-slate-100">
      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
        <FaInfoCircle className="w-3.5 h-3.5 text-indigo-500" /> Approval Workflow Tracker
      </h4>

      {/* Stepper */}
      <div className="relative pl-6 space-y-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-200">
        {timeline.map((node, index) => {
          const status = getTimelineNodeStatus(node);
          
          let circleIcon = <FaRegCircle className="w-5 h-5 text-slate-300 bg-white" />;
          let textClass = "text-slate-400 font-medium";
          let badge = null;
          let notesPanel = null;

          if (status === "approved") {
            circleIcon = <FaCheckCircle className="w-5 h-5 text-emerald-500 bg-white z-10 relative" />;
            textClass = "text-slate-700 font-semibold";
            badge = <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[10px] font-medium border border-emerald-100">Completed</span>;
          } else if (status === "active") {
            circleIcon = <FaHourglassHalf className="w-5 h-5 text-indigo-500 bg-white z-10 relative animate-pulse" />;
            textClass = "text-indigo-700 font-bold";
            badge = <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] font-medium border border-indigo-100 animate-pulse">Under Review</span>;
          } else if (status === "rejected") {
            circleIcon = <FaExclamationCircle className="w-5 h-5 text-rose-500 bg-white z-10 relative" />;
            textClass = "text-rose-700 font-bold";
            badge = <span className="px-2 py-0.5 bg-rose-50 text-rose-700 rounded text-[10px] font-medium border border-rose-100">Rejected</span>;
          }

          // Fetch historical notes
          if (node.id === "verification") {
            if (request.verificationRemarks && request.verificationStatus !== "Pending") {
              notesPanel = (
                <div className="mt-2 text-xs text-slate-500 space-y-1 bg-slate-50 p-2 rounded border border-slate-100">
                  <p className="font-semibold text-slate-600">Verifier Remarks:</p>
                  <p className="italic text-slate-600">"{request.verificationRemarks}"</p>
                </div>
              );
            }
          } else {
            const historyItem = request.approvalHistory?.find(
              (h) => h.approvedBy?.toLowerCase() === node.label?.toLowerCase()
            );
            if (historyItem) {
              notesPanel = (
                <div className="mt-2 text-xs text-slate-500 space-y-1 bg-slate-50 p-2 rounded border border-slate-100">
                  <p className="font-semibold flex justify-between">
                    <span className="text-slate-600">Approver Remarks ({node.label}):</span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      {new Date(historyItem.date).toLocaleDateString()}
                    </span>
                  </p>
                  <p className="italic text-slate-600">"{historyItem.remarks || "Approved"}"</p>
                </div>
              );
            }
          }

          return (
            <div key={node.id} className="relative flex items-start gap-4">
              {/* Circle Connector Node */}
              <div className="absolute -left-[20px] top-0.5">
                {circleIcon}
              </div>

              {/* Step Info */}
              <div className="flex-1 min-w-0 bg-white/50 p-3 rounded-lg border border-slate-100 shadow-sm">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className={`text-sm ${textClass}`}>{node.label}</p>
                  {badge}
                </div>
                {notesPanel}
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary Alert */}
      {request.status === "Approved" && (
        <div className="mt-5 p-3 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-800 text-sm font-semibold">
          🎉 This request is fully approved and completed.
        </div>
      )}

      {request.status === "Rejected" && (
        <div className="mt-5 p-3 bg-rose-50 border border-rose-100 rounded-lg text-rose-800 text-sm font-semibold">
          🚫 Request has been rejected. Refer to remarks above.
        </div>
      )}
    </div>
  );
}