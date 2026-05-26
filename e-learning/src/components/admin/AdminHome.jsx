import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const STAT_CONFIG = [
  { key: 'totalStudents',    icon: '🎓', label: 'Students',     color: '#2563eb', color2: '#1d4ed8', bg: '#eff6ff' },
  { key: 'totalTeachers',    icon: '👨‍🏫', label: 'Teachers',     color: '#7c3aed', color2: '#6d28d9', bg: '#f5f3ff' },
  { key: 'totalAssignments', icon: '📝', label: 'Assignments',   color: '#ea580c', color2: '#c2410c', bg: '#fff7ed' },
  { key: 'totalVideos',      icon: '🎥', label: 'Videos',        color: '#0891b2', color2: '#0e7490', bg: '#ecfeff' },
  { key: 'totalQuizzes',     icon: '❓', label: 'Quizzes',       color: '#059669', color2: '#047857', bg: '#f0fdf4' },
  { key: 'activeUsers',      icon: '✅', label: 'Active Users',  color: '#ca8a04', color2: '#a16207', bg: '#fefce8' },
  { key: 'totalPurchases',   icon: '🛒', label: 'Purchases',     color: '#7c3aed', color2: '#6d28d9', bg: '#f5f3ff' },
  { key: 'totalRevenue',     icon: '💰', label: 'Revenue (Rs.)', color: '#059669', color2: '#047857', bg: '#f0fdf4',
    format: (v) => `Rs. ${(v || 0).toLocaleString()}` },
];

export default function AdminHome() {
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [promoting, setPromoting] = useState(false);
  const [promoteResult, setPromoteResult] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [annForm, setAnnForm] = useState({ title: '', message: '', targetClass: 'all', pinned: false });
  const [showAnnForm, setShowAnnForm] = useState(false);
  const [annLoading, setAnnLoading] = useState(false);
  const [groupsCreating, setGroupsCreating] = useState(false);
  const [groupsResult, setGroupsResult] = useState(null);
  const [schoolStructure, setSchoolStructure] = useState({ classes: [] });
  const navigate = useNavigate();

  useEffect(() => { fetchStats(); fetchAnnouncements(); fetchSchoolStructure(); }, []);

  const fetchSchoolStructure = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/school-structure', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setSchoolStructure({ classes: data.structure?.classes || [] });
    } catch (e) {}
  };

  const fetchStats = async () => {
    setStatsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setStats(data.stats);
    } catch (e) { console.error(e); }
    finally { setStatsLoading(false); }
  };

  const fetchAnnouncements = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/announcements', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setAnnouncements(data.announcements || []);
    } catch (e) {}
  };

  const handlePromote = async () => {
    // Step 1 — warn about what will happen
    const step1 = window.confirm(
      '⚠️ YEAR-END PROMOTION\n\n' +
      'This will:\n' +
      '• Move ALL active students to the next class\n' +
      '• Permanently DEACTIVATE students in the final class (graduated)\n\n' +
      'This action CANNOT be undone.\n\n' +
      'Click OK to continue to the confirmation step.'
    );
    if (!step1) return;

    // Step 2 — require typing PROMOTE to confirm
    const typed = window.prompt(
      'Type  PROMOTE  (all caps) to confirm you want to promote all students.\n\n' +
      'This is irreversible.'
    );
    if (typed !== 'PROMOTE') {
      if (typed !== null) alert('Promotion cancelled — text did not match.');
      return;
    }

    setPromoting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/admin/promote-students', {
        method: 'POST', headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Promotion failed');
      setPromoteResult(data);
      // Refresh stats and school structure after promotion
      fetchStats();
      fetchSchoolStructure();
    } catch (e) { alert(e.message || 'Promotion failed. Please try again.'); }
    finally { setPromoting(false); }
  };

  const createClassGroups = async () => {
    setGroupsCreating(true);
    setGroupsResult(null);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/groups/auto-create-class-groups', {
        method: 'POST', headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setGroupsResult(data);
    } catch (e) { alert('Failed to create groups'); }
    finally { setGroupsCreating(false); }
  };

  const postAnnouncement = async () => {
    if (!annForm.title.trim() || !annForm.message.trim()) { alert('Title and message required'); return; }
    setAnnLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(annForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to post');
      setAnnForm({ title: '', message: '', targetClass: 'all', pinned: false });
      setShowAnnForm(false);
      fetchAnnouncements();
    } catch (e) { alert(e.message || 'Failed to post announcement'); }
    finally { setAnnLoading(false); }
  };

  const deleteAnn = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/announcements/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Delete failed');
      fetchAnnouncements();
    } catch (e) {
      alert('Failed to delete announcement. Please try again.');
    }
  };

  // ── Pure CSS charts (no Chart.js / no eval) ──
  const CSSBarChart = ({ data }) => {
    const max = Math.max(...data.map(d => d.value), 1);
    return (
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, height: 160, padding: '0 8px' }}>
        {data.map((d, i) => (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{d.value}</span>
            <div style={{ width: '100%', background: '#f1f5f9', borderRadius: '6px 6px 0 0', height: '100%', display: 'flex', alignItems: 'flex-end' }}>
              <div style={{
                width: '100%', background: d.color, borderRadius: '6px 6px 0 0',
                height: `${(d.value / max) * 100}%`, minHeight: d.value > 0 ? 4 : 0,
                transition: 'height 0.6s ease'
              }} />
            </div>
            <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 500, textAlign: 'center' }}>{d.label}</span>
          </div>
        ))}
      </div>
    );
  };

  const CSSDonutChart = ({ segments }) => {
    const total = segments.reduce((s, d) => s + d.value, 0) || 1;
    let cumulative = 0;
    const r = 60, cx = 70, cy = 70, strokeW = 18;
    const circ = 2 * Math.PI * r;
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <svg width={140} height={140} style={{ flexShrink: 0 }}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1f5f9" strokeWidth={strokeW} />
          {segments.map((seg, i) => {
            const pct = seg.value / total;
            const dash = pct * circ;
            const offset = circ - cumulative * circ;
            cumulative += pct;
            return (
              <circle key={i} cx={cx} cy={cy} r={r} fill="none"
                stroke={seg.color} strokeWidth={strokeW}
                strokeDasharray={`${dash} ${circ - dash}`}
                strokeDashoffset={offset}
                style={{ transform: 'rotate(-90deg)', transformOrigin: `${cx}px ${cy}px`, transition: 'stroke-dasharray 0.6s ease' }}
              />
            );
          })}
          <text x={cx} y={cy - 6} textAnchor="middle" fontSize={22} fontWeight={800} fill="#0f172a">{total}</text>
          <text x={cx} y={cy + 14} textAnchor="middle" fontSize={11} fill="#94a3b8">total</text>
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {segments.map((seg, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 10, height: 10, borderRadius: 3, background: seg.color, flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#475569' }}>{seg.label}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginLeft: 'auto' }}>{seg.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="dashboard-content">
      <div className="welcome-section">
        <div className="welcome-badge">Admin Portal</div>
        <h3>Admin Dashboard 🛡️</h3>
        <p>Manage your e-learning platform — users, school structure, and content</p>
      </div>

      {/* Stats */}
      {statsLoading ? (
        <div className="stats-grid">
          {STAT_CONFIG.map(s => (
            <div key={s.key} className="stat-card" style={{ '--stat-color': s.color, '--stat-color2': s.color2, '--stat-bg': s.bg }}>
              <div className="stat-card-icon">{s.icon}</div>
              <div style={{ height: 28, width: 60, background: '#e2e8f0', borderRadius: 6, margin: '4px auto' }} />
              <p>{s.label}</p>
            </div>
          ))}
        </div>
      ) : stats ? (
        <div className="stats-grid">
          {STAT_CONFIG.map(s => (
            <div key={s.key} className="stat-card"
              style={{ '--stat-color': s.color, '--stat-color2': s.color2, '--stat-bg': s.bg }}>
              <div className="stat-card-icon">{s.icon}</div>
              <h3 style={{ color: s.color }}>
                {s.format ? s.format(stats[s.key]) : (stats[s.key] ?? 0)}
              </h3>
              <p>{s.label}</p>
            </div>
          ))}
        </div>
      ) : null}

      {/* Charts row */}
      {!statsLoading && stats && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
          {/* Bar chart */}
          <div style={{ background: 'white', borderRadius: 16, padding: '20px 24px', border: '1.5px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 16 }}>📊 Content Overview</div>
            <CSSBarChart data={[
              { label: 'Assignments', value: stats.totalAssignments, color: 'rgba(37,99,235,0.8)' },
              { label: 'Videos',      value: stats.totalVideos,      color: 'rgba(124,58,237,0.8)' },
              { label: 'Quizzes',     value: stats.totalQuizzes,     color: 'rgba(234,88,12,0.8)' },
            ]} />
          </div>
          {/* Donut chart */}
          <div style={{ background: 'white', borderRadius: 16, padding: '20px 24px', border: '1.5px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 16 }}>👥 User Distribution</div>
            <CSSDonutChart segments={[
              { label: 'Students', value: stats.totalStudents, color: 'rgba(37,99,235,0.85)' },
              { label: 'Teachers', value: stats.totalTeachers, color: 'rgba(124,58,237,0.85)' },
            ]} />
          </div>
        </div>
      )}

      {/* Quick nav */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
        {[
          { icon: '🏫', title: 'School Structure', desc: 'Manage classes, sections and subjects', color: '#2563eb', path: '/admin/school' },
          { icon: '👥', title: 'User Management',  desc: 'Create, assign and manage all users',   color: '#7c3aed', path: '/admin/users' },
          { icon: '📚', title: 'Store',            desc: 'Add and manage learning materials',      color: '#059669', path: '/admin/store' },
        ].map(f => (
          <div key={f.title} className="feature-box"
            onClick={() => navigate(f.path)}
            style={{ '--feature-accent-bg': `${f.color}08`, '--feature-icon-bg': `${f.color}18`, cursor: 'pointer' }}>
            <div className="feature-box-icon">{f.icon}</div>
            <h4>{f.title}</h4>
            <p>{f.desc}</p>
          </div>
        ))}
      </div>

      {/* Announcements */}
      <div style={{ background: 'white', borderRadius: 18, padding: 24, border: '1.5px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>📢 Announcements</div>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>Broadcast messages to students and teachers</div>
          </div>
          <button className="create-btn" onClick={() => setShowAnnForm(v => !v)}>
            {showAnnForm ? '✕ Cancel' : '+ New Announcement'}
          </button>
        </div>

        {showAnnForm && (
          <div style={{ background: '#f8fafc', borderRadius: 12, padding: 18, marginBottom: 18, border: '1.5px solid #e2e8f0' }}>
            <div className="form-group">
              <label>Title</label>
              <input type="text" placeholder="Announcement title..." value={annForm.title}
                onChange={e => setAnnForm(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Message</label>
              <textarea rows={3} placeholder="Write your announcement..." value={annForm.message}
                onChange={e => setAnnForm(p => ({ ...p, message: e.target.value }))}
                style={{ resize: 'vertical' }} />
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="form-group" style={{ margin: 0, flex: 1, minWidth: 160 }}>
                <label>Target Audience</label>
                <select value={annForm.targetClass} onChange={e => setAnnForm(p => ({ ...p, targetClass: e.target.value }))}>
                  <option value="all">📢 All Students</option>
                  {schoolStructure.classes.map(c => (
                    <option key={c.name} value={c.name}>🏫 {c.name} only</option>
                  ))}
                </select>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer', marginTop: 20 }}>
                <input type="checkbox" checked={annForm.pinned} onChange={e => setAnnForm(p => ({ ...p, pinned: e.target.checked }))} />
                📌 Pin this announcement
              </label>
              <button className="create-btn" onClick={postAnnouncement} disabled={annLoading} style={{ marginTop: 20 }}>
                {annLoading ? 'Posting...' : '📢 Post'}
              </button>
            </div>
          </div>
        )}

        {announcements.length === 0
          ? <div className="no-data" style={{ padding: 24 }}>No announcements yet</div>
          : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {announcements.map(a => (
                <div key={a._id} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 14px',
                  background: a.pinned ? '#fffbeb' : '#f8fafc',
                  borderRadius: 10, border: `1.5px solid ${a.pinned ? '#fde68a' : '#e2e8f0'}`
                }}>
                  <span style={{ fontSize: 18, flexShrink: 0 }}>{a.pinned ? '📌' : '📢'}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>{a.title}</div>
                    <div style={{ fontSize: 13, color: '#475569', marginTop: 2 }}>{a.message}</div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>
                      By {a.authorId?.name} · {new Date(a.createdAt).toLocaleDateString()}
                      {a.targetClass && a.targetClass !== 'all' && (
                        <span style={{ marginLeft: 8, background: '#dbeafe', color: '#1d4ed8', padding: '1px 7px', borderRadius: 6, fontWeight: 600 }}>
                          🏫 {a.targetClass}
                        </span>
                      )}
                    </div>
                  </div>
                  <button className="delete-btn" onClick={() => deleteAnn(a._id)}>🗑</button>
                </div>
              ))}
            </div>
          )}
      </div>

      {/* Year-end promotion */}
      <div style={{ background: 'white', borderRadius: 18, padding: 24, border: '1.5px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: 'linear-gradient(135deg,#f5f3ff,#ede9fe)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>🎓</div>
          <div style={{ flex: 1 }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 800, color: '#0f172a' }}>Year-End Class Promotion</h3>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#64748b', lineHeight: 1.6 }}>
              Automatically promote all students to the next class. Students in the final class will be graduated.
            </p>
            <button onClick={handlePromote} disabled={promoting}
              style={{ padding: '9px 22px', background: promoting ? '#e2e8f0' : 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: promoting ? '#94a3b8' : 'white', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: promoting ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {promoting ? '⏳ Promoting...' : '🚀 Promote All Students'}
            </button>
            {promoteResult && (
              <div style={{ marginTop: 14, padding: '12px 16px', background: '#f0fdf4', borderRadius: 10, border: '1px solid #bbf7d0', fontSize: 13.5, color: '#065f46', display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                <span>✅ Done!</span>
                <span>Promoted: <strong>{promoteResult.promoted}</strong></span>
                <span>Graduated: <strong>{promoteResult.graduated}</strong></span>
                <span>Skipped: <strong>{promoteResult.skipped}</strong></span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Auto-create class groups */}
      <div style={{ background: 'white', borderRadius: 18, padding: 24, border: '1.5px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: 'linear-gradient(135deg,#eff6ff,#dbeafe)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>👥</div>
          <div style={{ flex: 1 }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 800, color: '#0f172a' }}>Auto-Create Class Groups</h3>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#64748b', lineHeight: 1.6 }}>
              Automatically create a group chat for each class. All students and teachers assigned to that class will be added as members.
            </p>
            <button onClick={createClassGroups} disabled={groupsCreating}
              style={{ padding: '9px 22px', background: groupsCreating ? '#e2e8f0' : 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: groupsCreating ? '#94a3b8' : 'white', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: groupsCreating ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {groupsCreating ? '⏳ Creating...' : '👥 Create Class Groups'}
            </button>
            {groupsResult && (
              <div style={{ marginTop: 14, padding: '12px 16px', background: '#eff6ff', borderRadius: 10, border: '1px solid #bfdbfe', fontSize: 13.5, color: '#1d4ed8', display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                <span>✅ Done!</span>
                {groupsResult.created?.length > 0 && <span>Created: <strong>{groupsResult.created.join(', ')}</strong></span>}
                {groupsResult.skipped?.length > 0 && <span>Already existed: <strong>{groupsResult.skipped.join(', ')}</strong></span>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
