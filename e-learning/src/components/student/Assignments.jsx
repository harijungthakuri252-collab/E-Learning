import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Student.css';
import './AssignmentExtra.css';

function DeadlineCountdown({ dueDate }) {
  const now = new Date();
  const due = new Date(dueDate);
  const diff = due - now;
  if (diff <= 0) return <span className="deadline-overdue">⚠ Overdue</span>;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  if (days > 0) return <span className={`deadline-badge ${days <= 2 ? 'urgent' : 'ok'}`}>⏰ {days}d {hours}h left</span>;
  return <span className="deadline-badge urgent">⏰ {hours}h left</span>;
}

const STATUS_CONFIG = {
  submitted: { label: 'Submitted', bg: '#dbeafe', color: '#1d4ed8', icon: '📤' },
  graded:    { label: 'Graded',    bg: '#d1fae5', color: '#065f46', icon: '✅' },
  late:      { label: 'Late',      bg: '#fee2e2', color: '#991b1b', icon: '⚠' },
};

export default function Assignments() {
  const [assignments, setAssignments] = useState([]);
  const [mySubmissions, setMySubmissions] = useState({});
  const [schoolStructure, setSchoolStructure] = useState({ classes: [], allSubjects: [] });
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [viewingResult, setViewingResult] = useState(null);
  const [resubmitting, setResubmitting] = useState(null); // assignment being resubmitted
  const [content, setContent] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [userClass, setUserClass] = useState('');
  const [fetchError, setFetchError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    setUserClass(user?.class || '');
    fetchSchoolStructure();
  }, []);

  useEffect(() => {
    if (schoolStructure !== null) fetchAssignments();
  }, [selectedSubject, schoolStructure]);

  const fetchSchoolStructure = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/school-structure', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setSchoolStructure(data.structure || { classes: [], allSubjects: [] });
    } catch (e) { setSchoolStructure({ classes: [], allSubjects: [] }); }
  };

  const getClassSubjects = () => {
    if (!schoolStructure || !userClass) return [];
    return schoolStructure.classes?.find(c => c.name === userClass)?.subjects || [];
  };

  const fetchAssignments = async () => {
    try {
      setFetchError('');
      const token = localStorage.getItem('token');
      const url = selectedSubject === 'all'
        ? 'http://localhost:5000/api/assignments'
        : `http://localhost:5000/api/assignments?subject=${selectedSubject}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        if (res.status === 401) {
          localStorage.clear();
          navigate('/login', { replace: true });
          return;
        }
        throw new Error('Failed to load assignments');
      }
      const data = await res.json();
      const list = data.assignments || [];
      setAssignments(list);
      fetchMySubmissions(list);
    } catch (e) {
      setFetchError('Failed to load assignments. Please refresh.');
    }
  };

  const fetchMySubmissions = async (list) => {
    const token = localStorage.getItem('token');
    const map = {};
    await Promise.all(list.map(async (a) => {
      try {
        const res = await fetch(`http://localhost:5000/api/assignments/${a._id}/my-submission`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) { const d = await res.json(); if (d.submission) map[a._id] = d.submission; }
      } catch (e) {}
    }));
    setMySubmissions(map);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    
    // Check file size (increased to 100MB for code projects)
    if (file.size > 100 * 1024 * 1024) { 
      alert('File must be under 100MB'); 
      return; 
    }
    
    // Validate file type
    const allowedTypes = [
      // Documents
      'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain', 'text/markdown', 'application/rtf',
      
      // Images
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp',
      
      // Code files (text-based)
      'text/x-c', 'text/x-c++', 'text/x-csharp', 'text/x-java', 'text/x-python', 'text/javascript',
      'text/typescript', 'text/x-ruby', 'text/x-php', 'text/x-go', 'text/x-r', 'text/html', 'text/css',
      'application/json', 'application/xml', 'text/xml', 'application/x-yaml', 'text/yaml',
      
      // Jupyter notebooks
      'application/x-ipynb+json',
      
      // Spreadsheets
      'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv',
      
      // Archives
      'application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed', 'application/x-tar',
      'application/gzip',
      
      // Audio/Video (for multimedia assignments)
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'video/mp4', 'video/webm', 'video/ogg'
    ];
    
    // For files without proper MIME type, check extension
    const fileName = file.name.toLowerCase();
    const extension = fileName.split('.').pop();
    const codeExtensions = [
      'c', 'cpp', 'cc', 'cxx', 'h', 'hpp', 'cs', 'java', 'py', 'pyw', 'js', 'jsx', 'ts', 'tsx',
      'rb', 'php', 'go', 'r', 'html', 'htm', 'css', 'scss', 'sass', 'less', 'json', 'xml',
      'yaml', 'yml', 'md', 'txt', 'sql', 'sh', 'bat', 'ps1', 'swift', 'kt', 'scala', 'clj',
      'hs', 'elm', 'dart', 'vue', 'svelte', 'ipynb', 'rmd', 'tex', 'bib', 'cfg', 'ini', 'toml'
    ];
    
    if (!allowedTypes.includes(file.type) && !codeExtensions.includes(extension)) {
      alert(`File type not supported. Please upload documents, images, code files, or archives.`);
      return;
    }
    
    setSelectedFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content && !selectedFile) {
      alert('Please provide either a written answer or attach a file before submitting.');
      return;
    }
    
    setLoading(true);
    const fd = new FormData();
    fd.append('content', content);
    if (selectedFile) fd.append('file', selectedFile);
    const isResub = !!resubmitting;
    const assignmentId = isResub ? resubmitting._id : selectedAssignment._id;
    const endpoint = isResub
      ? `http://localhost:5000/api/assignments/${assignmentId}/resubmit`
      : `http://localhost:5000/api/assignments/${assignmentId}/submit`;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(endpoint, {
        method: isResub ? 'PUT' : 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd
      });
      if (res.ok) {
        // Show success feedback
        const successMsg = isResub ? 'Assignment resubmitted successfully!' : 'Assignment submitted successfully!';
        alert(successMsg);
        
        setSelectedAssignment(null);
        setResubmitting(null);
        setContent('');
        setSelectedFile(null);
        fetchAssignments();
      } else {
        const d = await res.json();
        alert(d.message || 'Submission failed. Please try again.');
      }
    } catch (e) {
      console.error('Submit error:', e);
      alert('Network error — could not reach server. Please check your connection and try again.');
    }
    finally { setLoading(false); }
  };

  const getFileIcon = (name = '') => {
    const ext = name.split('.').pop().toLowerCase();
    const icons = {
      // Documents
      'pdf': '📕', 'doc': '📘', 'docx': '📘', 'ppt': '📙', 'pptx': '📙', 'txt': '📄', 'md': '📝', 'rtf': '📄',
      
      // Images
      'jpg': '🖼️', 'jpeg': '🖼️', 'png': '🖼️', 'gif': '🖼️', 'webp': '🖼️', 'svg': '🖼️', 'bmp': '🖼️',
      
      // Code files
      'c': '⚙️', 'cpp': '⚙️', 'cc': '⚙️', 'cxx': '⚙️', 'h': '⚙️', 'hpp': '⚙️',
      'cs': '🔷', 'java': '☕', 'py': '🐍', 'pyw': '🐍', 'js': '🟨', 'jsx': '⚛️', 'ts': '🔷', 'tsx': '⚛️',
      'rb': '💎', 'php': '🐘', 'go': '🐹', 'r': '📊', 'swift': '🦉', 'kt': '🟣', 'scala': '🔴',
      'html': '🌐', 'htm': '🌐', 'css': '🎨', 'scss': '🎨', 'sass': '🎨', 'less': '🎨',
      'json': '📋', 'xml': '📋', 'yaml': '📋', 'yml': '📋', 'sql': '🗃️', 'sh': '💻', 'bat': '💻', 'ps1': '💻',
      
      // Jupyter & Data Science
      'ipynb': '📓', 'rmd': '📊', 'csv': '📊',
      
      // Spreadsheets
      'xlsx': '📊', 'xls': '📊',
      
      // Archives
      'zip': '🗜️', 'rar': '🗜️', '7z': '🗜️', 'tar': '🗜️', 'gz': '🗜️',
      
      // Audio/Video
      'mp3': '🎵', 'wav': '🎵', 'ogg': '🎵', 'mp4': '🎬', 'webm': '🎬', 'mov': '🎬'
    };
    return icons[ext] || '📄';
  };

  const isOverdue = (d) => new Date() > new Date(d);

  const filteredAssignments = assignments.filter(a => {
    const sub = mySubmissions[a._id];
    if (statusFilter === 'pending') return !sub;
    if (statusFilter === 'submitted') return sub && sub.status !== 'graded';
    if (statusFilter === 'graded') return sub?.status === 'graded';
    return true;
  });

  const counts = {
    all: assignments.length,
    pending: assignments.filter(a => !mySubmissions[a._id]).length,
    submitted: assignments.filter(a => mySubmissions[a._id] && mySubmissions[a._id].status !== 'graded').length,
    graded: assignments.filter(a => mySubmissions[a._id]?.status === 'graded').length,
  };

  // ── RESULT VIEW ──
  if (viewingResult) {
    const sub = viewingResult;
    const pct = sub.assignmentId?.totalMarks > 0 ? Math.round((sub.marks / sub.assignmentId.totalMarks) * 100) : 0;
    const scoreColor = pct >= 80 ? '#059669' : pct >= 60 ? '#d97706' : '#dc2626';
    return (
      <div className="dashboard-content">
          <div className="result-detail-card">
            <div className="rdc-header">
              <h3>{sub.assignmentId?.title}</h3>
              <span className="subject-tag">{sub.assignmentId?.subject}</span>
            </div>
            <div className="rdc-score-banner" style={{ borderColor: scoreColor }}>
              <div className="rdc-score-circle" style={{ background: scoreColor }}>
                <span className="rdc-score-num">{sub.marks}</span>
                <span className="rdc-score-total">/ {sub.assignmentId?.totalMarks}</span>
              </div>
              <div className="rdc-score-info">
                <div className="rdc-pct" style={{ color: scoreColor }}>{pct}%</div>
                <div className="rdc-grade-label">{pct >= 80 ? '🏆 Excellent' : pct >= 60 ? '👍 Good' : '📚 Needs Improvement'}</div>
                <div className="rdc-graded-on">Graded: {new Date(sub.gradedAt).toLocaleDateString()}</div>
              </div>
            </div>
            {sub.questionGrades?.length > 0 && (
              <div className="rdc-section">
                <h4>Per-Question Breakdown</h4>
                <div className="rdc-questions">
                  {sub.questionGrades.map((q, i) => {
                    const qPct = q.maxMarks > 0 ? (q.marksAwarded / q.maxMarks) * 100 : 0;
                    const qColor = qPct >= 80 ? '#059669' : qPct >= 60 ? '#d97706' : '#dc2626';
                    return (
                      <div key={i} className="rdc-q-row">
                        <div className="rdc-q-info">
                          <span className="rdc-q-label">Q{q.questionNumber}: {q.questionLabel}</span>
                          <span className="rdc-q-score" style={{ color: qColor }}>{q.marksAwarded} / {q.maxMarks}</span>
                        </div>
                        <div className="rdc-q-bar"><div className="rdc-q-fill" style={{ width: `${qPct}%`, background: qColor }} /></div>
                        {q.feedback && <p className="rdc-q-feedback">💬 {q.feedback}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {sub.feedback && (
              <div className="rdc-section">
                <h4>Teacher's Feedback</h4>
                <div className="rdc-feedback-box">{sub.feedback}</div>
              </div>
            )}
          </div>
        </div>
    );
  }

  // ── SUBMISSION FORM (new submit OR resubmit) ──
  const activeAssignment = selectedAssignment || resubmitting;
  if (activeAssignment && !viewingResult) {
    const isResub = !!resubmitting;
    const existingSub = isResub ? mySubmissions[resubmitting._id] : null;
    return (
      <div className="dashboard-content">
          <div className="asn-submit-layout">
            <div className="asn-detail-panel">
              <div className="asn-detail-header">
                <span className="subject-tag">{activeAssignment.subject}</span>
                <h2>{activeAssignment.title}</h2>
                {isResub && (
                  <div style={{ background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: 10, padding: '10px 14px', marginTop: 12, fontSize: 13, color: '#92400e' }}>
                    🔄 <strong>Resubmission</strong> — your previous submission will be replaced. Only allowed before the deadline.
                  </div>
                )}
              </div>
              <div className="asn-detail-meta">
                <div className="asn-meta-item"><span>📅 Due Date</span><strong>{new Date(activeAssignment.dueDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong></div>
                <div className="asn-meta-item"><span>🎯 Total Marks</span><strong>{activeAssignment.totalMarks}</strong></div>
                <div className="asn-meta-item"><span>👨‍🏫 Teacher</span><strong>{activeAssignment.teacherId?.name}</strong></div>
              </div>
              <div className="asn-instructions">
                <h4>📋 Instructions</h4>
                <p>{activeAssignment.description}</p>
              </div>
              {activeAssignment.questions?.length > 0 && (
                <div className="asn-questions-panel">
                  <h4>❓ Questions</h4>
                  {activeAssignment.questions.map((q, i) => (
                    <div key={i} className="asn-q-item">
                      <div className="asn-q-num">Q{i + 1}</div>
                      <div className="asn-q-body">
                        <span>{q.label}</span>
                        <span className="asn-q-marks">{q.maxMarks} marks</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="asn-form-panel">
              <h3>{isResub ? '🔄 Resubmit Assignment' : 'Your Submission'}</h3>
              {isResub && existingSub?.content && (
                <div style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: 10, padding: 12, marginBottom: 14, fontSize: 13, color: '#64748b' }}>
                  <strong>Previous answer:</strong> {existingSub.content.substring(0, 200)}{existingSub.content.length > 200 ? '...' : ''}
                </div>
              )}
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="sub-content">Written Answer</label>
                  <textarea id="sub-content" value={content} onChange={e => setContent(e.target.value)}
                    rows={10} placeholder={isResub ? 'Update your answer here...' : 'Type your answer here. Address each question clearly...'} />
                </div>
                <div className="form-group">
                  <label>Attach File <span style={{ color: '#94a3b8', fontWeight: 400 }}>(optional)</span></label>
                  <div className="file-upload-box">
                    <input 
                      type="file" 
                      id="file-upload" 
                      onChange={handleFileChange}
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.rtf,.jpg,.jpeg,.png,.gif,.webp,.svg,.bmp,.c,.cpp,.cc,.cxx,.h,.hpp,.cs,.java,.py,.pyw,.js,.jsx,.ts,.tsx,.rb,.php,.go,.r,.swift,.kt,.scala,.html,.htm,.css,.scss,.sass,.less,.json,.xml,.yaml,.yml,.sql,.sh,.bat,.ps1,.ipynb,.rmd,.csv,.xlsx,.xls,.zip,.rar,.7z,.tar,.gz,.mp3,.wav,.ogg,.mp4,.webm,.mov"
                      disabled={loading}
                    />
                    <label htmlFor="file-upload" className={`file-upload-label ${loading ? 'disabled' : ''}`}>
                      {selectedFile ? (
                        <div className="file-selected">
                          <span className="file-icon">{getFileIcon(selectedFile.name)}</span>
                          <div className="file-info">
                            <span className="file-name">{selectedFile.name}</span>
                            <div className="file-details">
                              <span className="file-size">({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                              <span className="file-type">{selectedFile.type || 'Unknown type'}</span>
                            </div>
                          </div>
                          <div className="file-status">
                            <span className="status-icon">✅</span>
                            <span className="status-text">Ready to submit</span>
                          </div>
                        </div>
                      ) : (
                        <div className="file-placeholder">
                          <div className="upload-area">
                            <span className="upload-icon">📁</span>
                            <div className="upload-text">
                              <span className="upload-title">Click to attach file or drag & drop</span>
                              <small className="upload-subtitle">
                                All file types supported: Documents, Images, Code files, Archives, Media
                              </small>
                              <div className="file-types-grid">
                                <span className="file-type-chip">📄 Documents</span>
                                <span className="file-type-chip">🖼️ Images</span>
                                <span className="file-type-chip">💻 Code Files</span>
                                <span className="file-type-chip">🗜️ Archives</span>
                              </div>
                              <small className="size-limit">Maximum file size: 100MB</small>
                            </div>
                          </div>
                        </div>
                      )}
                    </label>
                    {selectedFile && (
                      <button 
                        type="button" 
                        onClick={() => setSelectedFile(null)} 
                        className="remove-file-btn"
                        disabled={loading}
                      >
                        ✕ Remove File
                      </button>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="back-btn" style={{ flex: 1 }}
                    onClick={() => { setSelectedAssignment(null); setResubmitting(null); setContent(''); setSelectedFile(null); }}>
                    ← Back
                  </button>
                  <button type="submit" disabled={loading || (!content && !selectedFile)} className="submit-btn" style={{ flex: 2, padding: 14, fontSize: 15 }}>
                    {loading ? 'Submitting...' : isResub ? '🔄 Resubmit' : '📤 Submit Assignment'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
    );
  }

  // ── ASSIGNMENT LIST ──
  return (
    <div className="dashboard-content">

        {fetchError && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: '#991b1b', fontSize: 14 }}>
            ❌ {fetchError}
            <button onClick={fetchAssignments} style={{ marginLeft: 12, background: 'none', border: 'none', color: '#991b1b', cursor: 'pointer', fontWeight: 700, textDecoration: 'underline' }}>Retry</button>
          </div>
        )}

        {/* Status filter tabs */}
        <div className="asn-status-tabs">
          {[['all','All'], ['pending','Pending'], ['submitted','Submitted'], ['graded','Graded']].map(([val, label]) => (
            <button key={val} className={`asn-status-tab ${statusFilter === val ? 'active' : ''}`}
              onClick={() => setStatusFilter(val)}>
              {label}
              <span className="asn-tab-count">{counts[val]}</span>
            </button>
          ))}
        </div>

        {/* Subject filter */}
        <div className="filter-section">
          <label htmlFor="subject-filter">Subject:</label>
          <select id="subject-filter" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
            <option value="all">All Subjects</option>
            {getClassSubjects().map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {filteredAssignments.length === 0 && <div className="no-data">No assignments found</div>}

        <div className="asn-list">
          {filteredAssignments.map(a => {
            const sub = mySubmissions[a._id];
            const overdue = isOverdue(a.dueDate);
            const sc = sub ? STATUS_CONFIG[sub.status] : null;
            return (
              <div key={a._id} className={`asn-row ${overdue && !sub ? 'asn-row-overdue' : ''}`}>
                <div className="asn-row-left">
                  <div className="asn-row-subject">{a.subject}</div>
                  <h3 className="asn-row-title">{a.title}</h3>
                  <p className="asn-row-desc">{a.description?.substring(0, 120)}{a.description?.length > 120 ? '...' : ''}</p>
                  <div className="asn-row-meta">
                    <span>👨‍🏫 {a.teacherId?.name}</span>
                    <span>🎯 {a.totalMarks} marks</span>
                    {a.questions?.length > 0 && <span>❓ {a.questions.length} questions</span>}
                  </div>
                </div>
                <div className="asn-row-right">
                  <div className="asn-row-due">
                    <div className="asn-due-label">Due Date</div>
                    <div className="asn-due-date">{new Date(a.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                    {!sub && <DeadlineCountdown dueDate={a.dueDate} />}
                  </div>
                  {sc && (
                    <div className="asn-status-pill" style={{ background: sc.bg, color: sc.color }}>
                      {sc.icon} {sc.label}
                    </div>
                  )}
                  {sub?.status === 'graded' ? (
                    <div>
                      <div className="asn-score-display">{sub.marks}/{a.totalMarks}</div>
                      <button className="view-result-btn" onClick={() => setViewingResult(sub)}>View Feedback</button>
                    </div>
                  ) : sub ? (
                    <div>
                      <div className="submitted-notice">✅ Awaiting grading</div>
                      {!isOverdue(a.dueDate) && (
                        <button className="back-btn" style={{ marginTop: 6, width: '100%', fontSize: 12 }}
                          onClick={() => { setResubmitting(a); setContent(sub.content || ''); setSelectedFile(null); }}>
                          🔄 Resubmit
                        </button>
                      )}
                    </div>
                  ) : (
                    <button className="submit-btn" onClick={() => setSelectedAssignment(a)}>
                      📤 Submit
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
    </div>
  );
}
