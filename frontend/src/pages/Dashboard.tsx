import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyticsAPI, courseAPI } from '../services/api';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  Compass,
  Flame,
  GraduationCap,
  Loader2,
  PlayCircle,
  Sparkles,
  Trophy,
  AlertTriangle,
  ShieldCheck,
  Star,
  Users,
  Wand2,
} from 'lucide-react';
import { getStoredUser } from '../utils/storage';

type CourseRecord = {
  id: number;
  title: string;
  subtitle?: string;
  average_rating?: number;
  enrolled_count?: number;
  language?: string;
  thumbnail?: string;
  is_enrolled?: boolean;
};

type StudentCourse = {
  id: number;
  title: string;
  subtitle?: string;
  thumbnail?: string | null;
  progress_percent: number;
  total_lessons: number;
  completed_lessons: number;
  completed_minutes: number;
  curriculum_minutes: number;
  next_lesson?: { id: number; title: string } | null;
  average_rating: number;
  current_user_rating?: number | null;
  can_rate: boolean;
};

type StudentDashboardData = {
  overview: {
    enrolled_courses: number;
    in_progress_courses: number;
    completed_courses: number;
    current_streak_days: number;
    consistency_score: number;
    completed_study_time: {
      minutes: number;
      label: string;
    };
    curriculum_study_time: {
      minutes: number;
      label: string;
    };
  };
  courses: StudentCourse[];
  rate_ready_courses: StudentCourse[];
  recent_completions: Array<{
    chapter_id: number;
    chapter_title: string;
    course_id: number;
    course_title: string;
    completed_at: string;
    duration_minutes: number;
  }>;
};

type InstructorDashboardData = {
  overview: {
    total_courses: number;
    published_courses: number;
    draft_courses: number;
    total_students: number;
    action_items: number;
    at_risk_students: number;
  };
  action_queue: Array<{
    type: string;
    course_id: number;
    course_title: string;
    message: string;
    priority: 'high' | 'medium' | 'low';
  }>;
  quality_cards: Array<{
    course_id: number;
    title: string;
    status: string;
    average_rating: number;
    lesson_count: number;
    missing_transcript: number;
    missing_quiz: number;
    missing_resources: number;
    quality_score: number;
  }>;
  at_risk_students: Array<{
    student_id: number;
    student_name: string;
    student_email: string;
    course_id: number;
    course_title: string;
    progress_percent: number;
    days_since_enrollment: number;
  }>;
  pipeline: Array<{
    course_id: number;
    title: string;
    status: string;
    is_publish_ready: boolean;
    enrolled_count: number;
  }>;
  recent_activity: {
    enrollments: Array<any>;
    completions: Array<any>;
    ratings: Array<any>;
  };
};

const MetricLabel: React.FC<{ label: string; hint: string; light?: boolean }> = ({ label, hint, light }) => (
  <span className="metric-label">
    {label}
    <button
      type="button"
      className={`metric-help ${light ? 'light' : ''}`}
      aria-label={`${label} meaning`}
      data-tip={hint}
    >
      !
    </button>
  </span>
);

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const user = getStoredUser<any>();
  const role = user?.role;
  const isStudent = role === 'student';
  const isInstructor = role === 'instructor';
  const isAdmin = role === 'admin';

  const [loading, setLoading] = useState(true);
  const [allCourses, setAllCourses] = useState<CourseRecord[]>([]);
  const [studentDashboard, setStudentDashboard] = useState<StudentDashboardData | null>(null);
  const [instructorDashboard, setInstructorDashboard] = useState<InstructorDashboardData | null>(null);
  const [enrollingCourseId, setEnrollingCourseId] = useState<number | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        if (isStudent) {
          const [dashboardRes, coursesRes] = await Promise.all([
            analyticsAPI.getStudentDashboard(),
            courseAPI.list(),
          ]);
          setStudentDashboard(dashboardRes.data);
          setAllCourses(coursesRes.data.results || coursesRes.data || []);
        } else if (isInstructor || isAdmin) {
          const dashboardRes = await analyticsAPI.getInstructorDashboard();
          setInstructorDashboard(dashboardRes.data);
        }
      } catch (err) {
        console.error('Failed loading dashboard', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isStudent, isInstructor, isAdmin]);

  const continueCourse = useMemo(() => {
    const courses = studentDashboard?.courses || [];
    return (
      [...courses]
        .filter((item) => item.progress_percent < 100)
        .sort((a, b) => b.progress_percent - a.progress_percent)[0] || courses[0]
    );
  }, [studentDashboard]);

  const recommendedCourses = useMemo(
    () => allCourses.filter((course) => !course.is_enrolled).slice(0, 5),
    [allCourses]
  );

  const handleEnroll = async (courseId: number) => {
    try {
      setEnrollingCourseId(courseId);
      await courseAPI.enroll(courseId);
      navigate(`/learning/${courseId}?player=1`);
    } catch (error) {
      console.error('Enrollment failed', error);
    } finally {
      setEnrollingCourseId(null);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <Loader2 size={38} className="spin" />
        <style>{dashboardStyles}</style>
      </div>
    );
  }

  if (isStudent) {
    const overview = studentDashboard?.overview;
    const courses = studentDashboard?.courses || [];
    const rateReady = studentDashboard?.rate_ready_courses || [];

    return (
      <div className="dashboard-layout">
        <main className="dashboard-main">
          <header className="student-hero">
            <div className="hero-left">
              <span className="hero-kicker">
                <Sparkles size={14} />
                Functional Learning Hub
              </span>
              <h1>
                Welcome back, {user?.first_name || 'Learner'}.
                <br />
                Build your streak with focus.
              </h1>
              <p>
                Study time now reflects only completed lessons, and your consistency score is based on
                your active learning days over the last 14 days.
              </p>
              {continueCourse && (
                <button
                  className="hero-primary-btn"
                  onClick={() => navigate(`/learning/${continueCourse.id}?player=1`)}
                >
                  <PlayCircle size={16} />
                  Continue {continueCourse.title}
                </button>
              )}
            </div>

            <div className="hero-glass">
              <div className="hero-stat">
                <BookOpen size={16} />
                <div>
                  <strong>{overview?.enrolled_courses || 0}</strong>
                  <MetricLabel
                    label="Active Courses"
                    hint="Courses you're currently enrolled in."
                  />
                </div>
              </div>
              <div className="hero-stat">
                <Trophy size={16} />
                <div>
                  <strong>{overview?.completed_courses || 0}</strong>
                  <MetricLabel
                    label="Completed Paths"
                    hint="Courses where you've completed every lesson."
                  />
                </div>
              </div>
              <div className="hero-stat">
                <Clock3 size={16} />
                <div>
                  <strong>{overview?.completed_study_time?.label || '0m'}</strong>
                  <MetricLabel
                    label="Completed Study Time"
                    hint="Total lesson time from content you've completed."
                  />
                </div>
              </div>
              <div className="hero-stat">
                <Flame size={16} />
                <div>
                  <strong>{overview?.current_streak_days || 0} days</strong>
                  <MetricLabel
                    label="Learning Streak"
                    hint="Consecutive days with at least one completed lesson."
                  />
                </div>
              </div>
            </div>
          </header>

          {courses.length === 0 ? (
            <section className="empty-dashboard">
              <div className="empty-icon">
                <GraduationCap size={44} />
              </div>
              <h2>Your dashboard is ready for your first course</h2>
              <p>Enroll in a course to unlock your personalized learning dashboard experience.</p>
              <button className="hero-primary-btn" onClick={() => navigate('/courses')}>
                <Compass size={16} />
                Explore Courses
              </button>
            </section>
          ) : (
            <section className="student-grid">
              <div className="student-primary">
                {continueCourse && (
                  <article className="card card-featured">
                    <div className="card-head">
                      <h3>Continue Your Path</h3>
                      <span>{continueCourse.progress_percent}% complete</span>
                    </div>
                    <h2>{continueCourse.title}</h2>
                    <p>{continueCourse.subtitle || 'Pick up your next lesson and keep climbing.'}</p>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${continueCourse.progress_percent}%` }} />
                    </div>
                    <div className="card-foot">
                      <span>
                        {continueCourse.completed_lessons}/{continueCourse.total_lessons} lessons done
                      </span>
                      <span>
                        {Math.max(0, continueCourse.curriculum_minutes - continueCourse.completed_minutes)} min
                        left
                      </span>
                    </div>
                    <div className="action-row">
                      <button
                        className="btn-solid"
                        onClick={() => navigate(`/learning/${continueCourse.id}?player=1`)}
                      >
                        <PlayCircle size={14} />
                        Resume
                      </button>
                      <button
                        className="btn-ghost"
                        onClick={() => navigate(`/courses/${continueCourse.id}`)}
                      >
                        Details
                        <ArrowUpRight size={14} />
                      </button>
                    </div>
                  </article>
                )}

                <article className="card">
                  <div className="card-head">
                    <h3>Your Learning Library</h3>
                    <span>{courses.length} enrolled</span>
                  </div>
                  <div className="library-list">
                    {courses.map((item) => (
                      <button
                        key={item.id}
                        className="library-item"
                        onClick={() => navigate(`/learning/${item.id}?player=1`)}
                      >
                        <div className="library-top">
                          <strong>{item.title}</strong>
                          <span>{item.progress_percent}%</span>
                        </div>
                        <div className="mini-track">
                          <div style={{ width: `${item.progress_percent}%` }} />
                        </div>
                        <div className="library-meta">
                          <span>
                            {item.completed_lessons}/{item.total_lessons} lessons
                          </span>
                          <span>{item.completed_minutes} min completed</span>
                          {item.progress_percent === 100 && (
                            <span className="done-pill">
                              <CheckCircle2 size={12} />
                              Completed
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </article>
              </div>

              <aside className="student-aside">
                <article className="card">
                  <div className="card-head">
                    <h3>Recommended Next</h3>
                    <span>{recommendedCourses.length}</span>
                  </div>
                  {recommendedCourses.length === 0 ? (
                    <p className="muted">You are currently enrolled in all visible courses.</p>
                  ) : (
                    <div className="recommend-list">
                      {recommendedCourses.map((course) => (
                        <div key={course.id} className="recommend-item">
                          <div>
                            <strong>{course.title}</strong>
                            <p>
                              {course.language || 'English'} · {Number(course.average_rating || 0).toFixed(1)} ⭐
                            </p>
                          </div>
                          <button
                            className="btn-ghost compact"
                            onClick={() => handleEnroll(course.id)}
                            disabled={enrollingCourseId === course.id}
                          >
                            {enrollingCourseId === course.id ? (
                              <Loader2 size={13} className="spin" />
                            ) : (
                              'Enroll'
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </article>

                <article className="card momentum-card">
                  <h3 className="title-with-help">
                    Consistency Meter
                    <button
                      type="button"
                      className="metric-help light"
                      aria-label="Consistency meter meaning"
                      data-tip="How often you studied over the last 14 days."
                    >
                      !
                    </button>
                  </h3>
                  <div
                    className="radial-meter"
                    style={{ ['--progress' as any]: `${Math.max(0, Math.min(100, overview?.consistency_score || 0))}` }}
                  >
                    <div>
                      <strong>{overview?.consistency_score || 0}%</strong>
                      <span>last 14 days</span>
                    </div>
                  </div>
                  <p className="muted">
                    Streak: <strong>{overview?.current_streak_days || 0} days</strong> · Completed time:{' '}
                    <strong>{overview?.completed_study_time?.label || '0m'}</strong>
                  </p>
                </article>

                <article className="card">
                  <div className="card-head">
                    <h3 className="title-with-help">
                      Ready to Rate
                      <button
                        type="button"
                        className="metric-help light"
                        aria-label="Ready to rate meaning"
                        data-tip="Courses where you've completed enough lessons to unlock rating."
                      >
                        !
                      </button>
                    </h3>
                    <span>{rateReady.length}</span>
                  </div>
                  {rateReady.length === 0 ? (
                    <p className="muted">Finish at least 25% of a course to unlock rating.</p>
                  ) : (
                    <div className="recommend-list">
                      {rateReady.map((course) => (
                        <button
                          key={course.id}
                          className="library-item"
                          onClick={() => navigate(`/courses/${course.id}`)}
                        >
                          <div className="library-top">
                            <strong>{course.title}</strong>
                            <span>Rate /5</span>
                          </div>
                          <div className="library-meta">
                            <span>{course.progress_percent}% complete</span>
                            <span className="done-pill">
                              <Star size={12} />
                              Rating unlocked
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              </aside>
            </section>
          )}
        </main>
        <style>{dashboardStyles}</style>
      </div>
    );
  }

  if (isInstructor || isAdmin) {
    const dashboard = instructorDashboard;

    return (
      <div className="dashboard-layout">
        <main className="dashboard-main">
          <header className="student-hero instructor-hero">
            <div className="hero-left">
              <span className="hero-kicker">
                <Wand2 size={14} />
                Instructor Mission Control
              </span>
              <h1>
                Good to see you, {user?.first_name || 'Instructor'}.
                <br />
                Run your teaching operation.
              </h1>
              <p>
                This dashboard focuses on action: publish readiness, content quality gaps, and at-risk
                learners who need intervention.
              </p>
              <button className="hero-primary-btn" onClick={() => navigate('/courses')}>
                <BookOpen size={16} />
                Open Course Studio
              </button>
            </div>
            <div className="hero-glass">
              <div className="hero-stat">
                <BookOpen size={16} />
                <div>
                  <strong>{dashboard?.overview.total_courses || 0}</strong>
                  <MetricLabel
                    label="Total Courses"
                    hint="All courses you own, including drafts and published."
                  />
                </div>
              </div>
              <div className="hero-stat">
                <CheckCircle2 size={16} />
                <div>
                  <strong>{dashboard?.overview.published_courses || 0}</strong>
                  <MetricLabel
                    label="Published"
                    hint="Courses currently visible to students."
                  />
                </div>
              </div>
              <div className="hero-stat">
                <Users size={16} />
                <div>
                  <strong>{dashboard?.overview.total_students || 0}</strong>
                  <MetricLabel
                    label="Learners"
                    hint="Unique students enrolled in your courses."
                  />
                </div>
              </div>
              <div className="hero-stat">
                <AlertTriangle size={16} />
                <div>
                  <strong>{dashboard?.overview.action_items || 0}</strong>
                  <MetricLabel
                    label="Action Items"
                    hint="Tasks that need your attention right now."
                  />
                </div>
              </div>
            </div>
          </header>

          <section className="instructor-grid">
            <article className="card">
              <div className="card-head">
                <h3 className="title-with-help">
                  Action Queue
                  <button
                    type="button"
                    className="metric-help light"
                    aria-label="Action queue meaning"
                    data-tip="Prioritized tasks to improve or publish your courses."
                  >
                    !
                  </button>
                </h3>
                <span>{dashboard?.action_queue.length || 0} items</span>
              </div>
              <div className="queue-list">
                {(dashboard?.action_queue || []).length === 0 ? (
                  <p className="muted">No urgent actions. Your course catalog is in good shape.</p>
                ) : (
                  dashboard?.action_queue.map((item, idx) => (
                    <button
                      key={`${item.type}-${item.course_id}-${idx}`}
                      className={`queue-item priority-${item.priority}`}
                      onClick={() => navigate('/courses')}
                    >
                      <div>
                        <strong>{item.course_title}</strong>
                        <p>{item.message}</p>
                      </div>
                      <span className="priority-pill">{item.priority}</span>
                    </button>
                  ))
                )}
              </div>
            </article>

            <article className="card">
              <div className="card-head">
                <h3 className="title-with-help">
                  Content Quality Board
                  <button
                    type="button"
                    className="metric-help light"
                    aria-label="Content quality board meaning"
                    data-tip="Quality score drops when lessons miss transcript, quiz, or resources."
                  >
                    !
                  </button>
                </h3>
                <span>{dashboard?.quality_cards.length || 0} courses</span>
              </div>
              <div className="quality-list">
                {(dashboard?.quality_cards || []).map((item) => (
                  <div key={item.course_id} className="quality-item">
                    <div className="quality-top">
                      <strong>{item.title}</strong>
                      <span>{item.quality_score}/100</span>
                    </div>
                    <div className="quality-meta">
                      <span>Missing transcript: {item.missing_transcript}</span>
                      <span>Missing quiz: {item.missing_quiz}</span>
                      <span>Missing resources: {item.missing_resources}</span>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="card">
              <div className="card-head">
                <h3 className="title-with-help">
                  Recent Signals
                  <button
                    type="button"
                    className="metric-help light"
                    aria-label="Recent signals meaning"
                    data-tip="Latest enrollments, lesson completions, and ratings."
                  >
                    !
                  </button>
                </h3>
                <span>
                  {(dashboard?.recent_activity.enrollments.length || 0) +
                    (dashboard?.recent_activity.completions.length || 0) +
                    (dashboard?.recent_activity.ratings.length || 0)}
                </span>
              </div>
              <div className="quality-list">
                {(dashboard?.recent_activity.enrollments || []).slice(0, 3).map((item) => (
                  <div key={`e-${item.id}`} className="signal-line">
                    <Users size={13} />
                    <span>
                      New enrollment in <strong>{item.course__title}</strong>
                    </span>
                  </div>
                ))}
                {(dashboard?.recent_activity.completions || []).slice(0, 3).map((item) => (
                  <div key={`c-${item.id}`} className="signal-line">
                    <ShieldCheck size={13} />
                    <span>
                      Lesson completed in <strong>{item.chapter__module__course__title}</strong>
                    </span>
                  </div>
                ))}
                {(dashboard?.recent_activity.ratings || []).slice(0, 3).map((item) => (
                  <div key={`r-${item.id}`} className="signal-line">
                    <Star size={13} />
                    <span>
                      {item.rating}/5 rating on <strong>{item.course__title}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </article>
          </section>
        </main>
        <style>{dashboardStyles}</style>
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      <main className="dashboard-main">
        <section className="non-student-placeholder">
          <h1>Dashboard</h1>
          <p>Your role currently has no dedicated dashboard view.</p>
        </section>
      </main>
      <style>{dashboardStyles}</style>
    </div>
  );
};

const dashboardStyles = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&display=swap');

.dashboard-layout {
  min-height: 100vh;
  background:
    radial-gradient(circle at 18% -10%, rgba(224,122,95,0.18), transparent 38%),
    radial-gradient(circle at 88% 12%, rgba(97,132,216,0.14), transparent 34%),
    linear-gradient(180deg, #fcfbfa 0%, #f6f3ee 100%);
}

.dashboard-main {
  margin-left: 280px;
  padding: 34px;
  font-family: 'DM Sans', sans-serif;
}

.dashboard-loading {
  min-height: 100vh;
  display: grid;
  place-items: center;
  margin-left: 280px;
}

.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.student-hero {
  border: 1px solid rgba(26,26,46,0.08);
  border-radius: 24px;
  padding: 28px;
  background: linear-gradient(135deg, #1b1a31 0%, #282541 50%, #1f1d35 100%);
  color: #fff;
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 18px;
  box-shadow: 0 20px 45px rgba(26,26,46,0.22);
}

.instructor-hero {
  background: linear-gradient(135deg, #191f34 0%, #1f2a47 46%, #212637 100%);
}

.hero-kicker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #f2c89d;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.hero-left h1 {
  margin: 10px 0 10px;
  font-family: 'Sora', sans-serif;
  font-size: 34px;
  line-height: 1.15;
  letter-spacing: -0.03em;
}

.hero-left p {
  margin: 0;
  color: rgba(255,255,255,0.75);
  max-width: 620px;
}

.hero-primary-btn {
  margin-top: 18px;
  border: none;
  background: linear-gradient(135deg, #e07a5f 0%, #c9694f 100%);
  color: #fff;
  border-radius: 12px;
  padding: 12px 16px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.2s ease;
}

.hero-primary-btn:hover { transform: translateY(-2px); }

.hero-glass {
  border: 1px solid rgba(255,255,255,0.16);
  background: rgba(255,255,255,0.08);
  backdrop-filter: blur(6px);
  border-radius: 18px;
  padding: 14px;
  display: grid;
  gap: 10px;
}

.hero-stat {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(255,255,255,0.06);
}

.hero-stat > div {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.hero-stat strong {
  display: inline-flex;
  font-size: 18px;
  font-family: 'Sora', sans-serif;
  white-space: nowrap;
}

.hero-stat span {
  display: inline-flex;
  font-size: 12px;
  color: rgba(255,255,255,0.72);
}

.metric-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.title-with-help {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.metric-help {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  border: 1px solid rgba(255,255,255,0.4);
  background: rgba(255,255,255,0.12);
  color: #fff;
  font-size: 11px;
  line-height: 1;
  font-weight: 700;
  display: inline-grid;
  place-items: center;
  cursor: help;
  position: relative;
  padding: 0;
}

.metric-help.light {
  border-color: #d8ccbd;
  background: #faf3ea;
  color: #8a5a3f;
}

.metric-help::after {
  content: attr(data-tip);
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  bottom: 130%;
  background: #1f1d35;
  color: #fff;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.35;
  width: 220px;
  white-space: normal;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity 0.18s ease;
  z-index: 20;
  box-shadow: 0 10px 24px rgba(0,0,0,0.24);
}

.metric-help:hover::after,
.metric-help:focus-visible::after {
  opacity: 1;
  visibility: visible;
}

.student-grid {
  margin-top: 20px;
  display: grid;
  grid-template-columns: 1.6fr 1fr;
  gap: 18px;
}

.instructor-grid {
  margin-top: 20px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}

.student-primary,
.student-aside {
  display: grid;
  gap: 16px;
}

.card {
  border: 1px solid #e8e2d9;
  border-radius: 18px;
  background: #fff;
  padding: 18px;
  box-shadow: 0 8px 22px rgba(26,26,46,0.07);
}

.card-featured {
  background:
    radial-gradient(circle at 95% 5%, rgba(97,132,216,0.12), transparent 32%),
    linear-gradient(180deg, #ffffff 0%, #fdfaf6 100%);
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.card-head h3 {
  margin: 0;
  font-size: 16px;
  font-family: 'Sora', sans-serif;
  color: #1a1a2e;
}

.card-head span {
  font-size: 12px;
  color: #8f8895;
}

.card h2 {
  margin: 0 0 6px;
  font-size: 24px;
  letter-spacing: -0.02em;
  color: #1a1a2e;
  font-family: 'Sora', sans-serif;
}

.card p {
  margin: 0;
  color: #6b6572;
}

.progress-track,
.mini-track {
  margin-top: 12px;
  height: 8px;
  border-radius: 999px;
  background: #f1ece6;
  overflow: hidden;
}

.progress-fill,
.mini-track > div {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #e07a5f, #f2cc8f);
}

.card-foot {
  margin-top: 10px;
  display: flex;
  justify-content: space-between;
  color: #8f8895;
  font-size: 12px;
}

.action-row {
  margin-top: 14px;
  display: flex;
  gap: 10px;
}

.btn-solid,
.btn-ghost {
  border-radius: 10px;
  font-weight: 700;
  font-size: 13px;
  padding: 10px 12px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.btn-solid {
  border: none;
  background: #1a1a2e;
  color: #fff;
}

.btn-ghost {
  border: 1px solid #ddd4c9;
  background: #fff;
  color: #1a1a2e;
}

.btn-ghost.compact {
  padding: 7px 10px;
  font-size: 12px;
}

.library-list,
.recommend-list,
.quality-list,
.queue-list {
  display: grid;
  gap: 10px;
}

.library-item {
  border: 1px solid #ece6de;
  background: #fff;
  border-radius: 12px;
  padding: 12px;
  text-align: left;
  cursor: pointer;
}

.library-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.library-top strong {
  color: #1a1a2e;
}

.library-top span {
  font-size: 12px;
  color: #8f8895;
}

.library-meta,
.quality-meta {
  margin-top: 8px;
  font-size: 12px;
  color: #8f8895;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.done-pill,
.priority-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid #c6ead5;
  background: #edf9f1;
  color: #2f8f62;
}

.recommend-item,
.queue-item,
.quality-item {
  border: 1px solid #eee8e1;
  border-radius: 12px;
  padding: 10px;
}

.recommend-item,
.queue-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.recommend-item strong,
.queue-item strong,
.quality-top strong {
  font-size: 14px;
  color: #1a1a2e;
}

.recommend-item p,
.queue-item p {
  margin-top: 3px;
  font-size: 12px;
  color: #8f8895;
}

.queue-item {
  cursor: pointer;
  background: #fff;
}

.queue-item.static {
  cursor: default;
}

.priority-high {
  border-color: #f6b9b9;
  background: #fff7f7;
}

.priority-medium {
  border-color: #f5dfb4;
  background: #fffdf7;
}

.priority-low {
  border-color: #d9e9f9;
  background: #f7fbff;
}

.priority-high .priority-pill {
  border-color: #f3b1b1;
  background: #ffe4e4;
  color: #9c3131;
}

.priority-medium .priority-pill {
  border-color: #edd8ae;
  background: #fff1d6;
  color: #8f6522;
}

.priority-low .priority-pill {
  border-color: #c9ddf2;
  background: #e8f4ff;
  color: #325a81;
}

.quality-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.signal-line {
  border: 1px solid #eee6dc;
  border-radius: 10px;
  padding: 8px 10px;
  font-size: 13px;
  color: #5d5663;
  display: flex;
  align-items: center;
  gap: 8px;
}

.momentum-card {
  text-align: center;
}

.radial-meter {
  --progress: 0;
  width: 160px;
  height: 160px;
  margin: 12px auto;
  border-radius: 50%;
  background:
    radial-gradient(closest-side, #fff 72%, transparent 73%),
    conic-gradient(#1a1a2e calc(var(--progress) * 1%), #f0eae1 0);
  display: grid;
  place-items: center;
}

.radial-meter > div {
  display: grid;
  gap: 2px;
  justify-items: center;
}

.radial-meter strong {
  display: block;
  font-family: 'Sora', sans-serif;
  font-size: 26px;
  color: #111827;
  -webkit-text-fill-color: #111827;
  opacity: 1;
  line-height: 1;
}

.radial-meter span {
  display: block;
  font-size: 12px;
  color: #4b5563;
  -webkit-text-fill-color: #4b5563;
  opacity: 1;
}

.muted {
  color: #8f8895;
  font-size: 13px;
  line-height: 1.5;
}

.empty-dashboard,
.non-student-placeholder {
  margin-top: 24px;
  border: 1px dashed #d6cec3;
  border-radius: 20px;
  background: rgba(255,255,255,0.8);
  padding: 34px;
  text-align: center;
}

.empty-dashboard h2,
.non-student-placeholder h1 {
  margin: 0 0 8px;
  color: #1a1a2e;
  font-family: 'Sora', sans-serif;
}

.empty-icon {
  width: 76px;
  height: 76px;
  margin: 0 auto 14px;
  border-radius: 20px;
  display: grid;
  place-items: center;
  color: #e07a5f;
  background: rgba(224,122,95,0.12);
}

@media (max-width: 1240px) {
  .dashboard-main { margin-left: 0; padding: 20px; }
  .student-hero { grid-template-columns: 1fr; }
  .student-grid,
  .instructor-grid { grid-template-columns: 1fr; }
}
`;

export default Dashboard;
