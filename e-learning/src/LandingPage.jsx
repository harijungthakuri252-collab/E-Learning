import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./LandingPage.css";

const features = [
  { icon: "🎥", title: "Video Tutorials", desc: "Watch recorded lessons from your teachers anytime, anywhere — at your own pace." },
  { icon: "📝", title: "Smart Assignments", desc: "Submit assignments online with file uploads. Get graded with detailed per-question feedback." },
  { icon: "❓", title: "Interactive Quizzes", desc: "Test your knowledge with timed quizzes and see your score instantly after submission." },
  { icon: "🏆", title: "Leaderboard", desc: "Stay motivated by competing with classmates. Track your ranking based on quiz performance." },
  { icon: "💬", title: "Live Chat", desc: "Message your teachers directly and get answers to your questions in real time." },
  { icon: "📚", title: "Class-Based Content", desc: "See only what's relevant to your class and subjects — no clutter, just your content." },
];

const roles = [
  {
    icon: "🛡️",
    title: "Admin",
    color: "#7c3aed",
    bg: "#f5f3ff",
    points: ["Manage school structure", "Create & assign users", "Oversee all content", "Manage the store"],
  },
  {
    icon: "👨‍🏫",
    title: "Teacher",
    color: "#2563eb",
    bg: "#eff6ff",
    points: ["Upload video tutorials", "Create assignments & quizzes", "Grade student submissions", "Chat with students"],
  },
  {
    icon: "🎓",
    title: "Student",
    color: "#059669",
    bg: "#f0fdf4",
    points: ["Watch videos & take quizzes", "Submit assignments", "View grades & feedback", "Chat with teachers"],
  },
];

const stats = [
  { value: "3", label: "User Roles" },
  { value: "6+", label: "Core Features" },
  { value: "100%", label: "Online" },
  { value: "24/7", label: "Access" },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [activeFeature, setActiveFeature] = useState(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="lp-root">

      {/* ── NAVBAR ── */}
      <nav className={`lp-nav ${scrolled ? "lp-nav--scrolled" : ""}`}>
        <div className="lp-nav-inner">
          <div className="lp-logo">
            <span className="lp-logo-icon">🎓</span>
            <span className="lp-logo-text">My School</span>
          </div>
          <div className="lp-nav-links">
            <a href="#features" className="lp-nav-link">Features</a>
            <a href="#roles" className="lp-nav-link">Who It's For</a>
            <a href="#about" className="lp-nav-link">About</a>
          </div>
          <div className="lp-nav-actions">
            <button className="lp-btn-outline" onClick={() => navigate("/login")}>Log In</button>
            <button className="lp-btn-primary" onClick={() => navigate("/signup")}>Get Started</button>
          </div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="lp-hero">
        <div className="lp-hero-bg">
          <div className="lp-blob lp-blob-1" />
          <div className="lp-blob lp-blob-2" />
          <div className="lp-blob lp-blob-3" />
        </div>
        <div className="lp-hero-content">
          <div className="lp-hero-badge">✨ Smart E-Learning Platform</div>
          <h1 className="lp-hero-title">
            Learn Smarter,<br />
            <span className="lp-hero-gradient">Achieve More</span>
          </h1>
          <p className="lp-hero-sub">
            A complete digital classroom connecting students, teachers, and admins.
            Watch videos, submit assignments, take quizzes, and track your progress — all in one place.
          </p>
          <div className="lp-hero-btns">
            <button className="lp-btn-hero-primary" onClick={() => navigate("/signup")}>
              Start Learning Free →
            </button>
            <button className="lp-btn-hero-ghost" onClick={() => navigate("/login")}>
              I have an account
            </button>
          </div>
          <div className="lp-hero-stats">
            {stats.map((s, i) => (
              <div key={i} className="lp-stat">
                <span className="lp-stat-value">{s.value}</span>
                <span className="lp-stat-label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="lp-hero-visual">
          <div className="lp-dashboard-preview">
            <div className="lp-preview-bar">
              <span /><span /><span />
            </div>
            <div className="lp-preview-body">
              <div className="lp-preview-sidebar">
                {["🏠 Home", "📝 Assignments", "🎥 Videos", "❓ Quizzes", "💬 Chat"].map((item, i) => (
                  <div key={i} className={`lp-preview-nav-item ${i === 0 ? "active" : ""}`}>{item}</div>
                ))}
              </div>
              <div className="lp-preview-main">
                <div className="lp-preview-welcome">Welcome back! 👋</div>
                <div className="lp-preview-cards">
                  <div className="lp-preview-card blue">📝<br /><small>3 Assignments</small></div>
                  <div className="lp-preview-card green">✅<br /><small>2 Graded</small></div>
                  <div className="lp-preview-card purple">🏆<br /><small>Rank #4</small></div>
                </div>
                <div className="lp-preview-progress">
                  <div className="lp-preview-progress-label">Math Quiz — 85%</div>
                  <div className="lp-preview-bar-track"><div className="lp-preview-bar-fill" style={{ width: "85%" }} /></div>
                </div>
                <div className="lp-preview-progress">
                  <div className="lp-preview-progress-label">Science — 72%</div>
                  <div className="lp-preview-bar-track"><div className="lp-preview-bar-fill green" style={{ width: "72%" }} /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="lp-features" id="features">
        <div className="lp-section-inner">
          <div className="lp-section-label">Everything You Need</div>
          <h2 className="lp-section-title">Powerful Features for Every Learner</h2>
          <p className="lp-section-sub">From video lessons to smart grading — we've built everything to make learning and teaching effortless.</p>
          <div className="lp-features-grid">
            {features.map((f, i) => (
              <div
                key={i}
                className={`lp-feature-card ${activeFeature === i ? "lp-feature-card--active" : ""}`}
                onMouseEnter={() => setActiveFeature(i)}
                onMouseLeave={() => setActiveFeature(null)}
              >
                <div className="lp-feature-icon">{f.icon}</div>
                <h3 className="lp-feature-title">{f.title}</h3>
                <p className="lp-feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ROLES ── */}
      <section className="lp-roles" id="roles">
        <div className="lp-section-inner">
          <div className="lp-section-label">Built for Everyone</div>
          <h2 className="lp-section-title">One Platform, Three Roles</h2>
          <p className="lp-section-sub">Whether you're managing a school, teaching a class, or studying for exams — there's a tailored experience for you.</p>
          <div className="lp-roles-grid">
            {roles.map((r, i) => (
              <div key={i} className="lp-role-card" style={{ "--role-color": r.color, "--role-bg": r.bg }}>
                <div className="lp-role-icon">{r.icon}</div>
                <h3 className="lp-role-title" style={{ color: r.color }}>{r.title}</h3>
                <ul className="lp-role-list">
                  {r.points.map((p, j) => (
                    <li key={j}><span className="lp-role-check" style={{ color: r.color }}>✓</span> {p}</li>
                  ))}
                </ul>
                <button
                  className="lp-role-btn"
                  style={{ background: r.color }}
                  onClick={() => navigate("/signup")}
                >
                  Join as {r.title}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="lp-how" id="about">
        <div className="lp-section-inner">
          <div className="lp-section-label">Simple Process</div>
          <h2 className="lp-section-title">Get Started in 3 Easy Steps</h2>
          <div className="lp-steps">
            <div className="lp-step">
              <div className="lp-step-num">1</div>
              <h4>Create Your Account</h4>
              <p>Sign up with your email, verify with OTP, and choose your role — student or teacher.</p>
            </div>
            <div className="lp-step-arrow">→</div>
            <div className="lp-step">
              <div className="lp-step-num">2</div>
              <h4>Get Assigned</h4>
              <p>Admin assigns you to your class, section, and subjects so you see only relevant content.</p>
            </div>
            <div className="lp-step-arrow">→</div>
            <div className="lp-step">
              <div className="lp-step-num">3</div>
              <h4>Start Learning</h4>
              <p>Watch videos, submit assignments, take quizzes, and track your progress on the leaderboard.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="lp-cta">
        <div className="lp-cta-inner">
          <h2>Ready to Transform Your Learning?</h2>
          <p>Join My School today and experience a smarter way to learn and teach.</p>
          <div className="lp-cta-btns">
            <button className="lp-btn-cta-primary" onClick={() => navigate("/signup")}>Create Free Account</button>
            <button className="lp-btn-cta-ghost" onClick={() => navigate("/login")}>Sign In</button>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-brand">
            <span className="lp-logo-icon">🎓</span>
            <span className="lp-logo-text" style={{ color: "white" }}>My School</span>
          </div>
          <p className="lp-footer-copy">© 2026 My School · Final Year Project · Built with React &amp; Node.js</p>
        </div>
      </footer>

    </div>
  );
}
