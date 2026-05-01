from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from django.db.models import Q, Count, Avg
from django.utils import timezone
from math import ceil
import hashlib
import random
import re
from .models import Category, Course, Enrollment, CourseMaterial, CourseModule, CourseChapter, ChapterProgress, CourseRating
from .serializers import *
from core.permissions import IsAdminOrInstructor, IsStudent

STOP_WORDS = {
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'have',
    'how', 'in', 'into', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'their',
    'this', 'to', 'was', 'were', 'what', 'when', 'where', 'which', 'who', 'why', 'with',
    'you', 'your', 'we', 'our', 'they', 'them', 'can', 'will', 'should',
}


def _split_sentences(transcript):
    candidates = re.split(r'(?<=[.!?])\s+', transcript)
    cleaned = [sentence.strip() for sentence in candidates if sentence and sentence.strip()]
    return [sentence for sentence in cleaned if len(sentence.split()) >= 8]


def _tokenize_words(text):
    return re.findall(r"[A-Za-z][A-Za-z0-9'-]{2,}", text)


def _build_quiz_from_transcript(transcript, count=4):
    if not transcript or len(transcript.split()) < 35:
        return []

    seed = int(hashlib.sha256(transcript.encode('utf-8')).hexdigest(), 16) % (2 ** 32)
    rng = random.Random(seed)

    sentences = _split_sentences(transcript)
    if not sentences:
        return []

    rng.shuffle(sentences)

    global_terms = []
    for word in _tokenize_words(transcript):
        lowered = word.lower()
        if lowered in STOP_WORDS or len(lowered) < 4:
            continue
        global_terms.append(word)

    unique_terms = []
    seen_terms = set()
    for term in global_terms:
        lowered = term.lower()
        if lowered in seen_terms:
            continue
        seen_terms.add(lowered)
        unique_terms.append(term)

    questions = []
    for sentence in sentences:
        words = _tokenize_words(sentence)
        candidate_answers = [w for w in words if w.lower() not in STOP_WORDS and len(w) >= 4]
        if not candidate_answers:
            continue

        rng.shuffle(candidate_answers)
        answer = sorted(candidate_answers, key=lambda item: len(item), reverse=True)[0]
        pattern = re.compile(rf'\b{re.escape(answer)}\b', re.IGNORECASE)
        if not pattern.search(sentence):
            continue

        prompt = pattern.sub('_____', sentence, count=1)
        if prompt == sentence:
            continue

        distractor_pool = [
            term for term in unique_terms
            if term.lower() != answer.lower() and len(term) >= max(4, len(answer) - 2)
        ]
        rng.shuffle(distractor_pool)
        distractors = []
        seen = set()
        for term in distractor_pool:
            lowered = term.lower()
            if lowered in seen:
                continue
            seen.add(lowered)
            distractors.append(term)
            if len(distractors) == 3:
                break
        if len(distractors) < 3:
            continue

        options = [answer] + distractors
        rng.shuffle(options)
        correct_option = options.index(answer)
        questions.append({
            'type': 'single_choice',
            'question': f'Complete the statement from the lesson: "{prompt}"',
            'options': options,
            'correct_option': correct_option,
            'explanation': f'The exact wording in the transcript uses "{answer}".',
        })
        if len(questions) >= count:
            break

    return questions


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated]

class CourseViewSet(viewsets.ModelViewSet):
    queryset = Course.objects.all()
    serializer_class = CourseSerializer
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return CourseCreateSerializer
        return CourseSerializer

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return Course.objects.none()
        if user.role == 'admin':
            qs = Course.objects.all()
        elif user.role == 'instructor':
            qs = Course.objects.filter(instructor=user)
        else:
            qs = Course.objects.filter(Q(status='published') | Q(is_published=True))
        query = self.request.query_params.get('q')
        category = self.request.query_params.get('category')
        difficulty = self.request.query_params.get('difficulty')
        language = self.request.query_params.get('language')
        sort = self.request.query_params.get('sort')

        if query:
            qs = qs.filter(
                Q(title__icontains=query) |
                Q(subtitle__icontains=query) |
                Q(description__icontains=query)
            )
        if category and category != 'all':
            qs = qs.filter(Q(category__slug=category) | Q(secondary_category__slug=category))
        if difficulty and difficulty != 'all':
            qs = qs.filter(difficulty_level=difficulty)
        if language and language != 'all':
            qs = qs.filter(language__iexact=language)

        if sort == 'popular':
            qs = qs.annotate(
                enrollment_total=Count('enrollments', filter=Q(enrollments__is_active=True))
            ).order_by('-enrollment_total', '-created_at')
        elif sort == 'highest_rated':
            qs = qs.order_by('-average_rating', '-created_at')
        elif sort == 'newest':
            qs = qs.order_by('-created_at')
        return qs

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdminOrInstructor()]
        if self.action == 'enroll':
            return [IsStudent()]
        return [IsAuthenticated()]
    
    def perform_create(self, serializer):
        serializer.save(instructor=self.request.user)

    def perform_update(self, serializer):
        serializer.save()
    
    @action(detail=True, methods=['post'], permission_classes=[IsStudent])
    def enroll(self, request, pk=None):
        course = self.get_object()
        if course.is_full:
            return Response({'error': 'Course is full'}, status=status.HTTP_400_BAD_REQUEST)
        enrollment, created = Enrollment.objects.get_or_create(
            course=course,
            student=request.user
        )
        if not created:
            enrollment.is_active = True
            enrollment.save(update_fields=['is_active'])
            return Response(EnrollmentSerializer(enrollment).data, status=status.HTTP_200_OK)
        return Response(EnrollmentSerializer(enrollment).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'], permission_classes=[IsAuthenticated])
    def enrollment_status(self, request, pk=None):
        course = self.get_object()
        is_enrolled = False
        if request.user.role == 'student':
            is_enrolled = Enrollment.objects.filter(
                course=course, student=request.user, is_active=True
            ).exists()
        return Response({'is_enrolled': is_enrolled})

    @action(detail=True, methods=['post'], permission_classes=[IsStudent])
    def rate(self, request, pk=None):
        course = self.get_object()
        enrolled = Enrollment.objects.filter(course=course, student=request.user, is_active=True).exists()
        if not enrolled:
            return Response({'detail': 'You must be enrolled to rate this course.'}, status=status.HTTP_403_FORBIDDEN)

        total_lessons = CourseChapter.objects.filter(module__course=course).count()
        if total_lessons <= 0:
            return Response({'detail': 'This course has no lessons yet.'}, status=status.HTTP_400_BAD_REQUEST)

        completed_lessons = ChapterProgress.objects.filter(
            student=request.user,
            chapter__module__course=course,
            is_completed=True,
        ).count()
        minimum_required = max(1, ceil(total_lessons * 0.25))
        if completed_lessons < minimum_required:
            return Response(
                {
                    'detail': 'You can rate this course after completing at least 25% of lessons.',
                    'completed_lessons': completed_lessons,
                    'total_lessons': total_lessons,
                    'minimum_required': minimum_required,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            rating_value = int(request.data.get('rating'))
        except (TypeError, ValueError):
            return Response({'detail': 'rating must be an integer between 1 and 5.'}, status=status.HTTP_400_BAD_REQUEST)

        if rating_value < 1 or rating_value > 5:
            return Response({'detail': 'rating must be between 1 and 5.'}, status=status.HTTP_400_BAD_REQUEST)

        rating, created = CourseRating.objects.update_or_create(
            course=course,
            student=request.user,
            defaults={'rating': rating_value},
        )
        average = CourseRating.objects.filter(course=course).aggregate(avg=Avg('rating'))['avg'] or 0
        course.average_rating = round(average, 2)
        course.save(update_fields=['average_rating', 'updated_at'])

        return Response(
            {
                'rating': rating.rating,
                'average_rating': float(course.average_rating),
                'created': created,
            },
            status=status.HTTP_200_OK,
        )

class CourseMaterialViewSet(viewsets.ModelViewSet):
    queryset = CourseMaterial.objects.all()
    serializer_class = CourseMaterialSerializer
    permission_classes = [IsAuthenticated]


class CourseModuleViewSet(viewsets.ModelViewSet):
    queryset = CourseModule.objects.select_related('course').all()
    serializer_class = CourseModuleSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdminOrInstructor()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == 'admin':
            return qs
        if user.role == 'instructor':
            return qs.filter(course__instructor=user)
        enrolled_ids = Enrollment.objects.filter(student=user, is_active=True).values_list('course_id', flat=True)
        return qs.filter(course_id__in=enrolled_ids)

    def perform_create(self, serializer):
        course = serializer.validated_data['course']
        user = self.request.user
        if user.role == 'instructor' and course.instructor_id != user.id:
            raise PermissionDenied('You can only modify your own courses.')
        serializer.save()

    @action(detail=False, methods=['post'], permission_classes=[IsAdminOrInstructor])
    def reorder(self, request):
        items = request.data.get('items', [])
        for item in items:
            module = CourseModule.objects.filter(id=item.get('id')).first()
            if not module:
                continue
            if request.user.role == 'instructor' and module.course.instructor_id != request.user.id:
                continue
            module.order = item.get('order', 0)
            module.save(update_fields=['order'])
        return Response({'detail': 'Module order updated.'})


class CourseChapterViewSet(viewsets.ModelViewSet):
    queryset = CourseChapter.objects.select_related('module', 'module__course').all()
    serializer_class = CourseChapterSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdminOrInstructor()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role in ['instructor', 'admin']:
            if user.role == 'admin':
                return qs
            return qs.filter(module__course__instructor=user)
        enrolled_course_ids = Enrollment.objects.filter(student=user, is_active=True).values_list('course_id', flat=True)
        return (qs.filter(
            module__course_id__in=enrolled_course_ids
        ) | qs.filter(is_preview=True)).distinct()

    def perform_create(self, serializer):
        module = serializer.validated_data['module']
        user = self.request.user
        if user.role == 'instructor' and module.course.instructor_id != user.id:
            raise PermissionDenied('You can only modify your own courses.')
        serializer.save()

    @action(detail=False, methods=['post'], permission_classes=[IsAdminOrInstructor], url_path='generate-quiz')
    def generate_quiz(self, request):
        transcript = str(request.data.get('transcript', '')).strip()
        if len(transcript) < 120:
            return Response(
                {'detail': 'Transcript is too short. Add more lesson transcript text first.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            count = int(request.data.get('count', 4))
        except (TypeError, ValueError):
            count = 4
        count = max(2, min(count, 8))

        quiz_questions = _build_quiz_from_transcript(transcript, count=count)
        if not quiz_questions:
            return Response(
                {'detail': 'Could not generate quiz questions from this transcript. Expand transcript content and try again.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({'quiz_questions': quiz_questions}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], permission_classes=[IsStudent])
    def complete(self, request, pk=None):
        chapter = self.get_object()
        enrollment = Enrollment.objects.filter(
            student=request.user, course=chapter.module.course, is_active=True
        ).first()
        is_enrolled = enrollment is not None
        if not chapter.is_preview and not is_enrolled:
            return Response({'detail': 'Enroll to complete this chapter.'}, status=status.HTTP_403_FORBIDDEN)

        progress, _ = ChapterProgress.objects.get_or_create(chapter=chapter, student=request.user)
        progress.is_completed = True
        progress.completed_at = timezone.now()
        progress.last_accessed_at = timezone.now()
        progress.save()

        if enrollment:
            total_lessons = CourseChapter.objects.filter(module__course=chapter.module.course).count()
            completed_lessons = ChapterProgress.objects.filter(
                student=request.user,
                chapter__module__course=chapter.module.course,
                is_completed=True,
            ).count()
            if total_lessons > 0 and completed_lessons >= total_lessons and enrollment.completed_at is None:
                enrollment.completed_at = timezone.now()
                enrollment.save(update_fields=['completed_at'])
        return Response(ChapterProgressSerializer(progress).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], permission_classes=[IsStudent])
    def progress(self, request, pk=None):
        chapter = self.get_object()
        is_enrolled = Enrollment.objects.filter(
            student=request.user, course=chapter.module.course, is_active=True
        ).exists()
        if not chapter.is_preview and not is_enrolled:
            return Response({'detail': 'Enroll to access this chapter.'}, status=status.HTTP_403_FORBIDDEN)

        progress, _ = ChapterProgress.objects.get_or_create(chapter=chapter, student=request.user)
        progress.last_position_seconds = int(request.data.get('last_position_seconds', progress.last_position_seconds or 0))
        progress.last_accessed_at = timezone.now()
        progress.save()
        return Response(ChapterProgressSerializer(progress).data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'], permission_classes=[IsAdminOrInstructor])
    def reorder(self, request):
        items = request.data.get('items', [])
        for item in items:
            chapter = CourseChapter.objects.select_related('module__course').filter(id=item.get('id')).first()
            if not chapter:
                continue
            if request.user.role == 'instructor' and chapter.module.course.instructor_id != request.user.id:
                continue
            chapter.order = item.get('order', 0)
            chapter.save(update_fields=['order'])
        return Response({'detail': 'Lesson order updated.'})
