import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./LandingPage";
import Login from "./components/Login";
import Signup from "./components/Signup";
import AdminDashboard from "./components/admin/AdminDashboard";
import TeacherDashboard from "./components/teacher/TeacherDashboard";
import StudentDashboard from "./components/student/StudentDashboard";
import StudentLayout from "./components/student/StudentLayout";
import Assignments from "./components/student/Assignments";
import Videos from "./components/student/Videos";
import Quizzes from "./components/student/Quizzes";
import Chat from "./components/student/Chat";
import GroupChat from "./components/student/GroupChat";
import UnifiedChat from "./components/student/UnifiedChat";
import Store from "./components/student/Store";
import PaymentCallback from "./components/student/PaymentCallback";
import Leaderboard from "./components/student/Leaderboard";
import MyGrades from "./components/student/MyGrades";
import ProtectedRoute from "./components/ProtectedRoute";

function AuthRoute({ children }) {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  if (token && user?.role) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'teacher') return <Navigate to="/teacher" replace />;
    return <Navigate to="/student" replace />;
  }
  return children;
}

// Wraps a student page with the sidebar layout
function SL({ children, hideTopbar }) {
  return (
    <ProtectedRoute allowedRoles={['student']}>
      <StudentLayout hideTopbar={hideTopbar}>{children}</StudentLayout>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<AuthRoute><LandingPage /></AuthRoute>} />
        <Route path="/login"  element={<AuthRoute><Login /></AuthRoute>} />
        <Route path="/signup" element={<AuthRoute><Signup /></AuthRoute>} />

        <Route path="/admin/*"
          element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />

        <Route path="/teacher/*"
          element={<ProtectedRoute allowedRoles={['teacher']}><TeacherDashboard /></ProtectedRoute>} />

        {/* Student routes — all wrapped with sidebar layout */}
        <Route path="/student"
          element={<ProtectedRoute allowedRoles={['student']}><StudentDashboard /></ProtectedRoute>} />

        <Route path="/student/assignments"
          element={<SL><Assignments /></SL>} />

        <Route path="/student/videos"
          element={<SL hideTopbar><Videos /></SL>} />

        <Route path="/student/quizzes"
          element={<SL><Quizzes /></SL>} />

        <Route path="/student/chat"
          element={<SL hideTopbar><UnifiedChat /></SL>} />

        <Route path="/student/store"
          element={<SL><Store /></SL>} />

        <Route path="/student/store/payment-callback"
          element={<SL><PaymentCallback /></SL>} />

        <Route path="/student/leaderboard"
          element={<SL><Leaderboard /></SL>} />

        <Route path="/student/grades"
          element={<SL><MyGrades /></SL>} />
      </Routes>
    </Router>
  );
}

export default App;