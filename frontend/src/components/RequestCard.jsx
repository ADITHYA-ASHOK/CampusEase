import { useState } from "react";
import { Link } from "react-router-dom";
import LiveTracker from "./LiveTracker";
import RequestTimeline from "./RequestTimeline";
import { FaChevronDown, FaChevronUp, FaClock, FaTag, FaUniversity, FaQrcode, FaExternalLinkAlt } from "react-icons/fa";

export default function RequestCard({ request }) {
  const [showDetail, setShowDetail] = useState(false);

  const getStatusColor = (status) => {
    switch (status) {
      case "Approved":  return "bg-emerald-50 text-emerald-700 border-emerald-100";
      case "Rejected":  return "bg-rose-50 text-rose-700 border-rose-100";
      default:          return "bg-amber-50 text-amber-700 border-amber-100";
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md hover:border-slate-200 transition duration-200">
      <div className="p-5">

        {/* ── TITLE ROW ── */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                <FaTag className="w-3 h-3" /> {request.requestType}
              </span>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusColor(request.status)}`}>
                <FaClock className="w-3 h-3" /> {request.status}
              </span>
              {request.approvalId && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                  🆔 {request.approvalId}
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-slate-800 line-clamp-1">{request.title}</h3>
            <p className="text-sm text-slate-500 mt-0.5 line-clamp-2">{request.description}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowDetail(!showDetail)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
            >
              Details {showDetail ? <FaChevronUp className="w-3 h-3" /> : <FaChevronDown className="w-3 h-3" />}
            </button>
          </div>
        </div>

        {/* ── META GRID ── */}
        <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-slate-500">
          <div>
            <span className="block text-slate-400 font-medium">Student</span>
            <span className="font-semibold text-slate-700">{request.student?.name || "—"}</span>
          </div>
          <div>
            <span className="block text-slate-400 font-medium">Admission No</span>
            <span className="font-semibold text-slate-700">
              {request.admissionNumber || (request.student?.email?.split("@")[0]?.toUpperCase() || "—")}
            </span>
          </div>
          <div>
            <span className="block text-slate-400 font-medium">Department</span>
            <span className="font-semibold text-slate-700 flex items-center gap-1">
              <FaUniversity className="w-3 h-3" /> {request.department}
            </span>
          </div>
          <div>
            <span className="block text-slate-400 font-medium">Submitted</span>
            <span className="font-semibold text-slate-700">
              {new Date(request.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
            </span>
          </div>
        </div>

        {/* ── LIVE TRACKER — always visible ── */}
        <LiveTracker request={request} />

        {/* ── QR CERTIFICATE (Approved only) ── */}
        {request.status === "Approved" && request.qrCode && (
          <div className="mt-4 pt-4 border-t border-emerald-100 flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-emerald-50/40 rounded-xl p-4">
            <div className="flex flex-col items-center shrink-0">
              <img src={request.qrCode} alt="Clearance QR" className="w-20 h-20 border border-emerald-200 rounded-lg shadow-sm" />
              <span className="text-[9px] text-emerald-600 font-bold mt-1 uppercase tracking-wider">Scan to Verify</span>
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-emerald-800 flex items-center gap-1.5">
                <FaQrcode className="text-emerald-600" /> Official Clearance Certificate Issued
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Approved:{" "}
                <span className="font-semibold text-slate-700">
                  {request.approvedAt ? new Date(request.approvedAt).toLocaleDateString() : "—"}
                </span>
              </p>
              {request.approvalId && (
                <p className="text-xs text-slate-500 mt-0.5">
                  Certificate ID: <span className="font-mono font-bold text-slate-700">{request.approvalId}</span>
                </p>
              )}

              {/* Duty Leave tracking indicator */}
              {request.requestType.endsWith("Duty Leave") && (
                <div className="mt-2 text-xs font-semibold">
                  {request.dutyLeaveStatus === "Awaiting Addition" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-100">
                      ⏳ Awaiting Faculty Advisor to add Duty Leave
                    </span>
                  ) : request.dutyLeaveStatus === "Added" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                      ✅ Duty Leave Added to Attendance
                    </span>
                  ) : null}
                </div>
              )}

              <div className="mt-3">
                <Link
                  to={`/verify-request/${request._id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline transition"
                >
                  <FaExternalLinkAlt className="w-3 h-3" /> View & Download Certificate
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── DETAILED TIMELINE (collapsed) ── */}
      {showDetail && (
        <div className="px-5 pb-5 border-t border-slate-100 bg-slate-50/40 pt-4">
          <RequestTimeline request={request} />
        </div>
      )}
    </div>
  );
}
