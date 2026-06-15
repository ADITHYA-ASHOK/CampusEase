import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../api/axios";
import { FaUser, FaEnvelope, FaLock, FaUniversity, FaSpinner, FaUsers, FaBuilding } from "react-icons/fa";

export default function Register() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // Roles that do NOT require a department (college-wide authority)
  const NO_DEPT_ROLES = ["Principal", "Admin", "NSSOfficer", "NCCOfficer", "CSICoordinator", "IEEECoordinator", "SAECoordinator", "Bursar"];

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "Student",
    department: "CSE",
  });

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      setError("Please fill out all required fields.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      await API.post("/auth/register", form);
      alert("Account Created Successfully");
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
        {/* BRAND */}
        <div className="flex flex-col items-center mb-6">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl mb-3">
            <FaUniversity className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Create Account</h2>
          <p className="text-slate-400 text-sm mt-1">Get started with CampusEase portal</p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        {/* FORM */}
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
              Full Name
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <FaUser className="w-3.5 h-3.5" />
              </span>
              <input
                name="name"
                type="text"
                placeholder="Jane Doe"
                onChange={handleChange}
                value={form.name}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <FaEnvelope className="w-3.5 h-3.5" />
              </span>
              <input
                name="email"
                type="email"
                placeholder="jane@college.edu"
                onChange={handleChange}
                value={form.email}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <FaLock className="w-3.5 h-3.5" />
              </span>
              <input
                name="password"
                type="password"
                placeholder="••••••••"
                onChange={handleChange}
                value={form.password}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                Role
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                  <FaUsers className="w-3.5 h-3.5" />
                </span>
                <select
                  name="role"
                  onChange={handleChange}
                  value={form.role}
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition bg-white"
                >
                   <option value="Student">Student</option>
                   <option value="Faculty">Faculty</option>
                   <option value="HOD">Head of Department (HOD)</option>
                   <option value="Principal">Principal</option>
                   <option value="NSSOfficer">NSS Program Officer</option>
                   <option value="NCCOfficer">NCC Program Officer</option>
                   <option value="CSICoordinator">CSI Coordinator</option>
                   <option value="IEEECoordinator">IEEE Coordinator</option>
                   <option value="SAECoordinator">SAE Coordinator</option>
                   <option value="Bursar">Bursar / Finance Officer</option>
                   <option value="Admin">System Administrator</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                Department
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                  <FaBuilding className="w-3.5 h-3.5" />
                </span>
                <select
                   name="department"
                   onChange={handleChange}
                   value={NO_DEPT_ROLES.includes(form.role) ? "" : form.department}
                   disabled={NO_DEPT_ROLES.includes(form.role)}
                   className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition bg-white disabled:bg-slate-100 disabled:text-slate-400"
                 >
                   {NO_DEPT_ROLES.includes(form.role) ? (
                     <option value="">Institution-Wide</option>
                   ) : (
                     <>
                       <option value="CSE">CSE</option>
                       <option value="ECE">ECE</option>
                       <option value="EEE">EEE</option>
                       <option value="MECH">MECH</option>
                     </>
                   )}
                 </select>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold rounded-xl text-sm transition shadow-md shadow-indigo-600/10 flex items-center justify-center gap-2 mt-4"
          >
            {loading ? (
              <>
                <FaSpinner className="w-4 h-4 animate-spin" /> Creating account...
              </>
            ) : (
              "Create Account"
            )}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{" "}
          <Link to="/" className="font-bold text-indigo-600 hover:text-indigo-700 transition">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}