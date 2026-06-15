// frontend/src/pages/CreateRequest.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/axios";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import PDFPreviewModal from "../components/PDFPreviewModal";
import { IoDocumentAttachOutline, IoCreateOutline, IoCloudUploadOutline } from "react-icons/io5";

const REQUEST_TYPES = [
  "Internship",
  "Duty Leave",
  "NSS Duty Leave",
  "NCC Duty Leave",
  "CSI Duty Leave",
  "IEEE Duty Leave",
  "SAE Duty Leave",
  "NSS Event",
  "NCC Event",
  "IEEE Event",
  "CSI Event",
  "SAE Event",
  "Hall Booking",
  "Meeting Request",
];

const DEPARTMENTS = ["CSE", "ECE", "EEE", "MECH"];

export default function CreateRequest() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submissionMode, setSubmissionMode] = useState("upload"); // "upload" or "template"

  // Base Form
  const [form, setForm] = useState({
    title: "",
    description: "",
    requestType: "Duty Leave",
    department: user?.department || "CSE",
    priority: "Normal",
    admissionNumber: "",
  });

  // Manual File Upload State
  const [selectedFile, setSelectedFile] = useState(null);

  // Template Data State
  const [templateData, setTemplateData] = useState({
    subject: "",
    body: "",
    recipient: `The Head of Department, ${user?.department || "CSE"} Dept`,
  });

  // Preview Modal Toggle
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleTemplateChange = (e) => {
    setTemplateData({
      ...templateData,
      [e.target.name]: e.target.value,
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Client-side Security Validation
    if (file.type !== "application/pdf") {
      setError("Security Validation: Only PDF documents are allowed.");
      setSelectedFile(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Security Validation: Document size must not exceed 5MB.");
      setSelectedFile(null);
      return;
    }

    setError("");
    setSelectedFile(file);
  };

  // Unified Request Submit
  const executeSubmission = async (fileToSubmit) => {
    if (!fileToSubmit) {
      setError("Please attach or generate a backing PDF document.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const formData = new FormData();
      formData.append("title", form.title);
      formData.append("description", form.description);
      formData.append("requestType", form.requestType);
      formData.append("department", form.department);
      formData.append("priority", form.priority);
      formData.append("admissionNumber", form.admissionNumber);
      formData.append("letterFile", fileToSubmit);

      // If template generated, append template variables
      if (submissionMode === "template") {
        formData.append("templateSubject", templateData.subject);
        formData.append("templateBody", templateData.body);
        formData.append("templateRecipient", templateData.recipient);
        formData.append("templateDateOfEvent", new Date().toISOString());
      }

      await API.post("/request/create", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      navigate("/student");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to submit request.");
    } finally {
      setLoading(false);
      setIsPreviewOpen(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim() || !form.description.trim()) {
      setError("Please fill out the basic request title and brief description.");
      return;
    }

    if (submissionMode === "upload") {
      if (!selectedFile) {
        setError("Please select a backing PDF document to upload.");
        return;
      }
      await executeSubmission(selectedFile);
    } else {
      // Open preview before submission
      if (!templateData.subject.trim() || !templateData.body.trim()) {
        setError("Please complete the Subject and Body of your letterhead template.");
        return;
      }
      setIsPreviewOpen(true);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto mt-6 pb-12">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-800">Submit Permission Request</h2>
          <p className="text-slate-500 text-sm">
            Create an official college request. It will go through document verification and workflow approval.
          </p>
        </div>

        {/* Submission Mode Toggle */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <button
            type="button"
            onClick={() => {
              setSubmissionMode("upload");
              setError("");
            }}
            className={`flex items-center justify-center gap-2 p-4 rounded-xl border text-sm font-semibold transition ${
              submissionMode === "upload"
                ? "bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <IoDocumentAttachOutline size={20} />
            Upload Backing PDF
          </button>
          
          <button
            type="button"
            onClick={() => {
              setSubmissionMode("template");
              setError("");
            }}
            className={`flex items-center justify-center gap-2 p-4 rounded-xl border text-sm font-semibold transition ${
              submissionMode === "template"
                ? "bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <IoCreateOutline size={20} />
            Use Template Generator
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          {error && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-lg text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-6">
            {/* Common Request Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-3">
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Brief Request Title
                </label>
                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Duty Leave for Hackathon at IIT-B"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Request Type (Determines Workflow)
                </label>
                <select
                  name="requestType"
                  value={form.requestType}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition text-sm"
                >
                  {REQUEST_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Your Department
                </label>
                <select
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition text-sm"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Admission Number
                </label>
                <input
                  type="text"
                  name="admissionNumber"
                  value={form.admissionNumber}
                  onChange={handleChange}
                  placeholder="e.g. SJC22CS050"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Brief Description / Details
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={3}
                placeholder="Write a summary of the request details..."
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition text-sm resize-none"
                required
              />
            </div>

            {/* Mode-Specific Upload Panel */}
            {submissionMode === "upload" ? (
              <div className="border-2 border-dashed border-slate-200 hover:border-indigo-500 rounded-xl p-8 text-center transition bg-slate-50/50">
                <input
                  type="file"
                  id="pdf-upload"
                  accept=".pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                
                <label htmlFor="pdf-upload" className="cursor-pointer flex flex-col items-center justify-center">
                  <IoCloudUploadOutline className="text-slate-400 mb-3" size={48} />
                  
                  {selectedFile ? (
                    <div>
                      <p className="text-sm font-bold text-slate-700">{selectedFile.name}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Size: {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <span className="inline-block mt-3 px-3 py-1 bg-indigo-50 text-indigo-600 text-xs font-semibold rounded-full border border-indigo-100">
                        Replace File
                      </span>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-semibold text-slate-700">Click to upload document PDF</p>
                      <p className="text-xs text-slate-400 mt-1">Maximum size limit: 5MB (PDF only)</p>
                    </div>
                  )}
                </label>
              </div>
            ) : (
              /* Template Fields Panel */
              <div className="space-y-4 border border-slate-200 rounded-xl p-5 bg-slate-50/30">
                <h4 className="text-sm font-bold text-slate-800 border-b pb-2 mb-3">Letter Content Details</h4>
                
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Recipient Designation
                  </label>
                  <input
                    type="text"
                    name="recipient"
                    value={templateData.recipient}
                    onChange={handleTemplateChange}
                    placeholder="e.g. The Head of Department"
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition text-sm bg-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Formal Subject Line
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={templateData.subject}
                    onChange={handleTemplateChange}
                    placeholder="e.g. Permission request for attending TechFest Hackathon"
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition text-sm bg-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Letter Body Content
                  </label>
                  <textarea
                    name="body"
                    value={templateData.body}
                    onChange={handleTemplateChange}
                    rows={6}
                    placeholder="Write your formal request content body here. Make sure to detail dates, reasons, and event info..."
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition text-sm resize-none bg-white"
                  />
                </div>
              </div>
            )}

            {/* Bottom Actions */}
            <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => navigate("/student")}
                className="px-5 py-2 text-slate-600 hover:bg-slate-50 border border-slate-200 font-semibold rounded-lg text-sm transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold rounded-lg text-sm transition shadow-sm"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : submissionMode === "template" ? (
                  "Preview Letter & Submit"
                ) : (
                  "Submit Request"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Dynamic PDF Letter Previewer */}
      <PDFPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        onSubmit={executeSubmission}
        studentName={user?.name || "Student"}
        department={form.department}
        admissionNumber={form.admissionNumber}
        subject={templateData.subject}
        body={templateData.body}
        recipient={templateData.recipient}
      />
    </DashboardLayout>
  );
}
