import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../api/axios";
import DashboardLayout from "../components/DashboardLayout";
import RequestCard from "../components/RequestCard";
import { FaPlus, FaSpinner, FaClipboardList, FaCheckCircle, FaClock, FaExclamationCircle } from "react-icons/fa";

export default function StudentDashboard() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await API.get("/request/myrequests");
      setRequests(res.data);
    } catch (err) {
      setError("Failed to load your requests. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // Calculate statistics
  const stats = {
    total: requests.length,
    pending: requests.filter((r) => r.status !== "Approved" && r.status !== "Rejected").length,
    approved: requests.filter((r) => r.status === "Approved").length,
    rejected: requests.filter((r) => r.status === "Rejected").length,
  };

  const filteredRequests = requests.filter((r) => {
    if (filter === "All") return true;
    if (filter === "Pending") return r.status !== "Approved" && r.status !== "Rejected";
    if (filter === "Approved") return r.status === "Approved";
    if (filter === "Rejected") return r.status === "Rejected";
    return true;
  });

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Student Dashboard</h2>
          <p className="text-slate-500 text-sm">Track your permission requests and approval status</p>
        </div>
        <Link
          to="/create-request"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-sm transition shadow-sm"
        >
          <FaPlus className="w-3.5 h-3.5" /> Raise Request
        </Link>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
            <FaClipboardList className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Requests</h3>
            <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <FaClock className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pending</h3>
            <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <FaCheckCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Approved</h3>
            <p className="text-2xl font-bold text-emerald-600">{stats.approved}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg">
            <FaExclamationCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Rejected</h3>
            <p className="text-2xl font-bold text-rose-600">{stats.rejected}</p>
          </div>
        </div>
      </div>

      {/* FILTER TABS */}
      <div className="flex border-b border-slate-200 gap-6 mb-6 overflow-x-auto">
        {["All", "Pending", "Approved", "Rejected"].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`pb-3 text-sm font-semibold border-b-2 transition relative whitespace-nowrap ${
              filter === tab
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            {tab}
            {tab === "All" && (
              <span className="ml-1.5 px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px]">
                {stats.total}
              </span>
            )}
            {tab === "Pending" && (
              <span className="ml-1.5 px-1.5 py-0.5 bg-amber-50 text-amber-600 rounded text-[10px]">
                {stats.pending}
              </span>
            )}
            {tab === "Approved" && (
              <span className="ml-1.5 px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded text-[10px]">
                {stats.approved}
              </span>
            )}
            {tab === "Rejected" && (
              <span className="ml-1.5 px-1.5 py-0.5 bg-rose-50 text-rose-600 rounded text-[10px]">
                {stats.rejected}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* REQ LIST */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-sm font-medium mb-6">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
          <FaSpinner className="w-8 h-8 animate-spin text-indigo-500" />
          <p className="text-sm font-medium">Loading requests...</p>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-12 text-center text-slate-400">
          <FaClipboardList className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-base font-bold text-slate-600">No requests found</p>
          <p className="text-sm text-slate-400 mt-1">
            {filter === "All"
              ? "You haven't raised any requests yet."
              : `You have no ${filter.toLowerCase()} requests.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => (
            <RequestCard key={req._id} request={req} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}