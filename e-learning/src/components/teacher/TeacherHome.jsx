import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const FEATURES = [
  { path: '/teacher/assignments', icon: '📝', title: 'Assignments',      desc: 'Create assignments, review submissions and grade with the split-screen portal', color: '#2563eb', iconBg: '#dbeafe' },
  { path: '/teacher/videos',      icon: '🎥', title: 'Videos',           desc: 'Upload video tutorials or add YouTube links for your students',                  color: '#7c3aed', iconBg: '#ede9fe' },
  { path: '/teacher/quizzes',     icon: '❓', title: 'Quizzes',          desc: 'Build multiple-choice quizzes with auto-scoring and instant results',            color: '#ea580c', iconBg: '#fed7aa' },
  { path: '/teacher/chat',        icon: '💬', title: 'Student Messages', desc: 'Chat with students, share files, images and videos in real time',               color: '#059669', iconBg: '#bbf7d0' },
  { path: '/teacher/groups',      icon: '👥', title: 'Group Chat',       desc: 'Create class groups and broadcast messages to multiple students',               color: '#7c3aed', iconBg: '#ede9fe' },
];

export default function TeacherHome({ teacher }) {
  const navigate = useNavigate();
  const [announcements, setAnnouncements] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', pinned: false });
  const [posting, setPosting] = useState(false);

  useEffect(() => { fetchAnnouncements(); }, []);

  const fetchAnnouncements = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/announcements', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setAnnouncements(data.announcements || []);
    } catch (e) {}
  };

  const postAnnouncement = async () => {
    if (!form.title.trim() || !form.message.trim()) { alert('Title and message required'); return; }
    setPosting(true);
    try {
      const token = localStorage.getItem('token');
      const targetClass = teacher?.assignedClasses?.[0] || 'all';
      await fetch('http://localhost:5000/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...form, targetClass })
      });
      setForm({ title: '', message: '', pinned: false });
      setShowForm(false);
      fetchAnnouncements();
    } catch (e) { alert('Failed to post'); }
    finally { setPosting(false); }
  };

  const deleteAnn = async (id) => {
    const token = localStorage.getItem('token');
    await fetch(`http://localhost:5000/api/announcements/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchAnnouncements();
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="dashboard-content">
      {teacher && (
        <div className="welcome-section">
          <div className="welcome-badge">Teacher Portal</div>
          <h3>{greeting()}, {teacher.name}! 👋</h3>
          <p>
            {teacher.subjects?.length ? `Subjects: ${teacher.subjects.join(', ')}` : 'No subjects assigned yet'}
            {teacher.assignedClasses?.length ? ` · Classes: ${teacher.assignedClasses.join(', ')}` : ''}
          </p>
        </div>
      )}

      <div className="features-grid">
        {FEATURES.map(f => (
          <div key={f.path} className="feature-box" onClick={() => navigate(f.path)}
            style={{ '--feature-accent-bg': `${f.color}08`, '--feature-icon-bg': f.iconBg }}>
            <div className="feature-box-icon">{f.icon}</div>
            <h4>{f.title}</h4>
            <p>{f.desc}</p>
            <button className="feature-btn" style={{ background: `linear-gradient(135deg, ${f.color}, ${f.color}cc)` }}>
              Open →
            </button>
          </div>
        ))}
      </div>

      {/* Announcements */}
      <div style={{ background: 'white', borderRadius: 18, padding: 22, border: '1.5px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', marginTop: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>📢 Class Announcements</div>
          <button className="create-btn" onClick={() => setShowForm(v => !v)}>
            {showForm ? '✕ Cancel' : '+ Post Announcement'}
          </button>
        </div>

        {showForm && (
          <div style={{ background: '#f8fafc', borderRadius: 12, padding: 16, marginBottom: 16, border: '1.5px solid #e2e8f0' }}>
            <div className="form-group">
              <label>Title</label>
              <input type="text" placeholder="e.g. Exam next Monday" value={form.title}
                onChange={e => setForm(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Message</label>
              <textarea rows={3} placeholder="Write your message to students..." value={form.message}
                onChange={e => setForm(p => ({ ...p, message: e.target.value }))}
                style={{ resize: 'vertical' }} />
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.pinned} onChange={e => setForm(p => ({ ...p, pinned: e.target.checked }))} />
                📌 Pin this
              </label>
              <button className="create-btn" onClick={postAnnouncement} disabled={posting}>
                {posting ? 'Posting...' : '📢 Post'}
              </button>
            </div>
          </div>
        )}

        {announcements.length === 0
          ? <div style={{ textAlign: 'center', padding: 20, color: '#94a3b8', fontSize: 14 }}>No announcements yet</div>
          : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {announcements.slice(0, 5).map(a => (
                <div key={a._id} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px',
                  background: a.pinned ? '#fffbeb' : '#f8fafc',
                  borderRadius: 10, border: `1.5px solid ${a.pinned ? '#fde68a' : '#e2e8f0'}`
                }}>
                  <span style={{ fontSize: 16 }}>{a.pinned ? '📌' : '📢'}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>{a.title}</div>
                    <div style={{ fontSize: 12.5, color: '#475569', marginTop: 2 }}>{a.message}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>
                      {new Date(a.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  {a.authorId?._id === teacher?._id && (
                    <button className="delete-btn" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => deleteAnn(a._id)}>🗑</button>
                  )}
                </div>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}
