import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyticsAPI } from '../services/api';
import { 
  Users, 
  BookOpen, 
  TrendingUp, 
  Award, 
  CheckCircle, 
  BarChart3, 
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  GraduationCap,
  PlayCircle
} from 'lucide-react';
import { getStoredUser } from '../utils/storage';

interface AnalyticsData {
  overview: {
    total_courses: number;
    published_courses: number;
    draft_courses: number;
    total_students: number;
    total_enrollments: number;
    completed_enrollments: number;
    completion_rate: number;
    recent_enrollments_30d: number;
    average_rating: number;
    total_chapters: number;
    completed_chapters: number;
  };
  enrollments_by_course: Array<{
    id: number;
    title: string;
    enrollment_count: number;
    status: string;
    thumbnail: string;
  }>;
  recent_enrollments: Array<{
    id: number;
    student__first_name: string;
    student__last_name: string;
    student__email: string;
    course__title: string;
    course__id: number;
    enrolled_at: string;
    completed_at: string | null;
  }>;
  enrollment_trend: Array<{
    date: string;
    label: string;
    count: number;
  }>;
  student_list: Array<{
    enrollment_id: number;
    student_id: number;
    student_name: string;
    student_email: string;
    course_id: number;
    course_title: string;
    enrolled_at: string;
    progress: number;
    completed: boolean;
    completed_at: string | null;
    total_lessons: number;
    completed_lessons: number;
  }>;
}

const InstructorAnalytics: React.FC = () => {
  const navigate = useNavigate();
  const user = getStoredUser<any>();
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'in-progress' | 'completed'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (user?.role !== 'instructor' && user?.role !== 'admin') {
      navigate('/dashboard');
      return;
    }

    const fetchAnalytics = async () => {
      try {
        const response = await analyticsAPI.getInstructorAnalytics();
        setAnalytics(response.data);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [user, navigate]);

  if (loading) {
    return (
      <div style={styles.loadingPage}>
        <Loader2 size={40} style={{ animation: 'spin 1s linear infinite' }} color="#e07a5f" />
      </div>
    );
  }

  if (!analytics) {
    return (
      <div style={styles.layout}>
        <main style={styles.main}>
          <p>Failed to load analytics</p>
        </main>
      </div>
    );
  }

  const { overview, enrollments_by_course, recent_enrollments, enrollment_trend, student_list } = analytics;

  // Calculate trends
  const recentVsPrevious = enrollment_trend.length >= 4 ? 
    enrollment_trend.slice(-3).reduce((sum, day) => sum + day.count, 0) -
    enrollment_trend.slice(0, 3).reduce((sum, day) => sum + day.count, 0) : 0;

  // Filter students
  const filteredStudents = student_list.filter(student => {
    const matchesSearch = student.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.student_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.course_title.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;
    
    if (filterStatus === 'completed') return student.completed;
    if (filterStatus === 'in-progress') return !student.completed && student.progress > 0;
    return true;
  });

  const maxEnrollmentCount = Math.max(...enrollment_trend.map(d => d.count), 1);

  return (
    <div style={styles.layout}>
      <main style={styles.main}>
        {/* Header */}
        <header style={styles.header}>
          <div>
            <h1 style={styles.title}>Instructor Analytics</h1>
            <p style={styles.subtitle}>
              Track your teaching impact and student engagement
            </p>
          </div>
        </header>

        {/* Key Metrics Grid */}
        <div style={styles.metricsGrid}>
          <MetricCard
            icon={Users}
            label="Total Students"
            value={overview.total_students}
            subtitle={`${overview.total_enrollments} enrollments`}
            color="#e07a5f"
            hint="Unique learners enrolled in your courses."
          />
          <MetricCard
            icon={BookOpen}
            label="Active Courses"
            value={overview.published_courses}
            subtitle={`${overview.total_courses} total courses`}
            color="#52b788"
            hint="Published courses currently available to students."
          />
          <MetricCard
            icon={Award}
            label="Completion Rate"
            value={`${overview.completion_rate}%`}
            subtitle={`${overview.completed_enrollments} completed`}
            color="#6184d8"
            hint="Share of enrollments marked as completed."
          />
          <MetricCard
            icon={TrendingUp}
            label="Recent Growth"
            value={overview.recent_enrollments_30d}
            subtitle="enrollments (30 days)"
            color="#e9b44c"
            trend={recentVsPrevious}
            hint="New enrollments in the last 30 days."
          />
        </div>

        {/* Enrollment Trend Chart */}
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <div style={styles.cardTitleRow}>
              <BarChart3 size={20} color="#e07a5f" />
              <h3 style={styles.cardTitle}>Enrollment Trend (7 Days)</h3>
            </div>
            <p style={styles.cardSubtitle}>Daily new enrollments across all courses</p>
          </div>
          <div style={styles.chartContainer}>
            {enrollment_trend.map((day, idx) => (
              <div key={idx} style={styles.barWrapper}>
                <div style={styles.barLabel}>{day.count}</div>
                <div
                  style={{
                    ...styles.bar,
                    height: `${(day.count / maxEnrollmentCount) * 100}%`,
                    background: `linear-gradient(180deg, #e07a5f 0%, #d6694e 100%)`,
                  }}
                />
                <div style={styles.barDay}>{day.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={styles.twoColGrid}>
          {/* Top Courses */}
          <div style={styles.card}>
            <div style={styles.cardHeader}>
              <div style={styles.cardTitleRow}>
                <GraduationCap size={20} color="#52b788" />
                <h3 style={styles.cardTitle}>Top Courses by Enrollment</h3>
              </div>
              <p style={styles.cardSubtitle}>Most popular courses</p>
            </div>
            <div style={styles.courseList}>
              {enrollments_by_course.slice(0, 5).map((course, idx) => (
                <div
                  key={course.id}
                  style={styles.courseItem}
                  onClick={() => navigate(`/course-studio?courseId=${course.id}`)}
                >
                  <div style={styles.courseRank}>{idx + 1}</div>
                  <div style={styles.courseInfo}>
                    <div style={styles.courseName}>{course.title}</div>
                    <div style={styles.courseStatus}>
                      <span style={{
                        ...styles.statusBadge,
                        background: course.status === 'published' ? '#52b78822' : '#e9b44c22',
                        color: course.status === 'published' ? '#52b788' : '#e9b44c',
                      }}>
                        {course.status}
                      </span>
                    </div>
                  </div>
                  <div style={styles.courseEnrollment}>
                    <Users size={14} color="#888" />
                    <span style={{ marginLeft: 4 }}>{course.enrollment_count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div style={styles.card}>
            <div style={styles.cardHeader}>
              <div style={styles.cardTitleRow}>
                <Activity size={20} color="#6184d8" />
                <h3 style={styles.cardTitle}>Recent Enrollments</h3>
              </div>
              <p style={styles.cardSubtitle}>Latest student activity</p>
            </div>
            <div style={styles.activityList}>
              {recent_enrollments.slice(0, 8).map((enrollment) => {
                const studentName = enrollment.student__first_name && enrollment.student__last_name
                  ? `${enrollment.student__first_name} ${enrollment.student__last_name}`
                  : enrollment.student__email;
                const timeAgo = getTimeAgo(enrollment.enrolled_at);

                return (
                  <div key={enrollment.id} style={styles.activityItem}>
                    <div style={styles.activityIcon}>
                      <CheckCircle size={16} color={enrollment.completed_at ? '#52b788' : '#e07a5f'} />
                    </div>
                    <div style={styles.activityContent}>
                      <div style={styles.activityTitle}>{studentName}</div>
                      <div style={styles.activitySubtitle}>
                        enrolled in {enrollment.course__title}
                      </div>
                    </div>
                    <div style={styles.activityTime}>{timeAgo}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Student Progress Table */}
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <div style={styles.cardTitleRow}>
              <PlayCircle size={20} color="#e07a5f" />
              <h3 style={styles.cardTitle}>Student Progress Overview</h3>
            </div>
            <p style={styles.cardSubtitle}>Track individual student progress across all courses</p>
          </div>

          {/* Filters */}
          <div style={styles.filters}>
            <input
              type="text"
              placeholder="Search students or courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={styles.searchInput}
            />
            <div style={styles.filterButtons}>
              <button
                style={{
                  ...styles.filterBtn,
                  ...(filterStatus === 'all' ? styles.filterBtnActive : {}),
                }}
                onClick={() => setFilterStatus('all')}
              >
                All ({student_list.length})
              </button>
              <button
                style={{
                  ...styles.filterBtn,
                  ...(filterStatus === 'in-progress' ? styles.filterBtnActive : {}),
                }}
                onClick={() => setFilterStatus('in-progress')}
              >
                In Progress ({student_list.filter(s => !s.completed && s.progress > 0).length})
              </button>
              <button
                style={{
                  ...styles.filterBtn,
                  ...(filterStatus === 'completed' ? styles.filterBtnActive : {}),
                }}
                onClick={() => setFilterStatus('completed')}
              >
                Completed ({student_list.filter(s => s.completed).length})
              </button>
            </div>
          </div>

          {/* Table */}
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Student</th>
                  <th style={styles.th}>Course</th>
                  <th style={styles.th}>Enrolled</th>
                  <th style={styles.th}>Progress</th>
                  <th style={styles.th}>Lessons</th>
                  <th style={styles.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={styles.emptyState}>
                      No students found
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => (
                    <tr key={student.enrollment_id} style={styles.tr}>
                      <td style={styles.td}>
                        <div style={styles.studentCell}>
                          <div style={styles.studentAvatar}>
                            {student.student_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={styles.studentName}>{student.student_name}</div>
                            <div style={styles.studentEmail}>{student.student_email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={styles.td}>
                        <div style={styles.courseName}>{student.course_title}</div>
                      </td>
                      <td style={styles.td}>
                        <div style={styles.dateText}>
                          {new Date(student.enrolled_at).toLocaleDateString()}
                        </div>
                      </td>
                      <td style={styles.td}>
                        <div style={styles.progressCell}>
                          <div style={styles.progressBar}>
                            <div
                              style={{
                                ...styles.progressFill,
                                width: `${student.progress}%`,
                                background: getProgressColor(student.progress),
                              }}
                            />
                          </div>
                          <span style={styles.progressText}>{student.progress}%</span>
                        </div>
                      </td>
                      <td style={styles.td}>
                        <div style={styles.lessonText}>
                          {student.completed_lessons}/{student.total_lessons}
                        </div>
                      </td>
                      <td style={styles.td}>
                        {student.completed ? (
                          <span style={{ ...styles.statusBadge, background: '#52b78822', color: '#52b788' }}>
                            Completed
                          </span>
                        ) : student.progress > 0 ? (
                          <span style={{ ...styles.statusBadge, background: '#6184d822', color: '#6184d8' }}>
                            In Progress
                          </span>
                        ) : (
                          <span style={{ ...styles.statusBadge, background: '#88888822', color: '#888' }}>
                            Not Started
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

// Metric Card Component
interface MetricCardProps {
  icon: React.ElementType;
  label: string;
  value: string | number;
  subtitle: string;
  color: string;
  trend?: number;
  hint?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ icon: Icon, label, value, subtitle, color, trend, hint }) => {
  return (
    <div style={styles.metricCard}>
      <div style={{ ...styles.iconBox, background: `${color}15` }}>
        <Icon size={24} color={color} />
      </div>
      <div style={styles.metricContent}>
        <div style={styles.metricLabel}>
          {label}
          {hint && (
            <span style={styles.metricHint} title={hint} aria-label={`${label} info`}>
              !
            </span>
          )}
        </div>
        <div style={styles.metricValue}>{value}</div>
        <div style={styles.metricSubtitle}>
          {subtitle}
          {trend !== undefined && trend !== 0 && (
            <span style={{ marginLeft: 8, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              {trend > 0 ? (
                <>
                  <ArrowUpRight size={14} color="#52b788" />
                  <span style={{ color: '#52b788', fontSize: 11 }}>+{trend}</span>
                </>
              ) : (
                <>
                  <ArrowDownRight size={14} color="#e07a5f" />
                  <span style={{ color: '#e07a5f', fontSize: 11 }}>{trend}</span>
                </>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper functions
const getTimeAgo = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
};

const getProgressColor = (progress: number): string => {
  if (progress >= 75) return 'linear-gradient(90deg, #52b788 0%, #40916c 100%)';
  if (progress >= 50) return 'linear-gradient(90deg, #6184d8 0%, #5070c0 100%)';
  if (progress >= 25) return 'linear-gradient(90deg, #e9b44c 0%, #d4a03a 100%)';
  return 'linear-gradient(90deg, #e07a5f 0%, #d6694e 100%)';
};

// Styles
const styles: Record<string, React.CSSProperties> = {
  layout: {
    display: 'flex',
    minHeight: '100vh',
    background: '#fafafa',
  },
  main: {
    flex: 1,
    marginLeft: 280,
    padding: '40px',
    minHeight: '100vh',
  },
  loadingPage: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    background: '#fafafa',
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 700,
    color: '#1a1a1a',
    margin: 0,
    fontFamily: '"Sora", sans-serif',
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    marginTop: 8,
    fontFamily: '"DM Sans", sans-serif',
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: 20,
    marginBottom: 32,
  },
  metricCard: {
    background: '#fff',
    borderRadius: 16,
    padding: 24,
    display: 'flex',
    gap: 16,
    border: '1px solid #e8e8e8',
    transition: 'all 0.2s ease',
    cursor: 'default',
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 12,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  metricContent: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 13,
    color: '#888',
    fontWeight: 500,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
  },
  metricHint: {
    width: 16,
    height: 16,
    borderRadius: 999,
    border: '1px solid #d8ccbd',
    background: '#faf3ea',
    color: '#8a5a3f',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 11,
    fontWeight: 700,
    cursor: 'help',
  },
  metricValue: {
    fontSize: 28,
    fontWeight: 700,
    color: '#1a1a1a',
    marginBottom: 4,
    fontFamily: '"Sora", sans-serif',
  },
  metricSubtitle: {
    fontSize: 12,
    color: '#999',
    display: 'flex',
    alignItems: 'center',
  },
  card: {
    background: '#fff',
    borderRadius: 16,
    padding: 28,
    marginBottom: 24,
    border: '1px solid #e8e8e8',
  },
  cardHeader: {
    marginBottom: 24,
  },
  cardTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: '#1a1a1a',
    margin: 0,
    fontFamily: '"Sora", sans-serif',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#888',
    margin: 0,
  },
  chartContainer: {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 180,
    gap: 8,
    padding: '0 8px',
  },
  barWrapper: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  barLabel: {
    fontSize: 12,
    fontWeight: 600,
    color: '#1a1a1a',
    marginBottom: 8,
  },
  bar: {
    width: '100%',
    maxWidth: 50,
    minHeight: 4,
    borderRadius: '6px 6px 0 0',
    transition: 'all 0.3s ease',
  },
  barDay: {
    fontSize: 11,
    color: '#888',
    marginTop: 8,
    fontWeight: 500,
  },
  twoColGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
    gap: 24,
    marginBottom: 24,
  },
  courseList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 12,
  },
  courseItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    background: '#fafafa',
    borderRadius: 12,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    border: '1px solid transparent',
  },
  courseRank: {
    width: 32,
    height: 32,
    borderRadius: 8,
    background: '#e07a5f15',
    color: '#e07a5f',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 700,
    fontSize: 14,
    flexShrink: 0,
  },
  courseInfo: {
    flex: 1,
  },
  courseName: {
    fontSize: 14,
    fontWeight: 600,
    color: '#1a1a1a',
    marginBottom: 4,
  },
  courseStatus: {
    display: 'flex',
    gap: 6,
  },
  courseEnrollment: {
    display: 'flex',
    alignItems: 'center',
    fontSize: 14,
    fontWeight: 600,
    color: '#666',
  },
  activityList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 12,
  },
  activityItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    background: '#fafafa',
    borderRadius: 10,
  },
  activityIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    background: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    border: '1px solid #e8e8e8',
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: '#1a1a1a',
    marginBottom: 2,
  },
  activitySubtitle: {
    fontSize: 12,
    color: '#888',
  },
  activityTime: {
    fontSize: 11,
    color: '#aaa',
    fontWeight: 500,
  },
  filters: {
    display: 'flex',
    gap: 16,
    marginBottom: 20,
    flexWrap: 'wrap' as const,
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    minWidth: 250,
    padding: '12px 16px',
    borderRadius: 10,
    border: '1px solid #e0e0e0',
    fontSize: 14,
    fontFamily: '"DM Sans", sans-serif',
    outline: 'none',
  },
  filterButtons: {
    display: 'flex',
    gap: 8,
  },
  filterBtn: {
    padding: '10px 16px',
    borderRadius: 8,
    border: '1px solid #e0e0e0',
    background: '#fff',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    fontFamily: '"DM Sans", sans-serif',
  },
  filterBtnActive: {
    background: '#e07a5f',
    color: '#fff',
    borderColor: '#e07a5f',
  },
  tableWrapper: {
    overflowX: 'auto' as const,
    borderRadius: 12,
    border: '1px solid #e8e8e8',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
  },
  th: {
    textAlign: 'left' as const,
    padding: '14px 16px',
    background: '#fafafa',
    fontSize: 12,
    fontWeight: 700,
    color: '#666',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    borderBottom: '1px solid #e8e8e8',
  },
  tr: {
    borderBottom: '1px solid #f0f0f0',
    transition: 'background 0.15s ease',
  },
  td: {
    padding: '16px',
    fontSize: 14,
    color: '#333',
  },
  studentCell: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  studentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 10,
    background: 'linear-gradient(135deg, #e07a5f 0%, #d6694e 100%)',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 16,
    fontWeight: 700,
    flexShrink: 0,
  },
  studentName: {
    fontSize: 14,
    fontWeight: 600,
    color: '#1a1a1a',
    marginBottom: 2,
  },
  studentEmail: {
    fontSize: 12,
    color: '#888',
  },
  dateText: {
    fontSize: 13,
    color: '#666',
  },
  progressCell: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  progressBar: {
    flex: 1,
    height: 8,
    background: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden' as const,
    minWidth: 100,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    transition: 'width 0.3s ease',
  },
  progressText: {
    fontSize: 13,
    fontWeight: 600,
    color: '#666',
    minWidth: 42,
    textAlign: 'right' as const,
  },
  lessonText: {
    fontSize: 13,
    fontWeight: 600,
    color: '#666',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '6px 12px',
    borderRadius: 6,
    fontSize: 12,
    fontWeight: 600,
  },
  emptyState: {
    textAlign: 'center' as const,
    padding: '40px 20px',
    color: '#999',
    fontSize: 14,
  },
};

export default InstructorAnalytics;
