export interface User {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: 'admin' | 'instructor' | 'student';
  phone?: string;
  avatar?: string;
  bio?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
}

export interface Course {
  id: number;
  title: string;
  subtitle?: string;
  slug: string;
  description: string;
  instructor: User;
  category?: Category;
  thumbnail?: string;
  promo_video_url?: string;
  difficulty_level?: 'beginner' | 'intermediate' | 'advanced';
  language?: string;
  tags?: string[];
  what_you_will_learn?: string[];
  requirements?: string[];
  target_audience?: string;
  status?: 'draft' | 'published';
  average_rating?: number;
  max_students: number;
  enrolled_count: number;
  total_duration_minutes?: number;
  total_lessons?: number;
  progress_percent?: number;
  last_accessed_lesson_id?: number | null;
  is_full: boolean;
  is_enrolled?: boolean;
  modules?: CourseModule[];
}

export interface CourseModule {
  id: number;
  course: number;
  title: string;
  description?: string;
  order: number;
  chapters: CourseChapter[];
}

export interface CourseChapter {
  id: number;
  module: number;
  title: string;
  description?: string;
  content_type: 'video' | 'article' | 'quiz';
  video_url?: string;
  text_content?: string;
  duration_minutes: number;
  is_preview: boolean;
  is_completed?: boolean;
  is_locked?: boolean;
  last_position_seconds?: number;
  order: number;
}
