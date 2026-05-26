import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Student.css';

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setCurrentUserId(user?.id || user?._id || '');
    fetchSubjects();
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [subjectFilter, periodFilter]);

  const fetchSubjects = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/school-structure', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const userClass = user?.class || '';
      const classData = data.structure?.classes?.find(c => c.name === userClass);
      setSubjects(classData?.subjects || data.structure?.allSubjects || []);
    } catch (e) {
      console.error('fetchSubjects error:', e);
    }
  };

  const fetchLeaderboard = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (subjectFilter !== 'all') params.set('subject', subjectFilter);
      if (periodFilter !== 'all') params.set('period', periodFilter);
      const res = await fetch(
        `http://localhost:5000/api/quizzes/leaderboard?${params}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error('Failed to load leaderboard');
      const data = await res.json();
      setLeaderboard(data.leaderboard || []);
    } catch (err) {
      setError('Failed to load leaderboard. Please try again.');
      setLeaderboard([]);
    } finally {
      setLoading(false);
    }
  };

  const getRankEmoji = (index) => {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return `${index + 1}`;
  };

  return (
    <div className="dashboard-content">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0f172a' }}>🏆 Leaderboard</h3>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>Quiz rankings for your class</p>
        </div>
        <button onClick={() => navigate('/student/quizzes')} className="back-btn">
          ← Back to Quizzes
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <div className="filter-section" style={{ margin: 0 }}>
          <label htmlFor="lb-subject">Subject:</label>
          <select
            id="lb-subject"
            value={subjectFilter}
            onChange={e => setSubjectFilter(e.target.value)}
          >
            <option value="all">All Subjects</option>
            {subjects.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-section" style={{ margin: 0 }}>
          <label htmlFor="lb-period">Period:</label>
          <select
            id="lb-period"
            value={periodFilter}
            onChange={e => setPeriodFilter(e.target.value)}
          >
            <option value="all">All Time</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#991b1b', fontSize: 14 }}>
          ❌ {error}
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading leaderboard...</div>
      ) : leaderboard.length === 0 ? (
        <div className="no-data" style={{ padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🏆</div>
          <p>No quiz results yet for this period.</p>
          <button onClick={() => navigate('/student/quizzes')} className="submit-btn" style={{ marginTop: 12 }}>
            Take a Quiz
          </button>
        </div>
      ) : (
        <>
          {/* Top 3 podium */}
          {leaderboard.length >= 3 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 16, marginBottom: 28, padding: '0 16px' }}>
              {[1, 0, 2].map(pos => {
                const entry = leaderboard[pos];
                if (!entry) return null;
                const isMe = entry._id?._id === currentUserId || entry._id?._id?.toString() === currentUserId;
                const heights = [100, 130, 80];
                const colors = ['#94a3b8', '#f59e0b', '#cd7f32'];
                const emojis = ['🥈', '🥇', '🥉'];
                return (
                  <div key={pos} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <div style={{ fontSize: 28 }}>{emojis[pos === 0 ? 1 : pos === 1 ? 0 : 2]}</div>
                    <div style={{
                      width: 56, height: 56, borderRadius: '50%',
                      background: isMe ? 'linear-gradient(135deg,#2563eb,#7c3aed)' : `linear-gradient(135deg,${colors[pos === 0 ? 1 : pos === 1 ? 0 : 2]},${colors[pos === 0 ? 1 : pos === 1 ? 0 : 2]}aa)`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'white', fontWeight: 800, fontSize: 20,
                      boxShadow: isMe ? '0 0 0 3px #2563eb' : 'none'
                    }}>
                      {entry._id?.name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textAlign: 'center', maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {isMe ? 'You' : entry._id?.name}
                    </div>
                    <div style={{
                      width: 72, height: heights[pos === 0 ? 1 : pos === 1 ? 0 : 2],
                      background: `linear-gradient(180deg,${colors[pos === 0 ? 1 : pos === 1 ? 0 : 2]},${colors[pos === 0 ? 1 : pos === 1 ? 0 : 2]}88)`,
                      borderRadius: '8px 8px 0 0',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'white', fontWeight: 800, fontSize: 14
                    }}>
                      {entry.totalScore}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full table */}
          <div className="leaderboard-table">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Quizzes</th>
                  <th>Total Score</th>
                  <th>Avg %</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((entry, index) => {
                  const isMe = entry._id?._id === currentUserId || entry._id?._id?.toString() === currentUserId;
                  return (
                    <tr
                      key={entry._id?._id || index}
                      className={index < 3 ? 'top-rank' : ''}
                      style={isMe ? { background: '#eff6ff', fontWeight: 700 } : {}}
                    >
                      <td className="rank-cell">{getRankEmoji(index)}</td>
                      <td>
                        {entry._id?.name || '—'}
                        {isMe && <span style={{ marginLeft: 6, background: '#2563eb', color: 'white', borderRadius: 6, padding: '1px 7px', fontSize: 11, fontWeight: 700 }}>You</span>}
                      </td>
                      <td>{entry._id?.class || '—'}</td>
                      <td>{entry.quizzesTaken}</td>
                      <td>{entry.totalScore} / {entry.totalMarks}</td>
                      <td>
                        <span style={{
                          color: entry.avgPercentage >= 80 ? '#059669' : entry.avgPercentage >= 60 ? '#d97706' : '#dc2626',
                          fontWeight: 700
                        }}>
                          {Number(entry.avgPercentage).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
