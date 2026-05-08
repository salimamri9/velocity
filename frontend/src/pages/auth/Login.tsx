import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { authAPI } from '../../services/api';
import { Mail, Lock, ArrowRight, AlertCircle, Loader2, Zap, CheckCircle2 } from 'lucide-react';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const location = useLocation();
  const successMessage = (location.state as { message?: string } | null)?.message || '';
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authAPI.login({ email, password });
      localStorage.setItem('access_token', response.data.access);
      localStorage.setItem('refresh_token', response.data.refresh);
      try {
        const meResponse = await authAPI.me();
        localStorage.setItem('user', JSON.stringify(meResponse.data));
      } catch {
        localStorage.setItem('user', '{}');
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* Animated gradient background */}
      <div style={styles.gradientBg} />
      
      {/* Floating orbs */}
      <div style={styles.orb1} />
      <div style={styles.orb2} />
      <div style={styles.orb3} />
      
      <div style={styles.content}>
        {/* Left side - Hero with gradient mesh */}
        <div style={styles.heroBrand}>
          <div style={styles.heroContent}>
            {/* Animated icon */}
            <div style={styles.iconContainer}>
              <div style={styles.iconGradient}>
                <Zap size={36} color="white" strokeWidth={2.5} />
              </div>
            </div>

            <h1 style={styles.brandTitle}>Velocity</h1>
            <p style={styles.brandSubtitle}>Next-generation learning platform</p>

            {/* Key stats */}
            <div style={styles.statsGrid}>
              <div style={styles.stat}>
                <div style={styles.statNumber}>10K+</div>
                <div style={styles.statLabel}>Active Learners</div>
              </div>
              <div style={styles.stat}>
                <div style={styles.statNumber}>500+</div>
                <div style={styles.statLabel}>Expert Courses</div>
              </div>
              <div style={styles.stat}>
                <div style={styles.statNumber}>98%</div>
                <div style={styles.statLabel}>Satisfaction</div>
              </div>
            </div>

            <p style={styles.heroCTA}>
              Join thousands mastering new skills with immersive, interactive courses
            </p>
          </div>
        </div>

        {/* Right side - Modern login form */}
        <div style={styles.formContainer}>
          <div style={styles.formCard}>
            <div style={styles.formHeader}>
              <h2 style={styles.formTitle}>Welcome back</h2>
              <p style={styles.formSubtitle}>Sign in to your account</p>
            </div>

            {error && (
              <div style={styles.errorBox}>
                <AlertCircle size={18} color="#ef4444" />
                <span>{error}</span>
              </div>
            )}

            {successMessage && (
              <div style={styles.successBox}>
                <CheckCircle2 size={18} color="#10b981" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} style={styles.form}>
              {/* Email field */}
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Email address</label>
                <div style={{
                  ...styles.inputWrapper,
                  ...(focusedField === 'email' ? styles.inputWrapperFocused : {})
                }}>
                  <Mail size={18} style={styles.inputIcon} />
                  <input
                    className="login-portal-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="name@example.com"
                    style={styles.input}
                    required
                  />
                </div>
              </div>

              {/* Password field */}
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Password</label>
                <div style={{
                  ...styles.inputWrapper,
                  ...(focusedField === 'password' ? styles.inputWrapperFocused : {})
                }}>
                  <Lock size={18} style={styles.inputIcon} />
                  <input
                    className="login-portal-input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="••••••••"
                    style={styles.input}
                    required
                  />
                </div>
              </div>

              {/* Submit button */}
              <button 
                type="submit" 
                style={{
                  ...styles.submitBtn,
                  ...(loading ? styles.submitBtnLoading : {})
                }} 
                disabled={loading}
              >
                {loading ? (
                  <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                ) : (
                  <>
                    Sign in
                    <ArrowRight size={18} style={{ marginLeft: 8 }} />
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div style={styles.divider} />

            {/* Sign up link */}
            <Link to="/register" style={styles.signupBtn}>
              Don't have an account? <span style={{ fontWeight: 600 }}>Sign up</span>
            </Link>

            {/* Footer text */}
            <p style={styles.footerText}>
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>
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
  orb3: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '300px',
    height: '300px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(217, 70, 239, 0.06) 0%, transparent 70%)',
    filter: 'blur(80px)',
    pointerEvents: 'none',
  },
  content: {
    display: 'flex',
    width: '100%',
    maxWidth: '1200px',
    height: '700px',
    position: 'relative',
    zIndex: 2,
    margin: '24px',
    gap: 0,
    borderRadius: '24px',
    overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
  },
  heroBrand: {
    flex: '1',
    background: 'linear-gradient(135deg, #1a1b27 0%, #242735 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 40px',
    position: 'relative',
    overflow: 'hidden',
  },
  heroContent: {
    position: 'relative',
    zIndex: 1,
    color: 'white',
    textAlign: 'center',
    maxWidth: '380px',
    animation: 'fadeInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  iconContainer: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: '32px',
    animation: 'float 3s ease-in-out infinite',
  },
  iconGradient: {
    width: '64px',
    height: '64px',
    borderRadius: '16px',
    background: 'linear-gradient(135deg, #14b8a6 0%, #8b5cf6 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 30px rgba(20, 184, 166, 0.4)',
  },
  brandTitle: {
    fontFamily: "var(--font-display)",
    fontSize: '48px',
    fontWeight: '700',
    letterSpacing: '-0.02em',
    marginBottom: '12px',
    background: 'linear-gradient(135deg, #14b8a6 0%, #8b5cf6 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  } as any,
  brandSubtitle: {
    fontSize: '16px',
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: '40px',
    letterSpacing: '0.3px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '20px',
    marginBottom: '40px',
  },
  stat: {
    textAlign: 'center',
  },
  statNumber: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#14b8a6',
    marginBottom: '4px',
  },
  statLabel: {
    fontSize: '12px',
    color: 'rgba(255, 255, 255, 0.5)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  heroCTA: {
    fontSize: '14px',
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: '1.6',
  },
  formContainer: {
    flex: '1',
    background: 'linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 40px',
    position: 'relative',
  },
  formCard: {
    width: '100%',
    maxWidth: '380px',
    animation: 'fadeInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.1s both',
  },
  formHeader: {
    marginBottom: '40px',
  },
  formTitle: {
    fontFamily: "var(--font-display)",
    fontSize: '32px',
    fontWeight: '700',
    color: '#0f1119',
    marginBottom: '8px',
    letterSpacing: '-0.02em',
  },
  formSubtitle: {
    fontSize: '15px',
    color: '#64748b',
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(239, 68, 68, 0.05) 100%)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    borderRadius: '12px',
    fontSize: '14px',
    color: '#dc2626',
    marginBottom: '24px',
    animation: 'slideInDown 0.3s ease-out',
  },
  successBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(16, 185, 129, 0.06) 100%)',
    border: '1px solid rgba(16, 185, 129, 0.25)',
    borderRadius: '12px',
    fontSize: '14px',
    color: '#047857',
    marginBottom: '24px',
    animation: 'slideInDown 0.3s ease-out',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    animation: 'fadeInUp 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  label: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#0f1119',
    letterSpacing: '0.3px',
  },
  inputWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    background: '#f8f9fa',
    border: '1.5px solid #e2e8f0',
    borderRadius: '12px',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  inputWrapperFocused: {
    background: '#ffffff',
    borderColor: '#14b8a6',
    boxShadow: '0 0 0 3px rgba(20, 184, 166, 0.1), inset 0 0 0 1px rgba(20, 184, 166, 0.05)',
  },
  inputIcon: {
    color: '#94a3b8',
    flexShrink: 0,
  },
  input: {
    flex: 1,
    padding: '0',
    fontSize: '15px',
    color: '#0f1119',
    background: 'transparent',
    border: 'none',
    outline: 'none',
  },
  submitBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '14px 24px',
    fontSize: '15px',
    fontWeight: '600',
    color: 'white',
    background: 'linear-gradient(135deg, #14b8a6 0%, #8b5cf6 100%)',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    marginTop: '8px',
    boxShadow: '0 8px 20px rgba(20, 184, 166, 0.25)',
    position: 'relative' as any,
  },
  submitBtnLoading: {
    opacity: 0.8,
    cursor: 'not-allowed',
  },
  divider: {
    height: '1px',
    background: 'linear-gradient(90deg, transparent 0%, #e2e8f0 50%, transparent 100%)',
    margin: '28px 0',
  },
  signupBtn: {
    display: 'block',
    textAlign: 'center',
    padding: '12px 24px',
    fontSize: '14px',
    color: '#0f1119',
    background: 'transparent',
    border: '1.5px solid #e2e8f0',
    borderRadius: '12px',
    textDecoration: 'none',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    cursor: 'pointer',
  } as any,
  footerText: {
    fontSize: '12px',
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: '20px',
    lineHeight: '1.5',
  },
};

export default Login;
