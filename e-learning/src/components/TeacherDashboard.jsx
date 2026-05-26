import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

export default function TeacherDashboard() {
  const [teacher, setTeacher] = useState(null);
  const [students, setStudents] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    setTeacher(user);
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/teacher/students', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setStudents(data.students);
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  return (
    <div className="dashboard">
      <nav className="dashboard-nav">
        <h2>Teacher Dashboard</h2>
        <button onClick={handleLogout} className="logout-btn">Logout</button>
      </nav>

      <div className="dashboard-content">
        {teacher && (
          <div className="welcome-section">
            <h3>Welcome, {teacher.name}!</h3>
            <p>Subject: {teacher.subject || 'Not specified'}</p>
          </div>
        )}

        <div className="features-grid">
          <div className="feature-box">
            <h4>📹 Upload Videos</h4>
            <p>Share video tutorials with students</p>
            <button className="feature-btn">Upload</button>
          </div>
          <div className="feature-box">
            <h4>📝 Create Assignments</h4>
            <p>Assign homework and projects</p>
            <button className="feature-btn">Create</button>
          </div>
          <div className="feature-box">
            <h4>❓ Create Quizzes</h4>
            <p>Test student knowledge</p>
            <button className="feature-btn">Create</button>
          </div>
          <div className="feature-box">
            <h4>💬 Live Chat</h4>
            <p>Communicate with students</p>
            <button className="feature-btn">Open Chat</button>
          </div>
        </div>

        <div className="students-section">
          <h3>My Students ({students.length})</h3>
          <div className="students-list">
            {students.map(student => (
              <div key={student._id} className="student-card">
                <div className="student-info">
                  <h4>{student.name}</h4>
                  <p>{student.email}</p>
                  <span className="class-badge">{student.class}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
