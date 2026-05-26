import React, { useState, useEffect, useRef, useCallback } from 'react';
import './NotificationBell.css';

const TYPE_CONFIG = {
  assignment: { icon: '📝', color: '#2563eb', bg: '#dbeafe', label: 'Assignment' },
  quiz:       { icon: '❓', color: '#ea580c', bg: '#fed7aa', label: 'Quiz'       },
  video:      { icon: '🎥', color: '#7c3aed', bg: '#ede9fe', label: 'Video'      },
  message:    { icon: '💬', color: '#0891b2', bg: '#cffafe', label: 'Message'    },
  grade:      { icon: '📊', color: '#059669', bg: '#d1fae5', label: 'Grade'      },
  store:      { icon: '📚', color: '#ca8a04', bg: '#fef08a', label: 'Store'      },
  system:     { icon: '🔔', color: '#64748b', bg: '#f1f5f9', label: 'System'     },
};

const FILTERS = ['all', 'unread', 'assignment', 'quiz', 'grade', 'message'];

export default function NotificationBell() {
  const [notifications, setNotifications]   = useState([]);
  const [unreadCount, setUnreadCount]       = useState(0);
  const [showDropdown, setShowDropdown]     = useState(false);
  const [activeFilter, setActiveFilter]     = useState('all');
  const [loading, setLoading]               = useState(false);
  const [bellAnimate, setBellAnimate]       = useState(false);
  const prevUnreadRef                       = useRef(0);
  const dropdownRef                         = useRef(null);
  const token                               = localStorage.getItem('token');

  // ── Fetch ──────────────────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    try {
      const res  = await fetch('http://localhost:5000/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setNotifications(data.notifications || []);
    } catch (e) { console.error(e); }
  }, [token]);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res  = await fetch('http://localhost:5000/api/notifications/unread/count', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      const count = data.unreadCount || 0;

      // Animate bell when new notifications arrive
      if (count > prevUnreadRef.current) {
        setBellAnimate(true);
        setTimeout(() => setBellAnimate(false), 800);
      }
      prevUnreadRef.current = count;
      setUnreadCount(count);
    } catch (e) { console.error(e); }
  }, [token]);

  useEffect(() => {
    fetchNotifications();
    fetchUnreadCount();
    const interval = setInterval(() => {
      fetchNotifications();
      fetchUnreadCount();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications, fetchUnreadCount]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Actions ────────────────────────────────────────────
  const markAsRead = async (id) => {
    // Optimistic update
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
    try {
      await fetch(`http://localhost:5000/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (e) { console.error(e); }
  };

  const markAllAsRead = async () => {
    setLoading(true);
    // Optimistic update
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await fetch('http://localhost:5000/api/notifications/read-all', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  // ── Helpers ────────────────────────────────────────────
  const formatTime = (date) => {
    const diff  = Date.now() - new Date(date);
    const mins  = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days  = Math.floor(diff / 86400000);
    if (mins  <  1) return 'Just now';
    if (mins  < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days  <  7) return `${days}d ago`;
    return new Date(date).toLocaleDateString();
  };

  // ── Filtered list ──────────────────────────────────────
  const filtered = notifications.filter(n => {
    if (activeFilter === 'all')    return true;
    if (activeFilter === 'unread') return !n.isRead;
    return n.type === activeFilter;
  });

  const filterCount = (f) => {
    if (f === 'all')    return notifications.length;
    if (f === 'unread') return notifications.filter(n => !n.isRead).length;
    return notifications.filter(n => n.type === f).length;
  };

  return (
    <div className="nb-container" ref={dropdownRef}>
      {/* ── Bell button ── */}
      <button
        className={`nb-btn ${bellAnimate ? 'ring' : ''}`}
        onClick={() => setShowDropdown(v => !v)}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="nb-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {/* ── Dropdown ── */}
      {showDropdown && (
        <div className="nb-dropdown">

          {/* Header */}
          <div className="nb-header">
            <div className="nb-header-left">
              <h3>Notifications</h3>
              {unreadCount > 0 && (
                <span className="nb-unread-pill">{unreadCount} new</span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                className="nb-mark-all-btn"
                onClick={markAllAsRead}
                disabled={loading}
              >
                {loading ? '...' : '✓ Mark all read'}
              </button>
            )}
          </div>

          {/* Filter tabs */}
          <div className="nb-filters">
            {FILTERS.map(f => {
              const count = filterCount(f);
              if (f !== 'all' && f !== 'unread' && count === 0) return null;
              return (
                <button
                  key={f}
                  className={`nb-filter-tab ${activeFilter === f ? 'active' : ''}`}
                  onClick={() => setActiveFilter(f)}
                >
                  {f === 'all'    ? 'All'    :
                   f === 'unread' ? 'Unread' :
                   TYPE_CONFIG[f]?.label || f}
                  {count > 0 && <span className="nb-filter-count">{count}</span>}
                </button>
              );
            })}
          </div>

          {/* List */}
          <div className="nb-list">
            {filtered.length === 0 ? (
              <div className="nb-empty">
                <div className="nb-empty-icon">
                  {activeFilter === 'unread' ? '✅' : '🔔'}
                </div>
                <p>
                  {activeFilter === 'unread'
                    ? 'All caught up!'
                    : 'No notifications yet'}
                </p>
                {activeFilter !== 'all' && (
                  <button
                    className="nb-show-all-btn"
                    onClick={() => setActiveFilter('all')}
                  >
                    Show all notifications
                  </button>
                )}
              </div>
            ) : (
              filtered.map(notif => {
                const cfg = TYPE_CONFIG[notif.type] || TYPE_CONFIG.system;
                return (
                  <div
                    key={notif._id}
                    className={`nb-item ${!notif.isRead ? 'unread' : ''}`}
                    onClick={() => !notif.isRead && markAsRead(notif._id)}
                  >
                    {/* Type icon */}
                    <div
                      className="nb-item-icon"
                      style={{ background: cfg.bg, color: cfg.color }}
                    >
                      {cfg.icon}
                    </div>

                    {/* Content */}
                    <div className="nb-item-body">
                      <div className="nb-item-title">{notif.title}</div>
                      <div className="nb-item-msg">{notif.message}</div>
                      <div className="nb-item-meta">
                        <span
                          className="nb-type-tag"
                          style={{ background: cfg.bg, color: cfg.color }}
                        >
                          {cfg.label}
                        </span>
                        <span className="nb-item-time">{formatTime(notif.createdAt)}</span>
                      </div>
                    </div>

                    {/* Unread dot */}
                    {!notif.isRead && <div className="nb-unread-dot" />}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="nb-footer">
              <span className="nb-footer-count">
                {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
              </span>
              <button className="nb-close-btn" onClick={() => setShowDropdown(false)}>
                Close
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
