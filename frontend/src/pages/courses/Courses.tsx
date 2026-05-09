import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Select from '../../components/ui/Select';
import { categoryAPI, courseAPI } from '../../services/api';
import { Course } from '../../types';
import { Search, Star, Users, Clock, Loader2, ArrowUpRight, PlayCircle, BookmarkPlus } from 'lucide-react';
import { getStoredUser } from '../../utils/storage';

const Courses: React.FC = () => {
  const navigate = useNavigate();
  const user = getStoredUser<any>();
  const isStudent = user?.role === 'student';

  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Array<{ id: number; name: string; slug: string }>>([]);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ category: 'all', difficulty: 'all', language: 'all', sort: 'newest' });

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.q = search.trim();
      if (filters.category !== 'all') params.category = filters.category;
      if (filters.difficulty !== 'all') params.difficulty = filters.difficulty;
      if (filters.language !== 'all') params.language = filters.language;
      params.sort = filters.sort;
      const res = await courseAPI.list(params);
      setCourses(res.data.results || res.data || []);
    } catch (e) {
      console.error('Failed loading courses', e);
    } finally {
      setLoading(false);
    }
  }, [search, filters]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchCourses();
    }, 300);
    return () => clearTimeout(t);
  }, [fetchCourses]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await categoryAPI.list();
        const list = res.data.results || res.data || [];
        setCategories(list);
      } catch (e) {
        console.error('Failed loading categories', e);
      }
    };
    fetchCategories();
  }, []);

  const categoryOptions = useMemo(
    () => [
      { value: 'all', label: 'All Categories' },
      ...categories.map((category) => ({ value: category.slug, label: category.name })),
    ],
    [categories],
  );
  
  const languageOptions = useMemo(
    () => [
      { value: 'all', label: 'All Languages' },
      ...Array.from(new Set(courses.map((c: any) => c.language).filter(Boolean)))
        .map(lang => ({ value: lang as string, label: lang as string }))
    ],
    [courses],
  );

  const difficultyOptions = [
    { value: 'all', label: 'All Levels' },
    { value: 'beginner', label: 'Beginner' },
    { value: 'intermediate', label: 'Intermediate' },
    { value: 'advanced', label: 'Advanced' },
  ];

  const sortOptions = [
    { value: 'popular', label: 'Most Popular' },
    { value: 'newest', label: 'Newest' },
    { value: 'highest_rated', label: 'Highest Rated' },
  ];

  const onEnroll = async (courseId: number) => {
    try {
      await courseAPI.enroll(courseId);
      setCourses((prev) => prev.map((c: any) => (c.id === courseId ? { ...c, is_enrolled: true, enrolled_count: (c.enrolled_count || 0) + 1 } : c)));
      navigate(`/learning/${courseId}`);
    } catch (e) {
      console.error('Enroll failed', e);
    }
  };

  const renderCard = (course: any) => (
    <article key={course.id} className="course-card">
      <div className="course-thumb">
        {course.thumbnail ? (
          <img src={course.thumbnail} alt={course.title} />
        ) : (
          <div className="thumb-placeholder">
            <span>Course</span>
          </div>
        )}
        <div className="thumb-overlay">
          <button className="preview-btn" onClick={() => navigate(`/courses/${course.id}`)}>
            Preview
          </button>
        </div>
      </div>
      <div className="course-body">
        <div className="badge-row">
          <span className="difficulty-badge">{course.difficulty_level || 'beginner'}</span>
          <span className="language-tag">{course.language || 'English'}</span>
        </div>
        <h3 className="course-title">{course.title}</h3>
        <p className="course-subtitle">{course.subtitle || (course.description || '').slice(0, 80)}</p>
        <div className="meta-row">
          <span className="meta-item"><Users size={13} /> {course.enrolled_count || 0}</span>
          <span className="meta-item"><Clock size={13} /> {course.total_duration_minutes || 0} min</span>
          <span className="meta-item"><Star size={13} /> {course.average_rating || 0}</span>
        </div>
        <div className="card-actions">
          <button className="btn-secondary action-outline" onClick={() => navigate(`/courses/${course.id}`)}>
            <ArrowUpRight size={14} />
            Overview
          </button>
          {isStudent ? (
            course.is_enrolled ? (
              <button
                className="btn-primary action-solid"
                onClick={() => navigate(`/learning/${course.id}?player=1`)}
              >
                <PlayCircle size={14} />
                Resume Learning
              </button>
            ) : (
              <button className="btn-primary action-solid" onClick={() => onEnroll(course.id)}>
                <BookmarkPlus size={14} />
                Enroll Now
              </button>
            )
          ) : (
            <button className="btn-primary action-solid" onClick={() => navigate('/instructor/courses')}>
              <PlayCircle size={14} />
              Open Studio
            </button>
          )}
        </div>
      </div>
    </article>
  );

  return (
    <div className="courses-layout">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        
        .courses-layout {
          display: flex;
          min-height: 100vh;
          background: linear-gradient(180deg, #fdfcfa 0%, #f8f6f3 100%);
        }
        
        .courses-main {
          flex: 1;
          margin-left: 280px;
          padding: 32px 40px;
        }
        
        .courses-header {
          margin-bottom: 32px;
        }
        
        .courses-header h1 {
          margin: 0;
          font-family: 'DM Sans', sans-serif;
          font-size: 32px;
          font-weight: 700;
          color: #1a1a2e;
          letter-spacing: -0.02em;
        }
        
        .courses-header p {
          margin-top: 8px;
          color: #6b6572;
          font-family: 'DM Sans', sans-serif;
          font-size: 15px;
        }
        
        /* Search & Filters Panel */
        .filter-panel {
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.06);
          border-radius: 20px;
          padding: 20px 24px;
          margin-bottom: 32px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
        }
        
        .search-container {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0;
          background: transparent;
          border: none;
          border-radius: 0;
          margin-bottom: 16px;
          transition: color 0.25s ease;
        }
        
        .search-container:focus-within {
          background: transparent;
          border: none;
          box-shadow: none;
        }
        
        .search-container svg {
          color: #9a948c;
          flex-shrink: 0;
        }
        
        .search-input {
          flex: 1;
          border: none;
          outline: none;
          background: transparent;
          font-size: 14px;
          font-family: 'DM Sans', sans-serif;
          color: #1a1a2e;
        }
        
        .search-input::placeholder {
          color: #9a948c;
        }
        
        .filter-row {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        
        /* Loading */
        .loading-container {
          min-height: 50vh;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .loading-container svg {
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        /* Section */
        .courses-section {
          margin-bottom: 24px;
        }
        
        .section-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
        }
        
        .section-header h2 {
          margin: 0;
          font-family: 'DM Sans', sans-serif;
          font-size: 22px;
          font-weight: 600;
          color: #1a1a2e;
        }
        
        .results-count {
          font-size: 14px;
          color: #6b6572;
          font-family: 'DM Sans', sans-serif;
          background: #f5f3f0;
          padding: 6px 14px;
          border-radius: 20px;
        }
        
        /* Course Grid */
        .courses-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
          gap: 24px;
        }
        
        /* Course Card */
        .course-card {
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.06);
          border-radius: 20px;
          overflow: hidden;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
        }
        
        .course-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.1);
          border-color: rgba(224, 122, 95, 0.2);
        }
        
        .course-thumb {
          position: relative;
          height: 180px;
          background: linear-gradient(135deg, #f4eee7 0%, #e8e0d5 100%);
          overflow: hidden;
        }
        
        .course-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.4s ease;
        }
        
        .course-card:hover .course-thumb img {
          transform: scale(1.05);
        }
        
        .thumb-placeholder {
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #9a948c;
          font-weight: 600;
          font-family: 'DM Sans', sans-serif;
          font-size: 16px;
        }
        
        .thumb-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(to top, rgba(26, 26, 46, 0.8) 0%, transparent 60%);
          opacity: 0;
          transition: opacity 0.3s ease;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding-bottom: 20px;
        }
        
        .course-card:hover .thumb-overlay {
          opacity: 1;
        }
        
        .preview-btn {
          padding: 10px 24px;
          background: rgba(255, 255, 255, 0.95);
          border: none;
          border-radius: 10px;
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          font-weight: 600;
          color: #1a1a2e;
          cursor: pointer;
          transform: translateY(10px);
          transition: all 0.3s ease;
        }
        
        .course-card:hover .preview-btn {
          transform: translateY(0);
        }
        
        .preview-btn:hover {
          background: #ffffff;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        
        .course-body {
          padding: 20px;
        }
        
        .badge-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        
        .difficulty-badge {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #e07a5f;
          background: linear-gradient(135deg, rgba(224, 122, 95, 0.12) 0%, rgba(224, 122, 95, 0.06) 100%);
          padding: 6px 12px;
          border-radius: 8px;
          font-weight: 700;
          font-family: 'DM Sans', sans-serif;
        }
        
        .language-tag {
          font-size: 12px;
          color: #6b6572;
          font-family: 'DM Sans', sans-serif;
        }
        
        .course-title {
          margin: 0;
          color: #1a1a2e;
          font-family: 'DM Sans', sans-serif;
          font-size: 18px;
          font-weight: 600;
          line-height: 1.35;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        
        .course-subtitle {
          margin-top: 8px;
          color: #6b6572;
          font-size: 13px;
          font-family: 'DM Sans', sans-serif;
          line-height: 1.5;
          min-height: 40px;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        
        .meta-row {
          display: flex;
          gap: 16px;
          margin-top: 14px;
          padding-top: 14px;
          border-top: 1px solid #f0ebe5;
        }
        
        .meta-item {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          color: #6b6572;
          font-size: 12px;
          font-family: 'DM Sans', sans-serif;
        }
        
        .meta-item svg {
          color: #9a948c;
        }
        
        .card-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-top: 16px;
        }
        
        .btn-primary, .btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 12px 16px;
          border-radius: 12px;
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .btn-primary {
          background: linear-gradient(135deg, #1a1a2e 0%, #2d2d44 100%);
          color: #ffffff;
          border: none;
          box-shadow: 0 4px 12px rgba(26, 26, 46, 0.2);
        }
        
        .btn-primary:hover {
          background: linear-gradient(135deg, #2d2d44 0%, #1a1a2e 100%);
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(26, 26, 46, 0.3);
        }
        
        .btn-secondary {
          background: #ffffff;
          color: #1a1a2e;
          border: 1px solid rgba(0, 0, 0, 0.1);
        }
        
        .btn-secondary:hover {
          background: #faf9f7;
          border-color: rgba(0, 0, 0, 0.15);
          transform: translateY(-2px);
        }

        .action-outline {
          border-style: dashed;
        }
        
        .empty-state {
          text-align: center;
          padding: 60px 40px;
          background: #ffffff;
          border: 1px dashed #e0dcd6;
          border-radius: 20px;
          color: #9a948c;
          font-family: 'DM Sans', sans-serif;
        }
        
        @media (max-width: 1024px) {
          .courses-main {
            margin-left: 0;
            padding: 24px;
          }
          
          .courses-grid {
            grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          }
        }
      `}</style>
      
      <main className="courses-main">
        <header className="courses-header">
          <h1>{isStudent ? 'Course Catalog' : 'Course Catalog & Discovery'}</h1>
          <p>Find high quality courses and continue your learning journey.</p>
        </header>

        <section className="filter-panel">
          <div className="search-container">
            <Search size={18} />
            <input 
              type="text"
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              placeholder="Search by title, subtitle, description..." 
              className="search-input"
            />
          </div>
          <div className="filter-row">
            <Select
              value={filters.category}
              onChange={(val) => setFilters(f => ({ ...f, category: val }))}
              options={categoryOptions}
            />
            <Select
              value={filters.difficulty}
              onChange={(val) => setFilters(f => ({ ...f, difficulty: val }))}
              options={difficultyOptions}
            />
            <Select
              value={filters.language}
              onChange={(val) => setFilters(f => ({ ...f, language: val }))}
              options={languageOptions}
            />
            <Select
              value={filters.sort}
              onChange={(val) => setFilters(f => ({ ...f, sort: val }))}
              options={sortOptions}
            />
          </div>
        </section>

        {loading ? (
          <div className="loading-container">
            <Loader2 size={40} color="#e07a5f" />
          </div>
        ) : (
          <section className="courses-section">
            <div className="section-header">
              <h2>All Courses</h2>
              <span className="results-count">{courses.length} results</span>
            </div>
            {courses.length ? (
              <div className="courses-grid">{courses.map(renderCard)}</div>
            ) : (
              <div className="empty-state">No courses match your filters.</div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};

export default Courses;
