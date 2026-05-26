import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

export default function StudentDashboard() {
  const [student, setStudent] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    setStudent(user);
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  return (
    <div className="dashboard">
      <nav className="dashboard-nav">
        <h2>Student Dashboard</h2>
        <button onClick={handleLogout} className="logout-btn">Logout</button>
      </nav>

      <div className="dashboard-content">
        {student && (
          <div className="welcome-section">
            <h3>Welcome, {student.name}!</h3>
            <p>Class: {student.class || 'Not specified'}</p>
          </div>
        )}

        <div className="features-grid">
          <div className="feature-box">
            <h4>🎥 Video Tutorials</h4>
            <p>Watch recorded lessons</p>
            <button className="feature-btn">View Videos</button>
          </div>
          <div className="feature-box">
            <h4>📝 Assignments</h4>
            <p>Submit your homework</p>
            <button className="feature-btn">View Assignments</button>
          </div>
          <div className="feature-box">
            <h4>❓ Quizzes</h4>
            <p>Take practice tests</p>
            <button className="feature-btn">Start Quiz</button>
          </div>
          <div className="feature-box">
            <h4>🏆 Leaderboard</h4>
            <p>Check your ranking</p>
            <button className="feature-btn">View Leaderboard</button>
          </div>
          <div className="feature-box">
            <h4>💬 Live Chat</h4>
            <p>Ask your teachers</p>
            <button className="feature-btn">Open Chat</button>
          </div>
          <div className="feature-box">
            <h4>📊 My Progress</h4>
            <p>Track your performance</p>
            <button className="feature-btn">View Progress</button>
          </div>
        </div>
      </div>
    </div>
  );
}
