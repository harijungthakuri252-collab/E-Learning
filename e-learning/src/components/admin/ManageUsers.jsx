import React, { useState, useEffect } from 'react';

const API = 'http://localhost:5000';
const tok = () => localStorage.getItem('token');

// ── Reusable user action buttons ──────────────────────────────────────────
function UserActions({ user, onAssign, onToggle, onDelete, togglingId }) {
  if (user.role === 'admin') return null;
  return (
    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
      <button onClick={() => onAssign(user)} className="assign-btn" style={{ fontSize: 12, padding: '5px 10px' }}>
        ✏️ Assign
      </button>
      <button
        onClick={() => onToggle(user)}
        disabled={togglingId === user._id}
        className={user.isActive ? 'delete-btn' : 'assign-btn'}
        style={{ fontSize: 12, padding: '5px 10px', minWidth: 90 }}
      >
        {togglingId === user._id ? '...' : user.isActive ? '🔒 Deactivate' : '✅ Activate'}
      </button>
      <button onClick={() => onDelete(user._id, user.name)} className="delete-btn" style={{ fontSize: 12, padding: '5px 10px' }}>
        🗑 Delete
      </button>
    </div>
  );
}

// ── Single user card ──────────────────────────────────────────────────────
function UserCard({ user, onAssign, onToggle, onDelete, togglingId }) {
  const initials = user.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
  return (
    <div style={{
      background: 'white', borderRadius: 12, padding: '14px 16px',
      border: `1.5px solid ${user.isActive ? '#e2e8f0' : '#fecaca'}`,
      opacity: user.isActive ? 1 : 0.75,
      boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      transition: 'box-shadow 0.15s'
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        {/* Avatar */}
        <div style={{
          width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
          background: user.role === 'teacher'
            ? 'linear-gradient(135deg,#7c3aed,#6d28d9)'
            : 'linear-gradient(135deg,#2563eb,#1d4ed8)',
          color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 800, fontSize: 14
        }}>
          {initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>{user.name}</span>
            {!user.isActive && (
              <span style={{ background: '#fee2e2', color: '#dc2626', borderRadius: 6, padding: '1px 7px', fontSize: 10, fontWeight: 700 }}>
                Inactive
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 1 }}>{user.email}</div>

          {/* Student info */}
          {user.role === 'student' && (
            <div style={{ marginTop: 5, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {user.section && (
                <span style={{ background: '#eff6ff', color: '#2563eb', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 600 }}>
                  Section {user.section}
                </span>
              )}
            </div>
          )}

          {/* Teacher info */}
          {user.role === 'teacher' && (
            <div style={{ marginTop: 5 }}>
              {user.subjects?.length > 0 && (
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 3 }}>
                  {user.subjects.map((s, i) => (
                    <span key={i} style={{ background: '#f5f3ff', color: '#7c3aed', borderRadius: 6, padding: '2px 7px', fontSize: 11, fontWeight: 600 }}>
                      {s}
                    </span>
                  ))}
                </div>
              )}
              {user.assignedClasses?.length > 0 && (
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {user.assignedClasses.map((c, i) => (
                    <span key={i} style={{ background: '#ecfeff', color: '#0891b2', borderRadius: 6, padding: '2px 7px', fontSize: 11, fontWeight: 600 }}>
                      🏫 {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <UserActions user={user} onAssign={onAssign} onToggle={onToggle} onDelete={onDelete} togglingId={togglingId} />
    </div>
  );
}

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [schoolStructure, setSchoolStructure] = useState({ classes: [], allSubjects: [] });
  const [editingUser, setEditingUser] = useState(null);
  const [assignForm, setAssignForm] = useState({ class: '', section: '', subjects: [], assignedClasses: [] });
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [togglingId, setTogglingId] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchUsers(); fetchSchoolStructure(); }, [filter]);

  const showMsg = (type, msg) => {
    if (type === 'success') { setActionSuccess(msg); setActionError(''); }
    else { setActionError(msg); setActionSuccess(''); }
    setTimeout(() => { setActionSuccess(''); setActionError(''); }, 4000);
  };

  const fetchSchoolStructure = async () => {
    try {
      const res = await fetch(`${API}/api/school-structure`, { headers: { Authorization: `Bearer ${tok()}` } });
      const data = await res.json();
      setSchoolStructure(data.structure || { classes: [], allSubjects: [] });
    } catch (e) { console.error(e); }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const url = filter === 'all' ? `${API}/api/admin/users` : `${API}/api/admin/users?role=${filter}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${tok()}` } });
      if (!res.ok) throw new Error('Failed to fetch users');
      const data = await res.json();
      setUsers(data.users || []);
    } catch (e) { showMsg('error', 'Failed to load users. Please refresh.'); }
    finally { setLoading(false); }
  };

  const deleteUser = async (userId, userName) => {
    if (!window.confirm(`Delete "${userName}" and all their data? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${API}/api/admin/users/${userId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${tok()}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Delete failed');
      showMsg('success', `"${userName}" deleted.`);
      fetchUsers();
    } catch (e) { showMsg('error', e.message || 'Failed to delete user.'); }
  };

  const toggleStatus = async (user) => {
    setTogglingId(user._id);
    try {
      const res = await fetch(`${API}/api/admin/users/${user._id}/toggle-status`, { method: 'PUT', headers: { Authorization: `Bearer ${tok()}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Toggle failed');
      showMsg('success', `"${user.name}" ${data.user.isActive ? 'activated' : 'deactivated'}.`);
      fetchUsers();
    } catch (e) { showMsg('error', e.message || 'Failed to update status.'); }
    finally { setTogglingId(null); }
  };

  const startAssignment = (user) => {
    setEditingUser(user);
    setActionError(''); setActionSuccess('');
    if (user.role === 'student') {
      setAssignForm({ class: user.class || '', section: user.section || '', subjects: [], assignedClasses: [] });
    } else {
      setAssignForm({ class: '', section: '', subjects: user.subjects || [], assignedClasses: user.assignedClasses || [] });
    }
  };

  const handleAssignStudent = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/api/admin/users/${editingUser._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` },
        body: JSON.stringify({ class: assignForm.class, section: assignForm.section })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Assignment failed');
      showMsg('success', 'Student assigned successfully.');
      setEditingUser(null); fetchUsers();
    } catch (e) { showMsg('error', e.message || 'Failed to assign student.'); }
  };

  const handleAssignTeacher = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/api/admin/users/${editingUser._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` },
        body: JSON.stringify({ subjects: assignForm.subjects, assignedClasses: assignForm.assignedClasses })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Assignment failed');
      showMsg('success', 'Teacher assigned successfully.');
      setEditingUser(null); fetchUsers();
    } catch (e) { showMsg('error', e.message || 'Failed to assign teacher.'); }
  };

  const toggleSubject = (s) => setAssignForm(p => ({ ...p, subjects: p.subjects.includes(s) ? p.subjects.filter(x => x !== s) : [...p.subjects, s] }));
  const toggleAssignedClass = (c) => setAssignForm(p => ({ ...p, assignedClasses: p.assignedClasses.includes(c) ? p.assignedClasses.filter(x => x !== c) : [...p.assignedClasses, c] }));
  const getAvailableSections = () => (schoolStructure?.classes || []).find(c => c.name === assignForm.class)?.sections || [];

  // ── Filtered users ────────────────────────────────────────────────────
  const q = search.toLowerCase().trim();
  const filtered = users.filter(u =>
    !q ||
    u.name?.toLowerCase().includes(q) ||
    u.email?.toLowerCase().includes(q) ||
    u.class?.toLowerCase().includes(q) ||
    u.section?.toLowerCase().includes(q) ||
    u.subjects?.some(s => s.toLowerCase().includes(q))
  );

  const students = filtered.filter(u => u.role === 'student');
  const teachers = filtered.filter(u => u.role === 'teacher');
  const admins   = filtered.filter(u => u.role === 'admin');

  // Group students by class
  const studentsByClass = {};
  students.forEach(s => {
    const key = s.class || 'Unassigned';
    if (!studentsByClass[key]) studentsByClass[key] = [];
    studentsByClass[key].push(s);
  });
  // Sort class keys: known classes first (in school structure order), then Unassigned
  const classOrder = schoolStructure.classes.map(c => c.name);
  const sortedClassKeys = [
    ...classOrder.filter(c => studentsByClass[c]),
    ...Object.keys(studentsByClass).filter(k => !classOrder.includes(k))
  ];

  // Group teachers by their first assigned subject (or Unassigned)
  const teachersBySubject = {};
  teachers.forEach(t => {
    const subjects = t.subjects?.length > 0 ? t.subjects : ['Unassigned'];
    // A teacher can appear in multiple subject groups
    subjects.forEach(s => {
      if (!teachersBySubject[s]) teachersBySubject[s] = [];
      teachersBySubject[s].push(t);
    });
  });
  // Sort subject keys: known subjects first, then Unassigned
  const subjectOrder = schoolStructure.allSubjects;
  const sortedSubjectKeys = [
    ...subjectOrder.filter(s => teachersBySubject[s]),
    ...Object.keys(teachersBySubject).filter(k => !subjectOrder.includes(k))
  ];

  const showStudents = filter === 'all' || filter === 'student';
  const showTeachers = filter === 'all' || filter === 'teacher';

  return (
    <div className="dashboard-content">
      {/* Header */}
      <div className="section-header">
        <h3>Manage Users</h3>
        <div className="filter-group">
          <label htmlFor="user-filter">View:</label>
          <select id="user-filter" value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter users by role">
            <option value="all">All Users</option>
            <option value="student">Students</option>
            <option value="teacher">Teachers</option>
          </select>
        </div>
      </div>

      {/* Feedback */}
      {actionSuccess && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', marginBottom: 12, color: '#065f46', fontSize: 14 }}>✅ {actionSuccess}</div>}
      {actionError   && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 12, color: '#991b1b', fontSize: 14 }}>❌ {actionError}</div>}

      {/* Search */}
      <div style={{ marginBottom: 20 }}>
        <input type="text" placeholder="🔍 Search by name, email, class or subject..."
          value={search} onChange={e => setSearch(e.target.value)}
          style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }} />
      </div>

      {/* Summary chips */}
      {!loading && (
        <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
          <span style={{ background: '#eff6ff', color: '#2563eb', borderRadius: 8, padding: '5px 12px', fontSize: 13, fontWeight: 700 }}>
            🎓 {students.length} Students
          </span>
          <span style={{ background: '#f5f3ff', color: '#7c3aed', borderRadius: 8, padding: '5px 12px', fontSize: 13, fontWeight: 700 }}>
            👨‍🏫 {teachers.length} Teachers
          </span>
          {admins.length > 0 && (
            <span style={{ background: '#f1f5f9', color: '#475569', borderRadius: 8, padding: '5px 12px', fontSize: 13, fontWeight: 700 }}>
              🛡 {admins.length} Admin{admins.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
      )}

      {/* Assignment modal */}
      {editingUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => setEditingUser(null)}>
          <div style={{ background: 'white', borderRadius: 18, padding: 28, maxWidth: 520, width: '100%', maxHeight: '85vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                {editingUser.role === 'student' ? '🎓 Assign Class & Section' : '👨‍🏫 Assign Subjects & Classes'}
              </h3>
              <button onClick={() => setEditingUser(null)} style={{ background: '#f1f5f9', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13 }}>✕</button>
            </div>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
              Assigning to: <strong style={{ color: '#0f172a' }}>{editingUser.name}</strong> · {editingUser.email}
            </div>

            {editingUser.role === 'student' ? (
              <form onSubmit={handleAssignStudent}>
                <div className="form-group">
                  <label htmlFor="assign-class">Class</label>
                  <select id="assign-class" value={assignForm.class}
                    onChange={e => setAssignForm({ ...assignForm, class: e.target.value, section: '' })} required>
                    <option value="">Select Class</option>
                    {schoolStructure.classes.map((cls, i) => <option key={i} value={cls.name}>{cls.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="assign-section">Section</label>
                  <select id="assign-section" value={assignForm.section}
                    onChange={e => setAssignForm({ ...assignForm, section: e.target.value })} required disabled={!assignForm.class}>
                    <option value="">Select Section</option>
                    {getAvailableSections().map((s, i) => <option key={i} value={s}>{s}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                  <button type="button" onClick={() => setEditingUser(null)}
                    style={{ flex: 1, padding: 11, background: '#f1f5f9', border: '1.5px solid #e2e8f0', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit' }}>Cancel</button>
                  <button type="submit"
                    style={{ flex: 2, padding: 11, background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontFamily: 'inherit' }}>
                    ✅ Assign Student
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleAssignTeacher}>
                <div className="form-group">
                  <label>Subjects</label>
                  <div className="checkbox-grid">
                    {schoolStructure.allSubjects.map((s, i) => (
                      <label key={i} className="checkbox-label">
                        <input type="checkbox" checked={assignForm.subjects.includes(s)} onChange={() => toggleSubject(s)} />
                        <span>{s}</span>
                      </label>
                    ))}
                    {schoolStructure.allSubjects.length === 0 && <p className="no-data">No subjects yet.</p>}
                  </div>
                </div>
                <div className="form-group">
                  <label>Assigned Classes <span style={{ color: '#94a3b8', fontWeight: 400, fontSize: 12 }}>(can see students from these)</span></label>
                  <div className="checkbox-grid">
                    {schoolStructure.classes.map((cls, i) => (
                      <label key={i} className="checkbox-label">
                        <input type="checkbox" checked={(assignForm.assignedClasses || []).includes(cls.name)} onChange={() => toggleAssignedClass(cls.name)} />
                        <span>{cls.name}</span>
                      </label>
                    ))}
                    {schoolStructure.classes.length === 0 && <p className="no-data">No classes yet.</p>}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                  <button type="button" onClick={() => setEditingUser(null)}
                    style={{ flex: 1, padding: 11, background: '#f1f5f9', border: '1.5px solid #e2e8f0', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit' }}>Cancel</button>
                  <button type="submit"
                    style={{ flex: 2, padding: 11, background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontFamily: 'inherit' }}>
                    ✅ Assign Teacher
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {loading && <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading users...</div>}

      {!loading && (
        <>
          {/* ── TEACHERS grouped by subject ── */}
          {showTeachers && (
            <div style={{ marginBottom: 32 }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#7c3aed', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>👨‍🏫 Teachers</span>
                <span style={{ background: '#f5f3ff', color: '#7c3aed', borderRadius: 8, padding: '2px 10px', fontSize: 13, fontWeight: 700 }}>{teachers.length}</span>
              </div>

              {teachers.length === 0 ? (
                <p className="no-data">{search ? `No teachers matching "${search}"` : 'No teachers found'}</p>
              ) : (
                sortedSubjectKeys.map(subject => (
                  <div key={subject} style={{ marginBottom: 20 }}>
                    {/* Subject group header */}
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10,
                      padding: '8px 14px', background: 'linear-gradient(135deg,#f5f3ff,#ede9fe)',
                      borderRadius: 10, border: '1.5px solid #ddd6fe'
                    }}>
                      <span style={{ fontSize: 16 }}>📚</span>
                      <span style={{ fontWeight: 700, color: '#6d28d9', fontSize: 14 }}>{subject}</span>
                      <span style={{ background: '#7c3aed', color: 'white', borderRadius: 6, padding: '1px 8px', fontSize: 11, fontWeight: 700, marginLeft: 'auto' }}>
                        {teachersBySubject[subject].length} teacher{teachersBySubject[subject].length > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10, paddingLeft: 8 }}>
                      {teachersBySubject[subject].map(t => (
                        <UserCard key={t._id} user={t} onAssign={startAssignment} onToggle={toggleStatus} onDelete={deleteUser} togglingId={togglingId} />
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ── STUDENTS grouped by class ── */}
          {showStudents && (
            <div style={{ marginBottom: 32 }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#2563eb', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>🎓 Students</span>
                <span style={{ background: '#eff6ff', color: '#2563eb', borderRadius: 8, padding: '2px 10px', fontSize: 13, fontWeight: 700 }}>{students.length}</span>
              </div>

              {students.length === 0 ? (
                <p className="no-data">{search ? `No students matching "${search}"` : 'No students found'}</p>
              ) : (
                sortedClassKeys.map(className => (
                  <div key={className} style={{ marginBottom: 20 }}>
                    {/* Class group header */}
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10,
                      padding: '8px 14px', background: 'linear-gradient(135deg,#eff6ff,#dbeafe)',
                      borderRadius: 10, border: '1.5px solid #bfdbfe'
                    }}>
                      <span style={{ fontSize: 16 }}>🏫</span>
                      <span style={{ fontWeight: 700, color: '#1d4ed8', fontSize: 14 }}>{className}</span>
                      <span style={{ background: '#2563eb', color: 'white', borderRadius: 6, padding: '1px 8px', fontSize: 11, fontWeight: 700, marginLeft: 'auto' }}>
                        {studentsByClass[className].length} student{studentsByClass[className].length > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10, paddingLeft: 8 }}>
                      {studentsByClass[className]
                        .sort((a, b) => (a.section || '').localeCompare(b.section || '') || a.name.localeCompare(b.name))
                        .map(s => (
                          <UserCard key={s._id} user={s} onAssign={startAssignment} onToggle={toggleStatus} onDelete={deleteUser} togglingId={togglingId} />
                        ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ── ADMINS (flat list, no grouping needed) ── */}
          {filter === 'all' && admins.length > 0 && (
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#475569', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>🛡 Admins</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
                {admins.map(a => (
                  <UserCard key={a._id} user={a} onAssign={startAssignment} onToggle={toggleStatus} onDelete={deleteUser} togglingId={togglingId} />
                ))}
              </div>
            </div>
          )}

          {filtered.length === 0 && !loading && (
            <p className="no-data">{search ? `No users matching "${search}"` : 'No users found'}</p>
          )}
        </>
      )}
    </div>
  );
}
