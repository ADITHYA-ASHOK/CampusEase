// frontend/src/pages/VerificationDashboard.jsx
import { useState, useEffect } from "react";
import API from "../api/axios";
import DashboardLayout from "../components/DashboardLayout";
import { IoDocumentTextOutline, IoCheckmarkCircle, IoCloseCircle, IoAlertCircleOutline } from "react-icons/io5";

export default function VerificationDashboard() {
  const [activeTab, setActiveTab] = useState("document");
  const [requests, setRequests] = useState([]);
  const [activeRequest, setActiveRequest] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [fetching, setFetching] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const fetchQueue = async (tab = activeTab) => {
    try {
      setFetching(true);
      setMessage({ type: "", text: "" });
      const endpoint = tab === "document" ? "/verification/pending" : "/verification/duty-leave/pending";
      const res = await API.get(endpoint);
      setRequests(res.data);
      if (res.data.length > 0) {
        setActiveRequest(res.data[0]);
      } else {
        setActiveRequest(null);
      }
    } catch (err) {
      console.error(err);
      setMessage({ type: "error", text: "Failed to load verification queue." });
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchQueue(activeTab);
  }, [activeTab]);

  const handleAction = async (status) => {
    if (!activeRequest) return;
    
    try {
      setSubmitting(true);
      setMessage({ type: "", text: "" });

      const url = `/verification/${status === "Verified" ? "verify" : "reject"}/${activeRequest._id}`;
      const res = await API.put(url, { remarks });

      setMessage({
        type: "success",
        text: `Request verification ${status === "Verified" ? "approved" : "rejected"} successfully.`,
      });

      // Reset remarks
      setRemarks("");
      
      // Update local array instead of full re-fetch for snappier transitions
      const updatedList = requests.filter((r) => r._id !== activeRequest._id);
      setRequests(updatedList);
      if (updatedList.length > 0) {
        setActiveRequest(updatedList[0]);
      } else {
        setActiveRequest(null);
      }
    } catch (err) {
      console.error(err);
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Action failed.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDutyLeaveAdd = async () => {
    if (!activeRequest) return;

    try {
      setSubmitting(true);
      setMessage({ type: "", text: "" });

      const res = await API.put(`/verification/duty-leave/add/${activeRequest._id}`, { remarks });

      setMessage({
        type: "success",
        text: "Duty leave marked as added and attendance updated successfully.",
      });

      // Reset remarks
      setRemarks("");

      // Update local array instead of full re-fetch
      const updatedList = requests.filter((r) => r._id !== activeRequest._id);
      setRequests(updatedList);
      if (updatedList.length > 0) {
        setActiveRequest(updatedList[0]);
      } else {
        setActiveRequest(null);
      }
    } catch (err) {
      console.error(err);
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Action failed.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Construct absolute URL to access static upload PDF from server port (typically 5000)
  const getPdfUrl = (filename) => {
    const backendHost = import.meta.env.VITE_API_URL || "http://localhost:5000";
    return `${backendHost}/uploads/${filename}`;
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col h-[calc(100vh-6rem)]">
        
        {/* Top title and status summary */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 shrink-0">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              {activeTab === "document" ? "Document Verification Queue" : "Duty Leave Addition Queue"}
            </h2>
            <p className="text-slate-500 text-sm">
              {activeTab === "document"
                ? "Review submitted backing letters and verify student authenticity to activate approval workflows."
                : "Process approved Duty Leave requests and mark them as added to the college attendance records."}
            </p>
          </div>
          <div className="bg-indigo-50 border border-indigo-100 text-indigo-700 px-4 py-2 rounded-xl text-sm font-semibold shadow-sm">
            Pending: {requests.length} Requests
          </div>
        </div>

        {/* TABS Navigation */}
        <div className="flex border-b border-slate-200 gap-6 mb-4 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab("document")}
            className={`pb-2.5 text-sm font-semibold border-b-2 transition relative whitespace-nowrap ${
              activeTab === "document"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            📄 Backing Documents Verification
          </button>
          <button
            onClick={() => setActiveTab("dutyleave")}
            className={`pb-2.5 text-sm font-semibold border-b-2 transition relative whitespace-nowrap ${
              activeTab === "dutyleave"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            📅 Duty Leave Addition Queue
          </button>
        </div>

        {message.text && (
          <div
            className={`mb-4 p-3.5 rounded-xl border text-sm font-semibold shrink-0 transition shadow-sm ${
              message.type === "success"
                ? "bg-emerald-50 border-emerald-100 text-emerald-700"
                : "bg-rose-50 border-rose-100 text-rose-700"
            }`}
          >
            {message.text}
          </div>
        )}

        {fetching ? (
          <div className="flex-1 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-100 shadow-sm">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-slate-500 text-sm font-medium">
              {activeTab === "document" ? "Retrieving verification queue..." : "Retrieving duty leave queue..."}
            </p>
          </div>
        ) : requests.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-100 shadow-sm p-6 text-center">
            <IoDocumentTextOutline size={56} className="text-slate-300 mb-4" />
            <h3 className="text-lg font-bold text-slate-700">
              {activeTab === "document" ? "Verification Queue is Empty" : "No Duty Leaves Awaiting Addition"}
            </h3>
            <p className="text-slate-400 text-sm max-w-sm mt-1">
              {activeTab === "document"
                ? "There are currently no new permission requests awaiting document verification."
                : "All fully approved duty leave requests have been successfully updated in the attendance records."}
            </p>
          </div>
        ) : (
          /* Split screen split pane layout */
          <div className="flex-1 flex gap-5 overflow-hidden min-h-0">
            
            {/* Left Column: Request List */}
            <div className="w-1/3 flex flex-col border border-slate-150 rounded-2xl bg-white shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-slate-50/55 text-xs font-bold uppercase tracking-wider text-slate-400">
                {activeTab === "document" ? "Pending Verification" : "Pending Attendance Update"}
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {requests.map((r) => (
                  <button
                    key={r._id}
                    onClick={() => {
                      setActiveRequest(r);
                      setRemarks("");
                      setMessage({ type: "", text: "" });
                    }}
                    className={`w-full text-left p-4 flex flex-col gap-2 hover:bg-slate-50 transition border-l-4 ${
                      activeRequest?._id === r._id
                        ? "bg-indigo-50/30 border-indigo-500"
                        : "border-transparent"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {r.requestType}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md ${
                          r.priority === "Urgent"
                            ? "bg-rose-100 text-rose-700 animate-pulse"
                            : r.priority === "High"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {r.priority}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-800 line-clamp-1">{r.title}</h4>
                    <div className="flex justify-between text-xs text-slate-450 mt-1">
                      <span>By: {r.student?.name || "Student"}</span>
                      <span>Dept: {r.department}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Right Column: Split Detail and PDF Viewer */}
            <div className="w-2/3 flex flex-col border border-slate-150 rounded-2xl bg-white shadow-sm overflow-hidden">
              {activeRequest && (
                <div className="flex-1 flex flex-col overflow-hidden">
                  
                  {/* Top Bar Details */}
                  <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/20 shrink-0">
                    <div>
                      <h3 className="text-base font-bold text-slate-800">{activeRequest.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Submitted by <span className="font-semibold">{activeRequest.student?.name}</span> ({activeRequest.student?.email}) • Adm No: <span className="font-semibold">{activeRequest.admissionNumber || (activeRequest.student?.email?.split("@")[0]?.toUpperCase() || "N/A")}</span> • Dept: {activeRequest.department}
                      </p>
                    </div>
                  </div>

                  {/* Document Viewer and Action Panel Body */}
                  <div className="flex-1 flex overflow-hidden">
                    
                    {/* Embedded PDF Viewer Frame */}
                    <div className="w-7/12 p-4 border-r border-slate-100 flex flex-col bg-slate-100/40">
                      <div className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-wide">
                        Backing Letter Document (PDF)
                      </div>
                      <div className="flex-1 relative border border-slate-200 rounded-lg overflow-hidden bg-white">
                        <iframe
                          src={`${getPdfUrl(activeRequest.letterFile)}#toolbar=0`}
                          className="w-full h-full"
                          title="Backing PDF Document"
                        />
                      </div>
                    </div>

                    {/* Actions and Remarks Panel */}
                    <div className="w-5/12 p-4 flex flex-col justify-between overflow-y-auto bg-white">
                      
                      <div className="space-y-4">
                        <div>
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1">
                            Request Description
                          </div>
                          <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100 whitespace-pre-wrap max-h-36 overflow-y-auto">
                            {activeRequest.description}
                          </p>
                        </div>

                        <div>
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1">
                            Workflow Sequence
                          </div>
                          <div className="flex items-center flex-wrap gap-1 mt-1 text-xs">
                            {activeRequest.workflow.map((node, index) => (
                              <span key={node} className="flex items-center">
                                <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md font-semibold">
                                  {node}
                                </span>
                                {index < activeRequest.workflow.length - 1 && (
                                  <span className="mx-1.5 text-slate-400">➔</span>
                                )}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Verification Input */}
                        <div className="pt-2 border-t border-slate-100">
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wide mb-1.5">
                            Verification Remarks / Notes
                          </label>
                          <textarea
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                            placeholder="Enter remarks (e.g. Document verified, details align...)"
                            rows={4}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none transition"
                          />
                        </div>
                      </div>

                      {/* Control Buttons */}
                      <div className="pt-4 border-t border-slate-100 bg-white sticky bottom-0 shrink-0">
                        {activeTab === "dutyleave" ? (
                          <button
                            type="button"
                            onClick={handleDutyLeaveAdd}
                            disabled={submitting}
                            className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition shadow-sm cursor-pointer"
                          >
                            <IoCheckmarkCircle size={18} />
                            Mark as Duty Leave Added
                          </button>
                        ) : (
                          <div className="grid grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => handleAction("Rejected")}
                              disabled={submitting}
                              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-800 border border-rose-200 rounded-xl text-sm font-semibold transition cursor-pointer"
                            >
                              <IoCloseCircle size={18} />
                              Reject Doc
                            </button>
                            
                            <button
                              type="button"
                              onClick={() => handleAction("Verified")}
                              disabled={submitting}
                              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition shadow-sm cursor-pointer"
                            >
                              <IoCheckmarkCircle size={18} />
                              Verify Doc
                            </button>
                          </div>
                        )}
                      </div>

                    </div>
                  </div>

                </div>
              )}
            </div>

          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
