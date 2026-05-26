import React, { useState, useEffect } from 'react';

export default function ManageSchool() {
  const [structure, setStructure] = useState({ classes: [], allSubjects: [] });
  const [showClassForm, setShowClassForm] = useState(false);
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [editingClassId, setEditingClassId] = useState(null); // use _id, not index
  const [classForm, setClassForm] = useState({
    name: '',
    sections: '',
    subjects: []
  });
  const [newSubject, setNewSubject] = useState('');
  const [feedback, setFeedback] = useState({ type: '', msg: '' });

  const showMsg = (type, msg) => {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback({ type: '', msg: '' }), 4000);
  };

  useEffect(() => {
    fetchStructure();
  }, []);

  const fetchStructure = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/school-structure', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setStructure(data.structure || { classes: [], allSubjects: [] });
    } catch (error) {
      showMsg('error', 'Failed to load school structure.');
    }
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    const trimmed = newSubject.trim();
    if (!trimmed) { showMsg('error', 'Subject name is required'); return; }
    if (/^\d+$/.test(trimmed)) { showMsg('error', 'Subject name cannot be numbers only'); return; }
    if (trimmed.length < 2) { showMsg('error', 'Subject name must be at least 2 characters'); return; }
    if (structure.allSubjects.map(s => s.toLowerCase()).includes(trimmed.toLowerCase())) {
      showMsg('error', 'This subject already exists'); return;
    }
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/school-structure/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ subject: trimmed })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add subject');
      setNewSubject('');
      setShowSubjectForm(false);
      fetchStructure();
      showMsg('success', 'Subject added!');
    } catch (error) {
      showMsg('error', error.message || 'Failed to add subject.');
    }
  };

  const handleClassSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = classForm.name.trim();
    if (!trimmedName) { showMsg('error', 'Class name is required'); return; }
    if (/^\d+$/.test(trimmedName)) { showMsg('error', 'Class name cannot be numbers only'); return; }
    if (!classForm.sections.trim()) { showMsg('error', 'At least one section is required'); return; }
    const sectionsArray = classForm.sections.split(',').map(s => s.trim()).filter(s => s);
    if (sectionsArray.length === 0) { showMsg('error', 'Enter valid section names separated by commas'); return; }
    const invalidSection = sectionsArray.find(s => /^\d+$/.test(s));
    if (invalidSection) { showMsg('error', `Section "${invalidSection}" cannot be numbers only`); return; }
    if (classForm.subjects.length === 0) { showMsg('error', 'Assign at least one subject to this class'); return; }

    // Duplicate class name check (skip when editing same class)
    const duplicate = structure.classes.find(c =>
      c.name.toLowerCase() === trimmedName.toLowerCase() && c._id !== editingClassId
    );
    if (duplicate) { showMsg('error', 'A class with this name already exists'); return; }

    try {
      const token = localStorage.getItem('token');
      if (editingClassId !== null) {
        // Use _id-based endpoint
        const res = await fetch(`http://localhost:5000/api/school-structure/classes/${editingClassId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ name: trimmedName, sections: sectionsArray, subjects: classForm.subjects })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to update class');
        showMsg('success', 'Class updated!');
      } else {
        const res = await fetch('http://localhost:5000/api/school-structure/classes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ name: trimmedName, sections: sectionsArray, subjects: classForm.subjects })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to add class');
        showMsg('success', 'Class added!');
      }
      setShowClassForm(false);
      setEditingClassId(null);
      setClassForm({ name: '', sections: '', subjects: [] });
      fetchStructure();
    } catch (error) {
      showMsg('error', error.message || 'Failed to save class.');
    }
  };

  const handleEditClass = (classData) => {
    setClassForm({
      name: classData.name,
      sections: classData.sections.join(', '),
      subjects: classData.subjects
    });
    setEditingClassId(classData._id); // use _id, not index
    setShowClassForm(true);
  };

  const handleDeleteClass = async (classData) => {
    if (!window.confirm(`Delete class "${classData.name}"? This will affect all students in this class.`)) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/school-structure/classes/${classData._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to delete class');
      fetchStructure();
      showMsg('success', `Class "${classData.name}" deleted.`);
    } catch (error) {
      showMsg('error', error.message || 'Failed to delete class.');
    }
  };

  const handleDeleteSubject = async (subject) => {
    if (!window.confirm(`Delete subject "${subject}"? It will also be removed from all classes that use it.`)) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `http://localhost:5000/api/school-structure/subjects/${encodeURIComponent(subject)}`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to delete subject');
      fetchStructure();
      showMsg('success', `Subject "${subject}" deleted.`);
    } catch (error) {
      showMsg('error', error.message || 'Failed to delete subject.');
    }
  };

  const toggleSubjectInClass = (subject) => {
    if (classForm.subjects.includes(subject)) {
      setClassForm({
        ...classForm,
        subjects: classForm.subjects.filter(s => s !== subject)
      });
    } else {
      setClassForm({
        ...classForm,
        subjects: [...classForm.subjects, subject]
      });
    }
  };

  return (
    <div className="dashboard-content">
      <h2>School Structure Management</h2>

      {/* Feedback banner */}
      {feedback.msg && (
        <div style={{
          background: feedback.type === 'success' ? '#f0fdf4' : '#fef2f2',
          border: `1px solid ${feedback.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
          color: feedback.type === 'success' ? '#065f46' : '#991b1b',
          borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 14
        }}>
          {feedback.type === 'success' ? '✅' : '❌'} {feedback.msg}
        </div>
      )}

      {/* Subjects Section */}
      <div className="management-section">
        <div className="section-header">
          <h3>📚 Subjects ({structure.allSubjects.length})</h3>
          <button onClick={() => setShowSubjectForm(!showSubjectForm)} className="create-btn">
            {showSubjectForm ? 'Cancel' : 'Add Subject'}
          </button>
        </div>

        {showSubjectForm && (
          <form onSubmit={handleAddSubject} className="create-form">
            <div className="form-group">
              <label htmlFor="subject-name">Subject Name</label>
              <input
                id="subject-name"
                type="text"
                placeholder="e.g., Mathematics, Science, English"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                required
              />
            </div>
            <button type="submit">Add Subject</button>
          </form>
        )}

        <div className="subjects-grid">
          {structure.allSubjects.map((subject, index) => (
            <div key={index} className="subject-badge" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              📖 {subject}
              <button
                onClick={() => handleDeleteSubject(subject)}
                title={`Delete ${subject}`}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: 13, padding: '0 2px', lineHeight: 1, marginLeft: 4 }}
              >✕</button>
            </div>
          ))}
          {structure.allSubjects.length === 0 && (
            <p className="no-data">No subjects added yet. Add subjects first!</p>
          )}
        </div>
      </div>

      {/* Classes Section */}
      <div className="management-section">
        <div className="section-header">
          <h3>🏫 Classes & Sections ({structure.classes.length})</h3>
          <button
            onClick={() => {
              setShowClassForm(!showClassForm);
              setEditingClassId(null);
              setClassForm({ name: '', sections: '', subjects: [] });
            }}
            className="create-btn"
          >
            {showClassForm ? 'Cancel' : 'Add Class'}
          </button>
        </div>

        {showClassForm && (
          <form onSubmit={handleClassSubmit} className="create-form">
            <div className="form-group">
              <label htmlFor="class-name">Class Name</label>
              <input
                id="class-name"
                type="text"
                placeholder="e.g., Grade 10, Class 10"
                value={classForm.name}
                onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="class-sections">Sections (comma-separated)</label>
              <input
                id="class-sections"
                type="text"
                placeholder="e.g., A, B, C, D"
                value={classForm.sections}
                onChange={(e) => setClassForm({ ...classForm, sections: e.target.value })}
                required
              />
              <small>Enter sections separated by commas</small>
            </div>
            <div className="form-group">
              <label>Assign Subjects to this Class</label>
              <div className="checkbox-grid">
                {structure.allSubjects.map((subject, index) => (
                  <label key={index} className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={classForm.subjects.includes(subject)}
                      onChange={() => toggleSubjectInClass(subject)}
                    />
                    <span>{subject}</span>
                  </label>
                ))}
                {structure.allSubjects.length === 0 && (
                  <p className="no-data">Add subjects first to assign them to classes</p>
                )}
              </div>
            </div>
            <button type="submit">
              {editingClassId !== null ? 'Update Class' : 'Add Class'}
            </button>
          </form>
        )}

        <div className="classes-grid">
          {structure.classes.map((classData) => (
            <div key={classData._id} className="class-card">
              <h4>{classData.name}</h4>
              <div className="class-info">
                <p><strong>Sections:</strong></p>
                <div className="sections-list">
                  {classData.sections.map((section, sIndex) => (
                    <span key={sIndex} className="section-badge">{section}</span>
                  ))}
                </div>
              </div>
              <div className="class-info">
                <p><strong>Subjects:</strong></p>
                <div className="subjects-list">
                  {classData.subjects.map((subject, sIndex) => (
                    <span key={sIndex} className="subject-tag">{subject}</span>
                  ))}
                </div>
              </div>
              <div className="class-actions">
                <button onClick={() => handleEditClass(classData)} className="edit-btn">
                  ✏️ Edit
                </button>
                <button onClick={() => handleDeleteClass(classData)} className="delete-btn">
                  🗑️ Delete
                </button>
              </div>
            </div>
          ))}
          {structure.classes.length === 0 && (
            <p className="no-data">No classes added yet. Add classes to organize your school!</p>
          )}
        </div>
      </div>

      <div className="info-box">
        <h4>ℹ️ How it works:</h4>
        <ul>
          <li>First, add all subjects taught in your school</li>
          <li>Then, create classes and assign sections to each class</li>
          <li>Assign subjects to each class — students will only see content for their class subjects</li>
          <li>When creating students, you'll select their class and section</li>
          <li>Teachers can be assigned to specific subjects</li>
        </ul>
      </div>
    </div>
  );
}
