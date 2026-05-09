import React, { useState } from 'react';
import { User, Mail, FileText, Shield, Calendar, Check, AlertTriangle, Save } from 'lucide-react';
import { authAPI } from '../services/api';
import { getStoredUser } from '../utils/storage';

const Settings: React.FC = () => {
  const user = getStoredUser<any>();
  
  const [formData, setFormData] = useState({
    first_name: user.first_name || '',
    last_name: user.last_name || '',
    email: user.email || '',
    bio: user.bio || '',
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await authAPI.updateProfile({
        first_name: formData.first_name,
        last_name: formData.last_name,
        bio: formData.bio,
      });
      const me = await authAPI.me();
      localStorage.setItem('user', JSON.stringify(me.data));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to save settings.');
    }
  };

  return (
    <div style={styles.layout}>
      <main style={styles.main}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.pageTitle}>Settings</h1>
            <p style={styles.pageSubtitle}>Manage your account settings</p>
          </div>
        </header>

        <div style={styles.content}>
          <div style={styles.topSections}>
            <div style={styles.section}>
              <div style={styles.sectionHeader}>
                <div style={styles.sectionIconBox}>
                  <User size={20} color="#e07a5f" />
                </div>
                <div>
                  <h2 style={styles.sectionTitle}>Profile Information</h2>
                  <p style={styles.sectionDesc}>Update your personal information</p>
                </div>
              </div>

            {saved && (
              <div style={styles.successAlert}>
                <Check size={18} />
                Settings saved successfully
              </div>
            )}
            {error && <div style={styles.errorAlert}>{error}</div>}

            <form onSubmit={handleSubmit} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.field}>
                  <label style={styles.label}>
                    <User size={14} color="#6b6572" />
                    First Name
                  </label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    style={styles.input}
                  />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>
                    <User size={14} color="#6b6572" />
                    Last Name
                  </label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleChange}
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>
                  <Mail size={14} color="#6b6572" />
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  style={{ ...styles.input, background: '#f9f8f6' }}
                  disabled
                />
                <span style={styles.hint}>Email cannot be changed</span>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>
                  <FileText size={14} color="#6b6572" />
                  Bio
                </label>
                <textarea
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  style={styles.textarea}
                  rows={4}
                  placeholder="Tell us about yourself..."
                />
              </div>

              <button type="submit" style={styles.saveBtn}>
                <Save size={16} />
                Save Changes
              </button>
            </form>
          </div>

            <div style={styles.section}>
              <div style={styles.sectionHeader}>
                <div style={{ ...styles.sectionIconBox, background: 'rgba(97, 132, 216, 0.1)' }}>
                  <Shield size={20} color="#6184d8" />
                </div>
                <div>
                  <h2 style={styles.sectionTitle}>Account</h2>
                  <p style={styles.sectionDesc}>Manage your account settings</p>
                </div>
              </div>

            <div style={styles.accountInfo}>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Account Type</span>
                <span style={styles.infoValue}>{user.role || 'Student'}</span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>Username</span>
                <span style={styles.infoValue}>{user.username || 'N/A'}</span>
              </div>
              <div style={styles.infoRow}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Calendar size={14} color="#6b6572" />
                  <span style={styles.infoLabel}>Member Since</span>
                </div>
                <span style={styles.infoValue}>
                  {user.date_joined || user.created_at
                    ? new Date(user.date_joined || user.created_at).toLocaleDateString()
                    : 'N/A'}
                </span>
              </div>
            </div>
            </div>
          </div>

          <div style={styles.dangerSection}>
            <div style={styles.sectionHeader}>
              <div style={{ ...styles.sectionIconBox, background: 'rgba(239, 68, 68, 0.1)' }}>
                <AlertTriangle size={20} color="#ef4444" />
              </div>
              <div>
                <h2 style={styles.dangerTitle}>Danger Zone</h2>
                <p style={styles.dangerDesc}>
                  Once you delete your account, there is no going back.
                </p>
              </div>
            </div>
            <button style={styles.deleteBtn}>Delete Account</button>
          </div>
        </div>
      </main>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  layout: { display: 'flex', minHeight: '100vh', background: '#fdfcfa' },
  main: { flex: 1, marginLeft: '280px', padding: '40px' },
  header: { marginBottom: '36px' },
  pageTitle: {
    fontFamily: "'Sora', sans-serif",
    fontSize: '32px',
    fontWeight: '600',
    color: '#1a1a2e',
    margin: 0,
    letterSpacing: '-0.02em',
  },
  pageSubtitle: { fontSize: '15px', color: '#6b6572', marginTop: '6px' },
  content: { width: '100%', maxWidth: '1180px' },
  topSections: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
    gap: '24px',
    marginBottom: '24px',
  },
  section: {
    background: '#fff',
    borderRadius: '16px',
    padding: '28px',
    border: '1px solid #e8e4df',
    boxShadow: '0 4px 20px rgba(26, 26, 46, 0.06)',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '16px',
    marginBottom: '24px',
  },
  sectionIconBox: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    background: 'rgba(224, 122, 95, 0.1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sectionTitle: {
    fontFamily: "'Sora', sans-serif",
    fontSize: '18px',
    fontWeight: '600',
    color: '#1a1a2e',
    margin: 0,
  },
  sectionDesc: { fontSize: '14px', color: '#6b6572', margin: '4px 0 0' },
  successAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '14px 18px',
    background: 'rgba(16, 185, 129, 0.1)',
    color: '#10b981',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: '500',
    marginBottom: '24px',
  },
  errorAlert: {
    padding: '12px 16px',
    background: 'rgba(239, 68, 68, 0.1)',
    color: '#ef4444',
    borderRadius: '10px',
    fontSize: '14px',
    marginBottom: '20px',
  },
  form: { display: 'flex', flexDirection: 'column', gap: '20px' },
  formRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' },
  field: { display: 'flex', flexDirection: 'column', gap: '8px' },
  label: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '14px',
    fontWeight: '500',
    color: '#1a1a2e',
  },
  input: {
    padding: '12px 14px',
    fontSize: '14px',
    border: '1.5px solid #e2e8f0',
    borderRadius: '10px',
    outline: 'none',
    fontFamily: "var(--font-body, 'Geist', sans-serif)",
    background: '#fafbfc',
    color: '#0f1119',
    transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  },
  textarea: {
    padding: '12px 14px',
    fontSize: '14px',
    border: '1.5px solid #e2e8f0',
    borderRadius: '10px',
    outline: 'none',
    resize: 'vertical',
    fontFamily: "var(--font-body, 'Geist', sans-serif)",
    background: '#fafbfc',
    color: '#0f1119',
    lineHeight: '1.6',
    transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  },
  hint: { fontSize: '12px', color: '#94a3b8' },
  saveBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '12px 24px',
    background: 'linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)',
    color: '#fff',
    border: 'none',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    alignSelf: 'flex-start',
    boxShadow: '0 4px 16px rgba(20, 184, 166, 0.2)',
    transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  },
  accountInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    background: '#f9f8f6',
    borderRadius: '12px',
    padding: '20px',
  },
  infoRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  infoLabel: { fontSize: '14px', color: '#6b6572' },
  infoValue: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#1a1a2e',
    textTransform: 'capitalize',
  },
  dangerSection: {
    background: '#fff',
    borderRadius: '16px',
    padding: '28px',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    boxShadow: '0 4px 20px rgba(26, 26, 46, 0.06)',
  },
  dangerTitle: {
    fontFamily: "'Sora', sans-serif",
    fontSize: '18px',
    fontWeight: '600',
    color: '#ef4444',
    margin: 0,
  },
  dangerDesc: { fontSize: '14px', color: '#6b6572', margin: '4px 0 0' },
  deleteBtn: {
    padding: '12px 20px',
    background: '#fff',
    color: '#ef4444',
    border: '1px solid #ef4444',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
  },
};

export default Settings;
