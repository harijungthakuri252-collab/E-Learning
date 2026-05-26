import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Sidebar from '../Sidebar';
import NotificationBell from '../NotificationBell';
import '../Dashboard.css';
import './StudentProgress.css';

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

const QUICK_LINKS = [
  { path: '/student/assignments', icon: '📝', label: 'Assignments', color: '#2563eb', bg: '#dbeafe' },
  { path: '/student/videos',      icon: '🎥', label: 'Videos',      color: '#7c3aed', bg: '#ede9fe' },
  { path: '/student/quizzes',     icon: '❓', label: 'Quizzes',     color: '#ea580c', bg: '#fed7aa' },
  { path: '/student/grades',      icon: '📊', label: 'My Grades',   color: '#059669', bg: '#bbf7d0' },
  { path: '/student/chat',        icon: '💬', label: 'Chat',        color: '#0891b2', bg: '#cffafe' },
  { path: '/student/store',       icon: '📚', label: 'Store',       color: '#ca8a04', bg: '#fef08a' },
];

function CircleProgress({ pct, color, size = 80 }) {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={8} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={8}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round" style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
    </svg>
  );
}

export default function StudentDashboard() {
  const [student, setStudent] = useState(null);
  const [progress, setProgress] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [watchHistory, setWatchHistory] = useState([]);
  const [loadingProgress, setLoadingProgress] = useState(true);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/student';

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    setStudent(user);
    if (isHome) {
      fetchProgress();
      fetchAnnouncements();
      fetchWatchHistory();
    }
  }, [isHome]);

  const fetchProgress = async () => {
    try {
      setError('');
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/progress/me', { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      
      if (!res.ok) {
        if (res.status === 401) {
          // Token expired, redirect to login
          localStorage.clear();
          navigate('/login', { replace: true });
          return;
        }
        throw new Error('Failed to load progress data');
      }
      
      const data = await res.json();
      // Ensure all expected fields exist before setting
      if (data.assignments && data.quizzes) {
        setProgress(data);
      } else {
        throw new Error('Invalid progress data received');
      }
    } catch (e) { 
      console.error('Progress fetch error:', e);
      setError('Unable to load progress data. Please try refreshing.');
    } finally { 
      setLoadingProgress(false); 
    }
  };

  const fetchAnnouncements = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/announcements', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data.announcements || []);
      }
    } catch (e) {
      console.error('Announcements fetch error:', e);
    } finally {
      setLoadingAnnouncements(false);
    }
  };

  const fetchWatchHistory = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/videos/history/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        // Only show in-progress videos (watched > 5% but not completed)
        const inProgress = (data.history || []).filter(
          h => h.watchedPercent > 5 && !h.completed && h.videoId
        );
        setWatchHistory(inProgress.slice(0, 4));
      }
    } catch (e) {
      console.error('Watch history fetch error:', e);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setLoadingProgress(true);
    setLoadingAnnouncements(true);
    await Promise.all([fetchProgress(), fetchAnnouncements(), fetchWatchHistory()]);
    setRefreshing(false);
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const pageTitle = NAV.slice().reverse().find(n => location.pathname.startsWith(n.path) && !n.exact)?.label || 'Dashboard';

  return (
    <div className="dashboard">
      <Sidebar role="student" navItems={NAV} />
      <div className="dashboard-main">
        <div className="topbar">
          <div className="topbar-left">
            <span className="topbar-title">{isHome ? 'Dashboard' : pageTitle}</span>
            {isHome && (
              <button 
                onClick={handleRefresh}
                disabled={refreshing}
                className="refresh-btn"
                title="Refresh data"
              >
                <span className={refreshing ? 'spinning' : ''}>🔄</span>
              </button>
            )}
          </div>
          <div className="topbar-right">
            <NotificationBell />
          </div>
        </div>

        {isHome && (
          <div className="dashboard-content">

            {/* Error message */}
            {error && (
              <div className="error-banner">
                <span className="error-icon">⚠️</span>
                <span>{error}</span>
                <button onClick={handleRefresh} className="retry-btn">
                  Try Again
                </button>
              </div>
            )}

            {/* Welcome */}
            {student && (
              <div className="welcome-section">
                <div className="welcome-badge">Student Portal</div>
                <h3>{greeting()}, {student.name}! 👋</h3>
                <p>
                  {student.class ? `Class ${student.class}` : ''}
                  {student.section ? ` · Section ${student.section}` : ''}
                  {progress && (
                    <span style={{ marginLeft: '12px', padding: '2px 8px', background: 'rgba(255,255,255,0.15)', borderRadius: '12px', fontSize: '11px', fontWeight: '600' }}>
                      Overall: {((Number(progress.assignments.avgScore) + Number(progress.quizzes.avgScore)) / 2).toFixed(0)}%
                    </span>
                  )}
                </p>
              </div>
            )}

            {/* Announcements banner */}
            {loadingAnnouncements ? (
              <div className="sp-announcements loading">
                <div className="loading-skeleton" style={{ height: '60px', borderRadius: '12px' }}></div>
              </div>
            ) : announcements.length > 0 ? (
              <div className="sp-announcements">
                {announcements.slice(0, 3).map(a => (
                  <div key={a._id} className={`sp-ann-item ${a.pinned ? 'pinned' : ''}`}>
                    <span className="sp-ann-icon">{a.pinned ? '📌' : '📢'}</span>
                    <div className="sp-ann-body">
                      <strong>{a.title}</strong>
                      <span>{a.message.substring(0, 100)}{a.message.length > 100 ? '...' : ''}</span>
                    </div>
                    <span className="sp-ann-author">— {a.authorId?.name}</span>
                  </div>
                ))}
              </div>
            ) : null}

            {/* Continue Watching */}
            {watchHistory.length > 0 && (
              <div className="sp-recent" style={{ marginBottom: 16 }}>
                <div className="sp-recent-header">
                  <div className="sp-recent-title">▶ Continue Watching</div>
                  <button className="view-all-btn" onClick={() => navigate('/student/videos')}>
                    All Videos →
                  </button>
                </div>
                <div className="sp-recent-list">
                  {watchHistory.map((h, i) => (
                    <div
                      key={i}
                      className="sp-recent-item clickable"
                      onClick={() => navigate('/student/videos')}
                    >
                      <span className="sp-recent-icon">🎥</span>
                      <div className="sp-recent-info">
                        <span className="sp-recent-name">{h.videoId?.title || 'Video'}</span>
                        <span className="sp-recent-sub">{h.videoId?.subject || ''}</span>
                      </div>
                      <span
                        className="sp-recent-badge submitted"
                        style={{ background: '#dbeafe', color: '#1d4ed8', minWidth: 48, textAlign: 'center' }}
                      >
                        {h.watchedPercent}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Progress stats */}
            {loadingProgress ? (
              <div className="sp-stats-row">
                {[1, 2, 3].map(i => (
                  <div key={i} className="sp-stat-card loading">
                    <div className="loading-skeleton" style={{ height: '80px', width: '80px', borderRadius: '50%', margin: '0 auto 16px' }}></div>
                    <div className="loading-skeleton" style={{ height: '20px', marginBottom: '8px' }}></div>
                    <div className="loading-skeleton" style={{ height: '16px', width: '60%' }}></div>
                  </div>
                ))}
              </div>
            ) : progress ? (
              <>
                <div className="sp-stats-row">
                  {/* Assignment progress */}
                  <div className="sp-stat-card clickable" onClick={() => navigate('/student/assignments')}>
                    <div className="sp-stat-ring">
                      <CircleProgress pct={Number(progress.assignments.submissionRate)} color="#2563eb" />
                      <div className="sp-ring-label">
                        <span className="sp-ring-pct">{progress.assignments.submissionRate}%</span>
                        <span className="sp-ring-sub">submitted</span>
                      </div>
                    </div>
                    <div className="sp-stat-info">
                      <div className="sp-stat-title">Assignments</div>
                      <div className="sp-stat-rows">
                        <div className="sp-stat-row"><span>Total</span><strong>{progress.assignments.total}</strong></div>
                        <div className="sp-stat-row"><span>Submitted</span><strong style={{color:'#2563eb'}}>{progress.assignments.submitted}</strong></div>
                        <div className="sp-stat-row"><span>Graded</span><strong style={{color:'#059669'}}>{progress.assignments.graded}</strong></div>
                        <div className="sp-stat-row"><span>Avg Score</span><strong>{progress.assignments.avgScore}%</strong></div>
                      </div>
                    </div>
                    <div className="card-hover-indicator">→</div>
                  </div>

                  {/* Quiz progress */}
                  <div className="sp-stat-card clickable" onClick={() => navigate('/student/quizzes')}>
                    <div className="sp-stat-ring">
                      <CircleProgress
                        pct={progress.quizzes.total > 0 ? Math.round((progress.quizzes.taken / progress.quizzes.total) * 100) : 0}
                        color="#ea580c" />
                      <div className="sp-ring-label">
                        <span className="sp-ring-pct">
                          {progress.quizzes.total > 0 ? Math.round((progress.quizzes.taken / progress.quizzes.total) * 100) : 0}%
                        </span>
                        <span className="sp-ring-sub">completed</span>
                      </div>
                    </div>
                    <div className="sp-stat-info">
                      <div className="sp-stat-title">Quizzes</div>
                      <div className="sp-stat-rows">
                        <div className="sp-stat-row"><span>Total</span><strong>{progress.quizzes.total}</strong></div>
                        <div className="sp-stat-row"><span>Taken</span><strong style={{color:'#ea580c'}}>{progress.quizzes.taken}</strong></div>
                        <div className="sp-stat-row"><span>Remaining</span><strong>{progress.quizzes.remaining}</strong></div>
                        <div className="sp-stat-row"><span>Avg Score</span><strong>{progress.quizzes.avgScore}%</strong></div>
                      </div>
                    </div>
                    <div className="card-hover-indicator">→</div>
                  </div>

                  {/* Overall score card */}
                  <div className="sp-stat-card sp-overall-card clickable" onClick={() => navigate('/student/grades')}>
                    <div className="sp-overall-title">Overall Performance</div>
                    <div className="sp-overall-score">
                      {(
                        (Number(progress.assignments.avgScore) + Number(progress.quizzes.avgScore)) / 2
                      ).toFixed(1)}%
                    </div>
                    <div className="sp-overall-label">
                      {(() => {
                        const avg = (Number(progress.assignments.avgScore) + Number(progress.quizzes.avgScore)) / 2;
                        if (avg >= 80) return '🏆 Excellent';
                        if (avg >= 60) return '👍 Good';
                        if (avg >= 40) return '📚 Needs Work';
                        return '💪 Keep Going';
                      })()}
                    </div>
                    {/* Subject breakdown */}
                    {progress.subjectBreakdown.length > 0 && (
                      <div className="sp-subjects">
                        {progress.subjectBreakdown.map(s => (
                          <div key={s.subject} className="sp-subject-row">
                            <span className="sp-subject-name">{s.subject}</span>
                            <div className="sp-subject-bar-wrap">
                              <div className="sp-subject-bar"
                                style={{ width: `${s.avgScore || 0}%`, background: Number(s.avgScore) >= 60 ? '#059669' : '#ea580c' }} />
                            </div>
                            <span className="sp-subject-score">{s.avgScore ? `${s.avgScore}%` : '—'}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="card-hover-indicator">→</div>
                  </div>
                </div>

                {/* Recent activity */}
                {(progress.recentSubmissions.length > 0 || progress.recentQuizzes.length > 0) && (
                  <div className="sp-recent">
                    <div className="sp-recent-header">
                      <div className="sp-recent-title">Recent Activity</div>
                      <button 
                        className="view-all-btn" 
                        onClick={() => navigate('/student/grades')}
                      >
                        View All →
                      </button>
                    </div>
                    <div className="sp-recent-list">
                      {progress.recentSubmissions.slice(0, 3).map((s, i) => (
                        <div key={i} className="sp-recent-item clickable" onClick={() => navigate('/student/assignments')}>
                          <span className="sp-recent-icon">📝</span>
                          <div className="sp-recent-info">
                            <span className="sp-recent-name">{s.title}</span>
                            <span className="sp-recent-sub">{s.subject}</span>
                          </div>
                          <span className={`sp-recent-badge ${s.status}`}>
                            {s.status === 'graded' ? `${s.marks}/${s.totalMarks}` : s.status}
                          </span>
                        </div>
                      ))}
                      {progress.recentQuizzes.slice(0, 3).map((q, i) => (
                        <div key={`q${i}`} className="sp-recent-item clickable" onClick={() => navigate('/student/quizzes')}>
                          <span className="sp-recent-icon">❓</span>
                          <div className="sp-recent-info">
                            <span className="sp-recent-name">{q.title}</span>
                            <span className="sp-recent-sub">{q.subject}</span>
                          </div>
                          <span className={`sp-recent-badge ${Number(q.percentage) >= 60 ? 'graded' : 'late'}`}>
                            {parseFloat(q.percentage).toFixed(0)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : !loadingProgress && !progress && (
              <div className="no-data-state">
                <div className="no-data-icon">📊</div>
                <h3>No Progress Data Available</h3>
                <p>Your progress will appear here once you start completing assignments and quizzes.</p>
                <button onClick={handleRefresh} className="retry-btn">
                  Refresh Data
                </button>
              </div>
            )}

            {/* Quick links */}
            <div className="sp-quick-links">
              <div className="sp-section-title">Quick Access</div>
              <div className="sp-links-grid">
                {QUICK_LINKS.map(l => (
                  <button key={l.path} className="sp-link-btn" onClick={() => navigate(l.path)}
                    style={{ '--ql-color': l.color, '--ql-bg': l.bg }}>
                    <span className="sp-link-icon">{l.icon}</span>
                    <span>{l.label}</span>
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
