import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  FaHome,
  FaPlusCircle,
  FaCheckSquare,
  FaUser,
  FaSignOutAlt,
  FaBars,
  FaTimes,
  FaUniversity,
  FaClipboardCheck,
} from "react-icons/fa";

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  if (!user) return null;

  const role = user.role;

  // Define sidebar navigation items dynamically based on role
  let navItems = [];
  
  if (role === "Student") {
    navItems = [
      { label: "Dashboard", path: "/student", icon: <FaHome /> },
      { label: "New Request", path: "/create-request", icon: <FaPlusCircle /> },
      { label: "Profile", path: "/profile", icon: <FaUser /> },
    ];
  } else {
    // Shared approver routes
    navItems = [
      { label: "Pending Approvals", path: "/approval", icon: <FaCheckSquare /> },
    ];

    // Conditionally inject Verification Queue link for Faculty/Admins who verify documents
    if (role === "Faculty" || role === "Admin") {
      navItems.push({
        label: "Verification Queue",
        path: "/verification",
        icon: <FaClipboardCheck />,
      });
    }

    navItems.push({ label: "Profile", path: "/profile", icon: <FaUser /> });
  }

  const toggleMobile = () => setIsMobileOpen(!isMobileOpen);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden w-full">
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex w-64 bg-slate-900 text-slate-300 flex-col shrink-0">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-2 text-white">
            <FaUniversity className="w-6 h-6 text-indigo-400" />
            <h1 className="text-xl font-bold tracking-tight">CampusEase</h1>
          </div>
          <span className="text-[10px] text-indigo-400 font-semibold tracking-wider uppercase mt-1 block">
            Approval System
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                }`}
              >
                <span className="w-5 h-5 flex items-center justify-center">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold text-rose-400 hover:bg-rose-950/30 hover:text-rose-300 transition"
          >
            <FaSignOutAlt className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* MOBILE DRAWER */}
      {isMobileOpen && (
        <div className="md:hidden fixed inset-0 bg-slate-900/60 z-50 transition duration-200" onClick={toggleMobile}>
          <div
            className="w-64 bg-slate-900 h-full flex flex-col text-slate-300"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-2 text-white">
                <FaUniversity className="w-5 h-5 text-indigo-400" />
                <span className="font-bold">CampusEase</span>
              </div>
              <button onClick={toggleMobile} className="text-slate-400 hover:text-white">
                <FaTimes className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-4 space-y-1">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={toggleMobile}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition ${
                      isActive
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    }`}
                  >
                    <span className="w-5 h-5 flex items-center justify-center">{item.icon}</span>
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-800">
              <button
                onClick={logout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold text-rose-400 hover:bg-rose-950/30 hover:text-rose-300 transition"
              >
                <FaSignOutAlt className="w-5 h-5" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN VIEWPORT */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* HEADER BAR */}
        <header className="h-16 bg-white border-b border-slate-100 flex items-center justify-between px-6 shrink-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleMobile}
              className="md:hidden p-2 -ml-2 text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-lg transition"
            >
              <FaBars className="w-5 h-5" />
            </button>
            <h2 className="font-bold text-slate-800 text-base md:text-lg hidden sm:block">CampusEase Console</h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="block text-sm font-bold text-slate-700">{user.name}</span>
              <span className="block text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                {user.department ? `${user.department} Department` : "General"}
              </span>
            </div>
            <div className="px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full text-xs font-bold uppercase tracking-wider">
              {role}
            </div>
          </div>
        </header>

        {/* CONTAINER CONTENT */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-5xl mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}