import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './Student.css';
import './QuizExtra.css';

// ── Fisher-Yates shuffle ──
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Returns { shuffledQuestions, questionOrder, optionOrders }
// questionOrder[newIdx] = origIdx
// optionOrders[newQIdx][newOptIdx] = origOptIdx
function randomizeQuiz(questions) {
  const origIndices = questions.map((_, i) => i);
  const shuffledOrder = shuffle(origIndices);           // new position → orig index
  const questionOrder = shuffledOrder;

  const optionOrders = {};
  const shuffledQuestions = shuffledOrder.map((origIdx, newIdx) => {
    const q = { ...questions[origIdx] };
    const origOptIndices = q.options.map((_, i) => i);
    const shuffledOpts = shuffle(origOptIndices);       // new opt pos → orig opt index
    optionOrders[newIdx] = shuffledOpts;
    return {
      ...q,
      options: shuffledOpts.map(oi => q.options[oi]),
      // correctAnswer is now meaningless on client — grading done server-side
    };
  });

  return { shuffledQuestions, questionOrder, optionOrders };
}

// ── Anti-cheat hook ──
function useAntiCheat(active, onViolation) {
  useEffect(() => {
    if (!active) return;
    const noContext  = (e) => e.preventDefault();
    const noClip     = (e) => { e.preventDefault(); onViolation('copy/paste'); };
    const onBlur     = () => onViolation('window lost focus');
    const onVis      = () => { if (document.hidden) onViolation('tab switch'); };
    const onFS       = () => { if (!document.fullscreenElement) onViolation('fullscreen exit'); };
    const noKeys     = (e) => {
      if ((e.ctrlKey || e.metaKey) && ['c','v','x','a','p','s','u'].includes(e.key.toLowerCase())) {
        e.preventDefault(); onViolation('keyboard shortcut');
      }
      if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && ['i','j'].includes(e.key.toLowerCase()))) {
        e.preventDefault(); onViolation('devtools');
      }
      if (e.key === 'Escape') { e.preventDefault(); onViolation('Escape key'); }
    };
    document.addEventListener('contextmenu', noContext);
    document.addEventListener('copy',  noClip);
    document.addEventListener('paste', noClip);
    document.addEventListener('cut',   noClip);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    document.addEventListener('fullscreenchange', onFS);
    document.addEventListener('keydown', noKeys);
    return () => {
      document.removeEventListener('contextmenu', noContext);
      document.removeEventListener('copy',  noClip);
      document.removeEventListener('paste', noClip);
      document.removeEventListener('cut',   noClip);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('fullscreenchange', onFS);
      document.removeEventListener('keydown', noKeys);
    };
  }, [active, onViolation]);
}

function QuizTimer({ endTime, onExpire }) {
  const getRemaining = () => Math.max(0, Math.floor((endTime - Date.now()) / 1000));
  const [remaining, setRemaining] = useState(getRemaining);

  useEffect(() => {
    const timer = setInterval(() => {
      const rem = getRemaining();
      setRemaining(rem);
      if (rem <= 0) {
        clearInterval(timer);
        onExpire();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [endTime, onExpire]);

  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  return (
    <div className={`quiz-timer ${remaining < 60 ? 'urgent' : ''}`}>
      ⏱ {String(m).padStart(2,'0')}:{String(s).padStart(2,'0')}
    </div>
  );
}

export default function Quizzes() {
  const [view, setView]                   = useState('list');
  const [quizzes, setQuizzes]             = useState([]);
  const [selectedQuiz, setSelectedQuiz]   = useState(null);
  const [currentQ, setCurrentQ]           = useState(0);
  const [answers, setAnswers]             = useState({});
  const mountedRef = useRef(true);
  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; }; }, []);
  const [result, setResult]               = useState(null);
  const [reviewResult, setReviewResult]   = useState(null); // full enriched result for review view
  const [loading, setLoading]             = useState(false);
  const [activeTab, setActiveTab]         = useState('quizzes');
  const [leaderboard, setLeaderboard]     = useState([]);
  const [lbPeriod, setLbPeriod]           = useState('all');
  const [schoolStructure, setSchoolStructure] = useState({ classes: [], allSubjects: [] });
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [userClass, setUserClass]         = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const [violationCount, setViolationCount] = useState(0);
  const [warningMsg, setWarningMsg]       = useState('');
  const [alreadyTaken, setAlreadyTaken]   = useState({});
  const [fsBlocked, setFsBlocked]         = useState(false);

  // Randomization state
  const [shuffledQuestions, setShuffledQuestions] = useState([]);
  const [questionOrder, setQuestionOrder]         = useState([]);
  const [optionOrders, setOptionOrders]           = useState({});
  const [endTime, setEndTime]                     = useState(null);

  // Anti-cheat grace period states
  const [gracePeriodActive, setGracePeriodActive] = useState(false);
  const [graceCountdown, setGraceCountdown]       = useState(15);
  const [graceType, setGraceType]                 = useState('');

  const submitRef = useRef(null);
  const navigate  = useNavigate();
  const MAX_VIOLATIONS = 3;

  const handleViolation = useCallback((type) => {
    if (!mountedRef.current) return;
    setWarningMsg(`⚠ Warning: ${type} detected.`);
    setTimeout(() => { if (mountedRef.current) setWarningMsg(''); }, 4000);

    setViolationCount(v => {
      const next = v + 1;
      if (next >= MAX_VIOLATIONS && submitRef.current) {
        setWarningMsg('🚫 Too many violations. Auto-submitting...');
        setTimeout(() => { if (mountedRef.current) submitRef.current?.(); }, 1500);
      } else {
        if (type === 'fullscreen exit' || type === 'window lost focus' || type === 'tab switch') {
          setGraceType(type);
          setGracePeriodActive(true);
          setGraceCountdown(15);
        }
      }
      return next;
    });
  }, []);

  // ── submitQuiz must be declared BEFORE any useEffect that references it ──
  const submitQuiz = useCallback(async (forced = false) => {
    setLoading(true);
    setView('result');
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); }
    localStorage.removeItem('active_exam');

    const formattedAnswers = Object.keys(answers).map(k => ({
      questionIndex: parseInt(k),
      selectedAnswer: answers[k]
    }));

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/quizzes/${selectedQuiz._id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ answers: formattedAnswers, questionOrder, optionOrders, forced })
      });
      const data = await res.json();
      if (res.ok) setResult(data.result);
      else {
        localStorage.removeItem('active_exam');
        alert(data.message || 'Failed to submit');
        setView('list');
      }
    } catch (e) {
      localStorage.removeItem('active_exam');
      alert('Failed to submit quiz');
      setView('list');
    }
    finally { setLoading(false); }
  }, [answers, selectedQuiz, questionOrder, optionOrders]);

  useEffect(() => { submitRef.current = () => submitQuiz(true); }, [submitQuiz]);

  useAntiCheat(view === 'exam' && !gracePeriodActive, handleViolation);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    setUserClass(user?.class || '');
    setCurrentUserId(user?.id || user?._id || '');
    fetchSchoolStructure();

    // Recover active session from localStorage
    const savedStateStr = localStorage.getItem('active_exam');
    if (savedStateStr) {
      try {
        const savedState = JSON.parse(savedStateStr);
        if (savedState.endTime > Date.now() && savedState.quizMetadata) {
          setSelectedQuiz(savedState.quizMetadata);
          setShuffledQuestions(savedState.shuffledQuestions || []);
          setQuestionOrder(savedState.questionOrder || []);
          setOptionOrders(savedState.optionOrders || {});
          setEndTime(savedState.endTime);
          setAnswers(savedState.answers || {});
          setCurrentQ(savedState.currentQ || 0);
          setViolationCount(savedState.violationCount || 0);
          setView('exam');
        } else {
          localStorage.removeItem('active_exam');
        }
      } catch (e) {
        localStorage.removeItem('active_exam');
      }
    }
  }, []);

  // Save progress dynamically
  useEffect(() => {
    if (view === 'exam' && selectedQuiz) {
      const currentState = {
        quizMetadata: selectedQuiz,
        shuffledQuestions,
        questionOrder,
        optionOrders,
        endTime,
        answers,
        currentQ,
        violationCount
      };
      localStorage.setItem('active_exam', JSON.stringify(currentState));
    }
  }, [view, selectedQuiz, shuffledQuestions, questionOrder, optionOrders, endTime, answers, currentQ, violationCount]);

  // Grace Period countdown handler
  useEffect(() => {
    if (!gracePeriodActive) return;

    const checkStatus = () => {
      if (document.fullscreenElement && document.hasFocus()) {
        setGracePeriodActive(false);
      }
    };

    const timer = setInterval(() => {
      setGraceCountdown(c => {
        if (c <= 1) {
          clearInterval(timer);
          submitQuiz(true); // Auto-submit
          return 0;
        }
        return c - 1;
      });
    }, 1000);

    window.addEventListener('focus', checkStatus);
    document.addEventListener('fullscreenchange', checkStatus);

    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', checkStatus);
      document.removeEventListener('fullscreenchange', checkStatus);
    };
  }, [gracePeriodActive, submitQuiz]);

  // Force fullscreen when in exam mode
  useEffect(() => {
    if (view === 'exam' && !document.fullscreenElement && !gracePeriodActive) {
      setGracePeriodActive(true);
      setGraceType('fullscreen exit');
      setGraceCountdown(15);
    }
  }, [view, gracePeriodActive]);

  useEffect(() => {
    if (schoolStructure !== null) {
      if (activeTab === 'quizzes') fetchQuizzes();
      else fetchLeaderboard();
    }
  }, [activeTab, selectedSubject, schoolStructure]);

  useEffect(() => {
    if (activeTab === 'leaderboard') fetchLeaderboard();
  }, [lbPeriod]);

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

  const fetchLeaderboard = async () => {
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (lbPeriod !== 'all') params.set('period', lbPeriod);
      const res = await fetch(`http://localhost:5000/api/quizzes/leaderboard?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setLeaderboard(data.leaderboard || []);
    } catch (e) { console.error(e); }
  };

  const fetchQuizzes = async () => {
    try {
      const token = localStorage.getItem('token');
      const url = selectedSubject === 'all' ? 'http://localhost:5000/api/quizzes' : `http://localhost:5000/api/quizzes?subject=${selectedSubject}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      const list = data.quizzes || [];
      setQuizzes(list);
      const taken = {};
      await Promise.all(list.map(async q => {
        try {
          const r = await fetch(`http://localhost:5000/api/quizzes/${q._id}/my-result`, { headers: { Authorization: `Bearer ${token}` } });
          if (r.ok) { const d = await r.json(); if (d.result) taken[q._id] = d.result; }
        } catch (e) {}
      }));
      setAlreadyTaken(taken);
    } catch (e) { console.error(e); }
  };

  const openPreview = (quiz) => {
    setSelectedQuiz(quiz);
    setAnswers({});
    setCurrentQ(0);
    setViolationCount(0);
    setResult(null);
    setFsBlocked(false);
    setView('preview');
  };

  const startExam = async () => {
    const { shuffledQuestions: sq, questionOrder: qo, optionOrders: oo } = randomizeQuiz(selectedQuiz.questions);
    const computedEndTime = Date.now() + selectedQuiz.duration * 60 * 1000;

    // Write to localStorage BEFORE setting view so StudentLayout hides the
    // sidebar on the very same render — no flicker of the nav bar.
    localStorage.setItem('active_exam', JSON.stringify({
      quizMetadata: selectedQuiz,
      shuffledQuestions: sq,
      questionOrder: qo,
      optionOrders: oo,
      endTime: computedEndTime,
      answers: {},
      currentQ: 0,
      violationCount: 0
    }));

    setShuffledQuestions(sq);
    setQuestionOrder(qo);
    setOptionOrders(oo);
    setEndTime(computedEndTime);

    // Try fullscreen but don't block if browser denies
    try {
      await document.documentElement.requestFullscreen();
    } catch (err) {
      // Fullscreen denied — still allow exam to start
    }
    setView('exam');
    setFsBlocked(false);
  };

  const resumeExam = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      setGracePeriodActive(false);
    } catch (err) {
      // browser denied fullscreen
    }
  };

  const goBackToList = () => {
    localStorage.removeItem('active_exam');
    setView('list');
    setSelectedQuiz(null);
    setAnswers({});
    setResult(null);
    setReviewResult(null);
    setCurrentQ(0);
    setViolationCount(0);
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); }
    fetchQuizzes();
  };

  const openReview = async (quizId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/quizzes/${quizId}/my-result`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.result) {
        setReviewResult(data.result);
        setView('review');
      }
    } catch (e) { alert('Could not load review'); }
  };

  const questions    = shuffledQuestions.length ? shuffledQuestions : (selectedQuiz?.questions || []);
  const totalQ       = questions.length;
  const answeredCount = Object.keys(answers).length;
  const progress     = totalQ > 0 ? (answeredCount / totalQ) * 100 : 0;

  // ── RESULT ──
  if (view === 'result' && result) {
    const pct   = parseFloat(result.percentage);
    const color = pct >= 80 ? '#059669' : pct >= 60 ? '#d97706' : '#dc2626';
    return (
      <div className="dashboard-content" style={{ maxWidth: 560, margin: '0 auto' }}>
        <div className="quiz-result-card">
          <div className="qrc-icon">{pct >= 80 ? '🏆' : pct >= 60 ? '🎉' : '📚'}</div>
          <h2>{pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good Job!' : 'Keep Practicing!'}</h2>
          <div className="qrc-score-ring" style={{ '--pct': pct, '--color': color }}>
            <div className="qrc-score-inner">
              <span className="qrc-score-num" style={{ color }}>{result.score}</span>
              <span className="qrc-score-total">/ {result.totalMarks}</span>
            </div>
          </div>
          <div className="qrc-pct" style={{ color }}>{pct}%</div>
          <div className={`qrc-pass ${pct >= 60 ? 'pass' : 'fail'}`}>{pct >= 60 ? '✅ Passed' : '❌ Failed'}</div>
          <div className="qrc-detail-row">
            <span>Answered: {answeredCount}/{totalQ}</span>
            <span>Score: {result.score}/{result.totalMarks}</span>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button onClick={goBackToList} className="back-btn" style={{ flex: 1 }}>← Back to Quizzes</button>
            <button onClick={() => openReview(selectedQuiz._id)} className="start-btn" style={{ flex: 1 }}>
              🔍 Review Answers
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── ANSWER REVIEW ──
  if (view === 'review' && reviewResult) {
    const pct   = parseFloat(reviewResult.percentage);
    const color = pct >= 80 ? '#059669' : pct >= 60 ? '#d97706' : '#dc2626';
    const correct = reviewResult.enrichedAnswers?.filter(a => a.isCorrect).length ?? 0;
    const total   = reviewResult.enrichedAnswers?.length ?? 0;
    return (
      <div className="dashboard-content" style={{ maxWidth: 720, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ background: 'white', borderRadius: 16, padding: '20px 24px', marginBottom: 16, border: '1.5px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>{reviewResult.quizSubject}</div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>{reviewResult.quizTitle}</h3>
          </div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 900, color, lineHeight: 1 }}>{pct.toFixed(0)}%</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Score</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#059669', lineHeight: 1 }}>{correct}</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Correct</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#dc2626', lineHeight: 1 }}>{total - correct}</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Wrong</div>
            </div>
          </div>
        </div>

        {/* Per-question breakdown */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
          {(reviewResult.enrichedAnswers || []).map((a, i) => (
            <div key={i} style={{
              background: 'white', borderRadius: 14, padding: '18px 20px',
              border: `2px solid ${a.isCorrect ? '#bbf7d0' : '#fecaca'}`,
              boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
            }}>
              {/* Question */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, gap: 12 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flex: 1 }}>
                  <span style={{
                    background: a.isCorrect ? '#d1fae5' : '#fee2e2',
                    color: a.isCorrect ? '#065f46' : '#991b1b',
                    borderRadius: 8, padding: '2px 8px', fontSize: 12, fontWeight: 700, flexShrink: 0, marginTop: 2
                  }}>Q{i + 1}</span>
                  <span style={{ fontSize: 14.5, fontWeight: 600, color: '#0f172a', lineHeight: 1.5 }}>{a.questionText}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  <span style={{ fontSize: 18 }}>{a.isCorrect ? '✅' : '❌'}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: a.isCorrect ? '#059669' : '#dc2626' }}>
                    {a.marksAwarded}/{a.maxMarks}
                  </span>
                </div>
              </div>

              {/* Options */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(a.options || []).map((opt, oi) => {
                  const isCorrectOpt  = oi === a.correctAnswer;
                  const isSelectedOpt = oi === a.selectedAnswer;
                  let bg = '#f8fafc', border = '#e2e8f0', textColor = '#374151';
                  if (isCorrectOpt)  { bg = '#d1fae5'; border = '#6ee7b7'; textColor = '#065f46'; }
                  if (isSelectedOpt && !isCorrectOpt) { bg = '#fee2e2'; border = '#fca5a5'; textColor = '#991b1b'; }
                  return (
                    <div key={oi} style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '9px 14px', borderRadius: 9,
                      background: bg, border: `1.5px solid ${border}`,
                      fontSize: 13.5, color: textColor, fontWeight: isCorrectOpt || isSelectedOpt ? 600 : 400
                    }}>
                      <span style={{
                        width: 22, height: 22, borderRadius: 6, background: border,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 11, fontWeight: 800, flexShrink: 0, color: textColor
                      }}>{String.fromCharCode(65 + oi)}</span>
                      <span style={{ flex: 1 }}>{opt}</span>
                      {isCorrectOpt  && <span style={{ fontSize: 12, fontWeight: 700 }}>✓ Correct</span>}
                      {isSelectedOpt && !isCorrectOpt && <span style={{ fontSize: 12, fontWeight: 700 }}>✗ Your answer</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <button onClick={goBackToList} className="back-btn" style={{ width: '100%', padding: 13 }}>
          ← Back to Quizzes
        </button>
      </div>
    );
  }

  // ── EXAM MODE ──
  if (view === 'exam' && selectedQuiz) {
    const q = questions[currentQ];
    return (
      <div className="quiz-exam-mode">
        {warningMsg && <div className="quiz-warning-banner">{warningMsg}</div>}

        {gracePeriodActive && (
          <div className="quiz-grace-overlay">
            <div className="quiz-grace-modal">
              <h2>⚠️ Anti-Cheat Blocker</h2>
              <p className="quiz-grace-warning">
                {graceType === 'fullscreen exit' 
                  ? 'Fullscreen exit detected!' 
                  : 'Focus lost on exam window!'}
              </p>
              <p>Please refocus and re-enter fullscreen to continue your exam.</p>
              <div className="quiz-grace-timer">
                ⏰ Auto-submitting in: <strong>{graceCountdown}</strong> seconds
              </div>
              <button className="quiz-grace-btn" onClick={resumeExam}>
                Resume Exam (Re-enter Fullscreen)
              </button>
            </div>
          </div>
        )}

        <div className="quiz-exam-header">
          <div className="quiz-exam-info">
            <div className="quiz-exam-title">{selectedQuiz.title}</div>
            <div className="quiz-exam-subject">{selectedQuiz.subject}</div>
          </div>
          <div className="quiz-exam-center">
            <div className="quiz-progress-container">
              <div className="quiz-progress-bar">
                <div className="quiz-progress-fill" style={{ width: `${progress}%` }} />
              </div>
              <div className="quiz-progress-stats">
                <span className="quiz-progress-label">{answeredCount}/{totalQ} answered</span>
                <span className="quiz-progress-percent">{Math.round(progress)}%</span>
              </div>
            </div>
          </div>
          <div className="quiz-exam-timer-section">
            <QuizTimer endTime={endTime} onExpire={() => submitQuiz(true)} />
            {violationCount > 0 && (
              <div className="quiz-violations-header">
                <span className="violation-icon">⚠️</span>
                <span className="violation-text">{violationCount}/{MAX_VIOLATIONS} violations</span>
              </div>
            )}
          </div>
        </div>
        <div className="quiz-exam-body">
          <div className="quiz-q-nav">
            <div className="quiz-q-nav-header">
              <div className="quiz-q-nav-title">Question Navigator</div>
              <div className="quiz-q-nav-summary">
                <span className="nav-summary-item answered">{answeredCount} answered</span>
                <span className="nav-summary-item remaining">{totalQ - answeredCount} remaining</span>
              </div>
            </div>
            <div className="quiz-q-nav-grid">
              {questions.map((_, i) => (
                <button key={i}
                  className={`quiz-q-nav-btn ${i === currentQ ? 'current' : ''} ${answers[i] !== undefined ? 'answered' : ''}`}
                  onClick={() => setCurrentQ(i)}
                  title={`Question ${i + 1}${answers[i] !== undefined ? ' (Answered)' : ' (Not answered)'}`}>
                  {i + 1}
                </button>
              ))}
            </div>
            <div className="quiz-q-nav-legend">
              <div className="legend-item">
                <span className="legend-dot answered"></span>
                <span className="legend-text">Answered</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot current"></span>
                <span className="legend-text">Current</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot unanswered"></span>
                <span className="legend-text">Unanswered</span>
              </div>
            </div>
            <div className="quiz-nav-actions">
              <button 
                className="nav-action-btn review-btn"
                onClick={() => {
                  // Find first unanswered question
                  const firstUnanswered = questions.findIndex((_, i) => answers[i] === undefined);
                  if (firstUnanswered !== -1) {
                    setCurrentQ(firstUnanswered);
                  }
                }}
                disabled={answeredCount === totalQ}
              >
                📝 Review Unanswered
              </button>
            </div>
          </div>
          <div className="quiz-q-card">
            <div className="quiz-q-header">
              <div className="quiz-q-info">
                <span className="quiz-q-num">Question {currentQ + 1} of {totalQ}</span>
                <span className="quiz-q-marks">{q.marks || 1} mark{q.marks > 1 ? 's' : ''}</span>
              </div>
              <div className="quiz-q-status">
                {answers[currentQ] !== undefined ? (
                  <span className="status-answered">✅ Answered</span>
                ) : (
                  <span className="status-unanswered">⏳ Not answered</span>
                )}
              </div>
            </div>
            <div className="quiz-q-content">
              <h3 className="quiz-q-text">{q.question}</h3>
              <div className="quiz-options">
                {q.options.map((opt, oi) => (
                  <label key={oi} className={`quiz-option ${answers[currentQ] === oi ? 'selected' : ''}`}>
                    <input 
                      type="radio" 
                      name={`q${currentQ}`} 
                      checked={answers[currentQ] === oi}
                      onChange={() => setAnswers(prev => ({ ...prev, [currentQ]: oi }))} 
                    />
                    <span className="quiz-option-indicator">
                      <span className="quiz-option-letter">{String.fromCharCode(65 + oi)}</span>
                    </span>
                    <span className="quiz-option-text">{opt}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="quiz-q-nav-btns">
              <button 
                className="nav-btn prev-btn" 
                disabled={currentQ === 0} 
                onClick={() => setCurrentQ(q => q - 1)}
              >
                ← Previous
              </button>
              <div className="nav-center">
                <span className="question-indicator">
                  {currentQ + 1} / {totalQ}
                </span>
              </div>
              {currentQ < totalQ - 1 ? (
                <button 
                  className="nav-btn next-btn" 
                  onClick={() => setCurrentQ(q => q + 1)}
                >
                  Next →
                </button>
              ) : (
                <button 
                  className={`submit-btn ${answeredCount === totalQ ? 'ready' : 'partial'}`}
                  disabled={loading} 
                  onClick={() => submitQuiz(false)}
                >
                  {loading ? (
                    <>
                      <span className="loading-spinner"></span>
                      Submitting...
                    </>
                  ) : (
                    <>
                      ✅ Submit Quiz ({answeredCount}/{totalQ})
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── PREVIEW ──
  if (view === 'preview' && selectedQuiz) {
    return (
      <div className="dashboard-content" style={{ maxWidth: 600, margin: '0 auto' }}>
          <div className="quiz-preview-card">
            <div className="qpc-subject">{selectedQuiz.subject}</div>
            <h2>{selectedQuiz.title}</h2>
            <div className="qpc-stats">
              <div className="qpc-stat"><span>❓</span><strong>{selectedQuiz.questions?.length}</strong><small>Questions</small></div>
              <div className="qpc-stat"><span>⏱</span><strong>{selectedQuiz.duration}</strong><small>Minutes</small></div>
              <div className="qpc-stat"><span>🎯</span><strong>{selectedQuiz.totalMarks}</strong><small>Total Marks</small></div>
            </div>
            <div className="qpc-rules">
              <h4>📋 Rules & Anti-Cheat Policy</h4>
              <ul>
                <li>🔒 Quiz runs in <strong>fullscreen mode</strong> — exiting counts as a violation</li>
                <li>🔀 Questions and options are <strong>randomized</strong> for each student</li>
                <li>🚫 Switching tabs or windows is detected</li>
                <li>📋 Copy, paste and right-click are disabled</li>
                <li>⚠ <strong>3 violations = automatic submission</strong></li>
                <li>⏱ Timer auto-submits when time runs out</li>
                <li>🔁 Only <strong>one attempt</strong> allowed per quiz</li>
              </ul>
            </div>
            {fsBlocked && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: 14, marginBottom: 16, fontSize: 13, color: '#dc2626' }}>
                ⚠ Fullscreen was blocked by your browser. Please allow fullscreen and try again, or check your browser settings.
              </div>
            )}
            <button className="start-btn" style={{ width: '100%', padding: 14, fontSize: 16 }} onClick={startExam}>
              🚀 Start Quiz (Fullscreen)
            </button>
          </div>
      </div>
    );
  }

  // ── LIST ──
  const myRank = leaderboard.findIndex(e => e._id?._id === currentUserId || e._id === currentUserId);

  return (
    <div className="dashboard-content">
      <div className="tabs">
        <button className={activeTab === 'quizzes' ? 'active' : ''} onClick={() => setActiveTab('quizzes')}>📝 Quizzes</button>
          <button className={activeTab === 'leaderboard' ? 'active' : ''} onClick={() => setActiveTab('leaderboard')}>🏆 Leaderboard</button>
        </div>

        {activeTab === 'leaderboard' ? (
          <div className="leaderboard-section">
            {/* Period selector */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ margin: 0 }}>🏆 Quiz Leaderboard</h3>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>Top performers based on total quiz scores</p>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {[['all','All Time'],['week','This Week'],['month','This Month']].map(([val, label]) => (
                  <button key={val}
                    onClick={() => setLbPeriod(val)}
                    style={{
                      padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
                      fontSize: 13, fontWeight: 600,
                      background: lbPeriod === val ? '#2563eb' : '#f1f5f9',
                      color: lbPeriod === val ? 'white' : '#475569',
                      transition: 'all 0.15s'
                    }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* My rank banner */}
            {myRank >= 0 && (
              <div style={{
                background: 'linear-gradient(135deg,#1e3a5f,#2563eb)',
                borderRadius: 14, padding: '14px 20px', marginBottom: 20,
                color: 'white', display: 'flex', alignItems: 'center', gap: 14
              }}>
                <span style={{ fontSize: 28 }}>{myRank === 0 ? '🥇' : myRank === 1 ? '🥈' : myRank === 2 ? '🥉' : '🎯'}</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>Your Rank: #{myRank + 1}</div>
                  <div style={{ opacity: 0.8, fontSize: 13 }}>
                    Score: {leaderboard[myRank]?.totalScore} pts · {leaderboard[myRank]?.quizzesTaken} quizzes taken
                  </div>
                </div>
              </div>
            )}

            {leaderboard.length === 0
              ? <p className="no-data">No data yet. Take quizzes to appear here!</p>
              : (
                <div className="leaderboard-list">
                  {leaderboard.map((s, i) => {
                    const isMe = s._id?._id === currentUserId || s._id === currentUserId;
                    return (
                      <div key={s._id?._id || i}
                        className={`leaderboard-item rank-${i + 1}`}
                        style={isMe ? { border: '2px solid #2563eb', background: '#eff6ff' } : {}}>
                        <div className="rank-badge">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}</div>
                        <div className="student-info">
                          <h4>{s._id?.name} {isMe && <span style={{ fontSize: 11, background: '#2563eb', color: 'white', borderRadius: 6, padding: '2px 7px', marginLeft: 6 }}>You</span>}</h4>
                          <p>Class: {s._id?.class}</p>
                        </div>
                        <div className="score-info">
                          <div className="total-score">{s.totalScore} pts</div>
                          <div className="quiz-count">{s.quizzesTaken} quizzes · {s.avgPercentage?.toFixed(0)}% avg</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
          </div>
        ) : (
          <>
            <div className="filter-section">
              <label htmlFor="quiz-filter">Subject:</label>
              <select id="quiz-filter" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
                <option value="all">All Subjects</option>
                {getClassSubjects().map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {quizzes.length === 0 && <div className="no-data">No quizzes available</div>}
            <div className="quizzes-grid">
              {quizzes.map(quiz => {
                const taken = alreadyTaken[quiz._id];
                return (
                  <div key={quiz._id} className="quiz-card">
                    <div className="qc-subject">{quiz.subject}</div>
                    <h3>{quiz.title}</h3>
                    <div className="qc-stats">
                      <span>❓ {quiz.questions?.length} Qs</span>
                      <span>⏱ {quiz.duration} min</span>
                      <span>🎯 {quiz.totalMarks} marks</span>
                    </div>
                    <p className="qc-teacher">👨‍🏫 {quiz.teacherId?.name}</p>
                    {taken ? (
                      <div className="qc-taken">
                        <div className="qc-score">{taken.score}/{taken.totalMarks} — {parseFloat(taken.percentage).toFixed(0)}%</div>
                        <div className="qc-taken-label">✅ Completed · One attempt only</div>
                        <button className="back-btn" style={{ marginTop: 8, width: '100%', fontSize: 13 }}
                          onClick={() => openReview(quiz._id)}>
                          🔍 Review Answers
                        </button>
                      </div>
                    ) : (
                      <button className="start-btn" onClick={() => openPreview(quiz)}>Start Quiz →</button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
    </div>
  );
}
