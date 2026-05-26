import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api';
import './Auth.css';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  // Validate individual fields
  const validateField = (name, value) => {
    const errors = { ...fieldErrors };
    
    if (name === 'email') {
      if (!value) {
        errors.email = 'Email is required';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        errors.email = 'Please enter a valid email address';
      } else {
        delete errors.email;
      }
    }
    
    if (name === 'password') {
      if (!value) {
        errors.password = 'Password is required';
      } else if (value.length < 3) {
        errors.password = 'Password is too short';
      } else {
        delete errors.password;
      }
    }
    
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    
    // Clear field error when user starts typing
    if (fieldErrors[name]) {
      validateField(name, value);
    }
    
    // Clear general error when user makes changes
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    // Validate all fields
    const emailValid = validateField('email', formData.email);
    const passwordValid = validateField('password', formData.password);
    
    if (!emailValid || !passwordValid) {
      setError('Please fix the errors above');
      return;
    }
    
    setLoading(true);
    
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      
      // Success feedback
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      const { role } = data.user;
      setSuccess(`Welcome back! Redirecting to your ${role} dashboard...`);
      
      // Navigate after showing success message
      setTimeout(() => {
        if (role === 'admin') navigate('/admin', { replace: true });
        else if (role === 'teacher') navigate('/teacher', { replace: true });
        else navigate('/student', { replace: true });
      }, 1000);
      
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-split">
        {/* Brand panel */}
        <div className="auth-brand">
          <div className="auth-brand-logo">
            <div className="auth-brand-logo-icon">🎓</div>
            <span className="auth-brand-logo-text">My School</span>
          </div>
          <h1>Welcome Back to <span>My School</span></h1>
          <p>Sign in to access your personalized learning dashboard and continue where you left off.</p>
          <div className="auth-brand-features">
            {[
              ['🎥', 'Watch video tutorials at your own pace'],
              ['📝', 'Submit and track your assignments'],
              ['❓', 'Take quizzes and see your ranking'],
              ['💬', 'Chat directly with your teachers'],
            ].map(([icon, text]) => (
              <div key={text} className="auth-brand-feat">
                <div className="auth-brand-feat-icon">{icon}</div>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Form panel */}
        <div className="auth-form-panel">
          <div className="auth-form-header">
            <h2>Sign In</h2>
            <p>Enter your credentials to access your account</p>
          </div>

          {error && <div className="error-message" id="login-error" role="alert">{error}</div>}
          {success && <div className="success-message" role="alert">{success}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleInputChange}
                onBlur={(e) => validateField('email', e.target.value)}
                required
                autoComplete="email"
                className={fieldErrors.email ? 'error' : ''}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                disabled={loading}
              />
              {fieldErrors.email && (
                <small className="field-error" id="email-error" role="alert">
                  {fieldErrors.email}
                </small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  name="password"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleInputChange}
                  onBlur={(e) => validateField('password', e.target.value)}
                  required
                  autoComplete="current-password"
                  style={{ paddingRight: 44 }}
                  className={fieldErrors.password ? 'error' : ''}
                  aria-describedby={fieldErrors.password ? "password-error" : undefined}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(p => !p)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: '#94a3b8' }}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                  disabled={loading}
                >
                  {showPw ? '🙈' : '👁'}
                </button>
              </div>
              {fieldErrors.password && (
                <small className="field-error" id="password-error" role="alert">
                  {fieldErrors.password}
                </small>
              )}
            </div>

            <button type="submit" className="auth-btn" disabled={loading || success}>
              {loading ? (
                <>
                  <span className="loading-spinner"></span>
                  Signing in...
                </>
              ) : success ? (
                'Redirecting...'
              ) : (
                'Sign In →'
              )}
            </button>
          </form>

          <p className="auth-link">
            Don't have an account? <a href="/signup">Create one</a>
          </p>
        </div>
      </div>
    </div>
  );
}
