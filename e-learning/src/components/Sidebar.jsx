import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import NotificationBell from './NotificationBell';
import DarkModeToggle from './DarkModeToggle';
import './Dashboard.css';

export default function Sidebar({ role, navItems, title, accentColor }) {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const u = JSON.parse(localStorage.getItem('user') || '{}');
    setUser(u);
  }, []);

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to sign out?')) {
      localStorage.clear();
      navigate('/login', { replace: true });
    }
  };

  const isActive = (path, exact) =>
    exact ? location.pathname === path : location.pathname.startsWith(path);

  const initials = (name) =>
    name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  const roleColors = {
    student: { accent: '#2563eb', label: 'Student Portal' },
    teacher: { accent: '#7c3aed', label: 'Teacher Portal' },
    admin:   { accent: '#0f172a', label: 'Admin Portal' },
  };
  const rc = roleColors[role] || roleColors.student;

  return (
    <>
      {/* Mobile toggle */}
      <button className="sidebar-toggle" onClick={() => setOpen(o => !o)} aria-label="Toggle menu">
        {open ? '✕' : '☰'}
      </button>

      {/* Overlay */}
      <div
        className={`sidebar-overlay ${open ? 'open' : ''}`}
        onClick={() => setOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo" onClick={() => { navigate(`/${role}`); setOpen(false); }} style={{ cursor: 'pointer' }}>
          <div className="sidebar-logo-icon">🎓</div>
          <div>
            <div className="sidebar-logo-text">My School</div>
            <div className="sidebar-logo-role">{rc.label}</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Navigation</div>
          {navItems.map(item => (
            <button
              key={item.path}
              className={`sidebar-nav-item ${isActive(item.path, item.exact) ? 'active' : ''}`}
              onClick={() => { navigate(item.path); setOpen(false); }}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
            </button>
          ))}
        </nav>

        {/* Bottom */}
        <div className="sidebar-bottom">
          {user && (
            <div className="sidebar-user">
              <div className="sidebar-user-avatar">{initials(user.name)}</div>
              <div style={{ minWidth: 0 }}>
                <div className="sidebar-user-name">{user.name}</div>
                <div className="sidebar-user-role">{user.class ? `Class ${user.class}` : user.role}</div>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 2px' }}>
            <button className="sidebar-logout" style={{ flex: 1 }} onClick={handleLogout}>
              <span>🚪</span> Sign Out
            </button>
            <DarkModeToggle />
          </div>
        </div>
      </aside>
    </>
  );
}
