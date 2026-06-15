// frontend/src/components/LetterTemplate.jsx
import React from "react";

export default function LetterTemplate({
  studentName,
  department,
  admissionNumber = "N/A",
  recipient = "The Head of Department",
  subject,
  body,
  date = new Date().toLocaleDateString(),
}) {
  return (
    <div
      id="letter-template-capture"
      className="bg-white p-10 font-serif text-slate-800 shadow-lg border border-slate-200 mx-auto"
      style={{
        width: "794px", // Standard A4 width at 96 DPI
        minHeight: "1123px", // Standard A4 height at 96 DPI
        boxSizing: "border-box",
      }}
    >
      {/* Official Letterhead Header */}
      <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-8">
        <div className="flex items-center gap-4">
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/2/25/SJCET-LOGO.png"
            alt="SJCET Logo"
            className="w-16 h-16 object-contain"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
          <div className="text-left">
            <h1 className="text-xl font-bold tracking-wide text-slate-900 font-serif leading-none">
              ST. JOSEPH'S
            </h1>
            <p className="text-xs font-bold text-slate-800 tracking-wide font-serif mt-0.5 leading-none">
              COLLEGE OF ENGINEERING AND TECHNOLOGY,
            </p>
            <p className="text-[10px] font-semibold text-slate-600 tracking-widest italic mt-0.5 leading-none">
              - PALAI -
            </p>
            <div className="w-full h-[1px] bg-slate-300 my-1"></div>
            <p className="text-[9px] uppercase text-indigo-900 tracking-widest font-sans font-extrabold leading-none">
              AUTONOMOUS
            </p>
          </div>
        </div>
        <div className="text-right text-[10px] text-slate-500 font-sans leading-relaxed">
          <p className="font-semibold text-slate-700">Choondacherry P.O., Palai</p>
          <p>Kottayam, Kerala - 686579</p>
          <p>www.sjcetpalai.ac.in</p>
        </div>
      </div>

      {/* Letter Details */}
      <div className="flex justify-between items-start mb-6 text-sm">
        <div>
          <span className="font-bold">Date:</span> {date}
        </div>
      </div>

      {/* From Section */}
      <div className="mb-6 text-sm">
        <h3 className="font-bold text-slate-900 mb-1">From:</h3>
        <p className="capitalize">{studentName}</p>
        <p>Admission No: {admissionNumber}</p>
        <p>Department of {department}</p>
        <p>St. Joseph's College of Engineering and Technology, Palai</p>
      </div>

      {/* To Section */}
      <div className="mb-6 text-sm">
        <h3 className="font-bold text-slate-900 mb-1">To:</h3>
        <p className="font-semibold">{recipient}</p>
        <p>St. Joseph's College of Engineering and Technology, Palai</p>
      </div>

      {/* Subject Section */}
      <div className="mb-6 text-sm font-bold border-y border-dashed border-slate-300 py-2">
        <span>SUBJECT: </span>
        <span className="uppercase tracking-wide">{subject || "Request for Permission"}</span>
      </div>

      {/* Salutation */}
      <div className="text-sm mb-4">
        <p>Respected Sir/Madam,</p>
      </div>

      {/* Body Section */}
      <div className="text-sm leading-relaxed text-justify mb-12 indent-8" style={{ whiteSpace: "pre-wrap" }}>
        {body || "Please insert your permission request body details here..."}
      </div>

      {/* Footer / Signature Area */}
      <div className="flex justify-between items-end mt-16 text-sm">
        <div>
          <p className="font-bold mb-8">Approved By:</p>
          <div className="border-t border-slate-400 w-40 pt-1 text-xs text-slate-500 text-center">
            Verification Stamp / Signature
          </div>
        </div>
        
        <div className="text-right">
          <p className="font-bold mb-12">Sincerely,</p>
          <p className="capitalize font-semibold">{studentName}</p>
          <p className="text-xs text-slate-500">Student Applicant</p>
        </div>
      </div>
    </div>
  );
}
