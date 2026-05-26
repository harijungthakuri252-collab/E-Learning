import React, { useState } from 'react';

const API = 'http://localhost:5000';
const tok = () => localStorage.getItem('token');

const TEMPLATE = `name,email,password,class,section
Ali Hassan,ali.hassan@school.com,Pass@1234,Class 10,A
Sara Ahmed,sara.ahmed@school.com,Pass@1234,Class 10,A
Usman Malik,usman.malik@school.com,Pass@1234,Class 11,A`;

export default function BulkImport() {
  const [csvText, setCsvText] = useState('');
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => setCsvText(ev.target.result);
    reader.readAsText(f);
  };

  const handleImport = async () => {
    if (!csvText.trim()) { alert('Please paste CSV data or upload a file'); return; }
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(`${API}/api/admin/bulk-import-students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` },
        body: JSON.stringify({ csvData: csvText })
      });
      const data = await res.json();
      setResult(data);
    } catch (e) { alert('Import failed: ' + e.message); }
    finally { setLoading(false); }
  };

  const downloadTemplate = () => {
    const blob = new Blob([TEMPLATE], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'student_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportStudents = async () => {
    setExportLoading(true);
    try {
      const res = await fetch(`${API}/api/admin/export-students`, {
        headers: { Authorization: `Bearer ${tok()}` }
      });
      if (!res.ok) { alert('Export failed'); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'students.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { alert('Export failed'); }
    finally { setExportLoading(false); }
  };

  return (
    <div className="dashboard-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0f172a' }}>📥 Bulk Student Import</h3>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>Import multiple students at once using a CSV file</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={downloadTemplate}
            style={{ padding: '9px 16px', background: '#f1f5f9', border: '1.5px solid #e2e8f0', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'inherit', color: '#374151' }}>
            📄 Download Template
          </button>
          <button onClick={exportStudents} disabled={exportLoading}
            style={{ padding: '9px 16px', background: 'linear-gradient(135deg,#059669,#047857)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'inherit' }}>
            {exportLoading ? '⏳ Exporting...' : '⬇ Export All Students'}
          </button>
        </div>
      </div>

      {/* Instructions */}
      <div style={{ background: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: 14, padding: '16px 20px', marginBottom: 24 }}>
        <div style={{ fontWeight: 700, color: '#1d4ed8', marginBottom: 8, fontSize: 14 }}>📋 CSV Format</div>
        <div style={{ fontSize: 13, color: '#1e40af', lineHeight: 1.8 }}>
          Required columns: <code style={{ background: '#dbeafe', padding: '1px 6px', borderRadius: 4 }}>name, email, password, class, section</code>
          <br />• First row can be a header (it will be skipped automatically)
          <br />• <strong>class</strong> must match exactly: Class 9, Class 10, Class 11, Class 12
          <br />• <strong>password</strong> must be at least 8 chars with uppercase, number, and special char
          <br />• Duplicate emails are skipped automatically
        </div>
      </div>

      {/* File upload */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <label style={{
          padding: '10px 18px', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: 'white',
          borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'inherit'
        }}>
          📁 Choose CSV File
          <input type="file" accept=".csv,.txt" onChange={handleFileChange} style={{ display: 'none' }} />
        </label>
        {file && <span style={{ fontSize: 13, color: '#059669', fontWeight: 600 }}>✅ {file.name}</span>}
        <span style={{ fontSize: 13, color: '#94a3b8' }}>— or paste CSV below —</span>
      </div>

      {/* CSV textarea */}
      <div className="form-group">
        <label>CSV Data</label>
        <textarea
          rows={10}
          value={csvText}
          onChange={e => setCsvText(e.target.value)}
          placeholder={TEMPLATE}
          style={{ fontFamily: 'monospace', fontSize: 13, resize: 'vertical' }}
        />
      </div>

      <button onClick={handleImport} disabled={loading || !csvText.trim()}
        className="create-btn" style={{ width: '100%', padding: 13, fontSize: 15, marginTop: 4 }}>
        {loading ? '⏳ Importing...' : '🚀 Import Students'}
      </button>

      {/* Result */}
      {result && (
        <div style={{ marginTop: 20 }}>
          <div style={{
            background: result.created > 0 ? '#f0fdf4' : '#fff7ed',
            border: `1.5px solid ${result.created > 0 ? '#bbf7d0' : '#fed7aa'}`,
            borderRadius: 14, padding: '16px 20px'
          }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a', marginBottom: 10 }}>
              {result.created > 0 ? '✅' : '⚠️'} Import Complete
            </div>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: result.errors?.length > 0 ? 12 : 0 }}>
              <div><span style={{ color: '#059669', fontWeight: 700, fontSize: 18 }}>{result.created}</span> <span style={{ fontSize: 13, color: '#64748b' }}>created</span></div>
              <div><span style={{ color: '#d97706', fontWeight: 700, fontSize: 18 }}>{result.skipped}</span> <span style={{ fontSize: 13, color: '#64748b' }}>skipped</span></div>
            </div>
            {result.errors?.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 4 }}>Details:</div>
                <div style={{ maxHeight: 120, overflow: 'auto', fontSize: 12, color: '#64748b', fontFamily: 'monospace', background: 'white', borderRadius: 8, padding: '8px 12px', border: '1px solid #e2e8f0' }}>
                  {result.errors.map((e, i) => <div key={i}>{e}</div>)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
