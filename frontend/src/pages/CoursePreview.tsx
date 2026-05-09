import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { courseAPI } from '../services/api';
import { useToast } from '../components/ui/Toast';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Globe,
  Loader2,
  Lock,
  Play,
  PlayCircle,
  Star,
  Users,
  Video,
  X,
} from 'lucide-react';
import { getStoredUser } from '../utils/storage';

interface Chapter {
  id: number;
  title: string;
  description?: string;
  content_type: string;
  duration_minutes: number;
  is_preview: boolean;
  is_completed?: boolean;
  is_locked?: boolean;
  video_file?: string;
  video_url?: string;
  text_content?: string;
  transcript?: string;
  quiz_questions?: QuizQuestion[];
  resource_links?: string[];
  resource_documents?: ResourceDocument[];
  order: number;
}

interface ResourceDocument {
  id: number;
  file: string;
  original_name?: string;
}

type QuizQuestionType = 'single_choice' | 'multiple_select' | 'true_false' | 'short_answer';

interface QuizQuestion {
  type: QuizQuestionType;
  question: string;
  options: string[];
  correct_option?: number;
  correct_options?: number[];
  correct_boolean?: boolean;
  correct_answer?: string;
  explanation?: string;
}

type QuizAnswerValue = number | number[] | boolean | string;

interface Module {
  id: number;
  title: string;
  description?: string;
  chapters: Chapter[];
  order: number;
}

interface Course {
  id: number;
  title: string;
  subtitle?: string;
  description?: string;
  thumbnail?: string;
  instructor?: { first_name: string; last_name: string; email: string };
  category?: { name: string };
  difficulty_level: string;
  language: string;
  what_you_will_learn: string[];
  requirements: string[];
  target_audience?: string;
  average_rating: number;
  enrolled_count: number;
  modules: Module[];
  is_enrolled: boolean;
  can_rate?: boolean;
  current_user_rating?: number | null;
  progress_percent?: number;
  total_lessons?: number;
  last_accessed_lesson_id?: number | null;
  status: string;
  updated_at: string;
}

const CoursePreview: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const user = getStoredUser<{ role: string }>();
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastAutoCompletedChapterRef = useRef<number | null>(null);
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState<Course | null>(null);
  const [activeChapter, setActiveChapter] = useState<Chapter | null>(null);
  const [expandedModules, setExpandedModules] = useState<Record<number, boolean>>({});
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [isRating, setIsRating] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, QuizAnswerValue>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState<{ correct: number; total: number } | null>(null);
  const [showQuizModal, setShowQuizModal] = useState(false);

  const isStudent = user?.role === 'student';
  const isInstructor = user?.role === 'instructor' || user?.role === 'admin';

  useEffect(() => {
    const load = async () => {
      try {
        const res = await courseAPI.get(Number(courseId));
        const c: Course = res.data;
        setCourse(c);

        // Expand all modules by default
        const expanded: Record<number, boolean> = {};
        (c.modules || []).forEach((m) => (expanded[m.id] = true));
        setExpandedModules(expanded);

        const allChapters = (c.modules || []).flatMap((m) => m.chapters || []);
        const resumeChapter = c.last_accessed_lesson_id
          ? allChapters.find((chapter) => chapter.id === c.last_accessed_lesson_id)
          : null;
        const initialChapter = resumeChapter || allChapters[0];
        if (initialChapter) setActiveChapter(initialChapter);

        const shouldOpenPlayer = new URLSearchParams(location.search).get('player') === '1';
        setShowVideoPlayer(shouldOpenPlayer && Boolean(initialChapter));
      } catch (e) {
        console.error('Failed loading course', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [courseId, location.search]);

  const stats = useMemo(() => {
    if (!course) return { sections: 0, lessons: 0, duration: 0 };
    const modules = course.modules || [];
    const lessons = modules.flatMap((m) => m.chapters || []);
    return {
      sections: modules.length,
      lessons: lessons.length,
      duration: lessons.reduce((sum, c) => sum + (c.duration_minutes || 0), 0),
    };
  }, [course]);

  const toggleModule = (id: number) => {
    setExpandedModules((p) => ({ ...p, [id]: !p[id] }));
  };

  const handleEnroll = async () => {
    setIsEnrolling(true);
    try {
      await courseAPI.enroll(Number(courseId));
      const refreshed = await courseAPI.get(Number(courseId));
      setCourse(refreshed.data);
    } catch (e) {
      console.error('Enroll failed', e);
    } finally {
      setIsEnrolling(false);
    }
  };

  const handleRateCourse = async (rating: number) => {
    if (!course || !isStudent || !course.is_enrolled) return;
    setIsRating(true);
    try {
      const response = await courseAPI.rate(course.id, rating);
      setCourse((prev) =>
        prev
          ? {
              ...prev,
              average_rating: Number(response.data.average_rating || prev.average_rating),
              current_user_rating: Number(response.data.rating || rating),
              can_rate: true,
            }
          : prev
      );
      toast.success('Course rating saved');
    } catch (error: any) {
      toast.error('Unable to save rating', error?.response?.data?.detail || 'Please try again.');
    } finally {
      setIsRating(false);
    }
  };

  const handleMarkComplete = async (): Promise<boolean> => {
    if (!activeChapter) return false;
    try {
      await courseAPI.completeChapter(activeChapter.id);
      const refreshed = await courseAPI.get(Number(courseId));
      setCourse(refreshed.data);
      // Update active chapter
      const updated = (refreshed.data.modules || [])
        .flatMap((m: Module) => m.chapters || [])
        .find((ch: Chapter) => ch.id === activeChapter.id);
      if (updated) setActiveChapter(updated);
      return true;
    } catch (e) {
      console.error('Complete failed', e);
      return false;
    }
  };

  const handleVideoEnded = async () => {
    if (!activeChapter || !isStudent || !course?.is_enrolled || activeChapter.is_completed) {
      return;
    }
    if (lastAutoCompletedChapterRef.current === activeChapter.id) {
      return;
    }
    const completed = await handleMarkComplete();
    if (completed) {
      lastAutoCompletedChapterRef.current = activeChapter.id;
      toast.success('Lesson marked completed');
      
      // Show quiz modal if there are questions and lesson was just completed
      if (activeChapter.quiz_questions && activeChapter.quiz_questions.length > 0) {
        setTimeout(() => setShowQuizModal(true), 500);
      }
    }
  };

  const normalizedQuizQuestions: QuizQuestion[] = useMemo(() => {
    if (!activeChapter || !Array.isArray(activeChapter.quiz_questions)) {
      return [];
    }

    return activeChapter.quiz_questions
      .map((question: any): QuizQuestion | null => {
        if (!question || !String(question.question || '').trim()) return null;

        const type: QuizQuestionType = (
          ['single_choice', 'multiple_select', 'true_false', 'short_answer'].includes(question.type)
            ? question.type
            : 'single_choice'
        ) as QuizQuestionType;

        if (type === 'single_choice') {
          const options = Array.isArray(question.options)
            ? question.options.map((opt: any) => String(opt).trim()).filter(Boolean)
            : [];
          if (options.length < 2) return null;
          const correctOption = Math.min(
            Math.max(Number(question.correct_option) || 0, 0),
            options.length - 1
          );
          return {
            type,
            question: String(question.question).trim(),
            options,
            correct_option: correctOption,
            explanation: question.explanation ? String(question.explanation) : '',
          };
        }

        if (type === 'multiple_select') {
          const options = Array.isArray(question.options)
            ? question.options.map((opt: any) => String(opt).trim()).filter(Boolean)
            : [];
          if (options.length < 2) return null;
          const correctOptions: number[] = Array.from(
            new Set<number>(
              (Array.isArray(question.correct_options) ? question.correct_options : [])
                .map((idx: any) => Number(idx))
                .filter((idx: number) => idx >= 0 && idx < options.length)
            )
          ).sort((a: number, b: number) => a - b);
          if (correctOptions.length === 0) return null;
          return {
            type,
            question: String(question.question).trim(),
            options,
            correct_options: correctOptions,
            explanation: question.explanation ? String(question.explanation) : '',
          };
        }

        if (type === 'true_false') {
          return {
            type,
            question: String(question.question).trim(),
            options: ['True', 'False'],
            correct_boolean: Boolean(question.correct_boolean),
            explanation: question.explanation ? String(question.explanation) : '',
          };
        }

        const correctAnswer = String(question.correct_answer || '').trim();
        if (!correctAnswer) return null;
        return {
          type: 'short_answer',
          question: String(question.question).trim(),
          options: [],
          correct_answer: correctAnswer,
          explanation: question.explanation ? String(question.explanation) : '',
        };
      })
      .filter((question): question is QuizQuestion => Boolean(question));
  }, [activeChapter]);

  const areSameSelections = (a: number[], b: number[]) => {
    if (a.length !== b.length) return false;
    const aSorted = [...a].sort((x, y) => x - y);
    const bSorted = [...b].sort((x, y) => x - y);
    return aSorted.every((value, index) => value === bSorted[index]);
  };

  const toggleMultipleAnswer = (questionIndex: number, optionIndex: number) => {
    setQuizAnswers((prev) => {
      const selected = Array.isArray(prev[questionIndex])
        ? [...(prev[questionIndex] as number[])]
        : [];
      if (selected.includes(optionIndex)) {
        return { ...prev, [questionIndex]: selected.filter((idx) => idx !== optionIndex) };
      }
      return { ...prev, [questionIndex]: [...selected, optionIndex] };
    });
  };

  const submitQuiz = () => {
    if (normalizedQuizQuestions.length === 0) {
      return;
    }
    const correct = normalizedQuizQuestions.reduce((count, question, index) => {
      if (question.type === 'single_choice') {
        return count + (Number(quizAnswers[index]) === Number(question.correct_option) ? 1 : 0);
      }
      if (question.type === 'multiple_select') {
        const selected = Array.isArray(quizAnswers[index]) ? (quizAnswers[index] as number[]) : [];
        return count + (areSameSelections(selected, question.correct_options || []) ? 1 : 0);
      }
      if (question.type === 'true_false') {
        return count +
          (typeof quizAnswers[index] === 'boolean' &&
          (quizAnswers[index] as boolean) === Boolean(question.correct_boolean)
            ? 1
            : 0);
      }
      const answer = String(quizAnswers[index] || '').trim().toLowerCase();
      return count + (answer === String(question.correct_answer || '').trim().toLowerCase() ? 1 : 0);
    }, 0);
    setQuizScore({ correct, total: normalizedQuizQuestions.length });
    setQuizSubmitted(true);
  };

  const resetQuiz = () => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(null);
  };

  useEffect(() => {
    resetQuiz();
  }, [activeChapter?.id]);

  const selectChapter = (chapter: Chapter) => {
    // Check if locked
    if (chapter.is_locked && !chapter.is_preview) return;
    setActiveChapter(chapter);
    setShowVideoPlayer(true);
  };

  const navigateChapter = (direction: 'prev' | 'next') => {
    if (!course || !activeChapter) return;
    const allChapters = (course.modules || []).flatMap((m) => m.chapters || []);
    const currentIdx = allChapters.findIndex((ch) => ch.id === activeChapter.id);
    const newIdx = direction === 'prev' ? currentIdx - 1 : currentIdx + 1;
    if (newIdx >= 0 && newIdx < allChapters.length) {
      const next = allChapters[newIdx];
      if (!next.is_locked || next.is_preview) {
        setActiveChapter(next);
      }
    }
  };

  const getVideoSource = (chapter: Chapter): string | null => {
    if (chapter.video_file) {
      // If it's a full URL, use it. Otherwise, prepend the API base
      if (chapter.video_file.startsWith('http')) return chapter.video_file;
      return `http://localhost:8000${chapter.video_file}`;
    }
    if (chapter.video_url) return chapter.video_url;
    return null;
  };

  if (loading) {
    return (
      <div className="preview-layout">
        <main className="preview-main">
          <div className="preview-loading">
            <Loader2 size={36} className="spin" />
          </div>
        </main>
        <style>{previewStyles}</style>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="preview-layout">
        <main className="preview-main">
          <div className="preview-not-found">
            <h2>Course not found</h2>
            <button onClick={() => navigate('/courses')}>Browse Courses</button>
          </div>
        </main>
        <style>{previewStyles}</style>
      </div>
    );
  }

  return (
    <div className="preview-layout">
      <main className="preview-main">
        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* HEADER */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        <header className="course-header">
          <button className="back-btn" onClick={() => navigate(-1)}>
            <ChevronLeft size={20} />
            Back
          </button>
          <div className="header-content">
            <div className="header-text">
              {course.category && <span className="category-badge">{course.category.name}</span>}
              <h1>{course.title}</h1>
              {course.subtitle && <p className="subtitle">{course.subtitle}</p>}
              <div className="meta-row">
                <span className="rating">
                  <Star size={14} />
                  {Number(course.average_rating || 0).toFixed(1)}
                </span>
                <span>
                  <Users size={14} />
                  {course.enrolled_count} students
                </span>
                <span>
                  <Clock size={14} />
                  {stats.duration} min
                </span>
                <span>
                  <Globe size={14} />
                  {course.language}
                </span>
                <span className={`level ${course.difficulty_level}`}>
                  {course.difficulty_level}
                </span>
              </div>
              {course.instructor && (
                <p className="instructor">
                  Created by{' '}
                  <strong>
                    {course.instructor.first_name} {course.instructor.last_name}
                  </strong>
                </p>
              )}
            </div>
            <div className="header-actions">
              {isStudent && !course.is_enrolled && (
                <button
                  className="btn-enroll"
                  onClick={handleEnroll}
                  disabled={isEnrolling}
                >
                  {isEnrolling ? <Loader2 size={18} className="spin" /> : <Play size={18} />}
                  Enroll Now
                </button>
              )}
              {isStudent && course.is_enrolled && (
                <div className="header-actions-stack">
                  <button className="btn-continue" onClick={() => setShowVideoPlayer(true)}>
                    <PlayCircle size={18} />
                    Continue Learning
                  </button>
                  <div className="course-rating-panel">
                    <div className="course-rating-head">
                      <span>Rate this course</span>
                      <small>{Number(course.average_rating || 0).toFixed(1)} / 5 avg</small>
                    </div>
                    <div className="course-rating-stars">
                      {[1, 2, 3, 4, 5].map((value) => {
                        const active = (course.current_user_rating || 0) >= value;
                        return (
                          <button
                            key={value}
                            type="button"
                            className={`rating-star-btn ${active ? 'active' : ''}`}
                            onClick={() => handleRateCourse(value)}
                            disabled={isRating || !course.can_rate}
                            title={course.can_rate ? `Rate ${value} / 5` : 'Complete 25% to unlock rating'}
                          >
                            <Star size={14} fill={active ? 'currentColor' : 'none'} />
                          </button>
                        );
                      })}
                    </div>
                    {!course.can_rate && (
                      <p className="rating-lock-text">
                        Complete at least 25% of lessons to rate this course
                        {typeof course.progress_percent === 'number'
                          ? ` (${course.progress_percent}% done).`
                          : '.'}
                      </p>
                    )}
                  </div>
                </div>
              )}
              {isInstructor && (
                <button
                  className="btn-edit"
                  onClick={() => navigate('/instructor/courses')}
                >
                  Edit in Studio
                </button>
              )}
            </div>
          </div>
        </header>

        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* MAIN CONTENT */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        <div className="content-grid">
          {/* LEFT COLUMN */}
          <div className="content-left">
            {/* What You'll Learn */}
            {course.what_you_will_learn && course.what_you_will_learn.length > 0 && (
              <section className="card learn-card">
                <h2>What you'll learn</h2>
                <div className="learn-grid">
                  {course.what_you_will_learn.map((item, idx) => (
                    <div key={idx} className="learn-item">
                      <CheckCircle2 size={16} />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Requirements */}
            {course.requirements && course.requirements.length > 0 && (
              <section className="card">
                <h2>Requirements</h2>
                <ul className="requirements-list">
                  {course.requirements.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>
            )}

            {/* Description */}
            {course.description && (
              <section className="card">
                <h2>About this course</h2>
                <p className="description">{course.description}</p>
              </section>
            )}

            {/* Curriculum */}
            <section className="card curriculum-card">
              <div className="curriculum-header">
                <h2>Curriculum</h2>
                <span className="curriculum-meta">
                  {stats.sections} sections • {stats.lessons} lessons • {stats.duration} min
                </span>
              </div>
              <div className="curriculum-list">
                {(course.modules || []).map((module) => (
                  <div key={module.id} className="module-item">
                    <button
                      className="module-header"
                      onClick={() => toggleModule(module.id)}
                    >
                      <div className="module-left">
                        {expandedModules[module.id] ? (
                          <ChevronDown size={18} />
                        ) : (
                          <ChevronRight size={18} />
                        )}
                        <span className="module-title">{module.title}</span>
                      </div>
                      <span className="module-count">
                        {module.chapters?.length || 0} lessons
                      </span>
                    </button>
                    {expandedModules[module.id] && (
                      <div className="chapter-list">
                        {(module.chapters || []).map((chapter) => {
                          const isLocked = chapter.is_locked && !chapter.is_preview;
                          const isActive = activeChapter?.id === chapter.id;
                          return (
                            <button
                              key={chapter.id}
                              className={`chapter-item ${isActive ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                              onClick={() => selectChapter(chapter)}
                              disabled={isLocked}
                            >
                              <div className="chapter-left">
                                {chapter.is_completed ? (
                                  <CheckCircle2 size={16} className="completed-icon" />
                                ) : isLocked ? (
                                  <Lock size={16} className="lock-icon" />
                                ) : chapter.content_type === 'video' ? (
                                  <Video size={16} />
                                ) : (
                                  <FileText size={16} />
                                )}
                                <span className="chapter-title">{chapter.title}</span>
                                {chapter.is_preview && (
                                  <span className="preview-badge">Preview</span>
                                )}
                              </div>
                              <span className="chapter-duration">
                                {chapter.duration_minutes}m
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN - SIDEBAR */}
          <aside className="content-right">
            <div className="sidebar-card">
              <div className="sidebar-thumbnail">
                {course.thumbnail ? (
                  <img src={course.thumbnail} alt={course.title} />
                ) : (
                  <div className="thumbnail-placeholder">
                    <BookOpen size={40} />
                  </div>
                )}
                <button
                  className="play-overlay"
                  onClick={() => setShowVideoPlayer(true)}
                >
                  <PlayCircle size={56} />
                </button>
              </div>
              <div className="sidebar-content">
                {isStudent && !course.is_enrolled && (
                  <button
                    className="btn-enroll-sidebar"
                    onClick={handleEnroll}
                    disabled={isEnrolling}
                  >
                    {isEnrolling ? <Loader2 size={18} className="spin" /> : null}
                    Enroll Now
                  </button>
                )}
                {isStudent && course.is_enrolled && (
                  <button
                    className="btn-continue-sidebar"
                    onClick={() => setShowVideoPlayer(true)}
                  >
                    Continue Learning
                  </button>
                )}
                {isInstructor && (
                  <button
                    className="btn-edit-sidebar"
                    onClick={() => navigate('/instructor/courses')}
                  >
                    Edit in Studio
                  </button>
                )}
                <div className="sidebar-stats">
                  <div className="stat-item">
                    <Clock size={16} />
                    <span>{stats.duration} minutes</span>
                  </div>
                  <div className="stat-item">
                    <BookOpen size={16} />
                    <span>{stats.lessons} lessons</span>
                  </div>
                  <div className="stat-item">
                    <Users size={16} />
                    <span>{course.enrolled_count} enrolled</span>
                  </div>
                  <div className="stat-item">
                    <Globe size={16} />
                    <span>{course.language}</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* ─────────────────────────────────────────────────────────────────────── */}
      {/* VIDEO PLAYER MODAL */}
      {/* ─────────────────────────────────────────────────────────────────────── */}
      {showVideoPlayer && activeChapter && (
        <div className="player-overlay">
          <div className="player-container">
            <div className="player-header">
              <button className="close-player" onClick={() => setShowVideoPlayer(false)}>
                <X size={24} />
              </button>
              <h3>{course.title}</h3>
            </div>
            <div className="player-content">
              <div className="player-main">
                <div className="video-container">
                  {activeChapter.content_type === 'video' && getVideoSource(activeChapter) ? (
                    <video
                      ref={videoRef}
                      key={activeChapter.id}
                      controls
                      autoPlay
                      className="video-player"
                      onEnded={handleVideoEnded}
                    >
                      <source src={getVideoSource(activeChapter)!} />
                      Your browser does not support the video tag.
                    </video>
                  ) : activeChapter.content_type === 'article' ? (
                    <div className="article-content">
                      <h2>{activeChapter.title}</h2>
                      <div className="article-text">
                        {activeChapter.text_content || 'No content available.'}
                      </div>
                    </div>
                  ) : (
                    <div className="video-placeholder">
                      <Video size={64} />
                      <p>Video content not available</p>
                    </div>
                  )}
                </div>
                <div className="lesson-info">
                  <h2>{activeChapter.title}</h2>
                  {activeChapter.description && <p>{activeChapter.description}</p>}
                  <div className="lesson-actions">
                    <button
                      className="btn-nav"
                      onClick={() => navigateChapter('prev')}
                      disabled={
                        (course.modules || []).flatMap((m) => m.chapters || [])[0]?.id ===
                        activeChapter.id
                      }
                    >
                      <ChevronLeft size={16} /> Previous
                    </button>
                    {!activeChapter.is_completed && course.is_enrolled && (
                      <button className="btn-complete" onClick={handleMarkComplete}>
                        <Check size={16} /> Mark Complete
                      </button>
                    )}
                    {activeChapter.is_completed && (
                      <span className="completed-label">
                        <CheckCircle2 size={16} /> Completed
                      </span>
                    )}
                    <button
                      className="btn-nav"
                      onClick={() => navigateChapter('next')}
                      disabled={
                        (course.modules || [])
                          .flatMap((m) => m.chapters || [])
                          .slice(-1)[0]?.id === activeChapter.id
                      }
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                  {activeChapter.transcript && (
                    <div className="lesson-transcript">
                      <h4>Transcript</h4>
                      <p>{activeChapter.transcript}</p>
                    </div>
                  )}
                  {((activeChapter.resource_links || []).filter(Boolean).length > 0 ||
                    (activeChapter.resource_documents || []).length > 0) && (
                    <div className="lesson-resources">
                      <h4>External Resources</h4>
                      {(activeChapter.resource_links || []).filter(Boolean).length > 0 && (
                        <div className="resource-group">
                          <h5>
                            <Globe size={14} /> Links
                          </h5>
                          <div className="resource-list">
                            {(activeChapter.resource_links || [])
                              .filter(Boolean)
                              .map((link, index) => (
                                <a
                                  key={`${link}-${index}`}
                                  href={link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="resource-link"
                                >
                                  <ChevronRight size={14} />
                                  {link}
                                </a>
                              ))}
                          </div>
                        </div>
                      )}
                      {(activeChapter.resource_documents || []).length > 0 && (
                        <div className="resource-group">
                          <h5>
                            <FileText size={14} /> Documents
                          </h5>
                          <div className="resource-list">
                            {(activeChapter.resource_documents || []).map((document, index) => (
                                <a
                                  key={`${document.id}-${index}`}
                                  href={document.file}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="resource-link"
                                >
                                  <ChevronRight size={14} />
                                  {document.original_name || document.file.split('/').pop() || 'Document'}
                                </a>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="player-sidebar">
                <h4>Course Content</h4>
                <div className="player-curriculum">
                  {(course.modules || []).map((module) => (
                    <div key={module.id} className="player-module">
                      <div className="player-module-title">{module.title}</div>
                      {(module.chapters || []).map((chapter) => {
                        const isLocked = chapter.is_locked && !chapter.is_preview;
                        const isActive = activeChapter?.id === chapter.id;
                        return (
                          <button
                            key={chapter.id}
                            className={`player-chapter ${isActive ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                            onClick={() => {
                              if (!isLocked) setActiveChapter(chapter);
                            }}
                            disabled={isLocked}
                          >
                            {chapter.is_completed ? (
                              <CheckCircle2 size={14} className="completed-icon" />
                            ) : isLocked ? (
                              <Lock size={14} />
                            ) : (
                              <PlayCircle size={14} />
                            )}
                            <span>{chapter.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quiz Modal Dialog */}
      {showQuizModal && activeChapter && normalizedQuizQuestions.length > 0 && (
        <div style={quizModalStyles.backdrop} onClick={() => setShowQuizModal(false)}>
          <div style={quizModalStyles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={quizModalStyles.header}>
              <h2 style={quizModalStyles.title}>🎯 Lesson Quiz</h2>
              <button 
                onClick={() => {
                  setShowQuizModal(false);
                  resetQuiz();
                }}
                style={quizModalStyles.closeBtn}
              >
                <X size={24} color="#94a3b8" />
              </button>
            </div>

            <div style={quizModalStyles.content}>
              <p style={quizModalStyles.subtitle}>
                {normalizedQuizQuestions.length} question{normalizedQuizQuestions.length !== 1 ? 's' : ''} • Complete this quiz to review what you learned
              </p>

              {normalizedQuizQuestions.map((question, questionIndex) => (
                <div key={questionIndex} style={quizModalStyles.questionBlock}>
                  <p style={quizModalStyles.questionText}>
                    <span style={quizModalStyles.questionNumber}>{questionIndex + 1}.</span> {question.question}
                  </p>

                  {(question.type === 'single_choice' || question.type === 'multiple_select') && (
                    <div style={quizModalStyles.optionsContainer}>
                      {question.options.map((option, optionIndex) => (
                        <label key={optionIndex} style={quizModalStyles.optionLabel}>
                          <input
                            type={question.type === 'single_choice' ? 'radio' : 'checkbox'}
                            name={`quiz-question-${questionIndex}`}
                            checked={
                              question.type === 'single_choice'
                                ? Number(quizAnswers[questionIndex]) === optionIndex
                                : Array.isArray(quizAnswers[questionIndex]) &&
                                  (quizAnswers[questionIndex] as number[]).includes(optionIndex)
                            }
                            onChange={() => {
                              if (question.type === 'single_choice') {
                                setQuizAnswers((prev) => ({
                                  ...prev,
                                  [questionIndex]: optionIndex,
                                }));
                                return;
                              }
                              toggleMultipleAnswer(questionIndex, optionIndex);
                            }}
                            style={quizModalStyles.inputCheckbox}
                          />
                          <span style={quizModalStyles.optionText}>{option}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {question.type === 'true_false' && (
                    <div style={quizModalStyles.optionsContainer}>
                      <label style={quizModalStyles.optionLabel}>
                        <input
                          type="radio"
                          name={`quiz-question-${questionIndex}`}
                          checked={quizAnswers[questionIndex] === true}
                          onChange={() =>
                            setQuizAnswers((prev) => ({
                              ...prev,
                              [questionIndex]: true,
                            }))
                          }
                          style={quizModalStyles.inputCheckbox}
                        />
                        <span style={quizModalStyles.optionText}>True</span>
                      </label>
                      <label style={quizModalStyles.optionLabel}>
                        <input
                          type="radio"
                          name={`quiz-question-${questionIndex}`}
                          checked={quizAnswers[questionIndex] === false}
                          onChange={() =>
                            setQuizAnswers((prev) => ({
                              ...prev,
                              [questionIndex]: false,
                            }))
                          }
                          style={quizModalStyles.inputCheckbox}
                        />
                        <span style={quizModalStyles.optionText}>False</span>
                      </label>
                    </div>
                  )}

                  {question.type === 'short_answer' && (
                    <div>
                      <input
                        type="text"
                        value={String(quizAnswers[questionIndex] || '')}
                        onChange={(e) =>
                          setQuizAnswers((prev) => ({
                            ...prev,
                            [questionIndex]: e.target.value,
                          }))
                        }
                        placeholder="Type your answer..."
                        style={quizModalStyles.shortAnswerInput}
                      />
                    </div>
                  )}

                  {quizSubmitted && (
                    (() => {
                      const isCorrect =
                        question.type === 'single_choice'
                          ? Number(quizAnswers[questionIndex]) === Number(question.correct_option)
                          : question.type === 'multiple_select'
                            ? areSameSelections(
                                Array.isArray(quizAnswers[questionIndex])
                                  ? (quizAnswers[questionIndex] as number[])
                                  : [],
                                question.correct_options || []
                              )
                            : question.type === 'true_false'
                              ? typeof quizAnswers[questionIndex] === 'boolean' &&
                                (quizAnswers[questionIndex] as boolean) === Boolean(question.correct_boolean)
                              : String(quizAnswers[questionIndex] || '')
                                  .trim()
                                  .toLowerCase() ===
                                String(question.correct_answer || '')
                                  .trim()
                                  .toLowerCase();

                      const correctAnswerText =
                        question.type === 'single_choice'
                          ? question.options[Number(question.correct_option) || 0]
                          : question.type === 'multiple_select'
                            ? (question.correct_options || [])
                                .map((idx) => question.options[idx])
                                .filter(Boolean)
                                .join(', ')
                            : question.type === 'true_false'
                              ? question.correct_boolean
                                ? 'True'
                                : 'False'
                              : question.correct_answer || '';

                      return (
                        <p style={{
                          ...quizModalStyles.feedback,
                          ...(isCorrect ? quizModalStyles.feedbackCorrect : quizModalStyles.feedbackIncorrect)
                        }}>
                          <span style={{ fontWeight: '600' }}>
                            {isCorrect ? '✓ Correct' : '✗ Incorrect'}
                          </span>
                          {!isCorrect && ` — Correct answer: ${correctAnswerText}`}
                          {question.explanation && ` • ${question.explanation}`}
                        </p>
                      );
                    })()
                  )}
                </div>
              ))}
            </div>

            <div style={quizModalStyles.footer}>
              <button
                onClick={() => {
                  setShowQuizModal(false);
                  resetQuiz();
                }}
                style={quizModalStyles.btnCancel}
              >
                Close
              </button>
              {!quizSubmitted ? (
                <button onClick={submitQuiz} style={quizModalStyles.btnSubmit}>
                  Submit Quiz
                </button>
              ) : (
                <div style={quizModalStyles.scoreDisplay}>
                  Score: <span style={quizModalStyles.scoreValue}>{quizScore?.correct}/{quizScore?.total}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{previewStyles}</style>
    </div>
  );
};

const quizModalStyles: { [key: string]: React.CSSProperties } = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 17, 25, 0.7)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    animation: 'fadeIn 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  modal: {
    background: '#ffffff',
    borderRadius: '16px',
    boxShadow: '0 20px 60px rgba(15, 17, 25, 0.3)',
    width: '90%',
    maxWidth: '700px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    animation: 'scaleIn 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '24px',
    borderBottom: '1px solid #e2e8f0',
  },
  title: {
    margin: 0,
    fontSize: '24px',
    fontWeight: '700',
    color: '#0f1119',
    fontFamily: "var(--font-display)",
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    padding: 0,
  },
  content: {
    flex: 1,
    overflowY: 'auto' as any,
    padding: '24px',
  },
  subtitle: {
    margin: '0 0 24px 0',
    fontSize: '14px',
    color: '#64748b',
    fontWeight: '500',
  },
  questionBlock: {
    marginBottom: '28px',
    paddingBottom: '24px',
    borderBottom: '1px solid #f0f0f0',
  },
  questionNumber: {
    fontWeight: '700',
    color: '#14b8a6',
    marginRight: '4px',
  },
  questionText: {
    margin: '0 0 16px 0',
    fontSize: '15px',
    fontWeight: '600',
    color: '#0f1119',
    lineHeight: '1.5',
  },
  optionsContainer: {
    display: 'flex',
    flexDirection: 'column' as any,
    gap: '12px',
    marginBottom: '12px',
  },
  optionLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 14px',
    background: '#f8f9fa',
    border: '1.5px solid #e2e8f0',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    fontSize: '14px',
  },
  inputCheckbox: {
    width: '18px',
    height: '18px',
    cursor: 'pointer',
    accentColor: '#14b8a6',
  },
  optionText: {
    color: '#0f1119',
    fontSize: '14px',
    fontWeight: '500',
  },
  shortAnswerInput: {
    width: '100%',
    padding: '12px 14px',
    border: '1.5px solid #e2e8f0',
    borderRadius: '8px',
    fontSize: '14px',
    fontFamily: 'var(--font-body)',
    color: '#0f1119',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  feedback: {
    marginTop: '12px',
    padding: '12px 14px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '500',
    lineHeight: '1.4',
  },
  feedbackCorrect: {
    background: 'rgba(16, 185, 129, 0.1)',
    color: '#059669',
  },
  feedbackIncorrect: {
    background: 'rgba(239, 68, 68, 0.1)',
    color: '#dc2626',
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '12px',
    padding: '20px 24px',
    borderTop: '1px solid #e2e8f0',
    background: '#f8f9fa',
  },
  btnCancel: {
    padding: '10px 20px',
    background: 'transparent',
    border: '1.5px solid #e2e8f0',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#0f1119',
    cursor: 'pointer',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  btnSubmit: {
    padding: '10px 24px',
    background: 'linear-gradient(135deg, #14b8a6 0%, #8b5cf6 100%)',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    color: 'white',
    cursor: 'pointer',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: '0 4px 12px rgba(20, 184, 166, 0.25)',
  },
  scoreDisplay: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#0f1119',
    padding: '10px 20px',
    background: 'rgba(20, 184, 166, 0.1)',
    borderRadius: '8px',
  },
  scoreValue: {
    color: '#14b8a6',
    fontWeight: '700',
  },
};

const previewStyles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap');

.preview-layout {
  display: flex;
  min-height: 100vh;
  background: linear-gradient(135deg, #faf9f7 0%, #f5f3ef 100%);
}

.preview-main {
  flex: 1;
  margin-left: 280px;
  padding: 24px 32px;
}

.preview-loading,
.preview-not-found {
  min-height: 60vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.spin {
  animation: spin 1s linear infinite;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* HEADER */
/* ─────────────────────────────────────────────────────────────────────────── */
.course-header {
  margin-bottom: 28px;
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  background: transparent;
  border: none;
  color: #6b6572;
  font-size: 14px;
  cursor: pointer;
  margin-bottom: 16px;
  border-radius: 8px;
  transition: all 0.15s ease;
}

.back-btn:hover {
  background: rgba(0,0,0,0.05);
  color: #1a1a2e;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
}

.category-badge {
  display: inline-block;
  padding: 4px 12px;
  background: rgba(224, 122, 95, 0.1);
  color: #e07a5f;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 8px;
}

.header-text h1 {
  font-family: 'DM Sans', sans-serif;
  font-size: 32px;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0 0 8px;
  line-height: 1.2;
}

.header-text .subtitle {
  color: #6b6572;
  font-size: 16px;
  margin: 0 0 12px;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  margin-bottom: 12px;
}

.meta-row span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: #6b6572;
}

.meta-row .rating {
  color: #1a1a2e;
  font-weight: 600;
}

.meta-row .rating svg {
  color: #f2cc8f;
}

.meta-row .level {
  padding: 3px 10px;
  border-radius: 6px;
  font-weight: 600;
  font-size: 11px;
  text-transform: uppercase;
}

.meta-row .level.beginner {
  background: rgba(82, 183, 136, 0.1);
  color: #52b788;
}

.meta-row .level.intermediate {
  background: rgba(97, 132, 216, 0.1);
  color: #6184d8;
}

.meta-row .level.advanced {
  background: rgba(224, 122, 95, 0.1);
  color: #e07a5f;
}

.instructor {
  font-size: 14px;
  color: #6b6572;
  margin: 0;
}

.instructor strong {
  color: #1a1a2e;
}

.header-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex-shrink: 0;
  width: 280px;
}

.header-actions-stack {
  display: grid;
  gap: 10px;
}

.btn-enroll,
.btn-continue,
.btn-edit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 24px;
  border-radius: 12px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.btn-enroll {
  background: linear-gradient(135deg, #e07a5f 0%, #c76a52 100%);
  color: white;
  box-shadow: 0 4px 16px rgba(224, 122, 95, 0.3);
}

.btn-enroll:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(224, 122, 95, 0.4);
}

.btn-continue {
  background: #1a1a2e;
  color: white;
}

.btn-continue:hover {
  background: #2d2d44;
}

.btn-edit {
  background: white;
  color: #1a1a2e;
  border: 1px solid #e0dcd6;
}

.btn-edit:hover {
  border-color: #c5c0b8;
}

.course-rating-panel {
  border: 1px solid #e4ddd5;
  border-radius: 12px;
  padding: 10px 12px;
  background: #fff;
}

.course-rating-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.course-rating-head span {
  font-size: 12px;
  font-weight: 700;
  color: #1a1a2e;
}

.course-rating-head small {
  color: #8b8492;
  font-size: 11px;
}

.course-rating-stars {
  display: inline-flex;
  gap: 6px;
}

.rating-star-btn {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 1px solid #ddd5cb;
  background: #fff;
  color: #b9b1a8;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.rating-star-btn:hover:not(:disabled),
.rating-star-btn.active {
  border-color: #e07a5f;
  color: #e07a5f;
  background: #fff6f3;
}

.rating-star-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.rating-lock-text {
  margin: 8px 0 0;
  font-size: 11px;
  color: #8b8492;
  line-height: 1.45;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* CONTENT GRID */
/* ─────────────────────────────────────────────────────────────────────────── */
.content-grid {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 28px;
  align-items: start;
}

.content-left {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.card {
  background: white;
  border: 1px solid #e8e4df;
  border-radius: 18px;
  padding: 24px;
}

.card h2 {
  font-family: 'DM Sans', sans-serif;
  font-size: 18px;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0 0 16px;
}

/* Learn Card */
.learn-card {
  background: linear-gradient(135deg, #faf9f7 0%, #fff 100%);
  border: 1px solid #e8e4df;
}

.learn-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.learn-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 14px;
  color: #3b3543;
}

.learn-item svg {
  color: #52b788;
  flex-shrink: 0;
  margin-top: 2px;
}

/* Requirements */
.requirements-list {
  margin: 0;
  padding-left: 20px;
  color: #3b3543;
  font-size: 14px;
  line-height: 1.8;
}

/* Description */
.description {
  color: #3b3543;
  font-size: 14px;
  line-height: 1.7;
  margin: 0;
}

/* Curriculum */
.curriculum-card {
  padding: 0;
  overflow: hidden;
}

.curriculum-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid #f0ebe5;
}

.curriculum-header h2 {
  margin: 0;
}

.curriculum-meta {
  font-size: 13px;
  color: #6b6572;
}

.curriculum-list {
  max-height: 500px;
  overflow-y: auto;
}

.module-item {
  border-bottom: 1px solid #f0ebe5;
}

.module-item:last-child {
  border-bottom: none;
}

.module-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 16px 24px;
  background: #faf9f7;
  border: none;
  cursor: pointer;
  transition: background 0.15s ease;
}

.module-header:hover {
  background: #f5f3ef;
}

.module-left {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #1a1a2e;
}

.module-title {
  font-weight: 600;
  font-size: 14px;
}

.module-count {
  font-size: 12px;
  color: #9a948c;
}

.chapter-list {
  background: white;
}

.chapter-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 14px 24px 14px 48px;
  background: transparent;
  border: none;
  border-top: 1px solid #f7f4f0;
  cursor: pointer;
  transition: all 0.15s ease;
  text-align: left;
}

.chapter-item:hover:not(.locked) {
  background: #faf9f7;
}

.chapter-item.active {
  background: rgba(224, 122, 95, 0.08);
}

.chapter-item.locked {
  opacity: 0.6;
  cursor: not-allowed;
}

.chapter-left {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #3b3543;
  font-size: 14px;
}

.chapter-left svg {
  color: #9a948c;
}

.chapter-left .completed-icon {
  color: #52b788;
}

.chapter-left .lock-icon {
  color: #c5c0b8;
}

.chapter-title {
  flex: 1;
}

.preview-badge {
  padding: 2px 8px;
  background: rgba(224, 122, 95, 0.1);
  color: #e07a5f;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
}

.chapter-duration {
  font-size: 12px;
  color: #9a948c;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* SIDEBAR */
/* ─────────────────────────────────────────────────────────────────────────── */
.content-right {
  position: sticky;
  top: 24px;
}

.sidebar-card {
  background: white;
  border: 1px solid #e8e4df;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 4px 24px rgba(26, 26, 46, 0.06);
}

.sidebar-thumbnail {
  position: relative;
  aspect-ratio: 16/9;
  background: #f0ebe5;
}

.sidebar-thumbnail img {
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
  color: #9a948c;
}

.play-overlay {
  position: absolute;
  inset: 0;
  background: rgba(26, 26, 46, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  cursor: pointer;
  color: white;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.sidebar-thumbnail:hover .play-overlay {
  opacity: 1;
}

.sidebar-content {
  padding: 20px;
}

.btn-enroll-sidebar,
.btn-continue-sidebar,
.btn-edit-sidebar {
  width: 100%;
  padding: 14px;
  border-radius: 12px;
  font-weight: 600;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: none;
  margin-bottom: 16px;
}

.btn-enroll-sidebar {
  background: linear-gradient(135deg, #e07a5f 0%, #c76a52 100%);
  color: white;
}

.btn-enroll-sidebar:hover {
  opacity: 0.9;
}

.btn-continue-sidebar {
  background: #1a1a2e;
  color: white;
}

.btn-continue-sidebar:hover {
  background: #2d2d44;
}

.btn-edit-sidebar {
  background: white;
  color: #1a1a2e;
  border: 1px solid #e0dcd6;
}

.sidebar-stats {
  display: grid;
  gap: 12px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: #6b6572;
}

.stat-item svg {
  color: #9a948c;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* VIDEO PLAYER MODAL */
/* ─────────────────────────────────────────────────────────────────────────── */
.player-overlay {
  position: fixed;
  inset: 0;
  background: rgba(26, 26, 46, 0.95);
  z-index: 1000;
  display: flex;
  align-items: stretch;
}

.player-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  max-width: 100%;
  margin-left: 280px;
}

.player-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 24px;
  background: rgba(255,255,255,0.05);
  border-bottom: 1px solid rgba(255,255,255,0.1);
}

.close-player {
  background: rgba(255,255,255,0.1);
  border: none;
  color: white;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s ease;
}

.close-player:hover {
  background: rgba(255,255,255,0.2);
}

.player-header h3 {
  color: white;
  font-family: 'DM Sans', sans-serif;
  font-size: 16px;
  font-weight: 600;
  margin: 0;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.player-content {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 320px;
  overflow: hidden;
}

.player-main {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.video-container {
  flex: 1;
  background: #000;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
}

.video-player {
  width: 100%;
  height: 100%;
  max-height: calc(100vh - 220px);
  object-fit: contain;
}

.video-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: #6b6572;
}

.article-content {
  width: 100%;
  max-width: 800px;
  padding: 40px;
  color: white;
  overflow-y: auto;
}

.article-content h2 {
  font-family: 'DM Sans', sans-serif;
  font-size: 28px;
  margin: 0 0 24px;
}

.article-text {
  font-size: 16px;
  line-height: 1.8;
  color: rgba(255,255,255,0.85);
  white-space: pre-wrap;
}

.lesson-info {
  padding: 20px 24px;
  background: rgba(255,255,255,0.03);
  border-top: 1px solid rgba(255,255,255,0.1);
}

.lesson-info h2 {
  font-family: 'DM Sans', sans-serif;
  font-size: 18px;
  color: white;
  margin: 0 0 8px;
}

.lesson-info p {
  color: rgba(255,255,255,0.6);
  font-size: 14px;
  margin: 0 0 16px;
}

.lesson-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.lesson-transcript,
.lesson-resources,
.lesson-quiz-locked,
.lesson-quiz {
  margin-top: 18px;
  padding: 14px;
  border-radius: 12px;
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.12);
}

.lesson-transcript h4,
.lesson-resources h4,
.lesson-quiz-locked h4,
.lesson-quiz h4 {
  margin: 0 0 10px;
  color: #f4f3f7;
  font-size: 14px;
  font-weight: 700;
}

.lesson-quiz-locked p {
  margin: 0;
  font-size: 13px;
  color: rgba(255,255,255,0.75);
}

.lesson-transcript p {
  margin: 0;
  color: rgba(255,255,255,0.78);
  line-height: 1.7;
  white-space: pre-wrap;
}

.resource-group + .resource-group {
  margin-top: 10px;
}

.resource-group h5 {
  margin: 0 0 8px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: rgba(255,255,255,0.88);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.resource-list {
  display: grid;
  gap: 6px;
}

.resource-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: rgba(255,255,255,0.76);
  font-size: 13px;
  text-decoration: none;
}

.resource-link:hover {
  color: #fff;
  text-decoration: underline;
}

.lesson-quiz-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.lesson-quiz-head span {
  color: rgba(255,255,255,0.55);
  font-size: 12px;
}

.quiz-question-block {
  padding: 10px 0 12px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
}

.quiz-question-block:last-of-type {
  border-bottom: none;
}

.quiz-question-title {
  margin: 0 0 8px;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
}

.quiz-options {
  display: grid;
  gap: 8px;
}

.quiz-option {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255,255,255,0.82);
  font-size: 13px;
}

.quiz-option input {
  accent-color: #e07a5f;
}

.quiz-short-answer input {
  width: 100%;
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.25);
  background: rgba(255,255,255,0.1);
  color: #fff;
  padding: 10px 12px;
  outline: none;
}

.quiz-short-answer input::placeholder {
  color: rgba(255,255,255,0.45);
}

.quiz-feedback {
  margin: 8px 0 0;
  font-size: 12px;
  font-weight: 600;
}

.quiz-feedback.correct {
  color: #52b788;
}

.quiz-feedback.incorrect {
  color: #f2cc8f;
}

.quiz-empty-message {
  margin: 0;
  color: rgba(255,255,255,0.7);
  font-size: 13px;
}

.lesson-quiz-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}

.quiz-score {
  color: #f2cc8f;
  font-size: 13px;
  font-weight: 700;
}

.btn-nav {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background: rgba(255,255,255,0.1);
  border: none;
  border-radius: 10px;
  color: white;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s ease;
}

.btn-nav:hover:not(:disabled) {
  background: rgba(255,255,255,0.2);
}

.btn-nav:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.btn-complete {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  background: #52b788;
  border: none;
  border-radius: 10px;
  color: white;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease;
}

.btn-complete:hover {
  background: #40916c;
}

.completed-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background: rgba(82, 183, 136, 0.2);
  border-radius: 10px;
  color: #52b788;
  font-size: 13px;
  font-weight: 600;
}

.player-sidebar {
  background: rgba(255,255,255,0.03);
  border-left: 1px solid rgba(255,255,255,0.1);
  overflow-y: auto;
  padding: 20px 0;
}

.player-sidebar h4 {
  color: white;
  font-family: 'DM Sans', sans-serif;
  font-size: 14px;
  font-weight: 600;
  margin: 0 20px 16px;
}

.player-curriculum {
  display: flex;
  flex-direction: column;
}

.player-module {
  margin-bottom: 8px;
}

.player-module-title {
  padding: 10px 20px;
  color: rgba(255,255,255,0.5);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.player-chapter {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px 20px;
  background: transparent;
  border: none;
  color: rgba(255,255,255,0.7);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  transition: all 0.15s ease;
}

.player-chapter:hover:not(.locked) {
  background: rgba(255,255,255,0.05);
  color: white;
}

.player-chapter.active {
  background: rgba(224, 122, 95, 0.15);
  color: #e07a5f;
}

.player-chapter.locked {
  opacity: 0.4;
  cursor: not-allowed;
}

.player-chapter .completed-icon {
  color: #52b788;
}

.player-chapter span {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* RESPONSIVE */
/* ─────────────────────────────────────────────────────────────────────────── */
@media (max-width: 1200px) {
  .content-grid {
    grid-template-columns: 1fr;
  }
  
  .content-right {
    position: static;
    order: -1;
  }
  
  .sidebar-card {
    max-width: 400px;
  }
}

@media (max-width: 1024px) {
  .preview-main {
    margin-left: 0;
    padding: 20px;
  }
  
  .player-container {
    margin-left: 0;
  }
  
  .player-content {
    grid-template-columns: 1fr;
  }
  
  .player-sidebar {
    display: none;
  }
  
  .header-content {
    flex-direction: column;
  }

  .header-actions {
    width: 100%;
  }
  
  .learn-grid {
    grid-template-columns: 1fr;
  }
}
`;

export default CoursePreview;
