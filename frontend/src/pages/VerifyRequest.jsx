// frontend/src/pages/VerifyRequest.jsx
// Public page — no login required.
// Anyone (company, external authority) can verify a student's clearance
// by visiting this URL (from QR code or direct link).

import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  IoShieldCheckmarkOutline,
  IoAlertCircleOutline,
  IoCalendarOutline,
  IoPersonOutline,
  IoDocumentTextOutline,
  IoCardOutline,
  IoCheckmarkCircle,
  IoCloseCircle,
  IoTimeOutline,
  IoDownloadOutline,
} from "react-icons/io5";

export default function VerifyRequest() {
  const { id } = useParams();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pdfDownloading, setPdfDownloading] = useState(false);

  const downloadPDF = () => {
    const element = document.getElementById("certificate-card");
    if (!element) return;

    setPdfDownloading(true);
    html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
    })
      .then((canvas) => {
        const imgData = canvas.toDataURL("image/png");
        const pdf = new jsPDF({
          orientation: "portrait",
          unit: "px",
          format: "a4",
        });

        const pageWidth = pdf.internal.pageSize.getWidth();
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const ratio = canvasHeight / canvasWidth;

        const width = pageWidth - 40; // 20px margins
        const height = width * ratio;

        pdf.addImage(imgData, "PNG", 20, 20, width, height);
        pdf.save(`clearance-certificate-${request.approvalId || request._id}.pdf`);
      })
      .catch((err) => {
        console.error("Error generating PDF:", err);
        alert("Failed to generate PDF. Please try again.");
      })
      .finally(() => {
        setPdfDownloading(false);
      });
  };

  const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";

  useEffect(() => {
    const fetchCertificate = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await axios.get(`${backendUrl}/api/request/verify/${id}`);
        setRequest(res.data);
      } catch (err) {
        console.error(err);
        setError(
          err.response?.data?.message ||
            "Clearance certificate lookup failed. Invalid URL or record ID."
        );
      } finally {
        setLoading(false);
      }
    };
    fetchCertificate();
  }, [id]);

  // ─────────────────────────────────────────────────────────────
  // renderSignature: Shows the digital seal of each authority.
  // Three possible cases:
  //  1. TEXT_SEAL: → Show as styled italic text seal
  //  2. base64 PNG → Show as image (drawn signature)
  //  3. null/empty → Show "not configured" placeholder
  // ─────────────────────────────────────────────────────────────
  const renderSignature = (sigString) => {
    if (!sigString) {
      return (
        <div className="flex items-center justify-center h-16 border border-dashed border-slate-300 rounded-lg bg-slate-50">
          <span className="text-slate-400 text-xs italic">Signature not configured</span>
        </div>
      );
    }

    if (sigString.startsWith("TEXT_SEAL:")) {
      const sealText = sigString.replace("TEXT_SEAL:", "");
      return (
        <div className="border-2 border-indigo-200 border-dashed bg-indigo-50/50 px-3 py-3 rounded-lg text-center">
          <p className="text-xs font-serif text-indigo-800 italic font-bold leading-snug break-words">
            {sealText}
          </p>
        </div>
      );
    }

    // Canvas drawn signature (base64 PNG)
    return (
      <div className="flex justify-center bg-white border border-slate-200 rounded-lg p-2 min-h-[60px]">
        <img
          src={sigString}
          alt="Digital Signature"
          className="max-h-20 w-auto object-contain"
          style={{ imageRendering: "crisp-edges" }}
        />
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-slate-400 p-4">
        <div className="w-14 h-14 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium">Verifying clearance credentials...</p>
        <p className="text-xs text-slate-600 mt-1">Connecting to CampusEase Registry</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl p-8 text-center shadow-2xl border border-slate-100">
          <IoAlertCircleOutline className="mx-auto text-rose-500 mb-4" size={64} />
          <h3 className="text-xl font-bold text-slate-800">Verification Failed</h3>
          <p className="text-slate-500 text-sm mt-2 leading-relaxed">{error}</p>
          <div className="mt-8 border-t pt-4 text-xs text-slate-400 font-medium">
            CampusEase Secure Verification Services
          </div>
        </div>
      </div>
    );
  }

  const isFullyApproved = request.status === "Approved";
  const isRejected = request.status === "Rejected";

  return (
    <div className="min-h-screen bg-slate-900 py-10 px-4 flex justify-center">
      <div className="w-full max-w-4xl">
        {/* Navigation and Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
          <a
            href="/"
            className="text-slate-400 hover:text-white text-sm font-semibold flex items-center gap-1.5 transition"
          >
            ← Back to CampusEase
          </a>
          {isFullyApproved && (
            <button
              onClick={downloadPDF}
              disabled={pdfDownloading}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold rounded-xl text-sm transition shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {pdfDownloading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Generating PDF...
                </>
              ) : (
                <>
                  <IoDownloadOutline size={18} />
                  Download Certificate PDF
                </>
              )}
            </button>
          )}
        </div>

        {/* Certificate printable wrapper card */}
        <div id="certificate-card" className="bg-slate-900 rounded-2xl overflow-hidden p-1 shadow-2xl">
          {/* ══════════════════════════════════════════════
              CERTIFICATE TOP HEADER
          ══════════════════════════════════════════════ */}
          <div
            className={`rounded-t-2xl px-8 py-7 text-white text-center relative ${
              isFullyApproved
                ? "bg-gradient-to-r from-emerald-600 to-teal-600"
                : isRejected
                ? "bg-gradient-to-r from-rose-600 to-red-600"
                : "bg-gradient-to-r from-amber-500 to-orange-500"
            }`}
          >
          {/* Verified badge */}
          <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1 bg-white/20 rounded-full border border-white/30 text-xs font-bold backdrop-blur-sm">
            <IoShieldCheckmarkOutline size={14} />
            CampusEase Registry
          </div>

          <div className="absolute top-4 left-4 text-4xl opacity-10 font-black tracking-widest">
            CE
          </div>

          <div className="flex flex-col items-center justify-center gap-2 mb-4 mt-2">
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/2/25/SJCET-LOGO.png"
              alt="SJCET Logo"
              className="w-14 h-14 object-contain bg-white rounded-full p-1 border border-white/20 shadow-sm"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
            <p className="text-xs uppercase tracking-[2px] text-white/95 font-bold font-serif text-center max-w-lg">
              St. Joseph's College of Engineering and Technology, Palai
            </p>
            <p className="text-[9px] uppercase tracking-[1.5px] text-white/70 font-semibold -mt-1 text-center">
              Autonomous Institution
            </p>
          </div>

          <h1 className="text-xl md:text-2xl font-extrabold tracking-tight mt-1 text-white">
            CAMPUSEASE CLEARANCE CERTIFICATE
          </h1>
          <p className="text-[10px] uppercase tracking-widest text-white/60 mt-1 font-medium">
            Smart Campus Authorization Portal — Digital Verification
          </p>

          {/* Status pill */}
          <div className="mt-4 inline-flex items-center gap-2 px-5 py-2 bg-white/20 rounded-full border border-white/30 text-sm font-bold backdrop-blur-sm">
            {isFullyApproved ? (
              <IoCheckmarkCircle size={16} />
            ) : isRejected ? (
              <IoCloseCircle size={16} />
            ) : (
              <IoTimeOutline size={16} />
            )}
            {isFullyApproved
              ? "Fully Authorized & Approved"
              : isRejected
              ? "Request Rejected"
              : `In Progress — ${request.status}`}
          </div>
        </div>

        {/* ══════════════════════════════════════════════
            CERTIFICATE BODY
        ══════════════════════════════════════════════ */}
        <div className="bg-white rounded-b-2xl shadow-2xl border border-slate-200 border-t-0">

          {/* APPROVAL ID + DATE STRIP */}
          {isFullyApproved && request.approvalId && (
            <div className="bg-emerald-50 border-b border-emerald-100 px-8 py-4 flex flex-col md:flex-row justify-between items-center gap-3">
              <div>
                <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest">
                  Certificate Identifier
                </p>
                <p className="text-xl font-extrabold text-emerald-800 tracking-wider mt-0.5">
                  {request.approvalId}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest">
                  Certified On
                </p>
                <p className="text-sm font-bold text-emerald-800 mt-0.5">
                  {request.approvedAt
                    ? new Date(request.approvedAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })
                    : "—"}
                </p>
              </div>
            </div>
          )}

          <div className="p-6 md:p-8 space-y-8">

            {/* ─── SECTION 1: Applicant Info ─── */}
            <section>
              <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <IoPersonOutline className="text-indigo-500" size={14} />
                Applicant Information
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 border border-slate-100 rounded-xl p-4 bg-slate-50/50">
                {[
                  { label: "Full Name", value: request.student?.name || "N/A" },
                  { label: "Email", value: request.student?.email || "N/A" },
                  { label: "Department", value: request.department || "General" },
                  {
                    label: request.admissionNumber ? "Admission No" : "Roll No",
                    value: request.admissionNumber || (request.student?.email?.split("@")[0]?.toUpperCase() || "N/A"),
                  },
                  {
                    label: "Submitted",
                    value: new Date(request.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    }),
                  },
                ].map((item) => (
                  <div key={item.label}>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      {item.label}
                    </p>
                    <p className="text-sm font-bold text-slate-700 mt-0.5 break-words">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* ─── SECTION 2: Request Details ─── */}
            <section>
              <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <IoDocumentTextOutline className="text-indigo-500" size={14} />
                Request Details
              </h2>
              <div className="border border-slate-100 rounded-xl p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      Request Title
                    </p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">{request.title}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      Request Type
                    </p>
                    <p className="text-sm font-bold text-indigo-700 mt-0.5">{request.requestType}</p>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-1">
                    Description
                  </p>
                  <p className="text-sm text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-3 leading-relaxed text-justify">
                    {request.description}
                  </p>
                </div>
                {/* Backing doc link */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-xs text-slate-400 flex items-center gap-1.5">
                    <IoDocumentTextOutline size={14} /> Backing Letter PDF
                  </span>
                  <a
                    href={`${backendUrl}/uploads/${request.letterFile}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                  >
                    View Uploaded Document →
                  </a>
                </div>
              </div>
            </section>

            {/* ─── SECTION 3: Approval Workflow Trail ─── */}
            <section>
              <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <IoShieldCheckmarkOutline className="text-indigo-500" size={14} />
                Approval Authority Signatures
              </h2>

              {/* Workflow: show ALL steps with who approved/pending */}
              <div className="space-y-4">

                {/* Step 0: Document Verification */}
                <div
                  className={`rounded-xl border-2 p-5 ${
                    request.verificationStatus === "Verified"
                      ? "border-emerald-200 bg-emerald-50/30"
                      : request.verificationStatus === "Rejected"
                      ? "border-rose-200 bg-rose-50/30"
                      : "border-slate-200 bg-slate-50/30"
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        {request.verificationStatus === "Verified" ? (
                          <IoCheckmarkCircle className="text-emerald-500" size={18} />
                        ) : request.verificationStatus === "Rejected" ? (
                          <IoCloseCircle className="text-rose-500" size={18} />
                        ) : (
                          <IoTimeOutline className="text-amber-500" size={18} />
                        )}
                        <span className="text-sm font-bold text-slate-800">
                          Step 1: Document Verification
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 ml-6">
                        Status:{" "}
                        <span
                          className={`font-bold ${
                            request.verificationStatus === "Verified"
                              ? "text-emerald-700"
                              : request.verificationStatus === "Rejected"
                              ? "text-rose-700"
                              : "text-amber-700"
                          }`}
                        >
                          {request.verificationStatus}
                        </span>
                        {request.verificationRemarks && (
                          <span className="text-slate-400 italic ml-2">
                            — "{request.verificationRemarks}"
                          </span>
                        )}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full border ${
                        request.verificationStatus === "Verified"
                          ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      Faculty / Admin
                    </span>
                  </div>

                  {request.verificationStatus === "Verified" && (
                    <div className="border-2 border-dashed border-emerald-300 bg-emerald-50 rounded-lg px-4 py-3 text-center">
                      <p className="text-xs font-serif font-bold text-emerald-800 italic tracking-wide">
                        ✓ CampusEase Document Verified — Cleared for Approval Workflow
                      </p>
                    </div>
                  )}
                </div>

                {/* Approval steps from approvalHistory */}
                {request.workflow?.map((stepRole, stepIdx) => {
                  const historyEntry = request.approvalHistory?.find(
                    (h) => h.approvedBy?.toLowerCase() === stepRole.toLowerCase()
                  );
                  const isCompleted = !!historyEntry;
                  const isCurrentStep =
                    !isCompleted &&
                    request.currentApprover === stepRole &&
                    request.status !== "Rejected";

                  return (
                    <div
                      key={stepRole}
                      className={`rounded-xl border-2 p-5 transition ${
                        isCompleted && historyEntry.action === "Approved"
                          ? "border-emerald-200 bg-emerald-50/20"
                          : isCompleted && historyEntry.action === "Rejected"
                          ? "border-rose-200 bg-rose-50/20"
                          : isCurrentStep
                          ? "border-amber-200 bg-amber-50/20"
                          : "border-slate-200 bg-slate-50/20"
                      }`}
                    >
                      {/* Header row */}
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            {isCompleted && historyEntry.action === "Approved" ? (
                              <IoCheckmarkCircle className="text-emerald-500 shrink-0" size={20} />
                            ) : isCompleted && historyEntry.action === "Rejected" ? (
                              <IoCloseCircle className="text-rose-500 shrink-0" size={20} />
                            ) : isCurrentStep ? (
                              <IoTimeOutline className="text-amber-500 shrink-0" size={20} />
                            ) : (
                              <div className="w-5 h-5 rounded-full border-2 border-slate-300 shrink-0" />
                            )}
                            <span className="text-sm font-bold text-slate-800">
                              Step {stepIdx + 2}: {stepRole} Approval
                            </span>
                          </div>

                          {isCompleted && (
                            <p className="text-xs text-slate-500 ml-7 mt-0.5">
                              Decision:{" "}
                              <span
                                className={`font-bold ${
                                  historyEntry.action === "Approved"
                                    ? "text-emerald-700"
                                    : "text-rose-700"
                                }`}
                              >
                                {historyEntry.action}
                              </span>
                              {historyEntry.remarks && historyEntry.remarks !== historyEntry.action && (
                                <span className="text-slate-400 italic ml-1.5">
                                  — "{historyEntry.remarks}"
                                </span>
                              )}
                            </p>
                          )}

                          {isCurrentStep && (
                            <p className="text-xs text-amber-700 ml-7 mt-0.5 font-medium">
                              Awaiting action from {stepRole}
                            </p>
                          )}

                          {!isCompleted && !isCurrentStep && (
                            <p className="text-xs text-slate-400 ml-7 mt-0.5">Pending previous step</p>
                          )}
                        </div>

                        {/* Date badge */}
                        {isCompleted && historyEntry.date && (
                          <div className="text-right shrink-0 ml-4">
                            <p className="text-[10px] text-slate-400 uppercase tracking-wider">
                              Signed on
                            </p>
                            <p className="text-xs font-bold text-slate-700 flex items-center gap-1 mt-0.5">
                              <IoCalendarOutline size={11} />
                              {new Date(historyEntry.date).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* ── DIGITAL SIGNATURE DISPLAY ── */}
                      {isCompleted ? (
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                            Digital Signature / Official Seal
                          </p>
                          {renderSignature(historyEntry.signature)}
                          <div className="mt-2 flex items-center justify-between">
                            <p className="text-[10px] text-slate-400 font-medium italic">
                              Signed by: {stepRole} — CampusEase Certified
                            </p>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                historyEntry.action === "Approved"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-rose-100 text-rose-700"
                              }`}
                            >
                              {historyEntry.action}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="h-12 border border-dashed border-slate-200 rounded-lg flex items-center justify-center bg-slate-50/50">
                          <span className="text-xs text-slate-400 italic">
                            {isCurrentStep
                              ? "Signature pending..."
                              : "Not yet reached this stage"}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ─── SECTION 4: QR Code (if available) ─── */}
            {request.qrCode && (
              <section className="border border-slate-100 rounded-xl p-5 bg-slate-50/30 flex flex-col md:flex-row items-center gap-5">
                <img
                  src={request.qrCode}
                  alt="Verification QR Code"
                  className="w-28 h-28 border border-slate-200 rounded-lg shadow-sm shrink-0"
                />
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    🔒 Tamper-Proof Verification QR Code
                  </p>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Scan this QR code with any camera to verify the authenticity of this clearance
                    certificate. The QR code is cryptographically linked to this document's unique ID
                    and cannot be forged.
                  </p>
                  {request.approvalId && (
                    <p className="text-xs font-mono font-bold text-indigo-700 mt-2 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-lg inline-block">
                      {request.approvalId}
                    </p>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* ══════════════════════════════════════════════
              CERTIFICATE FOOTER
          ══════════════════════════════════════════════ */}
          <div className="bg-slate-50 border-t border-slate-200 px-8 py-5 text-center rounded-b-2xl">
            <p className="text-xs text-slate-500 leading-relaxed">
              This is an official digital clearance certificate issued by{" "}
              <strong>CampusEase Smart Campus Portal</strong>. All signatures are digitally recorded
              and tamper-evident. Record ID:{" "}
              <span className="font-mono font-bold text-slate-700">{request._id}</span>
            </p>
            <p className="mt-2 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
              © CampusEase Integrity & Authorization Registry
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
);
}
