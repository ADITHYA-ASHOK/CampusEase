// frontend/src/components/PDFPreviewModal.jsx
import React, { useRef, useState } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import LetterTemplate from "./LetterTemplate";
import { IoCloseOutline, IoCheckmarkCircleOutline } from "react-icons/io5";

export default function PDFPreviewModal({
  isOpen,
  onClose,
  onSubmit,
  studentName,
  department,
  admissionNumber,
  subject,
  body,
  recipient,
}) {
  const [generating, setGenerating] = useState(false);
  const letterRef = useRef(null);

  if (!isOpen) return null;

  const handleGenerateAndSubmit = async () => {
    try {
      setGenerating(true);
      // Select the letter element
      const element = document.getElementById("letter-template-capture");
      if (!element) {
        throw new Error("Template container not found in DOM");
      }

      // Capture element as canvas with high resolution
      const canvas = await html2canvas(element, {
        scale: 2, // Retain sharp fonts
        useCORS: true,
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.95);

      // Create PDF matching A4 dimensions (Portrait)
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 210; // A4 width in mm
      const pageHeight = 295; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, "JPEG", 0, 0, imgWidth, imgHeight);

      // Convert PDF to Blob
      const pdfBlob = pdf.output("blob");
      
      // Create File object to pass to upload form
      const pdfFile = new File([pdfBlob], `${Date.now()}-generated-letter.pdf`, {
        type: "application/pdf",
      });

      // Submit PDF + variables
      await onSubmit(pdfFile);
      setGenerating(false);
    } catch (err) {
      console.error("PDF Compilation Error:", err);
      alert("Failed to compile official PDF letter. Please review input formatting.");
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative bg-slate-50 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl border border-slate-200">
        
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-white rounded-t-2xl">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Official Permission Letter Preview</h3>
            <p className="text-xs text-slate-500">Review your generated letter template before final submission.</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
          >
            <IoCloseOutline size={22} />
          </button>
        </div>

        {/* Scrollable Document Container */}
        <div className="flex-1 overflow-y-auto p-6 flex justify-center bg-slate-200/50">
          <div className="scale-75 md:scale-100 origin-top transform-gpu">
            <LetterTemplate
              studentName={studentName}
              department={department}
              admissionNumber={admissionNumber}
              subject={subject}
              body={body}
              recipient={recipient}
            />
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-white rounded-b-2xl">
          <button
            onClick={onClose}
            disabled={generating}
            className="px-5 py-2 border border-slate-300 text-slate-600 font-semibold rounded-lg text-sm hover:bg-slate-50 transition"
          >
            Go Back & Edit
          </button>
          
          <button
            onClick={handleGenerateAndSubmit}
            disabled={generating}
            className="flex items-center gap-1.5 px-6 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-semibold rounded-lg text-sm transition shadow-sm"
          >
            {generating ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Compiling PDF...
              </>
            ) : (
              <>
                <IoCheckmarkCircleOutline size={18} />
                Confirm & Submit Request
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
