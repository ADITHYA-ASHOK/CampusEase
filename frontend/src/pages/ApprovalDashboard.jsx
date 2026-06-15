import { useEffect, useState } from "react";
import API from "../api/axios";
import DashboardLayout from "../components/DashboardLayout";
import RequestTimeline from "../components/RequestTimeline";
import { useAuth } from "../context/AuthContext";
import {
  FaSpinner, FaInbox, FaUser, FaBuilding, FaTag, FaCheck,
  FaTimes, FaFileAlt, FaExclamationTriangle, FaExternalLinkAlt,
  FaShieldAlt, FaCheckCircle, FaIdCard
} from "react-icons/fa";

export default function ApprovalDashboard() {
  const { user, login, token } = useAuth();

  const [requests, setRequests]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState("");
  const [remarksMap, setRemarksMap] = useState({});
  const [actionLoading, setActionLoading] = useState({});

  // ─────────────────────────────────────────────────────
  // SIGNATURE STATE — fetched fresh from backend on mount
  // WHY: The user configures their signature ONCE on the
  // Profile page and it's stored in the database. We always
  // fetch the latest from the server (not just localStorage)
  // so that even if localStorage is stale, we know the real
  // signature status. This means you only set it up ONCE.
  // ─────────────────────────────────────────────────────
  const [hasSignature, setHasSignature] = useState(false);
  const [sigCheckDone, setSigCheckDone] = useState(false);

  const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";

  // Fetch the user's real profile from the server to check signature
  const checkSignatureFromServer = async () => {
    try {
      const res = await API.get("/user/profile"); // returns req.user (from authMiddleware)
      const freshUser = res.data;
      const hasSig = !!freshUser?.signature;
      setHasSignature(hasSig);

      // If the server has a signature but localStorage doesn't (stale),
      // update the AuthContext + localStorage so it's in sync
      if (hasSig && !user?.signature) {
        const updatedUser = { ...user, signature: freshUser.signature };
        login(token, updatedUser);
      }
    } catch (err) {
      // If profile fetch fails, fall back to localStorage value
      setHasSignature(!!user?.signature);
    } finally {
      setSigCheckDone(true);
    }
  };

  const fetchPending = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await API.get("/approval/pending");
      setRequests(res.data);
    } catch (err) {
      setError("Failed to fetch pending requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkSignatureFromServer();
    fetchPending();
  }, []);

  const handleAction = async (id, isApprove) => {
    const remarks = remarksMap[id]?.trim() || (isApprove ? "Approved" : "Rejected");
    try {
      setActionLoading((prev) => ({ ...prev, [id]: true }));
      const endpoint = isApprove ? "approve" : "reject";
      await API.put(`/approval/${endpoint}/${id}`, { remarks });
      setRemarksMap((prev) => { const n = { ...prev }; delete n[id]; return n; });
      fetchPending();
    } catch (err) {
      alert(err.response?.data?.message || "Error performing action");
    } finally {
      setActionLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <DashboardLayout>
      {/* HEADER */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Pending Approvals</h2>
        <p className="text-slate-500 text-sm">Review, comment, and decide on permission requests assigned to you.</p>
      </div>

      {/* SIGNATURE STATUS BANNER */}
      {sigCheckDone && (
        hasSignature ? (
          <div className="mb-5 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm font-medium flex items-center gap-3">
            <FaCheckCircle className="w-5 h-5 shrink-0 text-emerald-500" />
            <div>
              <span className="font-bold">Custom Digital Signature Active</span>
              <span className="text-emerald-600 ml-2 text-xs">
                Your uploaded signature image will be stamped on all approved certificates.
              </span>
            </div>
          </div>
        ) : (
          <div className="mb-5 p-4 bg-indigo-50 border border-indigo-200 text-indigo-850 rounded-xl text-sm font-medium flex items-start gap-3">
            <FaExclamationTriangle className="w-5 h-5 mt-0.5 shrink-0 text-indigo-500" />
            <div>
              <p className="font-bold">Digital Signature Personalization (Optional)</p>
              <p className="mt-0.5 text-xs text-slate-605">
                You can configure a custom signature seal <a href="/profile" className="underline font-bold hover:text-indigo-900">on your Profile</a>. 
                If you haven't uploaded one, CampusEase will automatically generate and stamp a professional text-based digital seal for your approvals.
              </p>
            </div>
          </div>
        )
      )}

      {error && (
        <div className="mb-5 p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-sm font-medium">
          {error}
        </div>
      )}

      {/* LOADING */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
          <FaSpinner className="w-8 h-8 animate-spin text-indigo-500" />
          <p className="text-sm font-medium">Loading pending items...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-12 text-center text-slate-400">
          <FaInbox className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-base font-bold text-slate-600">All caught up!</p>
          <p className="text-sm text-slate-400 mt-1">No pending permission requests require your approval.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {requests.map((req) => (
            <div key={req._id} className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition duration-200">

              {/* REQUEST HEADER */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center gap-1">
                    <FaTag className="w-3 h-3" /> {req.requestType}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-100">
                    Pending Your Action
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    req.priority === "Urgent" ? "bg-rose-50 text-rose-700 border-rose-100 animate-pulse" :
                    req.priority === "High"   ? "bg-orange-50 text-orange-700 border-orange-100" :
                    "bg-slate-100 text-slate-600 border-slate-200"
                  }`}>
                    {req.priority || "Normal"}
                  </span>
                </div>
                <span className="text-xs text-slate-400 font-medium">
                  {new Date(req.createdAt).toLocaleDateString()}
                </span>
              </div>

              {/* TITLE + DESC */}
              <h3 className="text-lg font-bold text-slate-800 mb-1">{req.title}</h3>
              <p className="text-sm text-slate-600 mb-4 bg-slate-50 p-3 rounded-lg border border-slate-100 leading-relaxed">
                {req.description}
              </p>

              {/* META */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-4 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2 text-slate-600">
                  <FaUser className="w-4 h-4 text-slate-400" />
                  <span>
                    <span className="font-semibold text-slate-700">{req.student?.name}</span>
                    <span className="text-slate-400 text-xs ml-1">({req.student?.email})</span>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <FaIdCard className="w-4 h-4 text-slate-400" />
                  <span>
                    Adm No:{" "}
                    <span className="font-semibold text-slate-700">
                      {req.admissionNumber || (req.student?.email?.split("@")[0]?.toUpperCase() || "N/A")}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <FaBuilding className="w-4 h-4 text-slate-400" />
                  <span>Dept: <span className="font-semibold text-slate-700">{req.department}</span></span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <FaShieldAlt className="w-4 h-4 text-slate-400" />
                  <span>
                    Step <span className="font-semibold text-slate-700">{(req.currentStep ?? 0) + 1}</span>
                    {" "}of{" "}
                    <span className="font-semibold text-slate-700">{req.workflow?.length ?? 1}</span>
                  </span>
                </div>
              </div>

              {/* PDF LINK */}
              {req.letterFile && (
                <div className="mb-4 flex items-center gap-2 p-3 bg-indigo-50/60 border border-indigo-100 rounded-lg">
                  <FaFileAlt className="text-indigo-400 shrink-0" />
                  <span className="text-sm text-slate-600 flex-1">Backing Letter (PDF)</span>
                  <a
                    href={`${backendUrl}/uploads/${req.letterFile}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                  >
                    <FaExternalLinkAlt className="w-3 h-3" /> Open PDF
                  </a>
                </div>
              )}

              {/* MINI TIMELINE */}
              <div className="mb-5 bg-slate-50/60 p-4 rounded-xl border border-slate-100">
                <RequestTimeline request={req} />
              </div>

              {/* ACTION CONSOLE */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3 items-end justify-between">
                <div className="w-full sm:flex-1">
                  <input
                    type="text"
                    placeholder="Add remarks (optional — e.g., 'Approved as per records')..."
                    value={remarksMap[req._id] || ""}
                    onChange={(e) => setRemarksMap({ ...remarksMap, [req._id]: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                  />
                </div>
                <div className="flex gap-3 w-full sm:w-auto">
                  <button
                    onClick={() => handleAction(req._id, false)}
                    disabled={actionLoading[req._id]}
                    title="Reject this request"
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 disabled:cursor-not-allowed text-white font-semibold rounded-lg text-sm transition shadow-sm cursor-pointer"
                  >
                    <FaTimes className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button
                    onClick={() => handleAction(req._id, true)}
                    disabled={actionLoading[req._id]}
                    title="Approve this request"
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 disabled:cursor-not-allowed text-white font-semibold rounded-lg text-sm transition shadow-sm cursor-pointer"
                  >
                    {actionLoading[req._id] ? <FaSpinner className="w-3.5 h-3.5 animate-spin" /> : <FaCheck className="w-3.5 h-3.5" />}
                    Approve
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}