import React, { useState, useEffect } from 'react';

const LETTERS = ['A', 'B', 'C', 'D'];
const API = 'http://localhost:5000';
const tok = () => localStorage.getItem('token');

export default function ManageQuizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [viewingQuiz, setViewingQuiz] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '', subject: '', class: '', duration: 30, questions: [],
    isExam: false, isDraft: false, releaseAt: ''
  });
  const [currentQuestion, setCurrentQuestion] = useState({ question: '', options: ['', '', '', ''], correctAnswer: 0, marks: 1 });
  const [schoolStructure, setSchoolStructure] = useState({ classes: [], allSubjects: [] });
  const [teacherSubjects, setTeacherSubjects] = useState([]);
  const [listError, setListError] = useState('');
  const [formError, setFormError] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'quiz' | 'exam' | 'draft'
  const [filterClass, setFilterClass] = useState('all');
  const [releasingId, setReleasingId] = useState(null);

  useEffect(() => { fetchQuizzes(); fetchSchoolStructure(); }, []);

  const fetchSchoolStructure = async () => {
    try {
      const res = await fetch(`${API}/api/school-structure`, { headers: { Authorization: `Bearer ${tok()}` } });
      const data = await res.json();
      setSchoolStructure({ classes: data.structure?.classes || [], allSubjects: data.structure?.allSubjects || [] });
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const assigned = user.subjects || [];
      setTeacherSubjects(assigned.length > 0 ? assigned : data.structure?.allSubjects || []);
    } catch (e) { console.error(e); }
  };

  const fetchQuizzes = async () => {
    try {
      setListError('');
      const res = await fetch(`${API}/api/quizzes`, { headers: { Authorization: `Bearer ${tok()}` } });
      if (!res.ok) throw new Error('Failed to load quizzes');
      const data = await res.json();
      setQuizzes(data.quizzes || []);
    } catch (e) { setListError('Failed to load quizzes. Please refresh.'); }
  };

  const addQuestion = () => {
    if (!currentQuestion.question.trim()) { alert('Question text is required'); return; }
    if (/^\d+$/.test(currentQuestion.question.trim())) { alert('Question cannot be numbers only'); return; }
    if (currentQuestion.options.some(o => !o.trim())) { alert('All 4 options must be filled in'); return; }
    if (!currentQuestion.marks || Number(currentQuestion.marks) < 1) { alert('Marks must be at least 1'); return; }
    setFormData(prev => ({ ...prev, questions: [...prev.questions, { ...currentQuestion, marks: Number(currentQuestion.marks) }] }));
    setCurrentQuestion({ question: '', options: ['', '', '', ''], correctAnswer: 0, marks: 1 });
  };

  const removeQuestion = (index) => setFormData(prev => ({ ...prev, questions: prev.questions.filter((_, i) => i !== index) }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!formData.title.trim()) { setFormError('Quiz title is required'); return; }
    if (!formData.subject) { setFormError('Please select a subject'); return; }
    if (!formData.class) { setFormError('Please select a class'); return; }
    if (Number(formData.duration) < 1) { setFormError('Duration must be at least 1 minute'); return; }
    if (formData.questions.length === 0) { setFormError('Add at least one question'); return; }
    if (formData.isDraft && formData.isExam && !formData.releaseAt) {
      setFormError('Please set a release date/time for the exam draft'); return;
    }
    try {
      const url = editingQuiz ? `${API}/api/quizzes/${editingQuiz._id}` : `${API}/api/quizzes`;
      const method = editingQuiz ? 'PUT' : 'POST';
      const payload = {
        ...formData,
        releaseAt: formData.releaseAt || null
      };
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) { setFormError(data.message || 'Failed to save'); return; }
      setShowForm(false);
      setEditingQuiz(null);
      setFormData({ title: '', subject: '', class: '', duration: 30, questions: [], isExam: false, isDraft: false, releaseAt: '' });
      fetchQuizzes();
    } catch (e) { setFormError('Network error. Please try again.'); }
  };

  const handleDelete = async (quizId) => {
    if (!window.confirm('Delete this quiz?')) return;
    try {
      const res = await fetch(`${API}/api/quizzes/${quizId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${tok()}` } });
      if (!res.ok) throw new Error('Delete failed');
      if (viewingQuiz?._id === quizId) setViewingQuiz(null);
      fetchQuizzes();
    } catch (e) { alert('Failed to delete quiz. Please try again.'); }
  };

  const handleRelease = async (quiz) => {
    if (!window.confirm(`Release "${quiz.title}" to students now?`)) return;
    setReleasingId(quiz._id);
    try {
      const res = await fetch(`${API}/api/quizzes/${quiz._id}/release`, { method: 'PUT', headers: { Authorization: `Bearer ${tok()}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Release failed');
      fetchQuizzes();
    } catch (e) { alert(e.message || 'Failed to release. Please try again.'); }
    finally { setReleasingId(null); }
  };

  const openEdit = (quiz) => {
    setEditingQuiz(quiz);
    setFormData({
      title: quiz.title, subject: quiz.subject, class: quiz.class,
      duration: quiz.duration, questions: quiz.questions || [],
      isExam: !!quiz.isExam, isDraft: !!quiz.isDraft,
      releaseAt: quiz.releaseAt ? new Date(quiz.releaseAt).toISOString().slice(0, 16) : ''
    });
    setCurrentQuestion({ question: '', options: ['', '', '', ''], correctAnswer: 0, marks: 1 });
    setShowForm(true);
    setViewingQuiz(null);
  };

  const exportCSV = async (quiz) => {
    try {
      const res = await fetch(`${API}/api/quizzes/${quiz._id}/results/export`, { headers: { Authorization: `Bearer ${tok()}` } });
      if (!res.ok) { alert('Export failed'); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url;
      a.download = `${quiz.title.replace(/[^a-z0-9]/gi, '_')}_results.csv`;
      a.click(); URL.revokeObjectURL(url);
    } catch (e) { alert('Export failed'); }
  };

  const fetchAnalytics = async (quizId) => {
    setAnalyticsLoading(true); setAnalytics(null);
    try {
      const res = await fetch(`${API}/api/quizzes/${quizId}/analytics`, { headers: { Authorization: `Bearer ${tok()}` } });
      if (!res.ok) throw new Error('Failed to load analytics');
      setAnalytics(await res.json());
    } catch (e) { alert('Failed to load analytics. Please try again.'); }
    finally { setAnalyticsLoading(false); }
  };

  const totalMarks = formData.questions.reduce((s, q) => s + Number(q.marks), 0);
  const quizClasses = [...new Set(quizzes.map(q => q.class).filter(Boolean))].sort();

  const displayedQuizzes = quizzes.filter(q => {
    const classMatch = filterClass === 'all' || q.class === filterClass;
    if (!classMatch) return false;
    if (filterTab === 'quiz')  return !q.isExam && !q.isDraft;
    if (filterTab === 'exam')  return q.isExam && !q.isDraft;
    if (filterTab === 'draft') return q.isDraft;
    return true;
  });

  // ── QUIZ DETAIL VIEW ──
  if (viewingQuiz) {
    return (
      <div className="dashboard-content">
        <div className="section-header">
          <button onClick={() => { setViewingQuiz(null); setAnalytics(null); }} className="back-btn">← Back</button>
          <div>
            <h3>{viewingQuiz.title}</h3>
            <p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>
              {viewingQuiz.subject} · Class {viewingQuiz.class} · {viewingQuiz.duration} min · {viewingQuiz.totalMarks} marks
              {viewingQuiz.isExam && <span style={{ marginLeft: 8, background: '#7c3aed', color: 'white', borderRadius: 6, padding: '2px 8px', fontSize: 11 }}>📋 EXAM</span>}
              {viewingQuiz.isDraft && <span style={{ marginLeft: 8, background: '#f59e0b', color: 'white', borderRadius: 6, padding: '2px 8px', fontSize: 11 }}>📝 DRAFT</span>}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {viewingQuiz.isDraft && (
              <button onClick={() => handleRelease(viewingQuiz)} disabled={releasingId === viewingQuiz._id}
                className="create-btn" style={{ background: 'linear-gradient(135deg,#059669,#047857)' }}>
                {releasingId === viewingQuiz._id ? '⏳ Releasing...' : '🚀 Release Now'}
              </button>
            )}
            <button onClick={() => fetchAnalytics(viewingQuiz._id)} className="review-btn" style={{ background: 'linear-gradient(135deg,#059669,#047857)' }}>📊 Analytics</button>
            <button onClick={() => openEdit(viewingQuiz)} className="review-btn">✏️ Edit</button>
            <button onClick={() => exportCSV(viewingQuiz)} className="review-btn" style={{ background: 'linear-gradient(135deg,#0891b2,#0e7490)' }}>⬇ CSV</button>
            <button onClick={() => handleDelete(viewingQuiz._id)} className="delete-btn">🗑 Delete</button>
          </div>
        </div>

        {viewingQuiz.isDraft && viewingQuiz.releaseAt && (
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '10px 16px', marginBottom: 16, fontSize: 13, color: '#92400e' }}>
            ⏰ Scheduled release: <strong>{new Date(viewingQuiz.releaseAt).toLocaleString()}</strong>
          </div>
        )}

        {analyticsLoading && <div style={{ background: 'white', borderRadius: 14, padding: 24, marginBottom: 20, textAlign: 'center', color: '#64748b' }}>Loading analytics...</div>}
        {analytics && !analyticsLoading && (
          <div style={{ background: 'white', borderRadius: 16, padding: 24, marginBottom: 24, border: '1.5px solid #f1f5f9' }}>
            <h4 style={{ margin: '0 0 18px', fontSize: 16, fontWeight: 700 }}>📊 Analytics</h4>
            {analytics.totalAttempts === 0 ? <p style={{ color: '#94a3b8' }}>No students have taken this yet.</p> : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 12, marginBottom: 20 }}>
                  {[
                    { label: 'Attempts', value: analytics.totalAttempts, color: '#2563eb', bg: '#eff6ff' },
                    { label: 'Avg Score', value: `${analytics.avgScore}/${viewingQuiz.totalMarks}`, color: '#7c3aed', bg: '#f5f3ff' },
                    { label: 'Avg %', value: `${analytics.avgPercentage}%`, color: '#ea580c', bg: '#fff7ed' },
                    { label: 'Pass Rate', value: `${analytics.passRate}%`, color: '#059669', bg: '#f0fdf4' },
                  ].map(s => (
                    <div key={s.label} style={{ background: s.bg, borderRadius: 12, padding: '14px 16px', textAlign: 'center' }}>
                      <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.value}</div>
                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 3 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(analytics.questionStats || []).map((qs, i) => {
                    const rate = parseFloat(qs.correctRate);
                    const barColor = rate >= 70 ? '#059669' : rate >= 40 ? '#d97706' : '#dc2626';
                    return (
                      <div key={i} style={{ background: '#f8fafc', borderRadius: 10, padding: '10px 14px', border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>Q{i + 1}: {qs.question.substring(0, 60)}{qs.question.length > 60 ? '...' : ''}</span>
                          <span style={{ fontSize: 12, fontWeight: 700, color: barColor, background: `${barColor}18`, padding: '2px 8px', borderRadius: 6 }}>{qs.correctRate}% correct</span>
                        </div>
                        <div style={{ height: 6, background: '#e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${qs.correctRate}%`, background: barColor, borderRadius: 3 }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        <div className="quiz-detail-list">
          {viewingQuiz.questions?.map((q, i) => (
            <div key={i} className="quiz-detail-card">
              <div className="qdc-header"><span className="qdc-num">Q{i + 1}</span><span className="qdc-marks">{q.marks} mark{q.marks > 1 ? 's' : ''}</span></div>
              <p className="qdc-question">{q.question}</p>
              <div className="qdc-options">
                {q.options.map((opt, oi) => (
                  <div key={oi} className={`qdc-option ${oi === q.correctAnswer ? 'correct' : ''}`}>
                    <span className="qdc-letter">{LETTERS[oi]}</span>
                    <span className="qdc-opt-text">{opt}</span>
                    {oi === q.correctAnswer && <span className="qdc-correct-badge">✓ Correct</span>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── MAIN LIST ──
  return (
    <div className="dashboard-content">
      <div className="section-header">
        <h3>Manage Quizzes &amp; Exams</h3>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {quizClasses.length > 0 && (
            <select value={filterClass} onChange={e => setFilterClass(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit' }}>
              <option value="all">All Classes</option>
              {quizClasses.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          <button onClick={() => { setShowForm(!showForm); if (showForm) { setEditingQuiz(null); setFormError(''); } }} className="create-btn">
            {showForm ? '✕ Cancel' : '+ Create'}
          </button>
        </div>
      </div>

      {/* Type filter tabs */}
      <div className="sub-filter-tabs" style={{ marginBottom: 16 }}>
        {[['all','All'], ['quiz','Quizzes'], ['exam','Exams'], ['draft','Drafts']].map(([val, label]) => (
          <button key={val} className={`sub-filter-tab ${filterTab === val ? 'active' : ''}`} onClick={() => setFilterTab(val)}>
            {val === 'draft' ? '📝' : val === 'exam' ? '📋' : val === 'quiz' ? '❓' : '📚'} {label}
            <span className="sub-count">
              {val === 'all' ? quizzes.length
                : val === 'quiz' ? quizzes.filter(q => !q.isExam && !q.isDraft).length
                : val === 'exam' ? quizzes.filter(q => q.isExam && !q.isDraft).length
                : quizzes.filter(q => q.isDraft).length}
            </span>
          </button>
        ))}
      </div>

      {listError && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: '#991b1b', fontSize: 14 }}>❌ {listError}</div>}

      {showForm && (
        <div className="create-form">
          {formError && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: '#991b1b', fontSize: 14 }}>❌ {formError}</div>}
          {editingQuiz && <div style={{ background: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: 10, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#1d4ed8', fontWeight: 600 }}>✏️ Editing: {editingQuiz.title}</div>}

          {/* Type toggle */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '8px 14px', borderRadius: 8, border: `2px solid ${!formData.isExam ? '#2563eb' : '#e2e8f0'}`, background: !formData.isExam ? '#eff6ff' : 'white', color: !formData.isExam ? '#2563eb' : '#64748b' }}>
              <input type="radio" checked={!formData.isExam} onChange={() => setFormData(p => ({ ...p, isExam: false }))} style={{ display: 'none' }} />
              ❓ Regular Quiz
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '8px 14px', borderRadius: 8, border: `2px solid ${formData.isExam ? '#7c3aed' : '#e2e8f0'}`, background: formData.isExam ? '#f5f3ff' : 'white', color: formData.isExam ? '#7c3aed' : '#64748b' }}>
              <input type="radio" checked={formData.isExam} onChange={() => setFormData(p => ({ ...p, isExam: true }))} style={{ display: 'none' }} />
              📋 Exam
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label htmlFor="quiz-title">{formData.isExam ? 'Exam' : 'Quiz'} Title</label>
              <input id="quiz-title" type="text" placeholder={formData.isExam ? 'e.g. Mid-Term Exam' : 'e.g. Chapter 3 Quiz'}
                value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="quiz-duration">Duration (minutes)</label>
              <input id="quiz-duration" type="number" min="1" value={formData.duration}
                onChange={e => setFormData({ ...formData, duration: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="quiz-subject">Subject</label>
              <select id="quiz-subject" value={formData.subject} onChange={e => setFormData({ ...formData, subject: e.target.value })} required>
                <option value="">Select Subject</option>
                {teacherSubjects.map((s, i) => <option key={i} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="quiz-class">Class</label>
              <select id="quiz-class" value={formData.class} onChange={e => setFormData({ ...formData, class: e.target.value })} required>
                <option value="">Select Class</option>
                {schoolStructure.classes?.map((c, i) => <option key={i} value={c.name}>{c.name}</option>)}
              </select>
            </div>
          </div>

          {/* Draft / release options */}
          <div style={{ background: '#f8fafc', borderRadius: 10, padding: '14px 16px', marginBottom: 16, border: '1.5px solid #e2e8f0' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 14, fontWeight: 600, color: '#374151' }}>
              <input type="checkbox" checked={formData.isDraft} onChange={e => setFormData(p => ({ ...p, isDraft: e.target.checked }))} />
              📝 Save as Draft (hidden from students until you release it)
            </label>
            {formData.isDraft && (
              <div className="form-group" style={{ marginTop: 12, marginBottom: 0 }}>
                <label htmlFor="release-at">Scheduled Release Date &amp; Time <span style={{ color: '#94a3b8', fontWeight: 400 }}>(optional)</span></label>
                <input id="release-at" type="datetime-local" value={formData.releaseAt}
                  onChange={e => setFormData({ ...formData, releaseAt: e.target.value })}
                  style={{ maxWidth: 280 }} />
                <small style={{ color: '#64748b' }}>Leave blank to release manually later</small>
              </div>
            )}
          </div>

          {/* Added questions */}
          {formData.questions.length > 0 && (
            <div className="added-questions-preview">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h4 style={{ margin: 0 }}>Added Questions ({formData.questions.length}) — Total: {totalMarks} marks</h4>
              </div>
              {formData.questions.map((q, i) => (
                <div key={i} className="aqp-row">
                  <span className="aqp-num">Q{i + 1}</span>
                  <span className="aqp-text">{q.question}</span>
                  <span className="aqp-answer">✓ {q.options[q.correctAnswer]}</span>
                  <span className="aqp-marks">{q.marks}m</span>
                  <button type="button" className="qb-remove" onClick={() => removeQuestion(i)}>✕</button>
                </div>
              ))}
            </div>
          )}

          {/* Question builder */}
          <div className="question-builder" style={{ marginTop: 16 }}>
            <h4>Add Question</h4>
            <div className="form-group">
              <label htmlFor="question-text">Question Text</label>
              <input id="question-text" type="text" placeholder="Type your question here..."
                value={currentQuestion.question} onChange={e => setCurrentQuestion({ ...currentQuestion, question: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {currentQuestion.options.map((opt, i) => (
                <div key={i} className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 24, height: 24, borderRadius: '50%', background: currentQuestion.correctAnswer === i ? '#059669' : '#e2e8f0', color: currentQuestion.correctAnswer === i ? 'white' : '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{LETTERS[i]}</span>
                    Option {i + 1}
                  </label>
                  <input type="text" placeholder={`Option ${i + 1}`} value={opt}
                    onChange={e => { const opts = [...currentQuestion.options]; opts[i] = e.target.value; setCurrentQuestion({ ...currentQuestion, options: opts }); }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label>Correct Answer</label>
                <select value={currentQuestion.correctAnswer} onChange={e => setCurrentQuestion({ ...currentQuestion, correctAnswer: parseInt(e.target.value) })}>
                  {LETTERS.map((l, i) => <option key={i} value={i}>Option {i + 1} ({l}) is correct</option>)}
                </select>
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label>Marks</label>
                <input type="number" min="1" value={currentQuestion.marks} onChange={e => setCurrentQuestion({ ...currentQuestion, marks: e.target.value })} />
              </div>
            </div>
            <button type="button" onClick={addQuestion} className="create-btn" style={{ marginTop: 12, width: '100%' }}>+ Add Question</button>
          </div>

          <button onClick={handleSubmit} disabled={formData.questions.length === 0}
            className="create-btn" style={{ marginTop: 16, width: '100%', padding: 13, fontSize: 15 }}>
            {formData.isDraft
              ? `📝 Save as Draft (${formData.questions.length} questions · ${totalMarks} marks)`
              : editingQuiz
                ? `💾 Save Changes (${formData.questions.length} questions · ${totalMarks} marks)`
                : `✅ ${formData.isExam ? 'Create Exam' : 'Create Quiz'} (${formData.questions.length} questions · ${totalMarks} marks)`}
          </button>
        </div>
      )}

      {/* Quiz/Exam cards */}
      <div className="items-grid">
        {displayedQuizzes.length === 0 && <p className="no-data">No {filterTab === 'all' ? 'quizzes or exams' : filterTab + 's'} yet</p>}
        {displayedQuizzes.map(quiz => (
          <div key={quiz._id} className="item-card quiz-manage-card" style={{ opacity: quiz.isDraft ? 0.85 : 1 }}>
            <div className="qmc-header">
              <span className="qmc-subject">{quiz.subject}</span>
              <span className="qmc-class">Class {quiz.class}</span>
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
              {quiz.isExam && <span style={{ background: '#7c3aed', color: 'white', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>📋 EXAM</span>}
              {quiz.isDraft && <span style={{ background: '#f59e0b', color: 'white', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>📝 DRAFT</span>}
              {!quiz.isDraft && !quiz.isExam && <span style={{ background: '#2563eb', color: 'white', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>❓ QUIZ</span>}
            </div>
            <h4 className="qmc-title">{quiz.title}</h4>
            <div className="qmc-meta">
              <span>❓ {quiz.questions?.length} questions</span>
              <span>⏱ {quiz.duration} min</span>
              <span>🎯 {quiz.totalMarks} marks</span>
            </div>
            {quiz.isDraft && quiz.releaseAt && (
              <div style={{ fontSize: 11, color: '#92400e', background: '#fffbeb', borderRadius: 6, padding: '3px 8px', marginTop: 4 }}>
                ⏰ Releases: {new Date(quiz.releaseAt).toLocaleString()}
              </div>
            )}
            <div className="qmc-actions">
              <button className="review-btn" onClick={() => setViewingQuiz(quiz)}>👁 View</button>
              {quiz.isDraft && (
                <button className="review-btn" style={{ background: 'linear-gradient(135deg,#059669,#047857)' }}
                  onClick={() => handleRelease(quiz)} disabled={releasingId === quiz._id}>
                  {releasingId === quiz._id ? '⏳' : '🚀 Release'}
                </button>
              )}
              <button className="review-btn" onClick={() => openEdit(quiz)}>✏️</button>
              <button className="review-btn" style={{ background: 'linear-gradient(135deg,#0891b2,#0e7490)' }} onClick={() => exportCSV(quiz)}>⬇</button>
              <button className="delete-btn" onClick={() => handleDelete(quiz._id)}>🗑</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
