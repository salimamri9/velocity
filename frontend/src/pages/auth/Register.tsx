import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../../services/api';
import { 
  GraduationCap, Users, User, Mail, Lock, AtSign, 
  AlertCircle, ArrowRight, Loader2, BookOpen, Shield, Send, CheckCircle2
} from 'lucide-react';

const Register: React.FC = () => {
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    first_name: '',
    last_name: '',
    password: '',
    password_confirm: '',
    role: 'student',
    otp_code: '',
  });
  const [error, setError] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.password_confirm) {
      setError('Passwords do not match');
      return;
    }
    if (!formData.otp_code.trim()) {
      setError('Please enter the OTP sent to your email.');
      return;
    }

    setLoading(true);
    try {
      await authAPI.register({
        email: formData.email,
        username: formData.username,
        first_name: formData.first_name,
        last_name: formData.last_name,
        role: formData.role,
        password: formData.password,
        password2: formData.password_confirm,
        otp_code: formData.otp_code.trim(),
      });
      setShowSuccess(true);
      setTimeout(() => {
        navigate('/login', { state: { message: 'Account created successfully. Please sign in.' } });
      }, 1400);
    } catch (err: any) {
      const data = err.response?.data;
      if (data) {
        const firstError = Object.values(data)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = async () => {
    setError('');
    setOtpMessage('');
    if (!formData.email.trim()) {
      setError('Please enter your email first.');
      return;
    }

    setSendingOtp(true);
    try {
      const response = await authAPI.sendRegistrationOtp(formData.email.trim());
      setOtpMessage(response.data?.detail || 'OTP sent successfully.');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to send OTP. Check email settings and try again.');
    } finally {
      setSendingOtp(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* Gradient background overlays */}
      <div style={styles.gradientBg}></div>
      <div style={styles.orb1}></div>
      <div style={styles.orb2}></div>

      {/* Main content */}
      <div style={styles.content}>
        {/* Hero section */}
        <div style={styles.heroBrand}>
          <div style={styles.heroContent}>
            <div style={styles.iconContainer}>
              <div style={styles.iconGradient}>
                <BookOpen size={32} color="#fff" />
              </div>
            </div>
            <h2 style={styles.brandTitle}>Neo Academia</h2>
            <p style={styles.brandSubtitle}>
              Create your account to unlock access to premium learning experiences
            </p>
            <div style={styles.features}>
              <div style={styles.featureItem}>
                <div style={styles.featureIcon}>
                  <GraduationCap size={16} color="#14b8a6" />
                </div>
                <span>Learn from industry experts</span>
              </div>
              <div style={styles.featureItem}>
                <div style={styles.featureIcon}>
                  <Users size={16} color="#14b8a6" />
                </div>
                <span>Connect with the community</span>
              </div>
            </div>
          </div>
        </div>

        {/* Form section */}
        <div style={styles.formContainer}>
          <div style={styles.formCard}>
            <div style={styles.formHeader}>
              <h1 style={styles.formTitle}>Create account</h1>
              <p style={styles.formSubtitle}>Join our learning platform today</p>
            </div>

            {error && (
              <div style={styles.errorBox}>
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={styles.form}>
              <div style={styles.roleSelector}>
                <button
                  type="button"
                  style={{
                    ...styles.roleBtn,
                    ...(formData.role === 'student' ? styles.roleBtnActive : {}),
                  }}
                  onClick={() => setFormData({ ...formData, role: 'student' })}
                >
                  <GraduationCap size={20} color={formData.role === 'student' ? '#14b8a6' : '#94a3b8'} />
                  Student
                </button>
                <button
                  type="button"
                  style={{
                    ...styles.roleBtn,
                    ...(formData.role === 'instructor' ? styles.roleBtnActive : {}),
                  }}
                  onClick={() => setFormData({ ...formData, role: 'instructor' })}
                >
                  <Users size={20} color={formData.role === 'instructor' ? '#14b8a6' : '#94a3b8'} />
                  Instructor
                </button>
              </div>

              <div style={styles.row}>
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>
                    <User size={14} />
                    First name
                  </label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    placeholder="John"
                    style={styles.input}
                    required
                  />
                </div>
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>
                    <User size={14} />
                    Last name
                  </label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleChange}
                    placeholder="Doe"
                    style={styles.input}
                    required
                  />
                </div>
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>
                  <AtSign size={14} />
                  Username
                </label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="johndoe"
                  style={styles.input}
                  required
                />
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>
                  <Mail size={14} />
                  Email
                </label>
                <div style={styles.otpRow}>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="john@example.com"
                    style={{ ...styles.input, flex: 1 }}
                    required
                  />
                  <button type="button" style={styles.otpBtn} onClick={sendOtp} disabled={sendingOtp}>
                    {sendingOtp ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={14} />}
                    Send OTP
                  </button>
                </div>
                {otpMessage && <span style={styles.otpMessage}>{otpMessage}</span>}
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>
                  <Shield size={14} />
                  OTP Code
                </label>
                <input
                  type="text"
                  name="otp_code"
                  value={formData.otp_code}
                  onChange={handleChange}
                  placeholder="6-digit code"
                  style={styles.input}
                  required
                />
              </div>

              <div style={styles.row}>
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>
                    <Lock size={14} />
                    Password
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Min 8 characters"
                    style={styles.input}
                    required
                    minLength={8}
                  />
                </div>
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>
                    <Lock size={14} />
                    Confirm
                  </label>
                  <input
                    type="password"
                    name="password_confirm"
                    value={formData.password_confirm}
                    onChange={handleChange}
                    placeholder="Repeat password"
                    style={styles.input}
                    required
                  />
                </div>
              </div>

              <button type="submit" style={styles.submitBtn} disabled={loading}>
                {loading ? (
                  <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                ) : (
                  <>
                    Create account
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            <p style={styles.footerText}>
              Already have an account? <Link to="/login" style={styles.link}>Sign in</Link>
            </p>
          </div>
        </div>
      </div>

      {showSuccess && (
        <div style={styles.successOverlay}>
          <div style={styles.successCard}>
            <div style={styles.successIconWrap}>
              <CheckCircle2 size={38} color="#10b981" />
            </div>
            <h3 style={styles.successTitle}>Account created!</h3>
            <p style={styles.successText}>Redirecting you to sign in...</p>
          </div>
        </div>
      )}
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #0f1119 0%, #1a1b27 50%, #0f1119 100%)',
    position: 'relative',
    overflow: 'hidden',
  },
  gradientBg: {
    position: 'absolute',
    inset: 0,
    background: 'linear-gradient(135deg, rgba(20, 184, 166, 0.08) 0%, rgba(139, 92, 246, 0.08) 100%)',
    pointerEvents: 'none',
  },
  orb1: {
    position: 'absolute',
    top: '10%',
    right: '5%',
    width: '400px',
    height: '400px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(20, 184, 166, 0.12) 0%, transparent 70%)',
    filter: 'blur(80px)',
    pointerEvents: 'none',
  },
  orb2: {
    position: 'absolute',
    bottom: '10%',
    left: '5%',
    width: '350px',
    height: '350px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(139, 92, 246, 0.12) 0%, transparent 70%)',
    filter: 'blur(80px)',
    pointerEvents: 'none',
  },
  content: {
    display: 'flex',
    width: '100%',
    maxWidth: '1400px',
    minHeight: 'auto',
    position: 'relative',
    zIndex: 2,
    margin: '24px',
    gap: 0,
    borderRadius: '24px',
    overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
  },
  heroBrand: {
    flex: '0 0 35%',
    background: 'linear-gradient(135deg, #1a1b27 0%, #242735 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 40px',
    position: 'relative',
    overflow: 'hidden',
    minHeight: '600px',
  },
  heroContent: {
    position: 'relative',
    zIndex: 1,
    color: 'white',
    textAlign: 'center',
    maxWidth: '320px',
    animation: 'fadeInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  iconContainer: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: '24px',
    animation: 'float 3s ease-in-out infinite',
  },
  iconGradient: {
    width: '56px',
    height: '56px',
    borderRadius: '14px',
    background: 'linear-gradient(135deg, #14b8a6 0%, #8b5cf6 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 30px rgba(20, 184, 166, 0.4)',
  },
  brandTitle: {
    fontFamily: "var(--font-display)",
    fontSize: '40px',
    fontWeight: '700',
    letterSpacing: '-0.02em',
    marginBottom: '10px',
    background: 'linear-gradient(135deg, #14b8a6 0%, #8b5cf6 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  } as any,
  brandSubtitle: {
    fontSize: '14px',
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: '30px',
    letterSpacing: '0.3px',
    lineHeight: '1.5',
  },
  features: {
    display: 'grid',
    gap: '14px',
  },
  featureItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: '13px',
    fontWeight: '500',
  },
  featureIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    background: 'rgba(20, 184, 166, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  formContainer: {
    flex: '1',
    background: 'linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 40px',
    position: 'relative',
    minHeight: '600px',
    overflowY: 'auto' as any,
  },
  formCard: {
    width: '100%',
    maxWidth: '420px',
    animation: 'fadeInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.1s both',
  },
  formHeader: {
    marginBottom: '24px',
  },
  formTitle: {
    fontFamily: "var(--font-display)",
    fontSize: '28px',
    fontWeight: '700',
    color: '#0f1119',
    marginBottom: '6px',
    letterSpacing: '-0.02em',
  },
  formSubtitle: {
    fontSize: '14px',
    color: '#64748b',
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '10px 14px',
    background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(239, 68, 68, 0.05) 100%)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    borderRadius: '10px',
    fontSize: '13px',
    color: '#dc2626',
    marginBottom: '16px',
    animation: 'slideInDown 0.3s ease-out',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  roleSelector: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px',
    marginBottom: '4px',
  },
  roleBtn: {
    padding: '12px 10px',
    border: '1.5px solid #e2e8f0',
    borderRadius: '10px',
    background: '#fff',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    fontWeight: '600',
    color: '#64748b',
    transition: 'all var(--transition-fast)',
  },
  roleBtnActive: {
    borderColor: '#14b8a6',
    background: 'rgba(20, 184, 166, 0.05)',
    color: '#14b8a6',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
    animation: 'fadeInUp 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px',
  },
  label: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#0f1119',
    letterSpacing: '0.3px',
  },
  otpRow: {
    display: 'flex',
    gap: '6px',
    alignItems: 'flex-end',
  },
  input: {
    padding: '10px 12px',
    fontSize: '13px',
    border: '1.5px solid #e2e8f0',
    borderRadius: '8px',
    outline: 'none',
    fontFamily: "var(--font-body)",
    background: '#fafbfc',
    color: '#0f1119',
    transition: 'all var(--transition-fast)',
  },
  otpBtn: {
    border: '1.5px solid #e2e8f0',
    background: '#fff',
    color: '#0f1119',
    borderRadius: '8px',
    padding: '10px 12px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    whiteSpace: 'nowrap',
    transition: 'all var(--transition-fast)',
    flexShrink: 0,
  },
  otpMessage: {
    fontSize: '11px',
    color: '#10b981',
    fontWeight: '500',
    marginTop: '4px',
    display: 'block',
  },
  submitBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '10px 20px',
    fontSize: '13px',
    fontWeight: '600',
    color: '#fff',
    background: 'linear-gradient(135deg, #14b8a6 0%, #8b5cf6 100%)',
    border: 'none',
    borderRadius: '10px',
    cursor: 'pointer',
    marginTop: '8px',
    boxShadow: '0 4px 16px rgba(20, 184, 166, 0.2)',
    transition: 'all var(--transition-fast)',
    position: 'relative',
    overflow: 'hidden',
  },
  footerText: {
    textAlign: 'center',
    fontSize: '13px',
    color: '#64748b',
    marginTop: '16px',
    fontWeight: '500',
  },
  link: {
    color: '#14b8a6',
    fontWeight: '600',
    textDecoration: 'none',
    transition: 'color var(--transition-fast)',
  },
  successOverlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 9999,
    background: 'rgba(15, 17, 25, 0.55)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    animation: 'fadeIn 0.2s ease-out',
  },
  successCard: {
    width: 'min(92vw, 420px)',
    background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
    border: '1px solid #e2e8f0',
    borderRadius: '16px',
    boxShadow: '0 20px 50px rgba(15, 17, 25, 0.22)',
    padding: '28px 24px',
    textAlign: 'center',
    animation: 'scaleIn 0.24s ease-out',
  },
  successIconWrap: {
    width: '72px',
    height: '72px',
    margin: '0 auto 14px',
    borderRadius: '9999px',
    background: 'rgba(16, 185, 129, 0.12)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    margin: '0 0 6px',
    fontFamily: 'var(--font-display)',
    fontSize: '24px',
    color: '#0f1119',
    letterSpacing: '-0.01em',
  },
  successText: {
    margin: 0,
    color: '#64748b',
    fontSize: '14px',
    fontWeight: 500,
  },
};

export default Register;
