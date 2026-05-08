import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, BookOpen, GraduationCap,
  Settings, LogOut, BarChart3
} from 'lucide-react';
import { getStoredUser } from '../utils/storage';
import { courseAPI } from '../services/api';

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getStoredUser<any>();
  const isStudent = user?.role === 'student';
  const [learningCourses, setLearningCourses] = React.useState<Array<{ id: number; title: string; progress: number }>>([]);

  React.useEffect(() => {
    const loadLearning = async () => {
      if (!isStudent) {
        setLearningCourses([]);
        return;
      }
      try {
        const coursesRes = await courseAPI.list();
        const courses = coursesRes.data.results || coursesRes.data || [];
        const enrolledCourses = courses.filter((c: any) => Boolean(c.is_enrolled));
        const computed = enrolledCourses.map((course: any) => {
          const allChapters = (course.modules || []).flatMap((m: any) => m.chapters || []);
          const completed = allChapters.filter((ch: any) => ch.is_completed).length;
          const progress = allChapters.length ? Math.round((completed / allChapters.length) * 100) : 0;
          return { id: course.id, title: course.title, progress };
        });
        setLearningCourses(computed.slice(0, 5));
      } catch (err) {
        console.error('Failed to load learning sidebar data', err);
      }
    };
    loadLearning();
  }, [isStudent]);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', roles: ['admin', 'instructor', 'student'] },
    { icon: BookOpen, label: user?.role === 'instructor' ? 'Course Catalog' : 'Discover Courses', path: '/courses', roles: ['admin', 'instructor', 'student'] },
    { icon: BookOpen, label: 'Course Studio', path: '/instructor/courses', roles: ['admin', 'instructor'] },
    { icon: BarChart3, label: 'Analytics', path: '/instructor/analytics', roles: ['admin', 'instructor'] },
    { icon: GraduationCap, label: 'My Learning', path: '/my-learning', roles: ['student'] },
    { icon: Settings, label: 'Settings', path: '/settings', roles: ['admin', 'instructor', 'student'] },
  ].filter((item) => !user?.role || item.roles.includes(user.role));

  const isActive = (path: string) => location.pathname === path;

  return (
    <aside style={styles.sidebar}>
      <div style={styles.sidebarHeader}>
        <div style={styles.logo}>
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
            <rect width="36" height="36" rx="8" fill="url(#grad)" />
            <path d="M12 24L18 12L24 24" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <defs>
              <linearGradient id="grad" x1="0" y1="0" x2="36" y2="36">
                <stop offset="0%" stopColor="#14b8a6" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <span style={styles.logoText}>Velocity</span>
      </div>

      <nav style={styles.nav}>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              style={{
                ...styles.navItem,
                ...(isActive(item.path) ? styles.navItemActive : {}),
              }}
            >
              <Icon size={20} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {isStudent && (
        <div style={styles.learningSection}>
          <div style={styles.learningHeader}>My Learning</div>
          {learningCourses.length === 0 ? (
            <div style={styles.learningEmpty}>Enroll to start learning</div>
          ) : (
            learningCourses.map((course) => (
              <button
                key={course.id}
                onClick={() => navigate(`/learning/${course.id}`)}
                style={styles.learningItem}
              >
                <div style={styles.learningTitle}>{course.title}</div>
                <div style={styles.progressTrack}>
                  <div style={{ ...styles.progressFill, width: `${course.progress}%` }} />
                </div>
                <div style={styles.progressLabel}>{course.progress}%</div>
              </button>
            ))
          )}
        </div>
      )}

      <div style={styles.sidebarFooter}>
        <div style={styles.userInfo}>
          <div style={styles.avatar}>
            {user?.first_name?.[0] || 'U'}
          </div>
          <div style={styles.userDetails}>
            <span style={styles.userName}>{user?.full_name || 'User'}</span>
            <span style={styles.userRole}>{user?.role || 'student'}</span>
          </div>
        </div>
        <button onClick={handleLogout} style={styles.logoutBtn}>
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </aside>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  sidebar: {
    width: '280px',
    background: 'linear-gradient(180deg, #1a1b27 0%, #242735 100%)',
    display: 'flex',
    flexDirection: 'column',
    position: 'fixed',
    top: 0,
    left: 0,
    bottom: 0,
    zIndex: 100,
    borderRight: '1px solid rgba(255,255,255,0.06)',
  },
  sidebarHeader: {
    padding: '28px 24px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
  },
  logo: {
    display: 'flex',
  },
  logoText: {
    fontFamily: "var(--font-display)",
    fontSize: '22px',
    fontWeight: '700',
    background: 'linear-gradient(135deg, #14b8a6 0%, #8b5cf6 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    letterSpacing: '-0.02em',
  },
  nav: {
    flex: 1,
    padding: '20px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  learningSection: {
    padding: '0 16px 12px',
    borderTop: '1px solid rgba(255,255,255,0.08)',
  },
  learningHeader: {
    fontSize: '12px',
    fontWeight: 600,
    color: 'rgba(255,255,255,0.65)',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
    margin: '12px 8px 8px',
  },
  learningEmpty: {
    fontSize: '12px',
    color: 'rgba(255,255,255,0.45)',
    padding: '10px 8px',
  },
  learningItem: {
    width: '100%',
    border: '1px solid rgba(20, 184, 166, 0.2)',
    borderRadius: '10px',
    background: 'rgba(20, 184, 166, 0.08)',
    padding: '10px',
    marginBottom: '8px',
    cursor: 'pointer',
    textAlign: 'left' as const,
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  learningTitle: {
    fontSize: '12px',
    color: '#fff',
    marginBottom: '6px',
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  progressTrack: {
    width: '100%',
    height: '6px',
    borderRadius: '6px',
    background: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: '6px',
    background: 'linear-gradient(90deg, #14b8a6 0%, #8b5cf6 100%)',
  },
  progressLabel: {
    marginTop: '5px',
    fontSize: '11px',
    color: 'rgba(255,255,255,0.7)',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '14px 18px',
    border: 'none',
    background: 'transparent',
    borderRadius: '12px',
    fontSize: '15px',
    fontWeight: '500',
    color: 'rgba(255,255,255,0.6)',
    cursor: 'pointer',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    textAlign: 'left' as const,
    width: '100%',
  },
  navItemActive: {
    background: 'linear-gradient(135deg, rgba(20, 184, 166, 0.2) 0%, rgba(139, 92, 246, 0.15) 100%)',
    color: '#14b8a6',
    borderLeft: '3px solid #14b8a6',
    paddingLeft: '15px',
  },
  sidebarFooter: {
    padding: '20px',
    borderTop: '1px solid rgba(255,255,255,0.08)',
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '16px',
  },
  avatar: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    background: 'linear-gradient(135deg, #14b8a6 0%, #8b5cf6 100%)',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '600',
    fontSize: '18px',
    fontFamily: "var(--font-display)",
  },
  userDetails: {
    display: 'flex',
    flexDirection: 'column' as const,
  },
  userName: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#fff',
  },
  userRole: {
    fontSize: '12px',
    color: 'rgba(255,255,255,0.5)',
    textTransform: 'capitalize' as const,
  },
  logoutBtn: {
    width: '100%',
    padding: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '10px',
    background: 'transparent',
    fontSize: '14px',
    color: 'rgba(255,255,255,0.6)',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
};

export default Sidebar;
