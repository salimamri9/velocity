import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Select from '../components/ui/Select';
import { useToast } from '../components/ui/Toast';
import ConfirmModal from '../components/ui/ConfirmModal';
import { categoryAPI, courseAPI } from '../services/api';
import { getStoredUser } from '../utils/storage';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Eye,
  FileVideo,
  GripVertical,
  Image,
  Layers,
  Loader2,
  Plus,
  Save,
  Settings,
  Trash2,
  Upload,
  Video,
  X,
  FileText,
  Target,
  Users,
  Sparkles,
  Link2,
  Globe,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────
interface Chapter {
  id: number;
  title: string;
  content_type: 'video';
  duration_minutes: number;
  is_preview: boolean;
  video_file?: string;
  text_content?: string;
  transcript?: string;
  quiz_questions?: QuizQuestion[];
  resource_links?: string[];
  resource_documents?: ResourceDocument[];
  description?: string;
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
  options?: string[];
  correct_option?: number;
  correct_options?: number[];
  correct_boolean?: boolean;
  correct_answer?: string;
  explanation?: string;
}

interface Module {
  id: number;
  title: string;
  description?: string;
  order: number;
  chapters: Chapter[];
}

interface Course {
  id: number;
  title: string;
  subtitle?: string;
  description?: string;
  category?: { id: number; name: string; slug: string };
  secondary_category?: { id: number; name: string; slug: string };
  categories?: Array<{ id: number; name: string; slug: string }>;
  difficulty_level: string;
  language: string;
  what_you_will_learn: string[];
  requirements: string[];
  target_audience?: string;
  thumbnail?: string;
  promo_video_url?: string;
  status: string;
  modules: Module[];
}

// ─────────────────────────────────────────────────────────────────────────────
// STEP DEFINITIONS
// ─────────────────────────────────────────────────────────────────────────────
const STEPS = [
  { id: 1, title: 'Basics', icon: Settings, desc: 'Title & settings' },
  { id: 2, title: 'Details', icon: FileText, desc: 'Description & outcomes' },
  { id: 3, title: 'Curriculum', icon: Layers, desc: 'Modules & lessons' },
  { id: 4, title: 'Media', icon: Image, desc: 'Thumbnail & promo' },
  { id: 5, title: 'Publish', icon: Sparkles, desc: 'Review & launch' },
];

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
const InstructorCourseStudio: React.FC = () => {
  const navigate = useNavigate();
  const user = getStoredUser<{ role: string }>();
  const toast = useToast();

  // Loading & course state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [availableCategories, setAvailableCategories] = useState<Array<{ id: number; name: string; slug: string }>>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [step, setStep] = useState(1);

  // Form state for each step
  const [basic, setBasic] = useState({
    title: '',
    subtitle: '',
    category_ids: [] as string[],
    difficulty_level: 'beginner',
    language: 'English',
  });
  const [details, setDetails] = useState({
    description: '',
    what_you_will_learn: [''],
    requirements: [''],
    target_audience: '',
  });
  const [media, setMedia] = useState({
    thumbnail: null as File | null,
    promo_video_url: '',
    thumbnailPreview: '',
  });

  // Expanded module state
  const [expandedModules, setExpandedModules] = useState<Record<number, boolean>>({});

  // Local module titles for debounced editing
  const [localModuleTitles, setLocalModuleTitles] = useState<Record<number, string>>({});
  const moduleTitleTimers = useRef<Record<number, NodeJS.Timeout>>({});

  // Confirmation modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    variant?: 'danger' | 'warning' | 'info';
  }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  // Editing lesson modal
  const [editingLesson, setEditingLesson] = useState<Chapter | null>(null);
  const [newLessonModuleId, setNewLessonModuleId] = useState<number | null>(null);
  const [lessonForm, setLessonForm] = useState({
    title: '',
    content_type: 'video' as const,
    duration_minutes: 1,
    is_preview: false,
    video_file: null as File | null,
    transcript: '',
    resource_links: [''],
    resource_documents: [] as ResourceDocument[],
    resource_document_files: [] as File[],
    remove_document_ids: [] as number[],
    quiz_questions: [] as QuizQuestion[],
    description: '',
  });

  // ───────────────────────────────────────────────────────────────────────────
  // AUTH CHECK & INITIAL LOAD
  // ───────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!['instructor', 'admin'].includes(user?.role || '')) {
      navigate('/dashboard', { replace: true });
      return;
    }
    const load = async () => {
      try {
        const [coursesRes, categoriesRes] = await Promise.all([
          courseAPI.list(),
          categoryAPI.list(),
        ]);
        const list: Course[] = coursesRes.data.results || coursesRes.data || [];
        const categoryList = categoriesRes.data.results || categoriesRes.data || [];
        setCourses(list);
        setAvailableCategories(categoryList);
        // Don't auto-select - show course list first
      } catch (e) {
        console.error('Failed loading instructor courses', e);
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );
  const modules: Module[] = selectedCourse?.modules || [];

  // ───────────────────────────────────────────────────────────────────────────
  // HYDRATE FORM FROM COURSE
  // ───────────────────────────────────────────────────────────────────────────
  const hydrateFromCourse = (course: Course) => {
    const categoryIds = (course.categories && course.categories.length > 0
      ? course.categories
      : [course.category, course.secondary_category].filter(Boolean)
    ).map((category: any) => String(category.id));

    setBasic({
      title: course.title || '',
      subtitle: course.subtitle || '',
      category_ids: categoryIds.slice(0, 2),
      difficulty_level: course.difficulty_level || 'beginner',
      language: course.language || 'English',
    });
    setDetails({
      description: course.description || '',
      what_you_will_learn: course.what_you_will_learn?.length ? course.what_you_will_learn : [''],
      requirements: course.requirements?.length ? course.requirements : [''],
      target_audience: course.target_audience || '',
    });
    setMedia({
      thumbnail: null,
      promo_video_url: course.promo_video_url || '',
      thumbnailPreview: course.thumbnail || '',
    });
    // Expand all modules by default
    const expanded: Record<number, boolean> = {};
    const moduleTitles: Record<number, string> = {};
    (course.modules || []).forEach((m) => {
      expanded[m.id] = true;
      moduleTitles[m.id] = m.title;
    });
    setExpandedModules(expanded);
    setLocalModuleTitles(moduleTitles);
  };

  // ───────────────────────────────────────────────────────────────────────────
  // REFRESH COURSE DATA
  // ───────────────────────────────────────────────────────────────────────────
  const refreshCourse = useCallback(async (id: number): Promise<Course> => {
    const res = await courseAPI.get(id);
    const updated = res.data;
    setCourses((prev) => prev.map((c) => (c.id === id ? updated : c)));
    return updated;
  }, []);

  // ───────────────────────────────────────────────────────────────────────────
  // CREATE NEW COURSE
  // ───────────────────────────────────────────────────────────────────────────
  const createCourse = async () => {
    setSaving(true);
    try {
      const payload = {
        title: 'Untitled Course',
        subtitle: '',
        description: 'Course description',
        difficulty_level: 'beginner',
        language: 'English',
        status: 'draft',
      };
      const res = await courseAPI.create(payload);
      const created = res.data;
      setCourses((prev) => [created, ...prev]);
      setSelectedCourseId(created.id);
      hydrateFromCourse(created);
      setStep(1);
      toast.success('Course created', 'Start building your course curriculum');
    } catch (e) {
      console.error('Failed creating course', e);
      toast.error('Failed to create course', 'Please try again');
    } finally {
      setSaving(false);
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // SAVE CURRENT STEP
  // ───────────────────────────────────────────────────────────────────────────
  const saveCurrentStep = async (goToNext = false) => {
    if (!selectedCourseId) return;
    setSaving(true);
    try {
      if (step === 1) {
        await courseAPI.update(selectedCourseId, {
          title: basic.title,
          subtitle: basic.subtitle,
          category_ids: basic.category_ids.map(Number),
          difficulty_level: basic.difficulty_level,
          language: basic.language,
        });
      }
      if (step === 2) {
        await courseAPI.update(selectedCourseId, {
          description: details.description,
          what_you_will_learn: details.what_you_will_learn.filter(Boolean),
          requirements: details.requirements.filter(Boolean),
          target_audience: details.target_audience,
        });
      }
      if (step === 4) {
        const fd = new FormData();
        if (media.thumbnail) fd.append('thumbnail', media.thumbnail);
        if (media.promo_video_url) fd.append('promo_video_url', media.promo_video_url);
        await courseAPI.update(selectedCourseId, fd);
      }
      await refreshCourse(selectedCourseId);
      toast.success('Changes saved');
      if (goToNext) {
        setStep((prev) => Math.min(prev + 1, STEPS.length));
      }
    } catch (e) {
      console.error('Save failed', e);
      toast.error('Failed to save', 'Please try again');
    } finally {
      setSaving(false);
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // PUBLISH / UNPUBLISH
  // ───────────────────────────────────────────────────────────────────────────
  const publish = async (publishState: boolean) => {
    if (!selectedCourseId) return;
    setSaving(true);
    try {
      await courseAPI.update(selectedCourseId, { status: publishState ? 'published' : 'draft' });
      await refreshCourse(selectedCourseId);
      toast.success(publishState ? 'Course published!' : 'Course unpublished', 
        publishState ? 'Your course is now live' : 'Course moved to draft');
    } catch (e) {
      console.error('Publish failed', e);
      toast.error('Failed to update status');
    } finally {
      setSaving(false);
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // DELETE COURSE
  // ───────────────────────────────────────────────────────────────────────────
  const removeCourse = async (id: number) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Course',
      message: 'Are you sure you want to delete this course? This action cannot be undone.',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        try {
          await courseAPI.remove(id);
          const next = courses.filter((c) => c.id !== id);
          setCourses(next);
          if (selectedCourseId === id) {
            setSelectedCourseId(null);
          }
          toast.success('Course deleted');
        } catch (e) {
          console.error('Delete failed', e);
          toast.error('Failed to delete course');
        }
      },
    });
  };

  // ───────────────────────────────────────────────────────────────────────────
  // MODULE CRUD
  // ───────────────────────────────────────────────────────────────────────────
  const addModule = async () => {
    if (!selectedCourseId) return;
    setSaving(true);
    try {
      const order = modules.length + 1;
      await courseAPI.createModule({ course: selectedCourseId, title: `Section ${order}`, order });
      const updated = await refreshCourse(selectedCourseId);
      // Expand new module
      const newModule = updated.modules[updated.modules.length - 1];
      if (newModule) {
        setExpandedModules((p) => ({ ...p, [newModule.id]: true }));
        // Initialize local title for the new module
        setLocalModuleTitles((p) => ({ ...p, [newModule.id]: newModule.title }));
      }
      toast.success('Section added');
    } catch (e) {
      console.error('Add module failed', e);
      toast.error('Failed to add section');
    } finally {
      setSaving(false);
    }
  };

  // Debounced module title update
  const handleModuleTitleChange = (moduleId: number, newTitle: string) => {
    // Update local state immediately
    setLocalModuleTitles((p) => ({ ...p, [moduleId]: newTitle }));
    
    // Clear any existing timer for this module
    if (moduleTitleTimers.current[moduleId]) {
      clearTimeout(moduleTitleTimers.current[moduleId]);
    }
    
    // Set a new timer to save after 800ms of no typing
    moduleTitleTimers.current[moduleId] = setTimeout(async () => {
      try {
        await courseAPI.updateModule(moduleId, { title: newTitle });
        if (selectedCourseId) await refreshCourse(selectedCourseId);
      } catch (e) {
        console.error('Update module title failed', e);
        toast.error('Failed to save section title');
      }
    }, 800);
  };

  // Get module title (prefer local state for responsive editing)
  const getModuleTitle = (mod: Module) => {
    return localModuleTitles[mod.id] !== undefined ? localModuleTitles[mod.id] : mod.title;
  };

  const deleteModule = async (id: number) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Section',
      message: 'Are you sure you want to delete this section and all its lessons? This cannot be undone.',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        try {
          await courseAPI.deleteModule(id);
          if (selectedCourseId) await refreshCourse(selectedCourseId);
          toast.success('Section deleted');
        } catch (e) {
          console.error('Delete module failed', e);
          toast.error('Failed to delete section');
        }
      },
    });
  };

  const moveModule = async (moduleId: number, direction: 'up' | 'down') => {
    const idx = modules.findIndex((m) => m.id === moduleId);
    const swap = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swap < 0 || swap >= modules.length) return;
    const copy = [...modules];
    [copy[idx], copy[swap]] = [copy[swap], copy[idx]];
    const items = copy.map((m, i) => ({ id: m.id, order: i + 1 }));
    try {
      await courseAPI.reorderModules(items);
      if (selectedCourseId) await refreshCourse(selectedCourseId);
    } catch (e) {
      console.error('Reorder failed', e);
      toast.error('Failed to reorder sections');
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // LESSON CRUD
  // ───────────────────────────────────────────────────────────────────────────
  const getEmptyLessonForm = () => ({
    title: '',
    content_type: 'video' as const,
    duration_minutes: 1,
    is_preview: false,
    video_file: null as File | null,
    transcript: '',
    resource_links: [''],
    resource_documents: [] as ResourceDocument[],
    resource_document_files: [] as File[],
    remove_document_ids: [] as number[],
    quiz_questions: [] as QuizQuestion[],
    description: '',
  });

  const closeLessonModal = () => {
    setEditingLesson(null);
    setNewLessonModuleId(null);
    setLessonForm(getEmptyLessonForm());
  };

  const extractVideoDurationMinutes = (file: File): Promise<number> =>
    new Promise((resolve, reject) => {
      const previewUrl = URL.createObjectURL(file);
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(previewUrl);
        const rawDuration = Number(video.duration);
        if (!Number.isFinite(rawDuration) || rawDuration <= 0) {
          reject(new Error('Unable to read video duration.'));
          return;
        }
        resolve(Math.max(1, Math.ceil(rawDuration / 60)));
      };
      video.onerror = () => {
        URL.revokeObjectURL(previewUrl);
        reject(new Error('Invalid video file.'));
      };
      video.src = previewUrl;
    });

  const handleLessonVideoFileChange = async (file: File | null) => {
    if (!file) {
      setLessonForm((v) => ({ ...v, video_file: null }));
      return;
    }
    setLessonForm((v) => ({ ...v, video_file: file }));
    try {
      const durationMinutes = await extractVideoDurationMinutes(file);
      setLessonForm((v) => ({ ...v, duration_minutes: durationMinutes }));
      toast.success(`Duration auto-detected: ${durationMinutes} min`);
    } catch (error) {
      console.error('Could not extract video duration', error);
      toast.error('Could not read video duration', 'Try a different video file.');
    }
  };

  const toggleCategorySelection = (categoryId: string) => {
    setBasic((prev) => {
      if (prev.category_ids.includes(categoryId)) {
        return {
          ...prev,
          category_ids: prev.category_ids.filter((id) => id !== categoryId),
        };
      }
      if (prev.category_ids.length >= 2) {
        toast.warning('Category limit reached', 'You can select up to 2 categories.');
        return prev;
      }
      return {
        ...prev,
        category_ids: [...prev.category_ids, categoryId],
      };
    });
  };

  const addResourceLinkField = (key: 'resource_links') => {
    setLessonForm((v) => ({ ...v, [key]: [...v[key], ''] }));
  };

  const updateResourceLinkValue = (
    key: 'resource_links',
    index: number,
    value: string
  ) => {
    setLessonForm((v) => ({
      ...v,
      [key]: v[key].map((item, idx) => (idx === index ? value : item)),
    }));
  };

  const removeResourceLinkField = (key: 'resource_links', index: number) => {
    setLessonForm((v) => ({
      ...v,
      [key]: v[key].length > 1 ? v[key].filter((_, idx) => idx !== index) : [''],
    }));
  };

  const addResourceDocumentFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList).filter((file) => file.size > 0);
    if (incoming.length === 0) return;
    setLessonForm((v) => ({
      ...v,
      resource_document_files: [...v.resource_document_files, ...incoming],
    }));
  };

  const removePendingResourceDocument = (index: number) => {
    setLessonForm((v) => ({
      ...v,
      resource_document_files: v.resource_document_files.filter((_, idx) => idx !== index),
    }));
  };

  const removeExistingResourceDocument = (documentId: number) => {
    setLessonForm((v) => ({
      ...v,
      resource_documents: v.resource_documents.filter((doc) => doc.id !== documentId),
      remove_document_ids: Array.from(new Set([...v.remove_document_ids, documentId])),
    }));
  };

  const addQuizQuestion = () => {
    setLessonForm((v) => ({
      ...v,
      quiz_questions: [
        ...v.quiz_questions,
        {
          type: 'single_choice',
          question: '',
          options: ['', '', '', ''],
          correct_option: 0,
          explanation: '',
        },
      ],
    }));
  };

  const updateQuizQuestion = (
    questionIndex: number,
    field: keyof QuizQuestion,
    value: string | number | string[] | number[] | boolean
  ) => {
    setLessonForm((v) => {
      const next = [...v.quiz_questions];
      const current = { ...next[questionIndex] };
      if (field === 'type') {
        const previousType = current.type;
        const nextType = String(value) as QuizQuestionType;
        current.type = nextType;
        if (nextType === 'single_choice') {
          current.options =
            previousType === 'true_false' || previousType === 'short_answer' || !current.options?.length
              ? ['', '', '', '']
              : current.options;
          current.correct_option = 0;
          current.correct_options = [];
          current.correct_boolean = undefined;
          current.correct_answer = '';
        } else if (nextType === 'multiple_select') {
          current.options =
            previousType === 'true_false' || previousType === 'short_answer' || !current.options?.length
              ? ['', '', '', '']
              : current.options;
          current.correct_options = [];
          current.correct_option = undefined;
          current.correct_boolean = undefined;
          current.correct_answer = '';
        } else if (nextType === 'true_false') {
          current.options = ['True', 'False'];
          current.correct_boolean = true;
          current.correct_option = undefined;
          current.correct_options = [];
          current.correct_answer = '';
        } else if (nextType === 'short_answer') {
          current.options = [];
          current.correct_answer = '';
          current.correct_option = undefined;
          current.correct_options = [];
          current.correct_boolean = undefined;
        }
      } else if (field === 'question' || field === 'explanation' || field === 'correct_answer') {
        current[field] = String(value);
      } else if (field === 'correct_option') {
        current.correct_option = Number(value);
      } else if (field === 'correct_options') {
        current.correct_options = Array.isArray(value)
          ? value.map((item) => Number(item))
          : [];
      } else if (field === 'correct_boolean') {
        current.correct_boolean = Boolean(value);
      } else if (field === 'options') {
        current.options = Array.isArray(value) ? value.map((item) => String(item)) : [];
      }
      next[questionIndex] = current;
      return { ...v, quiz_questions: next };
    });
  };

  const updateQuizOption = (questionIndex: number, optionIndex: number, value: string) => {
    setLessonForm((v) => {
      const next = [...v.quiz_questions];
      const current = { ...next[questionIndex] };
      const options = [...(current.options || [])];
      options[optionIndex] = value;
      current.options = options;
      if ((current.correct_option ?? 0) >= options.length) {
        current.correct_option = 0;
      }
      if (Array.isArray(current.correct_options)) {
        current.correct_options = current.correct_options.filter((idx) => idx < options.length);
      }
      next[questionIndex] = current;
      return { ...v, quiz_questions: next };
    });
  };

  const toggleMultipleCorrectOption = (questionIndex: number, optionIndex: number) => {
    setLessonForm((v) => {
      const next = [...v.quiz_questions];
      const current = { ...next[questionIndex] };
      const selected = new Set(current.correct_options || []);
      if (selected.has(optionIndex)) {
        selected.delete(optionIndex);
      } else {
        selected.add(optionIndex);
      }
      current.correct_options = Array.from(selected).sort((a, b) => a - b);
      next[questionIndex] = current;
      return { ...v, quiz_questions: next };
    });
  };

  const removeQuizQuestion = (questionIndex: number) => {
    setLessonForm((v) => ({
      ...v,
      quiz_questions: v.quiz_questions.filter((_, idx) => idx !== questionIndex),
    }));
  };

  const generateQuizFromTranscript = async () => {
    const transcript = lessonForm.transcript.trim();
    if (transcript.length < 120) {
      toast.error('Transcript is too short', 'Add more transcript content before generating quiz.');
      return;
    }

    setGeneratingQuiz(true);
    try {
      const response = await courseAPI.generateQuizFromTranscript({
        transcript,
        count: 4,
      });
      const generatedQuestions = response.data?.quiz_questions || [];
      setLessonForm((v) => ({
        ...v,
        quiz_questions: generatedQuestions,
      }));
      toast.success('Quiz generated from transcript');
    } catch (error: any) {
      toast.error('Quiz generation failed', error?.response?.data?.detail || 'Try with a richer transcript.');
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const getValidQuizQuestions = (questions: QuizQuestion[]) =>
    questions
      .map((question) => {
        const type = question.type || 'single_choice';
        const trimmedQuestion = (question.question || '').trim();
        if (!trimmedQuestion) {
          return null;
        }

        if (type === 'single_choice') {
          const nonEmptyOptions = (question.options || []).map((option) => option.trim()).filter(Boolean);
          if (nonEmptyOptions.length < 2) {
            return null;
          }
          const correctOption = Math.min(
            Math.max(Number(question.correct_option) || 0, 0),
            nonEmptyOptions.length - 1
          );
          return {
            type,
            question: trimmedQuestion,
            options: nonEmptyOptions,
            correct_option: correctOption,
            explanation: (question.explanation || '').trim(),
          };
        }

        if (type === 'multiple_select') {
          const nonEmptyOptions = (question.options || []).map((option) => option.trim()).filter(Boolean);
          const selected = Array.from(
            new Set((question.correct_options || []).map((item) => Number(item)).filter((item) => item >= 0 && item < nonEmptyOptions.length))
          );
          if (nonEmptyOptions.length < 2 || selected.length === 0) {
            return null;
          }
          return {
            type,
            question: trimmedQuestion,
            options: nonEmptyOptions,
            correct_options: selected,
            explanation: (question.explanation || '').trim(),
          };
        }

        if (type === 'true_false') {
          return {
            type,
            question: trimmedQuestion,
            options: ['True', 'False'],
            correct_boolean: Boolean(question.correct_boolean),
            explanation: (question.explanation || '').trim(),
          };
        }

        if (type === 'short_answer') {
          const answer = (question.correct_answer || '').trim();
          if (!answer) {
            return null;
          }
          return {
            type,
            question: trimmedQuestion,
            options: [],
            correct_answer: answer,
            explanation: (question.explanation || '').trim(),
          };
        }

        return null;
      })
      .filter((question): question is NonNullable<typeof question> => question !== null);

  const openLessonCreator = (moduleId: number) => {
    const module = modules.find((item) => item.id === moduleId);
    const nextOrder = (module?.chapters?.length || 0) + 1;
    setEditingLesson(null);
    setNewLessonModuleId(moduleId);
    setLessonForm({
      ...getEmptyLessonForm(),
      title: `Lesson ${nextOrder}`,
    });
  };

  const openLessonEditor = (lesson: Chapter) => {
    const quizQuestions: QuizQuestion[] = Array.isArray(lesson.quiz_questions)
      ? lesson.quiz_questions.map((question) => {
          const qType = (question.type || 'single_choice') as QuizQuestionType;
          return {
            type: qType,
            question: question.question || '',
            options:
              qType === 'true_false'
                ? ['True', 'False']
                : Array.isArray(question.options) && question.options.length > 0
                  ? question.options
                  : qType === 'short_answer'
                    ? []
                    : ['', '', '', ''],
            correct_option: Number(question.correct_option) || 0,
            correct_options: Array.isArray(question.correct_options)
              ? question.correct_options.map((item: any) => Number(item))
              : [],
            correct_boolean: Boolean(question.correct_boolean),
            correct_answer: question.correct_answer || '',
            explanation: question.explanation || '',
          };
        })
      : [];

    setNewLessonModuleId(null);
    setEditingLesson(lesson);
    setLessonForm({
      title: lesson.title,
      content_type: 'video',
      duration_minutes: lesson.duration_minutes,
      is_preview: lesson.is_preview,
      video_file: null,
      transcript: lesson.transcript || '',
      resource_links: lesson.resource_links?.length ? lesson.resource_links : [''],
      resource_documents: lesson.resource_documents || [],
      resource_document_files: [],
      remove_document_ids: [],
      quiz_questions: quizQuestions,
      description: lesson.description || '',
    });
  };

  const validateLessonForm = () => {
    const title = lessonForm.title.trim();
    if (!title) {
      toast.error('Lesson title is required');
      return false;
    }
    const hasExistingVideo = Boolean(editingLesson?.video_file);
    if (!lessonForm.video_file && !hasExistingVideo) {
      toast.error('A lesson video is required');
      return false;
    }
    return true;
  };

  const saveLessonEdit = async () => {
    if (!selectedCourseId) return;
    if (!validateLessonForm()) return;

    const createMode = newLessonModuleId !== null;
    const module = createMode ? modules.find((item) => item.id === newLessonModuleId) : null;
    const order = createMode ? (module?.chapters?.length || 0) + 1 : undefined;

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', lessonForm.title.trim());
      fd.append('content_type', 'video');
      fd.append('duration_minutes', String(lessonForm.duration_minutes));
      fd.append('is_preview', String(lessonForm.is_preview));
      fd.append('transcript', lessonForm.transcript);
      fd.append(
        'resource_links',
        JSON.stringify(lessonForm.resource_links.map((item) => item.trim()).filter(Boolean))
      );
      fd.append('remove_document_ids', JSON.stringify(lessonForm.remove_document_ids));
      fd.append(
        'quiz_questions',
        JSON.stringify(getValidQuizQuestions(lessonForm.quiz_questions))
      );
      fd.append('description', lessonForm.description);

      if (createMode) {
        if (!newLessonModuleId) {
          toast.error('Please select a section first.');
          return;
        }
        fd.append('module', String(newLessonModuleId));
        if (typeof order === 'number') {
          fd.append('order', String(order));
        }
      }

      if (lessonForm.video_file) {
        fd.append('video_file', lessonForm.video_file);
      }
      lessonForm.resource_document_files.forEach((documentFile) => {
        fd.append('resource_documents_files', documentFile);
      });

      if (createMode) {
        await courseAPI.createChapter(fd);
      } else if (editingLesson) {
        await courseAPI.updateChapter(editingLesson.id, fd);
      }

      await refreshCourse(selectedCourseId);
      closeLessonModal();
      toast.success(createMode ? 'Lesson added' : 'Lesson updated');
    } catch (e) {
      console.error('Save lesson failed', e);
      toast.error('Failed to save lesson', 'Please check your input and try again');
    } finally {
      setSaving(false);
    }
  };

  const deleteLesson = async (id: number) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Lesson',
      message: 'Are you sure you want to delete this lesson?',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        try {
          await courseAPI.deleteChapter(id);
          if (selectedCourseId) await refreshCourse(selectedCourseId);
          toast.success('Lesson deleted');
        } catch (e) {
          console.error('Delete lesson failed', e);
          toast.error('Failed to delete lesson');
        }
      },
    });
  };

  const moveLesson = async (moduleId: number, lessonId: number, direction: 'up' | 'down') => {
    const module = modules.find((m) => m.id === moduleId);
    if (!module) return;
    const lessons = [...module.chapters];
    const idx = lessons.findIndex((l) => l.id === lessonId);
    const swap = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swap < 0 || swap >= lessons.length) return;
    [lessons[idx], lessons[swap]] = [lessons[swap], lessons[idx]];
    const items = lessons.map((l, i) => ({ id: l.id, order: i + 1 }));
    try {
      await courseAPI.reorderChapters(items);
      if (selectedCourseId) await refreshCourse(selectedCourseId);
    } catch (e) {
      console.error('Reorder failed', e);
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // PUBLISH CHECKLIST
  // ───────────────────────────────────────────────────────────────────────────
  const lessonCount = modules.reduce((sum, m) => sum + (m.chapters?.length || 0), 0);
  const checklist = {
    hasTitle: Boolean(selectedCourse?.title && selectedCourse.title !== 'Untitled Course'),
    hasDescription: Boolean(selectedCourse?.description && selectedCourse.description !== 'Course description'),
    hasThumbnail: Boolean(selectedCourse?.thumbnail),
    hasEnoughLessons: lessonCount >= 3,
  };
  const canPublish = Object.values(checklist).every(Boolean);

  // ───────────────────────────────────────────────────────────────────────────
  // RENDER
  // ───────────────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="studio-layout">
        <main className="studio-main">
          <div className="studio-loading">
            <Loader2 size={36} className="spin" />
          </div>
        </main>
        <style>{studioStyles}</style>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // COURSE LIST VIEW (when no course is selected)
  // ─────────────────────────────────────────────────────────────────────────────
  if (!selectedCourseId) {
    return (
      <div className="studio-layout">
        <main className="studio-main">
          <style>{studioStyles}</style>
          
          <header className="studio-header">
            <div className="studio-header-left">
              <h1 className="studio-title">Course Studio</h1>
              <p className="studio-subtitle">Manage and create your courses</p>
            </div>
            <div className="studio-header-actions">
              <button className="btn-create" onClick={createCourse} disabled={saving}>
                {saving ? <Loader2 size={18} className="spin" /> : <Plus size={18} />}
                <span>Create Course</span>
              </button>
            </div>
          </header>

          {courses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <BookOpen size={48} />
              </div>
              <h2>No courses yet</h2>
              <p>Create your first course to start teaching</p>
              <button className="btn-create" onClick={createCourse} disabled={saving}>
                <Plus size={18} /> Create Your First Course
              </button>
            </div>
          ) : (
            <section className="course-list-section">
              <div className="course-list-header">
                <h2>Your Courses</h2>
                <span className="course-count">{courses.length} course{courses.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="course-grid">
                {courses.map((course) => (
                  <article
                    key={course.id}
                    className="course-list-card"
                    onClick={() => {
                      setSelectedCourseId(course.id);
                      hydrateFromCourse(course);
                      setStep(1);
                    }}
                  >
                    <div className="course-list-thumb">
                      {course.thumbnail ? (
                        <img src={course.thumbnail} alt={course.title} />
                      ) : (
                        <div className="thumb-placeholder">
                          <BookOpen size={32} />
                        </div>
                      )}
                      <div className="course-status-badge" data-status={course.status}>
                        {course.status === 'published' ? 'Published' : 'Draft'}
                      </div>
                    </div>
                    <div className="course-list-body">
                      <h3>{course.title || 'Untitled Course'}</h3>
                      <p>{course.subtitle || 'No description yet'}</p>
                      <div className="course-list-meta">
                        <span><Layers size={14} /> {course.modules?.length || 0} modules</span>
                        <span><Users size={14} /> {(course as any).enrolled_count || 0} students</span>
                      </div>
                    </div>
                    <div className="course-list-actions">
                      <button
                        className="btn-edit"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCourseId(course.id);
                          hydrateFromCourse(course);
                          setStep(1);
                        }}
                      >
                        Edit Course
                      </button>
                      <button
                        className="btn-icon-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/courses/${course.id}`);
                        }}
                        title="Preview"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        className="btn-icon-sm btn-danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeCourse(course.id);
                        }}
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          <ConfirmModal
            isOpen={confirmModal.isOpen}
            onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
            onConfirm={confirmModal.onConfirm}
            title={confirmModal.title}
            message={confirmModal.message}
            variant={confirmModal.variant}
          />
        </main>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // COURSE EDITOR VIEW (when a course is selected)
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="studio-layout">
      <main className="studio-main">
        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* EDITOR HEADER */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        <header className="editor-header">
          <button
            className="btn-back"
            onClick={() => setSelectedCourseId(null)}
          >
            <ChevronDown size={18} style={{ transform: 'rotate(90deg)' }} />
            Back to Courses
          </button>
          <div className="editor-title-section">
            <h1 className="editor-title">{basic.title || 'Untitled Course'}</h1>
            <span className={`status-pill ${selectedCourse?.status === 'published' ? 'published' : 'draft'}`}>
              {selectedCourse?.status === 'published' ? 'Published' : 'Draft'}
            </span>
          </div>
          <div className="editor-actions">
            <button
              className="btn-ghost"
              onClick={() => navigate(`/courses/${selectedCourseId}`)}
            >
              <Eye size={16} /> Preview
            </button>
            <button
              className="btn-ghost btn-danger"
              onClick={() => removeCourse(selectedCourseId)}
            >
              <Trash2 size={16} /> Delete
            </button>
          </div>
        </header>

        {/* ─────────────────────────────────────────────────────────────────── */}
        {/* STEP NAVIGATION */}
        {/* ─────────────────────────────────────────────────────────────────── */}
        <nav className="step-nav">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isComplete = step > s.id;
                return (
                  <button
                    key={s.id}
                    className={`step-item ${isActive ? 'active' : ''} ${isComplete ? 'complete' : ''}`}
                    onClick={() => setStep(s.id)}
                  >
                    <span className="step-number">
                      {isComplete ? <Check size={14} /> : <Icon size={16} />}
                    </span>
                    <span className="step-label">
                      <strong>{s.title}</strong>
                      <small>{s.desc}</small>
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* ───────────────────────────────────────────────────────────────── */}
            {/* STEP 1: BASICS */}
            {/* ───────────────────────────────────────────────────────────────── */}
            {step === 1 && (
              <section className="step-content fade-in">
                <div className="step-card">
                  <div className="card-header">
                    <h2>Basic Information</h2>
                    <p>Set the foundation for your course</p>
                  </div>
                  <div className="form-grid">
                    <div className="form-field span-2">
                      <label>Course Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Complete Web Development Bootcamp"
                        value={basic.title}
                        onChange={(e) => setBasic((v) => ({ ...v, title: e.target.value }))}
                        maxLength={200}
                      />
                      <span className="field-hint">{basic.title.length}/200 characters</span>
                    </div>
                    <div className="form-field span-2">
                      <label>Subtitle</label>
                      <input
                        type="text"
                        placeholder="A brief description that appears under the title"
                        value={basic.subtitle}
                        onChange={(e) => setBasic((v) => ({ ...v, subtitle: e.target.value }))}
                      />
                    </div>
                    <div className="form-field span-2">
                      <label>Categories (max 2)</label>
                      <div className="category-chip-grid">
                        {availableCategories.map((category) => {
                          const isSelected = basic.category_ids.includes(String(category.id));
                          return (
                            <button
                              key={category.id}
                              type="button"
                              className={`category-chip ${isSelected ? 'selected' : ''}`}
                              onClick={() => toggleCategorySelection(String(category.id))}
                            >
                              <span>{category.name}</span>
                              {isSelected && <Check size={14} />}
                            </button>
                          );
                        })}
                      </div>
                      <span className="field-hint">
                        {basic.category_ids.length}/2 selected
                      </span>
                    </div>
                    <div className="form-field">
                      <label>Difficulty Level</label>
                      <Select
                        value={basic.difficulty_level}
                        onChange={(val) => setBasic((v) => ({ ...v, difficulty_level: val }))}
                        options={[
                          { value: 'beginner', label: 'Beginner' },
                          { value: 'intermediate', label: 'Intermediate' },
                          { value: 'advanced', label: 'Advanced' },
                        ]}
                      />
                    </div>
                    <div className="form-field">
                      <label>Language</label>
                      <Select
                        value={basic.language}
                        onChange={(val) => setBasic((v) => ({ ...v, language: val }))}
                        options={[
                          { value: 'English', label: 'English' },
                          { value: 'Spanish', label: 'Spanish' },
                          { value: 'French', label: 'French' },
                          { value: 'German', label: 'German' },
                          { value: 'Arabic', label: 'Arabic' },
                          { value: 'Chinese', label: 'Chinese' },
                        ]}
                      />
                    </div>
                  </div>
                  <div className="card-footer">
                    <button className="btn-primary" onClick={() => saveCurrentStep(true)} disabled={saving}>
                      {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
                      Save & Continue
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* ───────────────────────────────────────────────────────────────── */}
            {/* STEP 2: DETAILS */}
            {/* ───────────────────────────────────────────────────────────────── */}
            {step === 2 && (
              <section className="step-content fade-in">
                <div className="step-card">
                  <div className="card-header">
                    <h2>Course Details</h2>
                    <p>Help students understand what they'll learn</p>
                  </div>

                  <div className="details-layout">
                    <div className="form-field">
                      <label>Description</label>
                      <textarea
                        placeholder="Describe your course in detail. What will students achieve?"
                        value={details.description}
                        onChange={(e) => setDetails((v) => ({ ...v, description: e.target.value }))}
                        rows={5}
                      />
                    </div>

                    <div className="list-builder">
                      <div className="list-header">
                        <Target size={18} />
                        <h3>What you'll learn</h3>
                      </div>
                      {details.what_you_will_learn.map((item, i) => (
                        <div key={i} className="list-item">
                          <input
                            type="text"
                            placeholder="e.g. Build real-world applications"
                            value={item}
                            onChange={(e) =>
                              setDetails((v) => ({
                                ...v,
                                what_you_will_learn: v.what_you_will_learn.map((x, idx) =>
                                  idx === i ? e.target.value : x
                                ),
                              }))
                            }
                          />
                          <button
                            className="btn-icon"
                            onClick={() =>
                              setDetails((v) => ({
                                ...v,
                                what_you_will_learn: v.what_you_will_learn.filter((_, idx) => idx !== i),
                              }))
                            }
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                      <button
                        className="btn-add"
                        onClick={() =>
                          setDetails((v) => ({
                            ...v,
                            what_you_will_learn: [...v.what_you_will_learn, ''],
                          }))
                        }
                      >
                        <Plus size={16} /> Add learning outcome
                      </button>
                    </div>

                    <div className="list-builder">
                      <div className="list-header">
                        <Users size={18} />
                        <h3>Requirements</h3>
                      </div>
                      {details.requirements.map((item, i) => (
                        <div key={i} className="list-item">
                          <input
                            type="text"
                            placeholder="e.g. Basic programming knowledge"
                            value={item}
                            onChange={(e) =>
                              setDetails((v) => ({
                                ...v,
                                requirements: v.requirements.map((x, idx) =>
                                  idx === i ? e.target.value : x
                                ),
                              }))
                            }
                          />
                          <button
                            className="btn-icon"
                            onClick={() =>
                              setDetails((v) => ({
                                ...v,
                                requirements: v.requirements.filter((_, idx) => idx !== i),
                              }))
                            }
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                      <button
                        className="btn-add"
                        onClick={() =>
                          setDetails((v) => ({ ...v, requirements: [...v.requirements, ''] }))
                        }
                      >
                        <Plus size={16} /> Add requirement
                      </button>
                    </div>

                    <div className="form-field">
                      <label>Target Audience</label>
                      <textarea
                        placeholder="Who is this course for? Describe your ideal student."
                        value={details.target_audience}
                        onChange={(e) => setDetails((v) => ({ ...v, target_audience: e.target.value }))}
                        rows={3}
                      />
                    </div>
                  </div>

                  <div className="card-footer">
                    <button className="btn-primary" onClick={() => saveCurrentStep(true)} disabled={saving}>
                      {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
                      Save & Continue
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* ───────────────────────────────────────────────────────────────── */}
            {/* STEP 3: CURRICULUM */}
            {/* ───────────────────────────────────────────────────────────────── */}
            {step === 3 && (
              <section className="step-content fade-in">
                <div className="step-card curriculum-card">
                  <div className="card-header">
                    <div>
                      <h2>Curriculum Builder</h2>
                      <p>Organize your course into sections and lessons</p>
                    </div>
                    <button className="btn-primary" onClick={addModule} disabled={saving}>
                      <Plus size={16} /> Add Section
                    </button>
                  </div>

                  {modules.length === 0 ? (
                    <div className="curriculum-empty">
                      <Layers size={40} />
                      <p>No sections yet. Add your first section to start building the curriculum.</p>
                    </div>
                  ) : (
                    <div className="curriculum-list">
                      {modules.map((mod, mIdx) => (
                        <div key={mod.id} className="module-card">
                          <div className="module-header">
                            <button
                              className="module-toggle"
                              onClick={() =>
                                setExpandedModules((p) => ({ ...p, [mod.id]: !p[mod.id] }))
                              }
                            >
                              {expandedModules[mod.id] ? (
                                <ChevronDown size={18} />
                              ) : (
                                <ChevronRight size={18} />
                              )}
                            </button>
                            <div className="module-grip">
                              <GripVertical size={16} />
                            </div>
                            <input
                              className="module-title-input"
                              value={getModuleTitle(mod)}
                              onChange={(e) => handleModuleTitleChange(mod.id, e.target.value)}
                              placeholder="Section title"
                            />
                            <div className="module-meta">
                              <span>{mod.chapters?.length || 0} lessons</span>
                            </div>
                            <div className="module-actions">
                              <button
                                className="btn-icon"
                                onClick={() => moveModule(mod.id, 'up')}
                                disabled={mIdx === 0}
                                title="Move up"
                              >
                                <ChevronUp size={16} />
                              </button>
                              <button
                                className="btn-icon"
                                onClick={() => moveModule(mod.id, 'down')}
                                disabled={mIdx === modules.length - 1}
                                title="Move down"
                              >
                                <ChevronDown size={16} />
                              </button>
                              <button
                                className="btn-icon btn-danger"
                                onClick={() => deleteModule(mod.id)}
                                title="Delete section"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>

                          {expandedModules[mod.id] && (
                            <div className="lesson-list">
                              {(mod.chapters || []).map((lesson, lIdx) => (
                                <div key={lesson.id} className="lesson-item">
                                  <div className="lesson-grip">
                                    <GripVertical size={14} />
                                  </div>
                                  <div className="lesson-type">
                                    <Video size={16} />
                                  </div>
                                  <div className="lesson-info">
                                    <span className="lesson-title">{lesson.title}</span>
                                    <span className="lesson-meta">
                                      {lesson.duration_minutes}min
                                      {lesson.is_preview && (
                                        <span className="preview-badge">Preview</span>
                                      )}
                                      {lesson.video_file && (
                                        <span className="video-badge">
                                          <FileVideo size={12} /> Video uploaded
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                  <div className="lesson-actions">
                                    <button
                                      className="btn-icon"
                                      onClick={() => openLessonEditor(lesson)}
                                      title="Edit lesson"
                                    >
                                      <Settings size={14} />
                                    </button>
                                    <button
                                      className="btn-icon"
                                      onClick={() => moveLesson(mod.id, lesson.id, 'up')}
                                      disabled={lIdx === 0}
                                    >
                                      <ChevronUp size={14} />
                                    </button>
                                    <button
                                      className="btn-icon"
                                      onClick={() => moveLesson(mod.id, lesson.id, 'down')}
                                      disabled={lIdx === (mod.chapters?.length || 0) - 1}
                                    >
                                      <ChevronDown size={14} />
                                    </button>
                                    <button
                                      className="btn-icon btn-danger"
                                      onClick={() => deleteLesson(lesson.id)}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </div>
                              ))}
                              <button className="btn-add-lesson" onClick={() => openLessonCreator(mod.id)}>
                                <Plus size={14} /> Add Lesson
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="card-footer">
                    <button className="btn-secondary" onClick={() => setStep(4)}>
                      Next Step <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* ───────────────────────────────────────────────────────────────── */}
            {/* STEP 4: MEDIA */}
            {/* ───────────────────────────────────────────────────────────────── */}
            {step === 4 && (
              <section className="step-content fade-in">
                <div className="step-card">
                  <div className="card-header">
                    <h2>Course Media</h2>
                    <p>Add visuals to make your course stand out</p>
                  </div>

                  <div className="media-grid">
                    <div className="media-upload">
                      <label>Course Thumbnail</label>
                      <div
                        className={`dropzone ${media.thumbnail || media.thumbnailPreview ? 'has-file' : ''}`}
                      >
                        {media.thumbnail || media.thumbnailPreview ? (
                          <div className="preview-container">
                            <img
                              src={
                                media.thumbnail
                                  ? URL.createObjectURL(media.thumbnail)
                                  : media.thumbnailPreview
                              }
                              alt="Thumbnail"
                            />
                            <button
                              className="btn-remove-preview"
                              onClick={() =>
                                setMedia((v) => ({ ...v, thumbnail: null, thumbnailPreview: '' }))
                              }
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ) : (
                          <label className="dropzone-content">
                            <Image size={32} />
                            <span>Click to upload thumbnail</span>
                            <small>Recommended: 1280x720px</small>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                setMedia((v) => ({
                                  ...v,
                                  thumbnail: e.target.files?.[0] || null,
                                }))
                              }
                            />
                          </label>
                        )}
                      </div>
                    </div>

                    <div className="form-field">
                      <label>Promo Video URL</label>
                      <div className="input-with-icon">
                        <Globe size={18} />
                        <input
                          type="url"
                          placeholder="https://youtube.com/watch?v=..."
                          value={media.promo_video_url}
                          onChange={(e) => setMedia((v) => ({ ...v, promo_video_url: e.target.value }))}
                        />
                      </div>
                      <span className="field-hint">
                        Add a YouTube or Vimeo link for your course preview
                      </span>
                    </div>
                  </div>

                  <div className="card-footer">
                    <button className="btn-primary" onClick={() => saveCurrentStep(true)} disabled={saving}>
                      {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
                      Save & Continue
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* ───────────────────────────────────────────────────────────────── */}
            {/* STEP 5: PUBLISH */}
            {/* ───────────────────────────────────────────────────────────────── */}
            {step === 5 && (
              <section className="step-content fade-in">
                <div className="step-card publish-card">
                  <div className="card-header">
                    <h2>Review & Publish</h2>
                    <p>Make sure everything is ready before going live</p>
                  </div>

                  <div className="publish-status">
                    <div className="status-badge">
                      {selectedCourse?.status === 'published' ? (
                        <>
                          <span className="status-dot published" />
                          Published
                        </>
                      ) : (
                        <>
                          <span className="status-dot draft" />
                          Draft
                        </>
                      )}
                    </div>
                  </div>

                  <div className="checklist">
                    <h3>Publication Checklist</h3>
                    <div className={`checklist-item ${checklist.hasTitle ? 'done' : ''}`}>
                      {checklist.hasTitle ? <Check size={18} /> : <X size={18} />}
                      <span>Course title provided</span>
                    </div>
                    <div className={`checklist-item ${checklist.hasDescription ? 'done' : ''}`}>
                      {checklist.hasDescription ? <Check size={18} /> : <X size={18} />}
                      <span>Description added</span>
                    </div>
                    <div className={`checklist-item ${checklist.hasThumbnail ? 'done' : ''}`}>
                      {checklist.hasThumbnail ? <Check size={18} /> : <X size={18} />}
                      <span>Thumbnail uploaded</span>
                    </div>
                    <div className={`checklist-item ${checklist.hasEnoughLessons ? 'done' : ''}`}>
                      {checklist.hasEnoughLessons ? <Check size={18} /> : <X size={18} />}
                      <span>At least 3 lessons ({lessonCount} added)</span>
                    </div>
                  </div>

                  <div className="publish-actions">
                    {selectedCourse?.status === 'published' ? (
                      <button className="btn-secondary" onClick={() => publish(false)}>
                        Unpublish Course
                      </button>
                    ) : (
                      <button
                        className="btn-publish"
                        onClick={() => publish(true)}
                        disabled={!canPublish || saving}
                      >
                        {saving ? (
                          <Loader2 size={18} className="spin" />
                        ) : (
                          <Sparkles size={18} />
                        )}
                        Publish Course
                      </button>
                    )}
                  </div>

                  {!canPublish && selectedCourse?.status !== 'published' && (
                    <p className="publish-hint">
                      Complete all checklist items to publish your course
                    </p>
                  )}
                </div>
              </section>
            )}
      </main>

      {/* ─────────────────────────────────────────────────────────────────────── */}
      {/* LESSON EDITOR MODAL */}
      {/* ─────────────────────────────────────────────────────────────────────── */}
      {(editingLesson || newLessonModuleId !== null) && (
        <div className="modal-overlay" onClick={closeLessonModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{newLessonModuleId !== null ? 'Add Lesson' : 'Edit Lesson'}</h2>
              <button className="btn-icon" onClick={closeLessonModal}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-field">
                <label>Lesson Title</label>
                <input
                  type="text"
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm((v) => ({ ...v, title: e.target.value }))}
                  placeholder="e.g. Introduction to React"
                />
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Lesson Type</label>
                  <input type="text" value="Video lesson" readOnly />
                </div>
                <div className="form-field">
                  <label>Duration (auto-detected)</label>
                  <input
                    type="number"
                    min={1}
                    value={lessonForm.duration_minutes}
                    readOnly
                  />
                  <small className="field-hint">
                    Upload a video file to auto-fill lesson duration.
                  </small>
                </div>
              </div>

              <div className="form-field">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={lessonForm.is_preview}
                    onChange={(e) =>
                      setLessonForm((v) => ({ ...v, is_preview: e.target.checked }))
                    }
                  />
                  <span>Free preview (visible to non-enrolled students)</span>
                </label>
              </div>

              <div className="form-field">
                <label>Upload Video</label>
                <div className="video-dropzone">
                  {lessonForm.video_file ? (
                    <div className="video-selected">
                      <FileVideo size={24} />
                      <span>{lessonForm.video_file.name}</span>
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLessonForm((v) => ({ ...v, video_file: null }));
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : editingLesson?.video_file ? (
                    <div className="video-selected existing">
                      <FileVideo size={24} />
                      <span>Existing video uploaded</span>
                      <label className="btn-change-video">
                        Change
                        <input
                          type="file"
                          accept="video/*"
                          onChange={(e) => handleLessonVideoFileChange(e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>
                  ) : (
                    <div className="dropzone-content-wrapper">
                      <Upload size={28} />
                      <span>Click below to upload video</span>
                      <small>MP4, WebM, or MOV (max 500MB)</small>
                      <label className="upload-btn">
                        Choose File
                        <input
                          type="file"
                          accept="video/*"
                          onChange={(e) => handleLessonVideoFileChange(e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label>Lesson Transcript</label>
                <textarea
                  rows={6}
                  placeholder="Paste or write lesson transcript..."
                  value={lessonForm.transcript}
                  onChange={(e) =>
                    setLessonForm((v) => ({ ...v, transcript: e.target.value }))
                  }
                />
              </div>

              <div className="resource-panel">
                <div className="resource-panel-head">
                  <h3>External Resources</h3>
                  <p>Add supporting links and PDF references under this lesson.</p>
                </div>
                <div className="resource-group">
                  <div className="resource-group-head">
                    <span>
                      <Link2 size={14} />
                      External Links
                    </span>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => addResourceLinkField('resource_links')}
                    >
                      <Plus size={14} />
                      Add link
                    </button>
                  </div>
                  {lessonForm.resource_links.map((link, index) => (
                    <div key={`external-link-${index}`} className="resource-row">
                      <input
                        type="url"
                        placeholder="https://example.com/resource"
                        value={link}
                        onChange={(e) =>
                          updateResourceLinkValue('resource_links', index, e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="btn-icon btn-danger"
                        onClick={() => removeResourceLinkField('resource_links', index)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="resource-group">
                  <div className="resource-group-head">
                    <span>
                      <FileText size={14} />
                      Lesson Documents
                    </span>
                    <label className="btn-secondary btn-upload-inline">
                      <Upload size={14} />
                      Upload files
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt"
                        multiple
                        onChange={(e) => addResourceDocumentFiles(e.target.files)}
                      />
                    </label>
                  </div>
                  {lessonForm.resource_documents.length === 0 &&
                    lessonForm.resource_document_files.length === 0 && (
                      <p className="resource-empty">No lesson documents uploaded yet.</p>
                    )}

                  {lessonForm.resource_documents.map((document) => (
                    <div key={`existing-doc-${document.id}`} className="resource-file-row">
                      <div className="resource-file-meta">
                        <FileText size={14} />
                        <a href={document.file} target="_blank" rel="noreferrer">
                          {document.original_name || document.file.split('/').pop() || 'Document'}
                        </a>
                      </div>
                      <button
                        type="button"
                        className="btn-icon btn-danger"
                        onClick={() => removeExistingResourceDocument(document.id)}
                        title="Remove document"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}

                  {lessonForm.resource_document_files.map((documentFile, index) => (
                    <div key={`new-doc-${documentFile.name}-${index}`} className="resource-file-row pending">
                      <div className="resource-file-meta">
                        <FileText size={14} />
                        <span>{documentFile.name}</span>
                      </div>
                      <button
                        type="button"
                        className="btn-icon btn-danger"
                        onClick={() => removePendingResourceDocument(index)}
                        title="Remove pending document"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="quiz-builder">
                <div className="quiz-header">
                  <div>
                    <h3>Lesson Quiz</h3>
                    <p>Mix single choice, multiple select, true/false, and short-answer questions.</p>
                  </div>
                  <div className="quiz-header-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={generateQuizFromTranscript}
                      disabled={generatingQuiz}
                    >
                      {generatingQuiz ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
                      {generatingQuiz ? 'Generating...' : 'AI Generate'}
                    </button>
                    <button type="button" className="btn-secondary" onClick={addQuizQuestion}>
                      <Plus size={14} />
                      Add Question
                    </button>
                  </div>
                </div>

                {lessonForm.quiz_questions.length === 0 ? (
                  <div className="quiz-empty">No quiz questions yet.</div>
                ) : (
                  lessonForm.quiz_questions.map((question, questionIndex) => (
                    <div key={questionIndex} className="quiz-question-card">
                      <div className="quiz-question-head">
                        <span>Question {questionIndex + 1}</span>
                        <button
                          type="button"
                          className="btn-icon btn-danger"
                          onClick={() => removeQuizQuestion(questionIndex)}
                          title="Remove question"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <div className="form-row">
                        <div className="form-field">
                          <label>Question Type</label>
                          <Select
                            value={question.type}
                            onChange={(value) => updateQuizQuestion(questionIndex, 'type', value)}
                            options={[
                              { value: 'single_choice', label: 'Single choice' },
                              { value: 'multiple_select', label: 'Multiple select' },
                              { value: 'true_false', label: 'True / False' },
                              { value: 'short_answer', label: 'Short answer' },
                            ]}
                          />
                        </div>
                        <div className="form-field">
                          <label>Prompt</label>
                          <input
                            type="text"
                            placeholder="e.g. What does React use to track list items?"
                            value={question.question}
                            onChange={(e) =>
                              updateQuizQuestion(questionIndex, 'question', e.target.value)
                            }
                          />
                        </div>
                      </div>

                      {(question.type === 'single_choice' || question.type === 'multiple_select') && (
                        <>
                          <div className="quiz-options-grid">
                            {(question.options || []).map((option, optionIndex) => (
                              <div key={optionIndex} className="form-field">
                                <label>Option {optionIndex + 1}</label>
                                <input
                                  type="text"
                                  placeholder={`Option ${optionIndex + 1}`}
                                  value={option}
                                  onChange={(e) =>
                                    updateQuizOption(questionIndex, optionIndex, e.target.value)
                                  }
                                />
                              </div>
                            ))}
                          </div>
                          {question.type === 'single_choice' ? (
                            <div className="form-field">
                              <label>Correct Option</label>
                              <Select
                                value={String(question.correct_option ?? 0)}
                                onChange={(value) =>
                                  updateQuizQuestion(questionIndex, 'correct_option', Number(value))
                                }
                                options={(question.options || []).map((option, optionIndex) => ({
                                  value: String(optionIndex),
                                  label: `Option ${optionIndex + 1}${option.trim() ? `: ${option}` : ''}`,
                                }))}
                              />
                            </div>
                          ) : (
                            <div className="multi-correct-grid">
                              {(question.options || []).map((option, optionIndex) => (
                                <label key={optionIndex} className="checkbox-label">
                                  <input
                                    type="checkbox"
                                    checked={(question.correct_options || []).includes(optionIndex)}
                                    onChange={() => toggleMultipleCorrectOption(questionIndex, optionIndex)}
                                  />
                                  <span>
                                    Correct option {optionIndex + 1}
                                    {option.trim() ? ` (${option})` : ''}
                                  </span>
                                </label>
                              ))}
                            </div>
                          )}
                        </>
                      )}

                      {question.type === 'true_false' && (
                        <div className="form-field">
                          <label>Correct Answer</label>
                          <Select
                            value={question.correct_boolean ? 'true' : 'false'}
                            onChange={(value) =>
                              updateQuizQuestion(questionIndex, 'correct_boolean', value === 'true')
                            }
                            options={[
                              { value: 'true', label: 'True' },
                              { value: 'false', label: 'False' },
                            ]}
                          />
                        </div>
                      )}

                      {question.type === 'short_answer' && (
                        <div className="form-field">
                          <label>Expected Answer</label>
                          <input
                            type="text"
                            placeholder="Expected short answer"
                            value={question.correct_answer || ''}
                            onChange={(e) =>
                              updateQuizQuestion(questionIndex, 'correct_answer', e.target.value)
                            }
                          />
                        </div>
                      )}

                      <div className="form-field">
                        <label>Explanation (optional)</label>
                        <textarea
                          rows={2}
                          placeholder="Explain why this answer is correct."
                          value={question.explanation || ''}
                          onChange={(e) =>
                            updateQuizQuestion(questionIndex, 'explanation', e.target.value)
                          }
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="form-field">
                <label>Description (optional)</label>
                <textarea
                  rows={3}
                  placeholder="Brief description of this lesson"
                  value={lessonForm.description}
                  onChange={(e) =>
                    setLessonForm((v) => ({ ...v, description: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={closeLessonModal}>
                Cancel
              </button>
              <button className="btn-primary" onClick={saveLessonEdit} disabled={saving}>
                {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
                {newLessonModuleId !== null ? 'Add Lesson' : 'Save Lesson'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* CONFIRMATION MODAL */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        variant={confirmModal.variant}
      />

      <style>{studioStyles}</style>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const studioStyles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap');

.studio-layout {
  display: flex;
  min-height: 100vh;
  background: linear-gradient(135deg, #faf9f7 0%, #f5f3ef 100%);
}

.studio-main {
  flex: 1;
  margin-left: 280px;
  padding: 32px 40px;
  max-width: 1200px;
}

.studio-loading {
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
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* HEADER */
/* ─────────────────────────────────────────────────────────────────────────── */
.studio-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.studio-title {
  font-family: 'DM Sans', sans-serif;
  font-size: 32px;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0 0 4px;
  letter-spacing: -0.5px;
}

.studio-subtitle {
  color: #6b6572;
  margin: 0;
  font-size: 15px;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* BUTTONS */
/* ─────────────────────────────────────────────────────────────────────────── */
.btn-create {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  background: linear-gradient(135deg, #e07a5f 0%, #c76a52 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 12px rgba(224, 122, 95, 0.3);
}

.btn-create:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(224, 122, 95, 0.4);
}

.btn-create:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  background: #1a1a2e;
  color: white;
  border: none;
  border-radius: 10px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary:hover {
  background: #2d2d44;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  background: white;
  color: #1a1a2e;
  border: 1px solid #e0dcd6;
  border-radius: 10px;
  font-weight: 500;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-secondary:hover {
  border-color: #c5c0b8;
  background: #fafafa;
}

.btn-ghost {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: transparent;
  color: #6b6572;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.btn-ghost:hover {
  background: rgba(0,0,0,0.05);
  color: #1a1a2e;
}

.btn-ghost.btn-danger:hover {
  background: rgba(220, 53, 69, 0.1);
  color: #dc3545;
}

.btn-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: #6b6572;
  cursor: pointer;
  transition: all 0.15s ease;
}

.btn-icon:hover {
  background: #f0ebe5;
  color: #1a1a2e;
}

.btn-icon.btn-danger:hover {
  background: rgba(220, 53, 69, 0.1);
  color: #dc3545;
}

.btn-icon:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.btn-add {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  background: #f8f6f3;
  color: #6b6572;
  border: 1px dashed #d5cdc4;
  border-radius: 10px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s ease;
  margin-top: 8px;
}

.btn-add:hover {
  background: #f0ebe5;
  border-color: #c5c0b8;
  color: #1a1a2e;
}

.btn-add-lesson {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  padding: 12px;
  background: transparent;
  color: #e07a5f;
  border: 1px dashed #e8cfc5;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
  margin-top: 8px;
}

.btn-add-lesson:hover {
  background: rgba(224, 122, 95, 0.05);
  border-color: #e07a5f;
}

.btn-publish {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 16px 32px;
  background: linear-gradient(135deg, #52b788 0%, #40916c 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 12px rgba(82, 183, 136, 0.3);
}

.btn-publish:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(82, 183, 136, 0.4);
}

.btn-publish:disabled {
  background: #ccc;
  box-shadow: none;
  cursor: not-allowed;
  transform: none;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* COURSE SELECTOR */
/* ─────────────────────────────────────────────────────────────────────────── */
.course-selector {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: white;
  border: 1px solid #e8e4df;
  border-radius: 14px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.selector-label {
  font-weight: 600;
  color: #1a1a2e;
  font-size: 14px;
}

.selector-dropdown {
  position: relative;
  flex: 1;
  min-width: 200px;
}

.selector-dropdown select {
  width: 100%;
  padding: 10px 36px 10px 14px;
  background: #f8f6f3;
  border: 1px solid #e0dcd6;
  border-radius: 10px;
  font-size: 14px;
  color: #1a1a2e;
  cursor: pointer;
  appearance: none;
}

.selector-icon {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: #6b6572;
  pointer-events: none;
}

.selector-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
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
  border-radius: 20px;
  text-align: center;
}

.empty-icon {
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f8f6f3 0%, #f0ebe5 100%);
  border-radius: 20px;
  color: #9a948c;
  margin-bottom: 20px;
}

.empty-state h2 {
  font-family: 'DM Sans', sans-serif;
  font-size: 22px;
  color: #1a1a2e;
  margin: 0 0 8px;
}

.empty-state p {
  color: #6b6572;
  margin: 0 0 24px;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* COURSE LIST VIEW */
/* ─────────────────────────────────────────────────────────────────────────── */
.course-list-section {
  margin-top: 8px;
}

.course-list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.course-list-header h2 {
  font-family: 'DM Sans', sans-serif;
  font-size: 22px;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0;
}

.course-count {
  font-size: 14px;
  color: #6b6572;
  background: #f5f3f0;
  padding: 6px 14px;
  border-radius: 20px;
}

.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 20px;
}

.course-list-card {
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 18px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
}

.course-list-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.1);
  border-color: rgba(224, 122, 95, 0.3);
}

.course-list-thumb {
  position: relative;
  height: 140px;
  background: linear-gradient(135deg, #f4eee7 0%, #e8e0d5 100%);
  overflow: hidden;
}

.course-list-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.course-list-thumb .thumb-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #9a948c;
}

.course-status-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.course-status-badge[data-status="published"] {
  background: rgba(82, 183, 136, 0.9);
  color: white;
}

.course-status-badge[data-status="draft"] {
  background: rgba(255, 255, 255, 0.95);
  color: #6b6572;
  border: 1px solid rgba(0, 0, 0, 0.1);
}

.course-list-body {
  padding: 16px 18px;
}

.course-list-body h3 {
  font-family: 'DM Sans', sans-serif;
  font-size: 17px;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0 0 6px;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.course-list-body p {
  font-size: 13px;
  color: #6b6572;
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.course-list-meta {
  display: flex;
  gap: 16px;
  margin-top: 12px;
}

.course-list-meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: #9a948c;
}

.course-list-actions {
  display: flex;
  gap: 8px;
  padding: 12px 18px 16px;
  border-top: 1px solid #f0ebe5;
}

.btn-edit {
  flex: 1;
  padding: 10px 16px;
  background: linear-gradient(135deg, #1a1a2e 0%, #2d2d44 100%);
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-edit:hover {
  background: linear-gradient(135deg, #2d2d44 0%, #1a1a2e 100%);
  transform: translateY(-1px);
}

.btn-icon-sm {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8f6f3;
  border: 1px solid #e8e4df;
  border-radius: 10px;
  color: #6b6572;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-icon-sm:hover {
  background: #f0ebe5;
  color: #1a1a2e;
}

.btn-icon-sm.btn-danger:hover {
  background: #fef2f2;
  border-color: #fecaca;
  color: #dc2626;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* EDITOR HEADER */
/* ─────────────────────────────────────────────────────────────────────────── */
.editor-header {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 24px;
  padding-bottom: 24px;
  border-bottom: 1px solid #e8e4df;
}

.btn-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background: #f8f6f3;
  border: 1px solid #e8e4df;
  border-radius: 10px;
  color: #6b6572;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-back:hover {
  background: #f0ebe5;
  color: #1a1a2e;
}

.editor-title-section {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
}

.editor-title {
  font-family: 'DM Sans', sans-serif;
  font-size: 24px;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 400px;
}

.status-pill {
  padding: 5px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.status-pill.published {
  background: linear-gradient(135deg, rgba(82, 183, 136, 0.15) 0%, rgba(82, 183, 136, 0.08) 100%);
  color: #22a65e;
}

.status-pill.draft {
  background: #f5f3f0;
  color: #6b6572;
}

.editor-actions {
  display: flex;
  gap: 8px;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* STEP NAVIGATION */
/* ─────────────────────────────────────────────────────────────────────────── */
.step-nav {
  display: flex;
  gap: 8px;
  padding: 8px;
  background: white;
  border: 1px solid #e8e4df;
  border-radius: 16px;
  margin-bottom: 24px;
  overflow-x: auto;
}

.step-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: transparent;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.step-item:hover {
  background: #f8f6f3;
}

.step-item.active {
  background: #1a1a2e;
}

.step-item.active .step-number {
  background: white;
  color: #1a1a2e;
}

.step-item.active .step-label strong {
  color: white;
}

.step-item.active .step-label small {
  color: rgba(255,255,255,0.7);
}

.step-item.complete .step-number {
  background: #52b788;
  color: white;
}

.step-number {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f0ebe5;
  border-radius: 10px;
  color: #6b6572;
  transition: all 0.2s ease;
}

.step-label {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.step-label strong {
  font-size: 14px;
  font-weight: 600;
  color: #1a1a2e;
}

.step-label small {
  font-size: 11px;
  color: #9a948c;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* STEP CONTENT */
/* ─────────────────────────────────────────────────────────────────────────── */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.fade-in {
  animation: fadeIn 0.3s ease;
}

.step-content {
  margin-bottom: 40px;
}

.step-card {
  background: white;
  border: 1px solid #e8e4df;
  border-radius: 20px;
  padding: 28px;
  box-shadow: 0 4px 24px rgba(26, 26, 46, 0.04);
}

.card-header {
  margin-bottom: 24px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.card-header h2 {
  font-family: 'DM Sans', sans-serif;
  font-size: 22px;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0 0 4px;
}

.card-header p {
  color: #6b6572;
  margin: 0;
  font-size: 14px;
}

.card-footer {
  display: flex;
  gap: 12px;
  padding-top: 24px;
  margin-top: 24px;
  border-top: 1px solid #f0ebe5;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* FORMS */
/* ─────────────────────────────────────────────────────────────────────────── */
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-field.span-2 {
  grid-column: span 2;
}

.form-field label {
  font-size: 13px;
  font-weight: 600;
  color: #3b3543;
}

.form-field input,
.form-field textarea {
  padding: 14px 16px;
  background: #faf9f7;
  border: 1px solid #e0dcd6;
  border-radius: 12px;
  font-size: 14px;
  color: #1a1a2e;
  transition: all 0.2s ease;
  font-family: inherit;
}

.form-field input:focus,
.form-field textarea:focus {
  outline: none;
  border-color: #e07a5f;
  background: white;
  box-shadow: 0 0 0 3px rgba(224, 122, 95, 0.1);
}

.form-field input::placeholder,
.form-field textarea::placeholder {
  color: #a09a92;
}

.form-field textarea {
  resize: vertical;
  min-height: 140px;
}

.field-hint {
  font-size: 12px;
  color: #9a948c;
}

.category-chip-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.category-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid #ddd5cb;
  background: #fff;
  color: #3b3543;
  border-radius: 999px;
  padding: 8px 12px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.category-chip:hover {
  border-color: #e07a5f;
  transform: translateY(-1px);
}

.category-chip.selected {
  background: rgba(224, 122, 95, 0.12);
  border-color: rgba(224, 122, 95, 0.45);
  color: #a14f3c;
}

.select-wrapper {
  position: relative;
}

.select-wrapper select {
  width: 100%;
  padding: 14px 40px 14px 16px;
  background: #faf9f7;
  border: 1px solid #e0dcd6;
  border-radius: 12px;
  font-size: 14px;
  color: #1a1a2e;
  cursor: pointer;
  appearance: none;
  font-family: inherit;
}

.select-wrapper select:focus {
  outline: none;
  border-color: #e07a5f;
  background: white;
  box-shadow: 0 0 0 3px rgba(224, 122, 95, 0.1);
}

.select-wrapper svg {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: #6b6572;
  pointer-events: none;
}

.input-with-icon {
  position: relative;
}

.input-with-icon svg {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: #9a948c;
}

.input-with-icon input {
  padding-left: 44px;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* LIST BUILDER */
/* ─────────────────────────────────────────────────────────────────────────── */
.list-builder {
  background: #faf9f7;
  border: 1px solid #e8e4df;
  border-radius: 14px;
  padding: 20px;
  margin-bottom: 20px;
}

.details-layout {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.details-layout .list-builder {
  margin-bottom: 0;
}

.list-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  color: #1a1a2e;
}

.list-header h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.list-item {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}

.list-item input {
  flex: 1;
  padding: 12px 14px;
  background: white;
  border: 1px solid #e0dcd6;
  border-radius: 10px;
  font-size: 14px;
}

.list-item input:focus {
  outline: none;
  border-color: #e07a5f;
  box-shadow: 0 0 0 3px rgba(224, 122, 95, 0.1);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* CURRICULUM BUILDER */
/* ─────────────────────────────────────────────────────────────────────────── */
.curriculum-card {
  padding: 24px;
}

.curriculum-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 40px;
  color: #9a948c;
  text-align: center;
}

.curriculum-empty p {
  margin-top: 16px;
  max-width: 300px;
}

.curriculum-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.module-card {
  background: #faf9f7;
  border: 1px solid #e8e4df;
  border-radius: 14px;
  overflow: hidden;
}

.module-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px;
  background: white;
  border-bottom: 1px solid #f0ebe5;
}

.module-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: #f0ebe5;
  border: none;
  border-radius: 8px;
  color: #6b6572;
  cursor: pointer;
  transition: all 0.15s ease;
}

.module-toggle:hover {
  background: #e8e4df;
  color: #1a1a2e;
}

.module-grip {
  color: #c5c0b8;
  cursor: grab;
}

.module-title-input {
  flex: 1;
  padding: 10px 14px;
  background: #faf9f7;
  border: 1px solid transparent;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #1a1a2e;
  transition: all 0.15s ease;
}

.module-title-input:focus {
  outline: none;
  background: white;
  border-color: #e07a5f;
}

.module-meta {
  font-size: 12px;
  color: #9a948c;
  padding: 0 12px;
}

.module-actions {
  display: flex;
  gap: 4px;
}

.lesson-list {
  padding: 12px 16px 16px;
}

.lesson-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: white;
  border: 1px solid #e8e4df;
  border-radius: 10px;
  margin-bottom: 8px;
  transition: all 0.15s ease;
}

.lesson-item:hover {
  border-color: #d5cdc4;
  box-shadow: 0 2px 8px rgba(26, 26, 46, 0.04);
}

.lesson-grip {
  color: #c5c0b8;
  cursor: grab;
}

.lesson-type {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f0ebe5;
  border-radius: 8px;
  color: #6b6572;
}

.lesson-info {
  flex: 1;
  min-width: 0;
}

.lesson-title {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #1a1a2e;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lesson-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #9a948c;
  margin-top: 2px;
}

.preview-badge {
  padding: 2px 8px;
  background: rgba(224, 122, 95, 0.1);
  color: #e07a5f;
  border-radius: 6px;
  font-weight: 600;
  font-size: 10px;
  text-transform: uppercase;
}

.video-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  background: rgba(82, 183, 136, 0.1);
  color: #52b788;
  border-radius: 6px;
  font-weight: 500;
  font-size: 10px;
}

.lesson-actions {
  display: flex;
  gap: 2px;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* MEDIA UPLOAD */
/* ─────────────────────────────────────────────────────────────────────────── */
.media-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.media-upload label {
  font-size: 13px;
  font-weight: 600;
  color: #3b3543;
  display: block;
  margin-bottom: 8px;
}

.dropzone {
  position: relative;
  border: 2px dashed #d5cdc4;
  border-radius: 14px;
  background: #faf9f7;
  overflow: hidden;
  transition: all 0.2s ease;
}

.dropzone:hover {
  border-color: #e07a5f;
  background: #fff;
}

.dropzone.has-file {
  border-style: solid;
  border-color: #e8e4df;
}

.dropzone-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: #9a948c;
  cursor: pointer;
}

.dropzone-content span {
  margin-top: 12px;
  font-weight: 500;
  color: #6b6572;
}

.dropzone-content small {
  margin-top: 4px;
  font-size: 12px;
}

.dropzone-content input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.preview-container {
  position: relative;
  aspect-ratio: 16/9;
}

.preview-container img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.btn-remove-preview {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 32px;
  height: 32px;
  background: rgba(0,0,0,0.6);
  border: none;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.btn-remove-preview:hover {
  background: rgba(220, 53, 69, 0.9);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* PUBLISH */
/* ─────────────────────────────────────────────────────────────────────────── */
.publish-card {
  text-align: center;
}

.publish-status {
  margin-bottom: 32px;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: #f8f6f3;
  border-radius: 100px;
  font-weight: 600;
  font-size: 14px;
  color: #1a1a2e;
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.status-dot.published {
  background: #52b788;
  box-shadow: 0 0 8px rgba(82, 183, 136, 0.5);
}

.status-dot.draft {
  background: #f2cc8f;
  box-shadow: 0 0 8px rgba(242, 204, 143, 0.5);
}

.checklist {
  max-width: 320px;
  margin: 0 auto 32px;
  text-align: left;
}

.checklist h3 {
  font-size: 14px;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0 0 16px;
  text-align: center;
}

.checklist-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #faf9f7;
  border-radius: 10px;
  margin-bottom: 8px;
  color: #9a948c;
  font-size: 14px;
}

.checklist-item.done {
  background: rgba(82, 183, 136, 0.1);
  color: #1a1a2e;
}

.checklist-item.done svg {
  color: #52b788;
}

.checklist-item svg {
  flex-shrink: 0;
}

.publish-actions {
  margin-bottom: 16px;
}

.publish-hint {
  color: #9a948c;
  font-size: 13px;
  margin: 0;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* MODAL */
/* ─────────────────────────────────────────────────────────────────────────── */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(26, 26, 46, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
  backdrop-filter: blur(4px);
}

.modal-content {
  width: 100%;
  max-width: 760px;
  max-height: 90vh;
  background: white;
  border-radius: 20px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  animation: modalIn 0.2s ease;
}

@keyframes modalIn {
  from {
    opacity: 0;
    transform: scale(0.95) translateY(10px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid #f0ebe5;
}

.modal-header h2 {
  font-family: 'DM Sans', sans-serif;
  font-size: 20px;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0;
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
  flex: 1;
  display: grid;
  gap: 16px;
}

.modal-body input:not([type='checkbox']):not([type='radio']),
.modal-body textarea {
  appearance: none;
  -webkit-appearance: none;
}

.modal-body input[type='number']::-webkit-outer-spin-button,
.modal-body input[type='number']::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.modal-body input[type='number'] {
  -moz-appearance: textfield;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 24px;
  border-top: 1px solid #f0ebe5;
  background: #faf9f7;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

.field-hint {
  display: block;
  margin-top: 6px;
  color: #8c8592;
  font-size: 12px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: normal;
  cursor: pointer;
  color: #3b3543;
}

.checkbox-label span {
  color: #3b3543;
}

.checkbox-label input {
  width: 14px;
  height: 14px;
  min-width: 14px;
  margin: 0;
  padding: 0;
  border: 1px solid #c8c0b6;
  border-radius: 4px;
  background: #fff;
  box-shadow: none;
  appearance: auto;
  -webkit-appearance: checkbox;
  cursor: pointer;
  accent-color: #e07a5f;
}

.checkbox-label input:focus {
  outline: none;
  box-shadow: 0 0 0 2px rgba(224, 122, 95, 0.2);
}

.video-dropzone {
  border: 2px dashed #d5cdc4;
  border-radius: 14px;
  background: #faf9f7;
  overflow: hidden;
  transition: all 0.2s ease;
}

.video-selected {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: rgba(82, 183, 136, 0.1);
  color: #1a1a2e;
}

.video-selected.existing {
  background: #f0ebe5;
}

.video-selected span {
  flex: 1;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.video-selected svg:first-child {
  color: #52b788;
}

.btn-change-video {
  padding: 8px 14px;
  background: #e07a5f;
  color: white;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-change-video:hover {
  background: #c9694f;
}

.btn-change-video input {
  display: none;
}

.dropzone-content-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
  gap: 8px;
  text-align: center;
  color: #6b6572;
}

.dropzone-content-wrapper svg {
  color: #9a948c;
  margin-bottom: 8px;
}

.dropzone-content-wrapper span {
  font-weight: 500;
  color: #1a1a2e;
}

.dropzone-content-wrapper small {
  font-size: 12px;
  color: #9a948c;
}

.upload-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 20px;
  margin-top: 12px;
  background: #e07a5f;
  color: white;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.upload-btn:hover {
  background: #c9694f;
  transform: translateY(-1px);
}

.upload-btn input {
  display: none;
}

.form-divider {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 20px 0;
  color: #9a948c;
  font-size: 13px;
}

.form-divider::before,
.form-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #e8e4df;
}

.quiz-builder {
  border: 1px solid #e8e4df;
  border-radius: 14px;
  padding: 16px;
  background: #faf9f7;
  margin-bottom: 16px;
}

.quiz-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
}

.quiz-header-actions {
  display: inline-flex;
  gap: 8px;
  align-items: center;
}

.quiz-header h3 {
  margin: 0;
  font-family: 'DM Sans', sans-serif;
  font-size: 16px;
  color: #1a1a2e;
}

.quiz-header p {
  margin: 4px 0 0;
  color: #6b6572;
  font-size: 13px;
}

.quiz-empty {
  padding: 14px;
  border-radius: 10px;
  border: 1px dashed #d5cdc4;
  color: #8c8592;
  font-size: 13px;
  background: #fff;
}

.quiz-question-card {
  background: #fff;
  border: 1px solid #ece7e1;
  border-radius: 12px;
  padding: 14px;
  margin-top: 12px;
}

.quiz-question-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.quiz-question-head span {
  font-size: 13px;
  font-weight: 700;
  color: #1a1a2e;
}

.quiz-options-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.quiz-options-grid input {
  color: #1a1a2e;
  -webkit-text-fill-color: #1a1a2e;
}

.resource-panel {
  border: 1px solid #e8e4df;
  border-radius: 14px;
  padding: 16px;
  background: #fcfbf9;
  margin-bottom: 16px;
}

.resource-panel-head h3 {
  margin: 0;
  font-family: 'DM Sans', sans-serif;
  font-size: 16px;
  color: #1a1a2e;
}

.resource-panel-head p {
  margin: 4px 0 10px;
  color: #6b6572;
  font-size: 13px;
}

.resource-group {
  border: 1px solid #ece7e1;
  border-radius: 12px;
  background: #fff;
  padding: 12px;
  margin-top: 12px;
}

.resource-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.resource-group-head span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  color: #3b3543;
}

.resource-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  min-width: 0;
}

.resource-row:last-child {
  margin-bottom: 0;
}

.resource-row input {
  flex: 1;
  min-width: 0;
  appearance: none;
  -webkit-appearance: none;
  border: 1px solid #ddd5cb;
  border-radius: 10px;
  background: #fff;
  color: #1a1a2e;
  padding: 11px 12px;
  font-size: 13px;
  box-shadow: inset 0 1px 2px rgba(26, 26, 46, 0.04);
}

.resource-row input:focus {
  outline: none;
  border-color: #e07a5f;
  box-shadow: 0 0 0 3px rgba(224, 122, 95, 0.14);
}

.multi-correct-grid {
  display: grid;
  gap: 8px;
  margin-top: 8px;
}

.btn-upload-inline {
  position: relative;
  overflow: hidden;
}

.btn-upload-inline input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.resource-empty {
  margin: 0;
  font-size: 12px;
  color: #8f8895;
  border: 1px dashed #dfd8cf;
  border-radius: 10px;
  padding: 10px;
  background: #fcfbfa;
}

.resource-file-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px;
  border: 1px solid #ece7e1;
  border-radius: 10px;
  margin-top: 8px;
}

.resource-file-row.pending {
  background: #fff9f4;
}

.resource-file-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.resource-file-meta span,
.resource-file-meta a {
  font-size: 13px;
  color: #3d3745;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 620px;
  text-decoration: none;
}

.resource-file-meta a:hover {
  color: #a14f3c;
  text-decoration: underline;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* RESPONSIVE */
/* ─────────────────────────────────────────────────────────────────────────── */
@media (max-width: 1024px) {
  .studio-main {
    margin-left: 0;
    padding: 24px;
  }
  
  .form-grid {
    grid-template-columns: 1fr;
  }
  
  .form-field.span-2 {
    grid-column: span 1;
  }
  
  .media-grid {
    grid-template-columns: 1fr;
  }

  .quiz-options-grid {
    grid-template-columns: 1fr;
  }
  
  .step-nav {
    flex-wrap: nowrap;
    -webkit-overflow-scrolling: touch;
  }
}
`;

export default InstructorCourseStudio;
