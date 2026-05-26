import React, { useState, useEffect, useRef } from 'react';
import GradingPortal from './GradingPortal';

const API = 'http://localhost:5000';
const tok = () => localStorage.getItem('token');

export default function ManageAssignments() {
  const [view, setView] = useState('list');
  const [assignments, setAssignments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [formData, setFormData] = useState({ title: '', description: '', subject: '', class: '', dueDate: '', totalMarks: 100 });
  const [questions, setQuestions] = useState([{ label: 'Question 1', maxMarks: 10 }]);
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [schoolStructure, setSchoolStructure] = useState({ classes: [], allSubjects: [] });
  const [teacherSubjects, setTeacherSubjects] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterClass, setFilterClass] = useState('all');
  const [exportingId, setExportingId] = useState(null);
  const [listError, setListError] = useState('');
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchAssignments();
    fetchSchoolStructure();
  }, []);

  const fetchSchoolStructure = async () => {
    try {
      const res = await fetch(`${API}/api/school-structure`, { headers: { Authorization: `Bearer ${tok()}` } });
      const data = await res.json();
      const s = data.structure || {};
      setSchoolStructure({ classes: s.classes || [], allSubjects: s.allSubjects || [] });

      // Get teacher's assigned subjects from localStorage
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const assigned = user.subjects || [];
      setTeacherSubjects(assigned.length > 0 ? assigned : s.allSubjects || []);
    } catch (e) { console.error(e); }
  };

  const fetchAssignments = async () => {
    try {
      setListError('');
      const res = await fetch(`${API}/api/assignments`, { headers: { Authorization: `Bearer ${tok()}` } });
      if (!res.ok) throw new Error('Failed to load assignments');
      const data = await res.json();
      setAssignments(data.assignments || []);
    } catch (e) {
      setListError('Failed to load assignments. Please refresh.');
    }
  };

  const openEdit = (a) => {
    setEditingAssignment(a);
    setFormData({
      title: a.title, description: a.description, subject: a.subject,
      class: a.class, dueDate: a.dueDate ? new Date(a.dueDate).toISOString().split('T')[0] : '',
      totalMarks: a.totalMarks
    });
    setQuestions(a.questions?.length > 0
      ? a.questions.map(q => ({ label: q.label, maxMarks: q.maxMarks }))
      : [{ label: 'Question 1', maxMarks: 10 }]);
    setAttachmentFile(null);
    setShowForm(true);
  };

  const openCreate = () => {
    setEditingAssignment(null);
    setFormData({ title: '', description: '', subject: '', class: '', dueDate: '', totalMarks: 100 });
    setQuestions([{ label: 'Question 1', maxMarks: 10 }]);
    setAttachmentFile(null);
    setShowForm(true);
  };

  const handleSaveAssignment = async (e) => {
    e.preventDefault();
    setFormError('');
    const totalFromQuestions = questions.reduce((s, q) => s + Number(q.maxMarks), 0);

    try {
      if (editingAssignment) {
        // Edit — JSON only (no file re-upload on edit)
        const body = { ...formData, questions, totalMarks: totalFromQuestions || formData.totalMarks };
        const res = await fetch(`${API}/api/assignments/${editingAssignment._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` },
          body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { setFormError(data.message || 'Failed to save'); return; }
      } else {
        // Create — use FormData to support file upload
        const fd = new FormData();
        fd.append('title', formData.title);
        fd.append('description', formData.description);
        fd.append('subject', formData.subject);
        fd.append('class', formData.class);
        fd.append('dueDate', formData.dueDate);
        fd.append('totalMarks', totalFromQuestions || formData.totalMarks);
        fd.append('questions', JSON.stringify(questions));
        if (attachmentFile) fd.append('file', attachmentFile);

        const res = await fetch(`${API}/api/assignments`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${tok()}` },
          body: fd
        });
        const data = await res.json();
        if (!res.ok) { setFormError(data.message || 'Failed to create'); return; }
      }

      setShowForm(false);
      setEditingAssignment(null);
      setFormData({ title: '', description: '', subject: '', class: '', dueDate: '', totalMarks: 100 });
      setQuestions([{ label: 'Question 1', maxMarks: 10 }]);
      setAttachmentFile(null);
      fetchAssignments();
    } catch (e) {
      setFormError('Network error. Please check your connection and try again.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this assignment? All submissions will remain.')) return;
    try {
      const res = await fetch(`${API}/api/assignments/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${tok()}` } });
      if (!res.ok) throw new Error('Delete failed');
      fetchAssignments();
    } catch (e) { alert('Failed to delete assignment. Please try again.'); }
  };

  const viewSubmissions = async (assignment) => {
    try {
      const res = await fetch(`${API}/api/assignments/${assignment._id}/submissions`, { headers: { Authorization: `Bearer ${tok()}` } });
      if (!res.ok) throw new Error('Failed to load submissions');
      const data = await res.json();
      setSubmissions(data.submissions || []);
      setSelectedAssignment(assignment);
      setView('submissions');
    } catch (e) { alert('Failed to load submissions. Please try again.'); }
  };

  const exportCSV = async (assignment) => {
    setExportingId(assignment._id);
    try {
      const res = await fetch(`${API}/api/assignments/${assignment._id}/submissions/export`, { headers: { Authorization: `Bearer ${tok()}` } });
      if (!res.ok) { alert('Export failed'); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url;
      a.download = `${assignment.title.replace(/[^a-z0-9]/gi, '_')}_grades.csv`;
      a.click(); URL.revokeObjectURL(url);
    } catch (e) { alert('Export failed'); }
    finally { setExportingId(null); }
  };

  const addQuestion = () => setQuestions(prev => [...prev, { label: `Question ${prev.length + 1}`, maxMarks: 10 }]);
  const updateQuestion = (i, field, val) => setQuestions(prev => { const q = [...prev]; q[i] = { ...q[i], [field]: val }; return q; });
  const removeQuestion = (i) => setQuestions(prev => prev.filter((_, idx) => idx !== i));
  const totalQMarks = questions.reduce((s, q) => s + Number(q.maxMarks || 0), 0);

  const filteredSubs = submissions.filter(s => filterStatus === 'all' ? true : s.status === filterStatus);
  const statusCounts = {
    all: submissions.length,
    submitted: submissions.filter(s => s.status === 'submitted').length,
    graded: submissions.filter(s => s.status === 'graded').length,
    late: submissions.filter(s => s.status === 'late').length,
  };

  // Unique classes from teacher's assignments for the filter dropdown
  const assignmentClasses = [...new Set(assignments.map(a => a.class).filter(Boolean))].sort();
  const filteredAssignments = filterClass === 'all'
    ? assignments
    : assignments.filter(a => a.class === filterClass);

  // ── GRADING VIEW ──
  if (view === 'grading' && selectedSubmission && selectedAssignment) {
    return (
      <GradingPortal
        submission={selectedSubmission}
        assignment={selectedAssignment}
        onBack={() => setView('submissions')}
        onGraded={() => viewSubmissions(selectedAssignment)}
      />
    );
  }

  // ── SUBMISSIONS VIEW ──
  if (view === 'submissions' && selectedAssignment) {
    return (
      <div className="dashboard-content">
        <div className="section-header">
          <button onClick={() => setView('list')} className="back-btn">← Assignments</button>
          <div>
            <h3>{selectedAssignment.title}</h3>
            <p style={{ color: '#6b7280', fontSize: 13 }}>{selectedAssignment.subject} · {selectedAssignment.class}</p>
          </div>
          <button onClick={() => exportCSV(selectedAssignment)} disabled={exportingId === selectedAssignment._id}
            className="review-btn" style={{ background: 'linear-gradient(135deg,#059669,#047857)', marginLeft: 'auto' }}>
            {exportingId === selectedAssignment._id ? '⏳ Exporting...' : '⬇ Export CSV'}
          </button>
        </div>
        <div className="sub-filter-tabs">
          {['all', 'submitted', 'graded', 'late'].map(s => (
            <button key={s} className={`sub-filter-tab ${filterStatus === s ? 'active' : ''}`} onClick={() => setFilterStatus(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
              <span className="sub-count">{statusCounts[s]}</span>
            </button>
          ))}
        </div>
        {filteredSubs.length === 0 ? (
          <div className="no-data">No {filterStatus === 'all' ? '' : filterStatus} submissions yet</div>
        ) : (
          <div className="submissions-table-wrap">
            <table className="submissions-table">
              <thead>
                <tr><th>Student</th><th>Class</th><th>Submitted</th><th>Files</th><th>Status</th><th>Score</th><th>Action</th></tr>
              </thead>
              <tbody>
                {filteredSubs.map(sub => (
                  <tr key={sub._id} className={sub.status === 'graded' ? 'row-graded' : ''}>
                    <td>
                      <div className="sub-student-cell">
                        <div className="sub-avatar">{sub.studentId?.name?.[0]?.toUpperCase()}</div>
                        <div>
                          <div className="sub-name">{sub.studentId?.name}</div>
                          <div className="sub-email">{sub.studentId?.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{sub.studentId?.class}</td>
                    <td>{new Date(sub.submittedAt).toLocaleDateString()}</td>
                    <td>
                      {sub.attachments?.length > 0
                        ? <span className="file-count-badge">📎 {sub.attachments.length}</span>
                        : <span style={{ color: '#9ca3af' }}>Text only</span>}
                    </td>
                    <td><span className={`status-badge ${sub.status}`}>{sub.status}</span></td>
                    <td>
                      {sub.marks !== null
                        ? <span className="score-cell">{sub.marks} / {selectedAssignment.totalMarks}</span>
                        : <span style={{ color: '#9ca3af' }}>—</span>}
                    </td>
                    <td>
                      <button className="review-btn" onClick={() => { setSelectedSubmission(sub); setView('grading'); }}>
                        {sub.status === 'graded' ? '👁 View' : '📝 Grade'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // ── LIST VIEW ──
  return (
    <div className="dashboard-content">
      <div className="section-header">
        <h3>Manage Assignments</h3>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* Class filter dropdown */}
          {assignmentClasses.length > 0 && (
            <select
              value={filterClass}
              onChange={e => setFilterClass(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', cursor: 'pointer' }}
              aria-label="Filter by class"
            >
              <option value="all">All Classes</option>
              {assignmentClasses.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          <button onClick={() => showForm ? setShowForm(false) : openCreate()} className="create-btn">
            {showForm ? '✕ Cancel' : '+ Create Assignment'}
          </button>
        </div>
      </div>

      {listError && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: '#991b1b', fontSize: 14 }}>
          ❌ {listError}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSaveAssignment} className="create-form assignment-form">
          {formError && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: '#991b1b', fontSize: 14 }}>
              ❌ {formError}
            </div>
          )}
          {editingAssignment && (
            <div style={{ background: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: 10, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#1d4ed8', fontWeight: 600 }}>
              ✏️ Editing: {editingAssignment.title}
            </div>
          )}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="a-title">Title</label>
              <input id="a-title" type="text" value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="a-subject">Subject</label>
              <select id="a-subject" value={formData.subject}
                onChange={e => setFormData({ ...formData, subject: e.target.value })} required>
                <option value="">Select Subject</option>
                {teacherSubjects.map((s, i) => <option key={i} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="a-class">Class</label>
              <select id="a-class" value={formData.class}
                onChange={e => setFormData({ ...formData, class: e.target.value })} required
                disabled={!!editingAssignment}>
                <option value="">Select Class</option>
                {schoolStructure.classes?.map((c, i) => <option key={i} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="a-due">Due Date {editingAssignment && <span style={{ color: '#059669', fontSize: 11 }}>← extend here</span>}</label>
              <input id="a-due" type="date" value={formData.dueDate}
                onChange={e => setFormData({ ...formData, dueDate: e.target.value })} required />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="a-desc">Description / Instructions</label>
            <textarea id="a-desc" rows={3} value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })} required />
          </div>

          {/* File attachment — only on create */}
          {!editingAssignment && (
            <div className="form-group">
              <label>Attach File <span style={{ color: '#94a3b8', fontWeight: 400 }}>(optional — PDF, DOCX, images, etc.)</span></label>
              <div className="file-upload-box">
                <input
                  ref={fileInputRef}
                  type="file"
                  id="assignment-file"
                  onChange={e => setAttachmentFile(e.target.files[0] || null)}
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif,.zip,.rar,.xlsx,.csv"
                  style={{ display: 'none' }}
                />
                <label htmlFor="assignment-file" className="file-upload-label" style={{ cursor: 'pointer' }}>
                  {attachmentFile ? (
                    <div className="file-selected">
                      <span>📎</span>
                      <span>{attachmentFile.name}</span>
                      <span className="file-size">({(attachmentFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                    </div>
                  ) : (
                    <div className="file-placeholder">
                      <span className="upload-icon">📁</span>
                      <span>Click to attach a file</span>
                      <small>PDF, DOCX, PPT, images, ZIP — max 100MB</small>
                    </div>
                  )}
                </label>
                {attachmentFile && (
                  <button type="button" className="remove-file-btn" onClick={() => { setAttachmentFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}>
                    ✕ Remove
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="questions-builder">
            <div className="qb-header">
              <h4>Questions &amp; Marks</h4>
              <span className="qb-total">Total: {totalQMarks} marks</span>
            </div>
            {questions.map((q, i) => (
              <div key={i} className="qb-row">
                <span className="qb-num">Q{i + 1}</span>
                <input type="text" placeholder="Question label" value={q.label}
                  onChange={e => updateQuestion(i, 'label', e.target.value)} className="qb-label-input" />
                <input type="number" min="1" value={q.maxMarks}
                  onChange={e => updateQuestion(i, 'maxMarks', e.target.value)} className="qb-marks-input" />
                <span className="qb-marks-label">marks</span>
                {questions.length > 1 && (
                  <button type="button" className="qb-remove" onClick={() => removeQuestion(i)}>✕</button>
                )}
              </div>
            ))}
            <button type="button" className="qb-add-btn" onClick={addQuestion}>+ Add Question</button>
          </div>
          <button type="submit" className="create-btn" style={{ marginTop: 16 }}>
            {editingAssignment ? '💾 Save Changes' : '📝 Create Assignment'}
          </button>
        </form>
      )}

      {filteredAssignments.length === 0 && !listError && (
        <p className="no-data">{filterClass !== 'all' ? `No assignments for ${filterClass}` : 'No assignments created yet'}</p>
      )}

      <div className="items-grid">
        {filteredAssignments.map(a => {
          const isOverdue = new Date() > new Date(a.dueDate);
          return (
            <div key={a._id} className="item-card assignment-item-card">
              <div className="aic-header">
                <span className="aic-subject">{a.subject}</span>
                <span className="aic-class">{a.class}</span>
              </div>
              <h4 className="aic-title">{a.title}</h4>
              <p className="aic-desc">{a.description?.substring(0, 80)}{a.description?.length > 80 ? '...' : ''}</p>
              {a.attachments?.length > 0 && (
                <div style={{ fontSize: 12, color: '#2563eb', marginBottom: 4 }}>
                  📎 {a.attachments.length} attachment{a.attachments.length > 1 ? 's' : ''}
                  {a.attachments.map((att, i) => (
                    <a key={i} href={`http://localhost:5000${att.url}`} target="_blank" rel="noreferrer"
                      style={{ marginLeft: 8, color: '#2563eb', textDecoration: 'underline' }}>
                      {att.filename}
                    </a>
                  ))}
                </div>
              )}
              <div className="aic-meta">
                <span style={{ color: isOverdue ? '#dc2626' : '#64748b' }}>
                  📅 {new Date(a.dueDate).toLocaleDateString()} {isOverdue ? '⚠ Overdue' : ''}
                </span>
                <span>🎯 {a.totalMarks} marks</span>
                {a.questions?.length > 0 && <span>❓ {a.questions.length} Qs</span>}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                <button className="view-subs-btn" style={{ flex: 1 }} onClick={() => viewSubmissions(a)}>
                  📋 Submissions
                </button>
                <button className="review-btn" onClick={() => openEdit(a)} title="Edit assignment">✏️</button>
                <button className="review-btn" style={{ background: 'linear-gradient(135deg,#059669,#047857)' }}
                  onClick={() => exportCSV(a)} disabled={exportingId === a._id} title="Export grades CSV">
                  {exportingId === a._id ? '⏳' : '⬇'}
                </button>
                <button className="delete-btn" onClick={() => handleDelete(a._id)} title="Delete assignment">🗑</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
