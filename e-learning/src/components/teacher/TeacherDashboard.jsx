import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from '../Sidebar';
import NotificationBell from '../NotificationBell';
import TeacherHome from './TeacherHome';
import ManageAssignments from './ManageAssignments';
import ManageVideos from './ManageVideos';
import ManageQuizzes from './ManageQuizzes';
import TeacherChat from './TeacherChat';
import ClassProgress from './ClassProgress';
import '../Dashboard.css';
import './Teacher.css';

const NAV = [
  { path: '/teacher',             icon: '🏠', label: 'Home',        exact: true },
  { path: '/teacher/assignments', icon: '📝', label: 'Assignments' },
  { path: '/teacher/videos',      icon: '🎥', label: 'Videos' },
  { path: '/teacher/quizzes',     icon: '❓', label: 'Quizzes' },
  { path: '/teacher/progress',    icon: '📈', label: 'Class Progress' },
  { path: '/teacher/chat',        icon: '💬', label: 'Messages' },
];

const PAGE_TITLES = {
  '/teacher':             'Dashboard',
  '/teacher/assignments': 'Assignments',
  '/teacher/videos':      'Videos',
  '/teacher/quizzes':     'Quizzes',
  '/teacher/progress':    'Class Progress',
  '/teacher/chat':        'Messages',
};

export default function TeacherDashboard() {
  const [teacher, setTeacher] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    setTeacher(user);
  }, []);

  const pageTitle = Object.entries(PAGE_TITLES)
    .reverse()
    .find(([path]) => location.pathname.startsWith(path))?.[1] || 'Dashboard';

  return (
    <div className="dashboard">
      <Sidebar role="teacher" navItems={NAV} />

      <div className="dashboard-main">
        {/* Top bar */}
        <div className="topbar">
          <div className="topbar-left">
            <span className="topbar-title">{pageTitle}</span>
          </div>
          <div className="topbar-right">
            <NotificationBell />
          </div>
        </div>

        <Routes>
          <Route path="/"            element={<TeacherHome teacher={teacher} />} />
          <Route path="/assignments" element={<ManageAssignments />} />
          <Route path="/videos"      element={<ManageVideos />} />
          <Route path="/quizzes"     element={<ManageQuizzes />} />
          <Route path="/progress"    element={<ClassProgress />} />
          <Route path="/chat"        element={<TeacherChat />} />
        </Routes>
      </div>
    </div>
  );
}
