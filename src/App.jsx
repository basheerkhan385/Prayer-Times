
import { Routes, Route, Navigate } from "react-router-dom";

import Home from "./pages/Home";
import ImamLogin from "./pages/ImamLogin";
import ImamDashboard from "./pages/ImamDashboard";

import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <Routes>

      {/* Public Page */}
      <Route path="/" element={<Home />} />

      {/* Imam Login */}
      <Route path="/imam/login" element={<ImamLogin />} />

      {/* Protected Imam Dashboard */}
      <Route
        path="/imam/dashboard"
        element={
          <ProtectedRoute>
            <ImamDashboard />
          </ProtectedRoute>
        }
      />

      {/* Unknown Routes */}
      <Route path="*" element={<Navigate to="/" replace />} />

    </Routes>
  );
}

export default App;
