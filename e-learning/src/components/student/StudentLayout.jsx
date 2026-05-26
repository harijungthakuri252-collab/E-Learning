import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../Sidebar';
import NotificationBell from '../NotificationBell';
import '../Dashboard.css';

const NAV = [
  { path: '/student',             icon: '🏠', label: 'Home',        exact: true },
  { path: '/student/assignments', icon: '📝', label: 'Assignments' },
  { path: '/student/videos',      icon: '🎥', label: 'Videos' },
  { path: '/student/quizzes',     icon: '❓', label: 'Quizzes' },
  { path: '/student/chat',        icon: '💬', label: 'Chat' },
  { path: '/student/store',       icon: '📚', label: 'Store' },
  { path: '/student/grades',      icon: '📊', label: 'My Grades' },
  { path: '/student/leaderboard', icon: '🏆', label: 'Leaderboard' },
];

const PAGE_TITLES = {
  '/student/assignments': 'Assignments',
  '/student/videos':      'Video Tutorials',
  '/student/quizzes':     'Quizzes',
  '/student/chat':        'Chat',
  '/student/store':       'Store',
  '/student/grades':      'My Grades',
  '/student/leaderboard': 'Leaderboard',
  '/student':             'Dashboard',
};

export default function StudentLayout({ children, hideTopbar }) {
  const location = useLocation();

  // Read synchronously — no delay on initial render
  const [examActive, setExamActive] = useState(
    () => location.pathname === '/student/quizzes' && !!localStorage.getItem('active_exam')
  );

  useEffect(() => {
    if (location.pathname !== '/student/quizzes') {
      setExamActive(false);
      return;
    }

    // Check immediately on mount / path change
    setExamActive(!!localStorage.getItem('active_exam'));

    // Then poll every 200ms to catch exam start/end within the same tab
    // (localStorage 'storage' event only fires for OTHER tabs)
    const id = setInterval(() => {
      setExamActive(!!localStorage.getItem('active_exam'));
    }, 200);

    return () => clearInterval(id);
  }, [location.pathname]);

  const pageTitle = Object.entries(PAGE_TITLES)
    .sort((a, b) => b[0].length - a[0].length)
    .find(([path]) => location.pathname.startsWith(path))?.[1] || 'Dashboard';

  // During an active exam — render children fullscreen with no sidebar/topbar
  if (examActive) {
    return <>{children}</>;
  }

  return (
    <div className="dashboard">
      <Sidebar role="student" navItems={NAV} />
      <div className="dashboard-main">
        {!hideTopbar && (
          <div className="topbar">
            <div className="topbar-left">
              <span className="topbar-title">{pageTitle}</span>
            </div>
            <div className="topbar-right">
              <NotificationBell />
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
