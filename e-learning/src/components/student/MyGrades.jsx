import React, { useState, useEffect } from 'react';
import './Student.css';

export default function MyGrades() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('assignments');
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState(null);

  useEffect(() => {
    setStudent(JSON.parse(localStorage.getItem('user') || '{}'));
    const fetch_ = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/progress/grades', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const d = await res.json();
        setData(d);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch_();
  }, []);

  const gradeLabel = (pct) => {
    if (pct >= 90) return { label: 'A+', color: '#059669' };
    if (pct >= 80) return { label: 'A',  color: '#059669' };
    if (pct >= 70) return { label: 'B',  color: '#2563eb' };
    if (pct >= 60) return { label: 'C',  color: '#d97706' };
    if (pct >= 50) return { label: 'D',  color: '#ea580c' };
    return { label: 'F', color: '#dc2626' };
  };

  // ── Download grades as CSV (no library needed) ──
  const downloadCSV = () => {
    const rows = [['Type', 'Title', 'Subject', 'Score', 'Total', 'Percentage', 'Grade', 'Result', 'Date']];

    (data?.submissions || []).forEach(s => {
      const pct = s.assignmentId?.totalMarks > 0 ? ((s.marks / s.assignmentId.totalMarks) * 100).toFixed(1) : 0;
      const g = gradeLabel(Number(pct));
      rows.push(['Assignment', s.assignmentId?.title || '—', s.assignmentId?.subject || '—', s.marks, s.assignmentId?.totalMarks, `${pct}%`, g.label, 'Graded', s.gradedAt ? new Date(s.gradedAt).toLocaleDateString() : '—']);
    });

    (data?.quizResults || []).forEach(r => {
      const pct = parseFloat(r.percentage).toFixed(1);
      const g = gradeLabel(Number(pct));
      rows.push(['Quiz', r.quizId?.title || '—', r.quizId?.subject || '—', r.score, r.totalMarks, `${pct}%`, g.label, Number(pct) >= 60 ? 'Pass' : 'Fail', new Date(r.createdAt).toLocaleDateString()]);
    });

    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${student?.name || 'grades'}_report_card.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Print / PDF via browser print dialog ──
  const printReport = () => {
    const asgRows = (data?.submissions || []).map(s => {
      const pct = s.assignmentId?.totalMarks > 0 ? ((s.marks / s.assignmentId.totalMarks) * 100).toFixed(1) : 0;
      const g = gradeLabel(Number(pct));
      return `<tr><td>${s.assignmentId?.title || '—'}</td><td>${s.assignmentId?.subject || '—'}</td><td>${s.marks}/${s.assignmentId?.totalMarks}</td><td>${pct}%</td><td style="color:${g.color};font-weight:700">${g.label}</td><td>${s.gradedAt ? new Date(s.gradedAt).toLocaleDateString() : '—'}</td></tr>`;
    }).join('');

    const qzRows = (data?.quizResults || []).map(r => {
      const pct = parseFloat(r.percentage).toFixed(1);
      const g = gradeLabel(Number(pct));
      return `<tr><td>${r.quizId?.title || '—'}</td><td>${r.quizId?.subject || '—'}</td><td>${r.score}/${r.totalMarks}</td><td>${pct}%</td><td style="color:${g.color};font-weight:700">${g.label}</td><td>${Number(pct) >= 60 ? 'Pass' : 'Fail'}</td></tr>`;
    }).join('');

    const html = `<!DOCTYPE html><html><head><title>Report Card</title>
    <style>body{font-family:Arial,sans-serif;padding:32px;color:#0f172a}h1{color:#1e3a5f;border-bottom:3px solid #2563eb;padding-bottom:8px}h2{color:#374151;margin-top:28px}table{width:100%;border-collapse:collapse;margin-top:12px}th{background:#1e3a5f;color:white;padding:10px 12px;text-align:left;font-size:13px}td{padding:9px 12px;border-bottom:1px solid #e2e8f0;font-size:13px}tr:nth-child(even){background:#f8fafc}.summary{display:flex;gap:24px;margin:16px 0;flex-wrap:wrap}.stat{background:#eff6ff;border-radius:10px;padding:12px 18px;text-align:center}.stat-val{font-size:22px;font-weight:800;color:#2563eb}.stat-lbl{font-size:11px;color:#64748b;margin-top:2px}@media print{button{display:none}}</style>
    </head><body>
    <h1>📊 Report Card</h1>
    <p><strong>Student:</strong> ${student?.name || '—'} &nbsp;|&nbsp; <strong>Class:</strong> ${student?.class || '—'} &nbsp;|&nbsp; <strong>Generated:</strong> ${new Date().toLocaleDateString()}</p>
    <div class="summary">
      <div class="stat"><div class="stat-val">${data?.submissions?.length ?? 0}</div><div class="stat-lbl">Assignments Graded</div></div>
      <div class="stat"><div class="stat-val">${overallAssignmentAvg ? overallAssignmentAvg + '%' : '—'}</div><div class="stat-lbl">Avg Assignment Score</div></div>
      <div class="stat"><div class="stat-val">${data?.quizResults?.length ?? 0}</div><div class="stat-lbl">Quizzes Taken</div></div>
      <div class="stat"><div class="stat-val">${overallQuizAvg ? overallQuizAvg + '%' : '—'}</div><div class="stat-lbl">Avg Quiz Score</div></div>
    </div>
    <h2>📝 Assignment Grades</h2>
    <table><thead><tr><th>Assignment</th><th>Subject</th><th>Score</th><th>Percentage</th><th>Grade</th><th>Graded On</th></tr></thead><tbody>${asgRows || '<tr><td colspan="6" style="text-align:center;color:#94a3b8">No graded assignments</td></tr>'}</tbody></table>
    <h2>❓ Quiz Results</h2>
    <table><thead><tr><th>Quiz</th><th>Subject</th><th>Score</th><th>Percentage</th><th>Grade</th><th>Result</th></tr></thead><tbody>${qzRows || '<tr><td colspan="6" style="text-align:center;color:#94a3b8">No quiz results</td></tr>'}</tbody></table>
    <script>window.onload=()=>window.print();</script>
    </body></html>`;

    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
  };

  const overallAssignmentAvg = data?.submissions?.length > 0
    ? (data.submissions.reduce((s, sub) => {
        const pct = sub.assignmentId?.totalMarks > 0 ? (sub.marks / sub.assignmentId.totalMarks) * 100 : 0;
        return s + pct;
      }, 0) / data.submissions.length).toFixed(1)
    : null;

  const overallQuizAvg = data?.quizResults?.length > 0
    ? (data.quizResults.reduce((s, r) => s + r.percentage, 0) / data.quizResults.length).toFixed(1)
    : null;

  if (loading) return <div className="dashboard-content"><div className="no-data">Loading grades...</div></div>;

  return (
    <div className="dashboard-content">

      {/* Header with download buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0f172a' }}>📊 My Grades</h3>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>{student?.name} · Class {student?.class}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={downloadCSV}
            style={{ padding: '9px 16px', background: 'linear-gradient(135deg,#059669,#047857)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'inherit' }}>
            ⬇ Download CSV
          </button>
          <button onClick={printReport}
            style={{ padding: '9px 16px', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'inherit' }}>
            🖨️ Print / PDF
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Assignments Graded', value: data?.submissions?.length ?? 0, color: '#2563eb', bg: '#eff6ff', icon: '📝' },
          { label: 'Avg Assignment Score', value: overallAssignmentAvg ? `${overallAssignmentAvg}%` : '—', color: '#7c3aed', bg: '#f5f3ff', icon: '📊' },
          { label: 'Quizzes Taken', value: data?.quizResults?.length ?? 0, color: '#ea580c', bg: '#fff7ed', icon: '❓' },
          { label: 'Avg Quiz Score', value: overallQuizAvg ? `${overallQuizAvg}%` : '—', color: '#059669', bg: '#f0fdf4', icon: '🎯' },
        ].map(s => (
          <div key={s.label} className="stat-card"
            style={{ '--stat-color': s.color, '--stat-color2': s.color, '--stat-bg': s.bg }}>
            <div className="stat-card-icon">{s.icon}</div>
            <h3 style={{ color: s.color, fontSize: 24 }}>{s.value}</h3>
            <p>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: 20 }}>
        <button className={tab === 'assignments' ? 'active' : ''} onClick={() => setTab('assignments')}>
          📝 Assignment Grades ({data?.submissions?.length ?? 0})
        </button>
        <button className={tab === 'quizzes' ? 'active' : ''} onClick={() => setTab('quizzes')}>
          ❓ Quiz Results ({data?.quizResults?.length ?? 0})
        </button>
      </div>

      {tab === 'assignments' && (
        <>
          {!data?.submissions?.length
            ? <div className="no-data">No graded assignments yet</div>
            : (
              <div style={{ background: 'white', borderRadius: 16, overflow: 'hidden', border: '1.5px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>Assignment</th>
                      <th>Subject</th>
                      <th>Score</th>
                      <th>Percentage</th>
                      <th>Grade</th>
                      <th>Graded On</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.submissions.map((s, i) => {
                      const pct = s.assignmentId?.totalMarks > 0
                        ? ((s.marks / s.assignmentId.totalMarks) * 100).toFixed(1) : 0;
                      const g = gradeLabel(Number(pct));
                      return (
                        <tr key={i}>
                          <td style={{ fontWeight: 600, color: '#0f172a' }}>{s.assignmentId?.title || '—'}</td>
                          <td>
                            <span style={{ background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                              {s.assignmentId?.subject || '—'}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700 }}>{s.marks} / {s.assignmentId?.totalMarks}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{ flex: 1, height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden', minWidth: 60 }}>
                                <div style={{ height: '100%', width: `${pct}%`, background: Number(pct) >= 60 ? '#059669' : '#dc2626', borderRadius: 3 }} />
                              </div>
                              <span style={{ fontSize: 13, fontWeight: 700, minWidth: 40 }}>{pct}%</span>
                            </div>
                          </td>
                          <td>
                            <span style={{ background: `${g.color}18`, color: g.color, padding: '3px 10px', borderRadius: 8, fontSize: 13, fontWeight: 800 }}>
                              {g.label}
                            </span>
                          </td>
                          <td style={{ fontSize: 12, color: '#94a3b8' }}>
                            {s.gradedAt ? new Date(s.gradedAt).toLocaleDateString() : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
        </>
      )}

      {tab === 'quizzes' && (
        <>
          {!data?.quizResults?.length
            ? <div className="no-data">No quiz results yet</div>
            : (
              <div style={{ background: 'white', borderRadius: 16, overflow: 'hidden', border: '1.5px solid #f1f5f9', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>Quiz</th>
                      <th>Subject</th>
                      <th>Score</th>
                      <th>Percentage</th>
                      <th>Grade</th>
                      <th>Result</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.quizResults.map((r, i) => {
                      const pct = parseFloat(r.percentage).toFixed(1);
                      const g = gradeLabel(Number(pct));
                      return (
                        <tr key={i}>
                          <td style={{ fontWeight: 600, color: '#0f172a' }}>{r.quizId?.title || '—'}</td>
                          <td>
                            <span style={{ background: '#ede9fe', color: '#7c3aed', padding: '2px 8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                              {r.quizId?.subject || '—'}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700 }}>{r.score} / {r.totalMarks}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{ flex: 1, height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden', minWidth: 60 }}>
                                <div style={{ height: '100%', width: `${pct}%`, background: Number(pct) >= 60 ? '#059669' : '#dc2626', borderRadius: 3 }} />
                              </div>
                              <span style={{ fontSize: 13, fontWeight: 700, minWidth: 40 }}>{pct}%</span>
                            </div>
                          </td>
                          <td>
                            <span style={{ background: `${g.color}18`, color: g.color, padding: '3px 10px', borderRadius: 8, fontSize: 13, fontWeight: 800 }}>
                              {g.label}
                            </span>
                          </td>
                          <td>
                            <span style={{
                              padding: '3px 10px', borderRadius: 8, fontSize: 12, fontWeight: 700,
                              background: Number(pct) >= 60 ? '#d1fae5' : '#fee2e2',
                              color: Number(pct) >= 60 ? '#065f46' : '#991b1b'
                            }}>
                              {Number(pct) >= 60 ? '✅ Pass' : '❌ Fail'}
                            </span>
                          </td>
                          <td style={{ fontSize: 12, color: '#94a3b8' }}>
                            {new Date(r.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
        </>
      )}
    </div>
  );
}
