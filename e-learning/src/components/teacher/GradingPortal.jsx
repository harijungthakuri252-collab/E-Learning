import React, { useState, useEffect, useCallback, useRef } from 'react';
import './GradingPortal.css';
import FileViewer from '../FileViewer';

export default function GradingPortal({ submission, assignment, onBack, onGraded }) {
  const [questionGrades, setQuestionGrades] = useState([]);
  const [generalFeedback, setGeneralFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeFile, setActiveFile] = useState(null);
  const autoSaveTimer = useRef(null);
  const token = localStorage.getItem('token');

  // Determine questions: from assignment.questions or generate from totalMarks
  const questions = assignment.questions?.length > 0
    ? assignment.questions
    : [{ label: 'Overall', maxMarks: assignment.totalMarks }];

  useEffect(() => {
    // Load from saved grade or draft
    const draft = submission.gradingDraft;
    if (draft) {
      setQuestionGrades(draft.questionGrades || buildInitialGrades());
      setGeneralFeedback(draft.generalFeedback || '');
    } else if (submission.status === 'graded') {
      setQuestionGrades(
        submission.questionGrades?.length > 0
          ? submission.questionGrades
          : buildInitialGrades()
      );
      setGeneralFeedback(submission.feedback || '');
    } else {
      setQuestionGrades(buildInitialGrades());
    }

    // Set first file as active
    const firstFile = submission.attachments?.[0] || null;
    setActiveFile(firstFile);
  }, [submission]);

  const buildInitialGrades = () =>
    questions.map((q, i) => ({
      questionNumber: i + 1,
      questionLabel: q.label,
      marksAwarded: 0,
      maxMarks: q.maxMarks,
      feedback: ''
    }));

  const totalAwarded = questionGrades.reduce((s, q) => s + (Number(q.marksAwarded) || 0), 0);
  const totalMax = questionGrades.reduce((s, q) => s + (Number(q.maxMarks) || 0), 0);
  const percentage = totalMax > 0 ? Math.round((totalAwarded / totalMax) * 100) : 0;

  const updateGrade = (index, field, value) => {
    setQuestionGrades(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
    setSaved(false);
    scheduleAutoSave();
  };

  const isSavingRef = useRef(false);
  const pendingSaveRef = useRef(false);
  const questionGradesRef = useRef([]);
  const generalFeedbackRef = useRef('');

  useEffect(() => {
    questionGradesRef.current = questionGrades;
  }, [questionGrades]);

  useEffect(() => {
    generalFeedbackRef.current = generalFeedback;
  }, [generalFeedback]);

  const scheduleAutoSave = useCallback(() => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => saveDraft(), 2000);
  }, []);

  const saveDraft = async () => {
    if (isSavingRef.current) {
      pendingSaveRef.current = true;
      return;
    }
    isSavingRef.current = true;
    setSaving(true);
    try {
      const targetGrades = questionGradesRef.current;
      const targetFeedback = generalFeedbackRef.current;
      await fetch(`http://localhost:5000/api/assignments/submissions/${submission._id}/draft`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ gradingDraft: { questionGrades: targetGrades, generalFeedback: targetFeedback } })
      });
      setSaved(true);
    } catch (e) {
      console.error('Auto-save failed', e);
    } finally {
      isSavingRef.current = false;
      setSaving(false);
      if (pendingSaveRef.current) {
        pendingSaveRef.current = false;
        scheduleAutoSave();
      }
    }
  };

  const handleSubmitGrade = async () => {
    for (const q of questionGrades) {
      if (q.marksAwarded > q.maxMarks) {
        alert(`Marks for "${q.questionLabel}" exceed maximum (${q.maxMarks})`);
        return;
      }
    }
    setSubmitting(true);
    try {
      const res = await fetch(`http://localhost:5000/api/assignments/submissions/${submission._id}/grade`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ marks: totalAwarded, feedback: generalFeedback, questionGrades })
      });
      if (res.ok) {
        onGraded();
      } else {
        alert('Failed to submit grade');
      }
    } catch (e) {
      alert('Error submitting grade');
    } finally {
      setSubmitting(false);
    }
  };

  const getScoreColor = () => {
    if (percentage >= 80) return '#059669';
    if (percentage >= 60) return '#d97706';
    return '#dc2626';
  };

  return (
    <div className="grading-portal">
      {/* Top bar */}
      <div className="gp-topbar">
        <button className="gp-back-btn" onClick={onBack}>← Back</button>
        <div className="gp-title">
          <span className="gp-student-name">📋 {submission.studentId?.name}</span>
          <span className="gp-sep">·</span>
          <span className="gp-assignment-name">{assignment.title}</span>
          <span className={`gp-status-badge ${submission.status}`}>{submission.status}</span>
        </div>
        <div className="gp-autosave">
          {saving && <span className="saving-indicator">💾 Saving...</span>}
          {saved && !saving && <span className="saved-indicator">✓ Draft saved</span>}
        </div>
      </div>

      {/* Split layout */}
      <div className="gp-split">
        {/* LEFT: Document Viewer 70% */}
        <div className="gp-viewer">
          {/* File tabs */}
          {submission.attachments?.length > 0 && (
            <div className="gp-file-tabs">
              {submission.attachments.map((f, i) => (
                <button
                  key={i}
                  className={`gp-file-tab ${activeFile?.url === f.url ? 'active' : ''}`}
                  onClick={() => setActiveFile(f)}
                >
                  {/\.pdf$/i.test(f.filename) ? '📕'
                    : /\.(png|jpg|jpeg|gif|webp)$/i.test(f.filename) ? '🖼️'
                    : /\.(doc|docx)$/i.test(f.filename) ? '📝'
                    : /\.(xls|xlsx|csv)$/i.test(f.filename) ? '📊'
                    : /\.(c|py|js|ts|html|ipynb|java|cpp|cs|rb|php|json|xml|txt)$/i.test(f.filename) ? '💻'
                    : '📄'} {f.filename}
                </button>
              ))}
              {submission.content && (
                <button
                  className={`gp-file-tab ${activeFile === 'text' ? 'active' : ''}`}
                  onClick={() => setActiveFile('text')}
                >
                  📝 Text Answer
                </button>
              )}
            </div>
          )}

          <div className="gp-viewer-body">
            {!activeFile && !submission.content ? (
              <div className="gp-no-file">
                <div className="gp-no-file-icon">📭</div>
                <p>No files submitted</p>
              </div>
            ) : activeFile === 'text' || (!activeFile && submission.content) ? (
              <div className="gp-text-answer">
                <h4>Student's Text Answer</h4>
                <div className="gp-text-content">{submission.content}</div>
              </div>
            ) : (
              <div className="gp-file-viewer-container">
                <FileViewer
                  fileUrl={`http://localhost:5000${activeFile.url}`}
                  fileName={activeFile.filename}
                  fileType={activeFile.mimetype || 'application/octet-stream'}
                  onClose={() => {}} // Don't close in grading portal
                />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Grading Panel 30% */}
        <div className="gp-panel">
          <div className="gp-panel-header">
            <h3>Grading Panel</h3>
            <div className="gp-score-summary" style={{ borderColor: getScoreColor() }}>
              <span className="gp-score-num" style={{ color: getScoreColor() }}>
                {totalAwarded}
              </span>
              <span className="gp-score-denom">/ {totalMax}</span>
              <span className="gp-score-pct" style={{ color: getScoreColor() }}>
                {percentage}%
              </span>
            </div>
          </div>

          <div className="gp-panel-body">
            {/* Student info */}
            <div className="gp-student-info">
              <div className="gp-info-row">
                <span>Student</span>
                <strong>{submission.studentId?.name}</strong>
              </div>
              <div className="gp-info-row">
                <span>Class</span>
                <strong>{submission.studentId?.class}</strong>
              </div>
              <div className="gp-info-row">
                <span>Submitted</span>
                <strong>{new Date(submission.submittedAt).toLocaleDateString()}</strong>
              </div>
              <div className="gp-info-row">
                <span>Status</span>
                <span className={`gp-status-badge ${submission.status}`}>{submission.status}</span>
              </div>
            </div>

            {/* Per-question grading */}
            <div className="gp-questions">
              <h4>Question Marks</h4>
              {questionGrades.map((q, i) => (
                <div key={i} className="gp-question-row">
                  <div className="gp-question-header">
                    <span className="gp-q-label">Q{q.questionNumber}: {q.questionLabel}</span>
                    <span className="gp-q-max">/ {q.maxMarks}</span>
                  </div>
                  <div className="gp-marks-input-row">
                    <input
                      type="number"
                      min="0"
                      max={q.maxMarks}
                      value={q.marksAwarded}
                      onChange={e => updateGrade(i, 'marksAwarded', Math.min(Number(e.target.value), q.maxMarks))}
                      className={`gp-marks-input ${Number(q.marksAwarded) === q.maxMarks ? 'full' : Number(q.marksAwarded) === 0 ? 'zero' : ''}`}
                      disabled={submission.status === 'graded'}
                    />
                    <div className="gp-marks-bar">
                      <div
                        className="gp-marks-fill"
                        style={{
                          width: `${q.maxMarks > 0 ? (q.marksAwarded / q.maxMarks) * 100 : 0}%`,
                          background: getScoreColor()
                        }}
                      />
                    </div>
                  </div>
                  <textarea
                    className="gp-q-feedback"
                    placeholder={`Feedback for Q${q.questionNumber}...`}
                    value={q.feedback}
                    onChange={e => updateGrade(i, 'feedback', e.target.value)}
                    rows={2}
                    disabled={submission.status === 'graded'}
                  />
                </div>
              ))}
            </div>

            {/* General feedback */}
            <div className="gp-general-feedback">
              <h4>Overall Feedback</h4>
              <textarea
                className="gp-feedback-area"
                placeholder="Write overall feedback for the student..."
                value={generalFeedback}
                onChange={e => { setGeneralFeedback(e.target.value); setSaved(false); scheduleAutoSave(); }}
                rows={4}
                disabled={submission.status === 'graded'}
              />
            </div>

            {/* Total score display */}
            <div className="gp-total-row">
              <span>Total Score</span>
              <span className="gp-total-score" style={{ color: getScoreColor() }}>
                {totalAwarded} / {totalMax} ({percentage}%)
              </span>
            </div>

            {/* Actions */}
            {submission.status !== 'graded' ? (
              <div className="gp-actions">
                <button className="gp-draft-btn" onClick={saveDraft} disabled={saving}>
                  {saving ? 'Saving...' : '💾 Save Draft'}
                </button>
                <button
                  className="gp-submit-btn"
                  onClick={handleSubmitGrade}
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : '✅ Submit Grade'}
                </button>
              </div>
            ) : (
              <div className="gp-graded-notice">
                ✅ Graded on {new Date(submission.gradedAt).toLocaleDateString()}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
