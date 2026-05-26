import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api';
import './Auth.css';

export default function Signup() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    otp: '', role: 'student', class: '', section: '', subject: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({
    length: false, uppercase: false, lowercase: false, number: false, special: false
  });
  const navigate = useNavigate();

  const checkPasswordStrength = (pw) => setPasswordStrength({
    length: pw.length >= 8,
    uppercase: /[A-Z]/.test(pw),
    lowercase: /[a-z]/.test(pw),
    number: /[0-9]/.test(pw),
    special: /[!@#$%^&*]/.test(pw)
  });

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError(''); setSuccess(''); setLoading(true);
    try {
      const data = await apiFetch('/api/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: formData.email })
      });
      setOtpSent(true);
      setSuccess(`✅ Verification code sent to ${formData.email}. Check your inbox (and spam folder).`);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await apiFetch('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: formData.email, otp: formData.otp })
      });
      setSuccess('Email verified! Complete your profile.');
      setStep(2);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    if (formData.password !== formData.confirmPassword) { setError('Passwords do not match'); setLoading(false); return; }
    if (!formData.name.trim() || formData.name.trim().length < 2) { setError('Name must be at least 2 characters'); setLoading(false); return; }
    if (/^\d+$/.test(formData.name.trim())) { setError('Name cannot be numbers only'); setLoading(false); return; }
    if (formData.role === 'student') {
      if (!formData.class.trim() || /^\d+$/.test(formData.class.trim())) { setError('Enter a valid class name'); setLoading(false); return; }
      if (!formData.section.trim() || /^\d+$/.test(formData.section.trim())) { setError('Enter a valid section'); setLoading(false); return; }
    }
    if (formData.role === 'teacher') {
      if (!formData.subject.trim() || /^\d+$/.test(formData.subject.trim())) { setError('Enter a valid subject'); setLoading(false); return; }
    }
    if (!Object.values(passwordStrength).every(v => v)) { setError('Password does not meet all requirements'); setLoading(false); return; }
    try {
      const data = await apiFetch('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      const { role } = data.user;
      // replace: true removes signup from history
      if (role === 'teacher') navigate('/teacher', { replace: true });
      else navigate('/student', { replace: true });
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  const pwChecks = [
    [passwordStrength.length, '8+ characters'],
    [passwordStrength.uppercase, 'Uppercase letter'],
    [passwordStrength.lowercase, 'Lowercase letter'],
    [passwordStrength.number, 'Number'],
    [passwordStrength.special, 'Special character'],
  ];

  return (
    <div className="auth-container">
      <div className="auth-split">
        {/* Brand panel */}
        <div className="auth-brand">
          <div className="auth-brand-logo">🎓</div>
          <h1>Join My School</h1>
          <p>Create your account in two simple steps and start your learning journey today.</p>
          <div className="auth-brand-features">
            {[
              ['📧', 'Verify your email with a secure OTP'],
              ['👤', 'Set up your profile and role'],
              ['🚀', 'Get instant access to all features'],
              ['🔒', 'Your data is safe and secure'],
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
          {/* Step indicator */}
          <div className="auth-steps">
            <div className={`auth-step-dot ${step >= 1 ? (step > 1 ? 'done' : 'active') : 'idle'}`}>
              {step > 1 ? '✓' : '1'}
            </div>
            <div className={`auth-step-line ${step > 1 ? 'done' : ''}`} />
            <div className={`auth-step-dot ${step >= 2 ? 'active' : 'idle'}`}>2</div>
          </div>

          <div className="auth-form-header">
            <h2>{step === 1 ? 'Verify Your Email' : 'Complete Your Profile'}</h2>
            <p>{step === 1 ? 'Enter your email to receive a one-time password' : 'Fill in your details to finish registration'}</p>
          </div>

          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}

          {step === 1 ? (
            <form onSubmit={otpSent ? handleVerifyOTP : handleSendOTP}>
              <div className="form-group">
                <label htmlFor="signup-email">Email Address</label>
                <input
                  id="signup-email"
                  type="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  disabled={otpSent}
                  required
                />
              </div>

              {otpSent && (
                <div className="form-group">
                  <label htmlFor="signup-otp">Enter 6-digit Code</label>
                  <input
                    id="signup-otp"
                    type="text"
                    className="otp-input"
                    maxLength="6"
                    placeholder="• • • • • •"
                    inputMode="numeric"
                    value={formData.otp}
                    onChange={e => setFormData({ ...formData, otp: e.target.value.replace(/\D/g, '') })}
                    required
                    autoFocus
                  />
                  <small>Check your inbox at <strong>{formData.email}</strong> (also check spam)</small>
                </div>
              )}

              <button type="submit" className="auth-btn" disabled={loading}>
                {loading ? 'Processing...' : otpSent ? 'Verify OTP →' : 'Send OTP →'}
              </button>

              {otpSent && (
                <button type="button" className="secondary-btn"
                  onClick={() => { setOtpSent(false); setFormData({ ...formData, otp: '' }); setSuccess(''); }}>
                  ← Change Email / Resend
                </button>
              )}
            </form>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="signup-name">Full Name</label>
                <input id="signup-name" type="text" placeholder="Your full name"
                  value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
              </div>

              <div className="form-group">
                <label>I am a</label>
                <div className="role-selector">
                  {[['student', '🎓', 'Student'], ['teacher', '👨‍🏫', 'Teacher']].map(([val, icon, label]) => (
                    <div key={val} className={`role-option ${formData.role === val ? 'selected' : ''}`}
                      onClick={() => setFormData({ ...formData, role: val })}>
                      <div className="role-option-icon">{icon}</div>
                      <div className="role-option-label">{label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {formData.role === 'student' && (
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="signup-class">Class</label>
                    <input id="signup-class" type="text" placeholder="e.g. Grade 10"
                      value={formData.class} onChange={e => setFormData({ ...formData, class: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="signup-section">Section</label>
                    <input id="signup-section" type="text" placeholder="e.g. A"
                      value={formData.section} onChange={e => setFormData({ ...formData, section: e.target.value })} required />
                  </div>
                </div>
              )}

              {formData.role === 'teacher' && (
                <div className="form-group">
                  <label htmlFor="signup-subject">Subject</label>
                  <input id="signup-subject" type="text" placeholder="e.g. Mathematics"
                    value={formData.subject} onChange={e => setFormData({ ...formData, subject: e.target.value })} required />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="signup-password">Password</label>
                <div style={{ position: 'relative' }}>
                  <input id="signup-password" type={showPw ? 'text' : 'password'} placeholder="Create a strong password"
                    value={formData.password} onChange={e => { setFormData({ ...formData, password: e.target.value }); checkPasswordStrength(e.target.value); }}
                    required style={{ paddingRight: 44 }} />
                  <button type="button" onClick={() => setShowPw(p => !p)}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: '#94a3b8' }}
                    aria-label="Toggle password visibility">{showPw ? '🙈' : '👁'}</button>
                </div>
                <div className="password-strength">
                  {pwChecks.map(([ok, label]) => (
                    <small key={label} className={ok ? 'valid' : 'invalid'}>
                      {ok ? '✓' : '○'} {label}
                    </small>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="signup-confirm">Confirm Password</label>
                <input id="signup-confirm" type="password" placeholder="Repeat your password"
                  value={formData.confirmPassword} onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })} required />
              </div>

              <button type="submit" className="auth-btn" disabled={loading}>
                {loading ? 'Creating account...' : 'Create Account →'}
              </button>
            </form>
          )}

          <p className="auth-link">
            Already have an account? <a href="/login">Sign in</a>
          </p>
        </div>
      </div>
    </div>
  );
}
