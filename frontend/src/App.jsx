import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import StudentDashboard from "./pages/StudentDashboard";
import ApprovalDashboard from "./pages/ApprovalDashboard";
import CreateRequest from "./pages/CreateRequest";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import VerificationDashboard from "./pages/VerificationDashboard";
import VerifyRequest from "./pages/VerifyRequest";

// Protected Route Guard
function ProtectedRoute({ children, allowedRoles }) {
  const { user, token } = useAuth();

  if (!token || !user) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === "Student" ? "/student" : "/approval"} replace />;
  }

  return children;
}

// Public Route Guard (Redirect if logged in)
function PublicRoute({ children }) {
  const { user, token } = useAuth();

  if (token && user) {
    return <Navigate to={user.role === "Student" ? "/student" : "/approval"} replace />;
  }

  return children;
}

function AppContent() {
  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      {/* Student routes */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={["Student"]}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/create-request"
        element={
          <ProtectedRoute allowedRoles={["Student"]}>
            <CreateRequest />
          </ProtectedRoute>
        }
      />

      {/* Approver routes */}
      <Route
        path="/approval"
        element={
          <ProtectedRoute allowedRoles={["Faculty", "HOD", "Principal", "NSSOfficer", "NCCOfficer", "CSICoordinator", "IEEECoordinator", "SAECoordinator", "Bursar", "Admin"]}>
            <ApprovalDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/verification"
        element={
          <ProtectedRoute allowedRoles={["Faculty", "Admin"]}>
            <VerificationDashboard />
          </ProtectedRoute>
        }
      />

      {/* Shared protected routes */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      {/* Public QR Verification route */}
      <Route
        path="/verify-request/:id"
        element={<VerifyRequest />}
      />

      {/* Fallback redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;