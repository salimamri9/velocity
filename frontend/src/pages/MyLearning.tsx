import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { courseAPI } from '../services/api';
import {
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Loader2,
  Play,
  PlayCircle,
  TrendingUp,
  Award,
  ArrowRight,
} from 'lucide-react';
import { getStoredUser } from '../utils/storage';

interface Chapter {
  id: number;
  title: string;
  content_type: string;
  duration_minutes: number;
  is_preview: boolean;
  is_completed?: boolean;
  video_file?: string;
  video_url?: string;
}

interface Module {
  id: number;
  title: string;
  chapters: Chapter[];
}

interface Course {
  id: number;
  title: string;
  subtitle?: string;
  thumbnail?: string;
  instructor?: { first_name: string; last_name: string };
  modules: Module[];
  is_enrolled: boolean;
  progress_percent?: number;
  total_lessons?: number;
  total_duration_minutes?: number;
}

const MyLearning: React.FC = () => {
  const navigate = useNavigate();
  const user = getStoredUser<{ role: string }>();
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);

  useEffect(() => {
    if (user?.role !== 'student') {
      navigate('/dashboard', { replace: true });
      return;
    }

    const fetchData = async () => {
      try {
        const res = await courseAPI.list();
        const list = (res.data.results || res.data || []).filter((c: Course) => c.is_enrolled);
        setCourses(list);
      } catch (e) {
        console.error('Failed to load my learning', e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [navigate, user?.role]);

  const learningData = useMemo(() => {
    return courses.map((course) => {
      const allChapters = (course.modules || []).flatMap((m) => m.chapters || []);
      const completed = allChapters.filter((ch) => ch.is_completed).length;
      const total = allChapters.length;
      const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
      const totalMinutes = allChapters.reduce((sum, ch) => sum + (ch.duration_minutes || 0), 0);
      const nextLesson = allChapters.find((ch) => !ch.is_completed);

      return {
        course,
        completed,
        total,
        progress,
        totalMinutes,
        nextLesson,
      };
    });
  }, [courses]);

  // Stats
  const totalCourses = courses.length;
  const inProgressCourses = learningData.filter((d) => d.progress > 0 && d.progress < 100).length;
  const completedCourses = learningData.filter((d) => d.progress === 100).length;
  const totalLessonsCompleted = learningData.reduce((sum, d) => sum + d.completed, 0);

  if (loading) {
    return (
      <div className="learning-layout">
        <main className="learning-main">
          <div className="learning-loading">
            <Loader2 size={36} className="spin" />
          </div>
        </main>
        <style>{learningStyles}</style>
      </div>
    );
  }

  return (
    <div className="learning-layout">
      <main className="learning-main">
        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* HEADER */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        <header className="learning-header">
          <div className="header-content">
            <h1>My Learning</h1>
            <p>Track your progress and continue where you left off</p>
          </div>
        </header>

        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* STATS */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        <div className="learning-stats-grid">
          <div className="learning-stat-card">
            <div className="learning-stat-icon enrolled">
              <BookOpen size={20} />
            </div>
            <div className="learning-stat-info">
              <span className="learning-stat-value">{totalCourses}</span>
              <span className="learning-stat-label">Enrolled Courses</span>
            </div>
          </div>
          <div className="learning-stat-card">
            <div className="learning-stat-icon progress">
              <TrendingUp size={20} />
            </div>
            <div className="learning-stat-info">
              <span className="learning-stat-value">{inProgressCourses}</span>
              <span className="learning-stat-label">In Progress</span>
            </div>
          </div>
          <div className="learning-stat-card">
            <div className="learning-stat-icon completed">
              <Award size={20} />
            </div>
            <div className="learning-stat-info">
              <span className="learning-stat-value">{completedCourses}</span>
              <span className="learning-stat-label">Completed</span>
            </div>
          </div>
          <div className="learning-stat-card">
            <div className="learning-stat-icon lessons">
              <Check size={20} />
            </div>
            <div className="learning-stat-info">
              <span className="learning-stat-value">{totalLessonsCompleted}</span>
              <span className="learning-stat-label">Lessons Done</span>
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* EMPTY STATE */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        {courses.length === 0 && (
          <div className="empty-state">
            <div className="empty-illustration">
              <BookOpen size={56} />
            </div>
            <h2>Start your learning journey</h2>
            <p>You haven't enrolled in any courses yet. Discover courses that match your interests.</p>
            <button className="btn-discover" onClick={() => navigate('/courses')}>
              <Play size={18} />
              Explore Courses
            </button>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* CONTINUE LEARNING (First in-progress course) */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        {learningData.length > 0 && learningData[0].progress < 100 && (
          <section className="continue-section">
            <h2 className="section-title">Continue Learning</h2>
            <div className="continue-card">
              <div className="continue-thumbnail">
                {learningData[0].course.thumbnail ? (
                  <img src={learningData[0].course.thumbnail} alt={learningData[0].course.title} />
                ) : (
                  <div className="thumbnail-placeholder">
                    <BookOpen size={32} />
                  </div>
                )}
                <div className="continue-overlay">
                    <button
                      className="play-btn"
                      onClick={() => navigate(`/learning/${learningData[0].course.id}?player=1`)}
                    >
                    <PlayCircle size={48} />
                  </button>
                </div>
              </div>
              <div className="continue-info">
                <span className="continue-label">
                  {learningData[0].progress === 0 ? 'Start Course' : 'Resume Course'}
                </span>
                <h3 className="continue-title">{learningData[0].course.title}</h3>
                {learningData[0].nextLesson && (
                  <p className="continue-next">
                    <ChevronRight size={14} />
                    Next: {learningData[0].nextLesson.title}
                  </p>
                )}
                <div className="continue-progress">
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${learningData[0].progress}%` }}
                    />
                  </div>
                  <span className="progress-text">
                    {learningData[0].completed}/{learningData[0].total} lessons • {learningData[0].progress}%
                  </span>
                </div>
                <button
                  className="btn-continue"
                  onClick={() => navigate(`/learning/${learningData[0].course.id}?player=1`)}
                >
                  {learningData[0].progress === 0 ? 'Start Learning' : 'Continue'}
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* ALL COURSES */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        {learningData.length > 0 && (
          <section className="courses-section">
            <h2 className="section-title">All Courses</h2>
            <div className="courses-grid">
              {learningData.map(({ course, completed, total, progress, totalMinutes, nextLesson }) => (
                <div key={course.id} className="course-card">
                  <div className="course-thumbnail">
                    {course.thumbnail ? (
                      <img src={course.thumbnail} alt={course.title} />
                    ) : (
                      <div className="thumbnail-placeholder small">
                        <BookOpen size={24} />
                      </div>
                    )}
                    {progress === 100 && (
                      <div className="completed-badge">
                        <Check size={14} />
                        Completed
                      </div>
                    )}
                  </div>
                  <div className="course-content">
                    <h3 className="course-title">{course.title}</h3>
                    {course.instructor && (
                      <p className="course-instructor">
                        {course.instructor.first_name} {course.instructor.last_name}
                      </p>
                    )}
                    <div className="course-meta">
                      <span>
                        <Clock size={14} />
                        {totalMinutes} min
                      </span>
                      <span>
                        <BookOpen size={14} />
                        {total} lessons
                      </span>
                    </div>
                    <div className="course-progress">
                      <div className="progress-bar small">
                        <div
                          className="progress-fill"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="progress-percent">{progress}%</span>
                    </div>
                    {progress < 100 && nextLesson && (
                      <p className="course-next">
                        <ChevronRight size={12} />
                        {nextLesson.title}
                      </p>
                    )}
                  </div>
                  <div className="course-actions">
                    <button
                      className="btn-go"
                      onClick={() => navigate(`/learning/${course.id}?player=1`)}
                    >
                      {progress === 100 ? 'Review' : progress === 0 ? 'Start' : 'Continue'}
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <style>{learningStyles}</style>
    </div>
  );
};

const learningStyles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap');

.learning-layout {
  display: flex;
  min-height: 100vh;
  background: linear-gradient(135deg, #faf9f7 0%, #f5f3ef 100%);
}

.learning-main {
  flex: 1;
  margin-left: 280px;
  padding: 32px 40px;
  max-width: 1100px;
}

.learning-loading {
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.spin {
  animation: spin 1s linear infinite;
  color: #e07a5f;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* HEADER */
/* ─────────────────────────────────────────────────────────────────────────── */
.learning-header {
  margin-bottom: 28px;
}

.learning-header h1 {
  font-family: 'DM Sans', sans-serif;
  font-size: 32px;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0 0 6px;
  letter-spacing: -0.5px;
}

.learning-header p {
  color: #6b6572;
  margin: 0;
  font-size: 15px;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* STATS */
/* ─────────────────────────────────────────────────────────────────────────── */
.learning-stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 32px;
}

.learning-stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px;
  background: white;
  border: 1px solid #e8e4df;
  border-radius: 16px;
  transition: all 0.2s ease;
}

.learning-stat-card:hover {
  box-shadow: 0 4px 20px rgba(26, 26, 46, 0.06);
  transform: translateY(-2px);
}

.learning-stat-icon {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
}

.learning-stat-icon.enrolled {
  background: linear-gradient(135deg, rgba(224, 122, 95, 0.15) 0%, rgba(224, 122, 95, 0.08) 100%);
  color: #e07a5f;
}

.learning-stat-icon.progress {
  background: linear-gradient(135deg, rgba(97, 132, 216, 0.15) 0%, rgba(97, 132, 216, 0.08) 100%);
  color: #6184d8;
}

.learning-stat-icon.completed {
  background: linear-gradient(135deg, rgba(82, 183, 136, 0.15) 0%, rgba(82, 183, 136, 0.08) 100%);
  color: #52b788;
}

.learning-stat-icon.lessons {
  background: linear-gradient(135deg, rgba(242, 204, 143, 0.2) 0%, rgba(242, 204, 143, 0.1) 100%);
  color: #d4a039;
}

.learning-stat-info {
  display: flex;
  flex-direction: column;
}

.learning-stat-value {
  font-family: 'DM Sans', sans-serif;
  font-size: 24px;
  font-weight: 700;
  color: #1a1a2e;
  line-height: 1;
}

.learning-stat-label {
  font-size: 13px;
  color: #6b6572;
  margin-top: 4px;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* EMPTY STATE */
/* ─────────────────────────────────────────────────────────────────────────── */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 40px;
  background: white;
  border: 2px dashed #e0dcd6;
  border-radius: 24px;
  text-align: center;
}

.empty-illustration {
  width: 100px;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f8f6f3 0%, #f0ebe5 100%);
  border-radius: 24px;
  color: #9a948c;
  margin-bottom: 24px;
}

.empty-state h2 {
  font-family: 'DM Sans', sans-serif;
  font-size: 24px;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0 0 8px;
}

.empty-state p {
  color: #6b6572;
  margin: 0 0 28px;
  max-width: 360px;
}

.btn-discover {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 28px;
  background: linear-gradient(135deg, #e07a5f 0%, #c76a52 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 16px rgba(224, 122, 95, 0.3);
}

.btn-discover:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(224, 122, 95, 0.4);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* SECTION TITLES */
/* ─────────────────────────────────────────────────────────────────────────── */
.section-title {
  font-family: 'DM Sans', sans-serif;
  font-size: 20px;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0 0 16px;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* CONTINUE SECTION */
/* ─────────────────────────────────────────────────────────────────────────── */
.continue-section {
  margin-bottom: 40px;
}

.continue-card {
  display: grid;
  grid-template-columns: 380px 1fr;
  background: white;
  border: 1px solid #e8e4df;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 4px 24px rgba(26, 26, 46, 0.06);
}

.continue-thumbnail {
  position: relative;
  aspect-ratio: 16/9;
  background: #f0ebe5;
  overflow: hidden;
}

.continue-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumbnail-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f0ebe5 0%, #e8e4df 100%);
  color: #9a948c;
}

.thumbnail-placeholder.small {
  height: 100%;
}

.continue-overlay {
  position: absolute;
  inset: 0;
  background: rgba(26, 26, 46, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.continue-thumbnail:hover .continue-overlay {
  opacity: 1;
}

.play-btn {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  transition: transform 0.2s ease;
  filter: drop-shadow(0 4px 12px rgba(0,0,0,0.3));
}

.play-btn:hover {
  transform: scale(1.1);
}

.continue-info {
  padding: 28px 32px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.continue-label {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #e07a5f;
  margin-bottom: 8px;
}

.continue-title {
  font-family: 'DM Sans', sans-serif;
  font-size: 22px;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0 0 8px;
  line-height: 1.3;
}

.continue-next {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  color: #6b6572;
  margin: 0 0 16px;
}

.continue-progress {
  margin-bottom: 20px;
}

.progress-bar {
  height: 8px;
  background: #f0ebe5;
  border-radius: 10px;
  overflow: hidden;
  margin-bottom: 8px;
}

.progress-bar.small {
  height: 6px;
  margin-bottom: 0;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #e07a5f 0%, #f2cc8f 100%);
  border-radius: 10px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 13px;
  color: #6b6572;
}

.btn-continue {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: #1a1a2e;
  color: white;
  border: none;
  border-radius: 10px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  width: fit-content;
}

.btn-continue:hover {
  background: #2d2d44;
  transform: translateX(4px);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* COURSES GRID */
/* ─────────────────────────────────────────────────────────────────────────── */
.courses-section {
  margin-bottom: 40px;
}

.courses-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.course-card {
  display: grid;
  grid-template-columns: 140px 1fr auto;
  gap: 20px;
  align-items: center;
  padding: 16px;
  background: white;
  border: 1px solid #e8e4df;
  border-radius: 16px;
  transition: all 0.2s ease;
}

.course-card:hover {
  border-color: #d5cdc4;
  box-shadow: 0 4px 16px rgba(26, 26, 46, 0.06);
}

.course-thumbnail {
  position: relative;
  aspect-ratio: 16/10;
  background: #f0ebe5;
  border-radius: 10px;
  overflow: hidden;
}

.course-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.completed-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: rgba(82, 183, 136, 0.95);
  color: white;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 600;
}

.course-content {
  min-width: 0;
}

.course-title {
  font-family: 'DM Sans', sans-serif;
  font-size: 16px;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0 0 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.course-instructor {
  font-size: 13px;
  color: #6b6572;
  margin: 0 0 10px;
}

.course-meta {
  display: flex;
  gap: 16px;
  margin-bottom: 10px;
}

.course-meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: #9a948c;
}

.course-progress {
  display: flex;
  align-items: center;
  gap: 10px;
}

.course-progress .progress-bar {
  flex: 1;
  max-width: 180px;
}

.progress-percent {
  font-size: 13px;
  font-weight: 600;
  color: #e07a5f;
  min-width: 36px;
}

.course-next {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #9a948c;
  margin: 8px 0 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.course-actions {
  display: flex;
  gap: 8px;
}

.btn-go {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  background: #1a1a2e;
  color: white;
  border: none;
  border-radius: 10px;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.btn-go:hover {
  background: #2d2d44;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* RESPONSIVE */
/* ─────────────────────────────────────────────────────────────────────────── */
@media (max-width: 1024px) {
  .learning-main {
    margin-left: 0;
    padding: 24px;
  }
  
  .learning-stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .continue-card {
    grid-template-columns: 1fr;
  }
  
  .continue-thumbnail {
    aspect-ratio: 21/9;
  }
  
  .course-card {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .course-thumbnail {
    aspect-ratio: 21/9;
  }
  
  .course-actions {
    justify-content: flex-end;
  }
}

@media (max-width: 640px) {
  .learning-stats-grid {
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  
  .learning-stat-card {
    padding: 16px;
  }
  
  .learning-stat-value {
    font-size: 20px;
  }
}
`;

export default MyLearning;
