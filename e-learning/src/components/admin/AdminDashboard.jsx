import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Sidebar from '../Sidebar';
import NotificationBell from '../NotificationBell';
import AdminHome from './AdminHome';
import ManageUsers from './ManageUsers';
import ManageStore from './ManageStore';
import ManageSchool from './ManageSchool';
import BulkImport from './BulkImport';
import '../Dashboard.css';
import './Admin.css';

const NAV = [
  { path: '/admin',        icon: '🏠', label: 'Dashboard',       exact: true },
  { path: '/admin/school', icon: '🏫', label: 'School Structure' },
  { path: '/admin/users',  icon: '👥', label: 'Users' },
  { path: '/admin/import', icon: '📥', label: 'Bulk Import' },
  { path: '/admin/store',  icon: '📚', label: 'Store' },
];

const PAGE_TITLES = {
  '/admin':        'Admin Dashboard',
  '/admin/school': 'School Structure',
  '/admin/users':  'User Management',
  '/admin/import': 'Bulk Import',
  '/admin/store':  'Store Management',
};

export default function AdminDashboard() {
  const location = useLocation();

  const pageTitle = Object.entries(PAGE_TITLES)
    .reverse()
    .find(([path]) => location.pathname.startsWith(path))?.[1] || 'Dashboard';

  return (
    <div className="dashboard">
      <Sidebar role="admin" navItems={NAV} />

      <div className="dashboard-main">
        <div className="topbar">
          <div className="topbar-left">
            <span className="topbar-title">{pageTitle}</span>
          </div>
          <div className="topbar-right">
            <NotificationBell />
          </div>
        </div>

        <Routes>
          <Route path="/"       element={<AdminHome />} />
          <Route path="/school" element={<ManageSchool />} />
          <Route path="/users"  element={<ManageUsers />} />
          <Route path="/import" element={<BulkImport />} />
          <Route path="/store"  element={<ManageStore />} />
        </Routes>
      </div>
    </div>
  );
}
