import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import Signup from "./pages/Signup";
import Admin from "./pages/Admin";
import UserAttendance from "./pages/UserAttendance";
import Profile from "./pages/Profile";
import StudentDashboard from "./pages/StudentDashboard";
import StaffDashboard from "./pages/StaffDashboard";
import StudentProfile from "./pages/StudentProfile";
import StaffProfile from "./pages/StaffProfile";
import SeedSamplePage from "./pages/SeedData";
import SeedData from "./components/SeedData";
import FixDataPage from "./pages/FixDataPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student-profile"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff-profile"
        element={
          <ProtectedRoute allowedRoles={["staff"]}>
            <StaffProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student-dashboard"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff-dashboard"
        element={
          <ProtectedRoute allowedRoles={["staff"]}>
            <StaffDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seed-sample-data"
        element={
          <ProtectedRoute allowedRoles={["staff"]}>
            <SeedSamplePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seed"
        element={
          <ProtectedRoute allowedRoles={["staff"]}>
            <SeedData />
          </ProtectedRoute>
        }
      />
      <Route
        path="/fix-data"
        element={
          <ProtectedRoute>
            <FixDataPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requireAdmin>
            <Admin />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/:uid"
        element={
          <ProtectedRoute requireAdmin>
            <UserAttendance />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
