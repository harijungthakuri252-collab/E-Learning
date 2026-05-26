import React, { useState, useEffect } from 'react';

const API = 'http://localhost:5000';
const tok = () => localStorage.getItem('token');

export default function ClassProgress() {
  const [schoolStructure, setSchoolStructure] = useState({ classes: [] });
  const [selectedClass, setSelectedClass] = useState('');
  const [progressData, setProgressData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('name'); // name | submissionRate | avgAssignment | avgQuiz

  useEffect(() => {
    fetchSchoolStructure();
  }, []);

  const fetchSchoolStructure = async () => {
    try {
      const res = await fetch(`${API}/api/school-structure`, { headers: { Authorization: `Bearer ${tok()}` } });
      const data = await res.json();
      const structure = data.structure || {};
      setSchoolStructure({ classes: structure.classes || [] });
      // Auto-select first class
      if (structure.classes?.length > 0) {
        setSelectedClass(structure.classes[0].name);
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (selectedClass) fetchProgress(selectedClass);
  }, [selectedClass]);

  const fetchProgress = async (className) => {
    setLoading(true);
    setProgressData(null);
    try {
      const res = await fetch(`${API}/api/progress/class/${encodeURIComponent(className)}`, {
        headers: { Authorization: `Bearer ${tok()}` }
      });
      const data = await res.json();
      setProgressData(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const exportCSV = () => {
    if (!progressData) return;
    const rows = [['Student', 'Email', 'Submissions', 'Submission Rate', 'Avg Assignment Score', 'Quizzes Taken', 'Avg Quiz Score']];
    progressData.students.forEach(s => {
      rows.push([s.name, s.email, s.submitted, `${s.submissionRate}%`, s.avgAssignmentScore, s.quizzesTaken, `${s.avgQuizScore}%`]);
    });
    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedClass}_progress.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getColor = (val) => {
    const n = parseFloat(val);
    if (n >= 80) return '#059669';
    if (n >= 60) return '#d97706';
    return '#dc2626';
  };

  const filtered = (progressData?.students || [])
    .filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'submissionRate') return b.submissionRate - a.submissionRate;
      if (sortBy === 'avgAssignment') return parseFloat(b.avgAssignmentScore) - parseFloat(a.avgAssignmentScore);
      if (sortBy === 'avgQuiz') return parseFloat(b.avgQuizScore) - parseFloat(a.avgQuizScore);
      return 0;
    });

  return (
    <div className="dashboard-content">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0f172a' }}>📈 Class Progress</h3>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>Overview of student performance across assignments and quizzes</p>
        </div>
        {progressData && (
          <button onClick={exportCSV}
            style={{ padding: '9px 18px', background: 'linear-gradient(135deg,#059669,#047857)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'inherit' }}>
            ⬇ Export CSV
          </button>
        )}
      </div>

      {/* Class selector */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {schoolStructure.classes.map(c => (
            <button key={c.name}
              onClick={() => setSelectedClass(c.name)}
              style={{
                padding: '8px 16px', borderRadius: 10, border: 'none', cursor: 'pointer',
                fontWeight: 600, fontSize: 13, fontFamily: 'inherit',
                background: selectedClass === c.name ? '#2563eb' : '#f1f5f9',
                color: selectedClass === c.name ? 'white' : '#475569',
                transition: 'all 0.15s'
              }}>
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Summary stats */}
      {progressData && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Students', value: progressData.students?.length ?? 0, color: '#2563eb', bg: '#eff6ff', icon: '🎓' },
            { label: 'Assignments', value: progressData.totalAssignments ?? 0, color: '#ea580c', bg: '#fff7ed', icon: '📝' },
            { label: 'Quizzes', value: progressData.totalQuizzes ?? 0, color: '#7c3aed', bg: '#f5f3ff', icon: '❓' },
            {
              label: 'Avg Submission Rate',
              value: progressData.students?.length > 0
                ? Math.round(progressData.students.reduce((s, st) => s + st.submissionRate, 0) / progressData.students.length) + '%'
                : '—',
              color: '#059669', bg: '#f0fdf4', icon: '📊'
            },
          ].map(s => (
            <div key={s.label} style={{ background: s.bg, borderRadius: 14, padding: '16px 18px', textAlign: 'center' }}>
              <div style={{ fontSize: 22 }}>{s.icon}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: s.color, marginTop: 4 }}>{s.value}</div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Search + sort */}
      {progressData && (
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          <input type="text" placeholder="🔍 Search student..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ padding: '9px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, outline: 'none', flex: 1, minWidth: 200, fontFamily: 'inherit' }} />
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}
            style={{ padding: '9px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, outline: 'none', fontFamily: 'inherit' }}>
            <option value="name">Sort: Name</option>
            <option value="submissionRate">Sort: Submission Rate</option>
            <option value="avgAssignment">Sort: Assignment Score</option>
            <option value="avgQuiz">Sort: Quiz Score</option>
          </select>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>⏳</div>
          Loading class progress...
        </div>
      )}

      {/* Student table */}
      {!loading && progressData && (
        <div style={{ background: 'white', borderRadius: 16, overflow: 'hidden', border: '1.5px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: '#64748b', borderBottom: '1.5px solid #e2e8f0' }}>#</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: '#64748b', borderBottom: '1.5px solid #e2e8f0' }}>Student</th>
                <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#64748b', borderBottom: '1.5px solid #e2e8f0' }}>Submitted</th>
                <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#64748b', borderBottom: '1.5px solid #e2e8f0' }}>Submission Rate</th>
                <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#64748b', borderBottom: '1.5px solid #e2e8f0' }}>Avg Assignment</th>
                <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#64748b', borderBottom: '1.5px solid #e2e8f0' }}>Quizzes Taken</th>
                <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#64748b', borderBottom: '1.5px solid #e2e8f0' }}>Avg Quiz</th>
                <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#64748b', borderBottom: '1.5px solid #e2e8f0' }}>Overall</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>No students found</td></tr>
              )}
              {filtered.map((s, i) => {
                const overall = (parseFloat(s.avgAssignmentScore) + parseFloat(s.avgQuizScore)) / 2;
                const overallColor = getColor(overall);
                return (
                  <tr key={s._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#94a3b8' }}>{i + 1}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14 }}>{s.name}</div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>{s.email}</div>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', fontSize: 13, fontWeight: 600 }}>
                      {s.submitted}/{progressData.totalAssignments}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                        <div style={{ width: 60, height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${s.submissionRate}%`, background: getColor(s.submissionRate), borderRadius: 3 }} />
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: getColor(s.submissionRate) }}>{s.submissionRate}%</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: getColor(parseFloat(s.avgAssignmentScore)) }}>
                        {s.avgAssignmentScore}%
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', fontSize: 13, fontWeight: 600 }}>
                      {s.quizzesTaken}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: getColor(parseFloat(s.avgQuizScore)) }}>
                        {s.avgQuizScore}%
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{
                        background: `${overallColor}18`, color: overallColor,
                        padding: '4px 10px', borderRadius: 8, fontSize: 13, fontWeight: 800
                      }}>
                        {isNaN(overall) ? '—' : overall.toFixed(1) + '%'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !progressData && selectedClass && (
        <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>No data available for {selectedClass}</div>
      )}
    </div>
  );
}
