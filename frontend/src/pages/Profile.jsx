// frontend/src/pages/Profile.jsx
import { useRef, useState, useEffect } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import API from "../api/axios";
import { FaUserCircle, FaEnvelope, FaBuilding, FaUserTag, FaSignature, FaEraser, FaCheck } from "react-icons/fa";

export default function Profile() {
  const { user, token, login, logout } = useAuth();
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureMode, setSignatureMode] = useState("draw"); // "draw" or "text"
  const [textSeal, setTextSeal] = useState("");
  const [currentSignature, setCurrentSignature] = useState("");
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    if (user) {
      setCurrentSignature(user.signature || "");
      
      // Seed default textual seal if empty
      const seal = `Digitally Certified by ${user.name} [${user.role}] • ID: ${user._id?.substring(0, 8)?.toUpperCase()} • CampusEase Security Seal`;
      setTextSeal(seal);
    }
  }, [user]);

  if (!user) return null;

  const isDepartmentVisible = user.role !== "Principal" && user.role !== "Admin";

  // --- HTML5 Canvas Signature Drawing Logic ---
  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    
    // Support both Mouse and Mobile Touch coordinates
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.strokeStyle = "#1e293b"; // Charcoal Slate-800 color
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  // Convert canvas to image or compile text seal and post to profile
  const handleSaveSignature = async () => {
    try {
      setUpdating(true);
      setMessage({ type: "", text: "" });
      let signaturePayload = "";

      if (signatureMode === "draw") {
        const canvas = canvasRef.current;
        if (!canvas) return;

        // ─── BLANK CANVAS DETECTION ───────────────────────
        // Check if the user actually drew anything.
        // getImageData returns pixel data. A blank canvas has
        // all alpha (opacity) values = 0 (transparent).
        const ctx = canvas.getContext("2d");
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixelData = imageData.data; // [R, G, B, A, R, G, B, A, ...]
        const hasContent = pixelData.some((channel, idx) => {
          // Check alpha channel (every 4th byte, starting at index 3)
          return idx % 4 === 3 && channel > 0;
        });

        if (!hasContent) {
          setMessage({
            type: "error",
            text: "Canvas is empty! Please draw your signature before saving, or switch to 'Cryptographic Text Seal' mode.",
          });
          setUpdating(false);
          return;
        }

        // Convert to Base64 PNG image
        signaturePayload = canvas.toDataURL("image/png");
      } else {
        if (!textSeal.trim()) {
          setMessage({ type: "error", text: "Text Seal description cannot be empty." });
          setUpdating(false);
          return;
        }
        signaturePayload = `TEXT_SEAL:${textSeal}`;
      }

      const res = await API.put("/user/profile", { signature: signaturePayload });
      
      // Update AuthContext user session so other dashboards reflect signature change immediately
      const updatedUser = { ...user, signature: signaturePayload };
      login(token, updatedUser);

      setCurrentSignature(signaturePayload);
      setMessage({ type: "success", text: "Digital signature configured successfully." });
    } catch (err) {
      console.error(err);
      setMessage({ type: "error", text: "Failed to update digital signature." });
    } finally {
      setUpdating(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto mt-6 pb-12">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-800">My Profile</h2>
          <p className="text-slate-500 text-sm font-medium">Manage account details and signature authorization credentials.</p>
        </div>

        {message.text && (
          <div
            className={`mb-6 p-4 rounded-xl border text-sm font-semibold transition ${
              message.type === "success"
                ? "bg-emerald-50 border-emerald-100 text-emerald-700"
                : "bg-rose-50 border-rose-100 text-rose-700"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          
          {/* Left Panel: Profile Badge card */}
          <div className="md:col-span-1 bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 flex flex-col items-center border-b border-slate-100 bg-slate-50/50">
              <FaUserCircle className="w-20 h-20 text-indigo-500" />
              <h3 className="mt-3 text-lg font-bold text-slate-800 text-center">{user.name}</h3>
              <span className="mt-1 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold uppercase tracking-wider">
                {user.role}
              </span>
            </div>
            
            <div className="p-4 space-y-4 text-sm">
              <div className="flex items-center gap-3">
                <FaEnvelope className="text-slate-400 shrink-0" size={16} />
                <span className="text-slate-600 line-clamp-1">{user.email}</span>
              </div>
              
              {isDepartmentVisible && (
                <div className="flex items-center gap-3">
                  <FaBuilding className="text-slate-400 shrink-0" size={16} />
                  <span className="text-slate-600">Dept: {user.department || "General"}</span>
                </div>
              )}

              <div className="flex items-center gap-3">
                <FaUserTag className="text-slate-400 shrink-0" size={16} />
                <span className="text-slate-600">{user.role} Authority</span>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/30">
              <button
                onClick={logout}
                className="w-full py-2 bg-rose-50 text-rose-600 font-semibold rounded-lg text-xs hover:bg-rose-100 transition"
              >
                Sign Out Account
              </button>
            </div>
          </div>

          {/* Right Panel: Digital Signature Setup */}
          {user.role !== "Student" && (
            <div className="md:col-span-2 bg-white rounded-xl shadow-sm border border-slate-100 p-6 space-y-6">
              
              <div>
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <FaSignature className="text-indigo-500" /> Secure Digital Signature
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Configure your digital signature. This seal will be stamped onto student documents upon approval.
                </p>
              </div>

              {/* Display Current Configured Signature */}
              {currentSignature && (
                <div className="border border-slate-150 rounded-xl p-4 bg-slate-50/50">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Current Active Signature Seal
                  </span>
                  
                  {currentSignature.startsWith("TEXT_SEAL:") ? (
                    <div className="border border-indigo-200 border-dashed bg-white p-3 rounded-lg text-xs font-serif text-indigo-700 text-center font-bold tracking-wide italic shadow-sm">
                      {currentSignature.replace("TEXT_SEAL:", "")}
                    </div>
                  ) : (
                    <div className="bg-white p-3 border border-slate-200 rounded-lg flex justify-center shadow-sm">
                      <img
                        src={currentSignature}
                        alt="Configured Digital Signature"
                        className="max-h-16 object-contain"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Signature configuration mode select */}
              <div className="flex border-b border-slate-150 gap-4">
                <button
                  type="button"
                  onClick={() => setSignatureMode("draw")}
                  className={`pb-2 text-xs font-bold uppercase tracking-wider transition ${
                    signatureMode === "draw"
                      ? "border-b-2 border-indigo-500 text-indigo-600"
                      : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  Draw Signature
                </button>
                <button
                  type="button"
                  onClick={() => setSignatureMode("text")}
                  className={`pb-2 text-xs font-bold uppercase tracking-wider transition ${
                    signatureMode === "text"
                      ? "border-b-2 border-indigo-500 text-indigo-600"
                      : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  Cryptographic Text Seal
                </button>
              </div>

              {signatureMode === "draw" ? (
                /* Draw Pad Canvas Area */
                <div className="space-y-3">
                  <div className="relative border border-slate-200 bg-white rounded-xl overflow-hidden cursor-crosshair">
                    <canvas
                      ref={canvasRef}
                      width={450}
                      height={180}
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                      className="w-full bg-slate-50/20"
                    />
                  </div>
                  <div className="flex justify-between items-center text-xs text-slate-400">
                    <span>Draw with mouse or trackpad inside drawing board.</span>
                    <button
                      type="button"
                      onClick={clearCanvas}
                      className="flex items-center gap-1 text-slate-500 hover:text-rose-600 font-semibold transition"
                    >
                      <FaEraser /> Clear Drawing
                    </button>
                  </div>
                </div>
              ) : (
                /* Text Seal Editor Panel */
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Typographic Digital Seal Text
                  </label>
                  <input
                    type="text"
                    value={textSeal}
                    onChange={(e) => setTextSeal(e.target.value)}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-semibold"
                  />
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    This seal is combined with college credentials and cryptographic dates.
                  </p>
                </div>
              )}

              {/* Action Save Button */}
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveSignature}
                  disabled={updating}
                  className="flex items-center gap-1.5 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white font-semibold rounded-lg text-sm transition shadow-sm"
                >
                  {updating ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <FaCheck /> Configure Signature Seal
                    </>
                  )}
                </button>
              </div>

            </div>
          )}

        </div>
      </div>
    </DashboardLayout>
  );
}
