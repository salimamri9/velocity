"""
Instructor Analytics Views
"""
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.db.models import Count, Q, Avg, Sum
from django.utils import timezone
from datetime import timedelta
from apps.courses.models import Course, Enrollment, ChapterProgress, CourseRating, CourseChapter
from apps.users.models import User


def _current_streak(completion_dates):
    """
    Calculate consecutive learning streak based on lesson completion dates.
    """
    if not completion_dates:
        return 0

    ordered = sorted(set(completion_dates), reverse=True)
    today = timezone.now().date()
    latest = ordered[0]

    if latest < today - timedelta(days=1):
        return 0

    streak = 0
    cursor = latest
    date_set = set(ordered)
    while cursor in date_set:
        streak += 1
        cursor = cursor - timedelta(days=1)
    return streak


def _minutes_to_human(minutes):
    mins = int(minutes or 0)
    hours = mins // 60
    remaining = mins % 60
    return {
        'minutes': mins,
        'hours': hours,
        'remaining_minutes': remaining,
        'label': f'{hours}h {remaining}m' if hours else f'{remaining}m'
    }


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def instructor_analytics(request):
    """
    Get comprehensive analytics for instructor dashboard
    """
    user = request.user
    
    # Only instructors and admins can access
    if user.role not in ['instructor', 'admin']:
        return Response(
            {'error': 'Only instructors can access analytics'},
            status=status.HTTP_403_FORBIDDEN
        )
    
    # Get instructor's courses
    courses = Course.objects.filter(instructor=user)
    
    # Basic stats
    total_courses = courses.count()
    published_courses = courses.filter(status='published').count()
    draft_courses = courses.filter(status='draft').count()
    
    # Student stats
    total_students = Enrollment.objects.filter(
        course__instructor=user,
        is_active=True
    ).values('student').distinct().count()
    
    total_enrollments = Enrollment.objects.filter(
        course__instructor=user,
        is_active=True
    ).count()
    
    # Completion stats (derived from chapter progress so analytics stays accurate
    # even if enrollment.completed_at wasn't backfilled for old records)
    completed_enrollments = 0
    completion_rate = 0
    
    # Recent enrollments (last 30 days)
    thirty_days_ago = timezone.now() - timedelta(days=30)
    recent_enrollments = Enrollment.objects.filter(
        course__instructor=user,
        enrolled_at__gte=thirty_days_ago
    ).count()
    
    # Get enrollments by course
    enrollments_by_course = courses.annotate(
        enrollment_count=Count('enrollments', filter=Q(enrollments__is_active=True))
    ).values('id', 'title', 'enrollment_count', 'status', 'thumbnail').order_by('-enrollment_count')[:10]
    
    # Recent student enrollments with details
    recent_student_enrollments = Enrollment.objects.filter(
        course__instructor=user,
        is_active=True
    ).select_related('student', 'course').order_by('-enrolled_at')[:10].values(
        'id',
        'student__first_name',
        'student__last_name',
        'student__email',
        'course__title',
        'course__id',
        'enrolled_at',
        'completed_at'
    )
    
    # Enrollment trend (last 7 days)
    enrollment_trend = []
    for i in range(6, -1, -1):
        date = timezone.now() - timedelta(days=i)
        start_of_day = date.replace(hour=0, minute=0, second=0, microsecond=0)
        end_of_day = start_of_day + timedelta(days=1)
        
        count = Enrollment.objects.filter(
            course__instructor=user,
            enrolled_at__gte=start_of_day,
            enrolled_at__lt=end_of_day
        ).count()
        
        enrollment_trend.append({
            'date': start_of_day.strftime('%Y-%m-%d'),
            'label': start_of_day.strftime('%a'),
            'count': count
        })
    
    # Average course rating
    avg_rating = courses.aggregate(Avg('average_rating'))['average_rating__avg'] or 0
    
    # Chapter completion stats
    total_chapters = sum(
        course.modules.aggregate(
            chapter_count=Count('chapters')
        )['chapter_count'] or 0
        for course in courses
    )
    
    completed_chapters = ChapterProgress.objects.filter(
        chapter__module__course__instructor=user,
        is_completed=True
    ).count()
    
    all_enrollments = list(
        Enrollment.objects.filter(
            course__instructor=user,
            is_active=True
        ).select_related('student', 'course')
    )
    enrolled_student_ids = [enrollment.student_id for enrollment in all_enrollments]
    enrolled_course_ids = [enrollment.course_id for enrollment in all_enrollments]
    unique_course_ids = list(set(enrolled_course_ids))

    course_lesson_count_map = {
        row['module__course_id']: row['count']
        for row in CourseChapter.objects.filter(
            module__course_id__in=unique_course_ids
        ).values('module__course_id').annotate(count=Count('id'))
    }

    completed_count_map = {
        (row['student_id'], row['chapter__module__course_id']): row['count']
        for row in ChapterProgress.objects.filter(
            student_id__in=enrolled_student_ids,
            chapter__module__course_id__in=unique_course_ids,
            is_completed=True
        ).values('student_id', 'chapter__module__course_id').annotate(count=Count('id'))
    }

    completed_enrollments = sum(
        1
        for enrollment in all_enrollments
        if course_lesson_count_map.get(enrollment.course_id, 0) > 0
        and completed_count_map.get((enrollment.student_id, enrollment.course_id), 0)
        >= course_lesson_count_map.get(enrollment.course_id, 0)
    )
    completion_rate = (
        (completed_enrollments / total_enrollments * 100)
        if total_enrollments > 0 else 0
    )

    # Get student list with progress
    student_list = []
    enrollments = Enrollment.objects.filter(
        course__instructor=user,
        is_active=True
    ).select_related('student', 'course').prefetch_related(
        'course__modules__chapters'
    ).order_by('-enrolled_at')[:50]
    
    for enrollment in enrollments:
        total_lessons = course_lesson_count_map.get(enrollment.course_id, 0)
        
        completed_lessons = completed_count_map.get((enrollment.student_id, enrollment.course_id), 0)
        
        progress = (
            (completed_lessons / total_lessons * 100)
            if total_lessons > 0 else 0
        )
        is_completed = total_lessons > 0 and completed_lessons >= total_lessons
        
        student_list.append({
            'enrollment_id': enrollment.id,
            'student_id': enrollment.student.id,
            'student_name': f"{enrollment.student.first_name} {enrollment.student.last_name}".strip() or enrollment.student.email,
            'student_email': enrollment.student.email,
            'course_id': enrollment.course.id,
            'course_title': enrollment.course.title,
            'enrolled_at': enrollment.enrolled_at,
            'progress': round(progress, 1),
            'completed': is_completed,
            'completed_at': enrollment.completed_at if is_completed else None,
            'total_lessons': total_lessons,
            'completed_lessons': completed_lessons
        })
    
    return Response({
        'overview': {
            'total_courses': total_courses,
            'published_courses': published_courses,
            'draft_courses': draft_courses,
            'total_students': total_students,
            'total_enrollments': total_enrollments,
            'completed_enrollments': completed_enrollments,
            'completion_rate': round(completion_rate, 1),
            'recent_enrollments_30d': recent_enrollments,
            'average_rating': round(avg_rating, 2),
            'total_chapters': total_chapters,
            'completed_chapters': completed_chapters
        },
        'enrollments_by_course': list(enrollments_by_course),
        'recent_enrollments': list(recent_student_enrollments),
        'enrollment_trend': enrollment_trend,
        'student_list': student_list
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def student_dashboard(request):
    user = request.user
    if user.role != 'student':
        return Response({'error': 'Only students can access this dashboard.'}, status=status.HTTP_403_FORBIDDEN)

    enrollments = Enrollment.objects.filter(
        student=user,
        is_active=True
    ).select_related('course').prefetch_related('course__modules__chapters')

    enrolled_courses = [enrollment.course for enrollment in enrollments]
    course_ids = [course.id for course in enrolled_courses]

    if not course_ids:
        return Response({
            'overview': {
                'enrolled_courses': 0,
                'in_progress_courses': 0,
                'completed_courses': 0,
                'current_streak_days': 0,
                'consistency_score': 0,
                'completed_study_time': _minutes_to_human(0),
                'curriculum_study_time': _minutes_to_human(0),
            },
            'courses': [],
            'rate_ready_courses': [],
            'recent_completions': [],
        })

    chapter_progress = ChapterProgress.objects.filter(
        student=user,
        chapter__module__course_id__in=course_ids
    ).select_related('chapter', 'chapter__module', 'chapter__module__course')
    ratings_map = {
        row['course_id']: row['rating']
        for row in CourseRating.objects.filter(course_id__in=course_ids, student=user).values('course_id', 'rating')
    }

    completed_progress = [item for item in chapter_progress if item.is_completed]
    completed_chapter_ids = {item.chapter_id for item in completed_progress}
    completion_dates = [item.completed_at.date() for item in completed_progress if item.completed_at]

    course_data = []
    total_completed_minutes = 0
    total_curriculum_minutes = 0
    in_progress_courses = 0
    completed_courses = 0

    for course in enrolled_courses:
        chapters = []
        for module in course.modules.all():
            chapters.extend(list(module.chapters.all()))

        total_lessons = len(chapters)
        completed_lessons = sum(1 for chapter in chapters if chapter.id in completed_chapter_ids)
        progress_percent = round((completed_lessons / total_lessons) * 100) if total_lessons > 0 else 0
        completed_minutes = sum(
            int(chapter.duration_minutes or 0)
            for chapter in chapters
            if chapter.id in completed_chapter_ids
        )
        curriculum_minutes = sum(int(chapter.duration_minutes or 0) for chapter in chapters)

        total_completed_minutes += completed_minutes
        total_curriculum_minutes += curriculum_minutes

        if progress_percent == 100 and total_lessons > 0:
            completed_courses += 1
        elif progress_percent > 0:
            in_progress_courses += 1

        next_lesson = next((chapter for chapter in chapters if chapter.id not in completed_chapter_ids), None)
        minimum_required = max(1, int(total_lessons * 0.25 + 0.9999)) if total_lessons > 0 else 0
        can_rate = completed_lessons >= minimum_required and total_lessons > 0
        current_rating = ratings_map.get(course.id)

        course_data.append({
            'id': course.id,
            'title': course.title,
            'subtitle': course.subtitle,
            'thumbnail': course.thumbnail.url if getattr(course.thumbnail, 'url', None) else None,
            'progress_percent': progress_percent,
            'total_lessons': total_lessons,
            'completed_lessons': completed_lessons,
            'completed_minutes': completed_minutes,
            'curriculum_minutes': curriculum_minutes,
            'next_lesson': {
                'id': next_lesson.id,
                'title': next_lesson.title,
            } if next_lesson else None,
            'average_rating': float(course.average_rating or 0),
            'current_user_rating': current_rating,
            'can_rate': can_rate,
        })

    last_14_days = timezone.now().date() - timedelta(days=13)
    active_days_last_14 = len({date for date in completion_dates if date >= last_14_days})
    consistency_score = round((active_days_last_14 / 14) * 100)

    rate_ready_courses = [
        course for course in course_data
        if course['can_rate'] and not course['current_user_rating']
    ]

    recent_completions = sorted(
        [
            {
                'chapter_id': item.chapter_id,
                'chapter_title': item.chapter.title,
                'course_id': item.chapter.module.course.id,
                'course_title': item.chapter.module.course.title,
                'completed_at': item.completed_at,
                'duration_minutes': int(item.chapter.duration_minutes or 0),
            }
            for item in completed_progress if item.completed_at
        ],
        key=lambda item: item['completed_at'],
        reverse=True,
    )[:10]

    return Response({
        'overview': {
            'enrolled_courses': len(enrolled_courses),
            'in_progress_courses': in_progress_courses,
            'completed_courses': completed_courses,
            'current_streak_days': _current_streak(completion_dates),
            'consistency_score': consistency_score,
            'completed_study_time': _minutes_to_human(total_completed_minutes),
            'curriculum_study_time': _minutes_to_human(total_curriculum_minutes),
        },
        'courses': course_data,
        'rate_ready_courses': rate_ready_courses[:5],
        'recent_completions': recent_completions,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def instructor_dashboard(request):
    user = request.user
    if user.role not in ['instructor', 'admin']:
        return Response({'error': 'Only instructors can access this dashboard.'}, status=status.HTTP_403_FORBIDDEN)

    courses = Course.objects.filter(instructor=user).prefetch_related('modules__chapters__resource_documents')
    enrollments = Enrollment.objects.filter(course__instructor=user, is_active=True).select_related('student', 'course')

    total_courses = courses.count()
    published_courses = courses.filter(status='published').count()
    draft_courses = courses.filter(status='draft').count()
    total_students = enrollments.values('student_id').distinct().count()

    action_queue = []
    quality_cards = []
    pipeline = []

    for course in courses:
        chapters = []
        for module in course.modules.all():
            chapters.extend(list(module.chapters.all()))

        lesson_count = len(chapters)
        missing_transcript = sum(1 for chapter in chapters if not (chapter.transcript or '').strip())
        missing_quiz = sum(1 for chapter in chapters if not (chapter.quiz_questions or []))
        missing_resources = sum(
            1
            for chapter in chapters
            if len(chapter.resource_links or []) == 0 and len(chapter.resource_documents.all()) == 0
        )
        readiness = lesson_count >= 3 and bool(course.thumbnail) and bool((course.description or '').strip())

        if course.status == 'draft' and readiness:
            action_queue.append({
                'type': 'publish-ready',
                'course_id': course.id,
                'course_title': course.title,
                'message': 'Draft is ready to publish',
                'priority': 'high',
            })
        if missing_transcript > 0:
            action_queue.append({
                'type': 'missing-transcript',
                'course_id': course.id,
                'course_title': course.title,
                'message': f'{missing_transcript} lessons missing transcript',
                'priority': 'medium',
            })
        if missing_quiz > 0:
            action_queue.append({
                'type': 'missing-quiz',
                'course_id': course.id,
                'course_title': course.title,
                'message': f'{missing_quiz} lessons missing quiz',
                'priority': 'medium',
            })
        if missing_resources > 0:
            action_queue.append({
                'type': 'missing-resource',
                'course_id': course.id,
                'course_title': course.title,
                'message': f'{missing_resources} lessons missing resources',
                'priority': 'low',
            })

        quality_cards.append({
            'course_id': course.id,
            'title': course.title,
            'status': course.status,
            'average_rating': float(course.average_rating or 0),
            'lesson_count': lesson_count,
            'missing_transcript': missing_transcript,
            'missing_quiz': missing_quiz,
            'missing_resources': missing_resources,
            'quality_score': max(0, 100 - (missing_transcript * 6 + missing_quiz * 6 + missing_resources * 4)),
        })

        pipeline.append({
            'course_id': course.id,
            'title': course.title,
            'status': course.status,
            'is_publish_ready': readiness,
            'enrolled_count': course.enrolled_count,
        })

    at_risk_students = []
    enrolled_student_ids = list({enrollment.student_id for enrollment in enrollments})
    instructor_course_ids = list({enrollment.course_id for enrollment in enrollments})
    completed_count_map = {
        (row['student_id'], row['chapter__module__course_id']): row['count']
        for row in ChapterProgress.objects.filter(
            student_id__in=enrolled_student_ids,
            chapter__module__course_id__in=instructor_course_ids,
            is_completed=True
        ).values('student_id', 'chapter__module__course_id').annotate(count=Count('id'))
    }
    for enrollment in enrollments:
        chapters = []
        for module in enrollment.course.modules.all():
            chapters.extend(list(module.chapters.all()))
        total_lessons = len(chapters)
        if total_lessons == 0:
            continue

        completed_lessons = completed_count_map.get((enrollment.student_id, enrollment.course_id), 0)
        progress = round((completed_lessons / total_lessons) * 100)

        if progress < 25 and enrollment.enrolled_at <= timezone.now() - timedelta(days=7):
            at_risk_students.append({
                'student_id': enrollment.student.id,
                'student_name': f'{enrollment.student.first_name} {enrollment.student.last_name}'.strip() or enrollment.student.email,
                'student_email': enrollment.student.email,
                'course_id': enrollment.course.id,
                'course_title': enrollment.course.title,
                'progress_percent': progress,
                'days_since_enrollment': (timezone.now().date() - enrollment.enrolled_at.date()).days,
            })

    recent_enrollments = list(
        enrollments.order_by('-enrolled_at').values(
            'id',
            'course_id',
            'course__title',
            'student_id',
            'student__first_name',
            'student__last_name',
            'enrolled_at'
        )[:8]
    )
    recent_completions = list(
        ChapterProgress.objects.filter(
            chapter__module__course__instructor=user,
            is_completed=True,
            completed_at__isnull=False
        ).select_related('student', 'chapter__module__course').order_by('-completed_at').values(
            'id',
            'chapter_id',
            'chapter__title',
            'chapter__module__course_id',
            'chapter__module__course__title',
            'student_id',
            'student__first_name',
            'student__last_name',
            'completed_at'
        )[:8]
    )
    recent_ratings = list(
        CourseRating.objects.filter(course__instructor=user).select_related('student', 'course')
        .order_by('-updated_at').values(
            'id',
            'course_id',
            'course__title',
            'student_id',
            'student__first_name',
            'student__last_name',
            'rating',
            'updated_at'
        )[:8]
    )

    priority_order = {'high': 0, 'medium': 1, 'low': 2}
    action_queue = sorted(action_queue, key=lambda item: priority_order.get(item['priority'], 3))[:12]
    quality_cards = sorted(quality_cards, key=lambda item: item['quality_score'])[:8]
    at_risk_students = sorted(at_risk_students, key=lambda item: (item['progress_percent'], -item['days_since_enrollment']))[:10]
    pipeline = sorted(pipeline, key=lambda item: (item['status'] != 'draft', -item['enrolled_count']))

    return Response({
        'overview': {
            'total_courses': total_courses,
            'published_courses': published_courses,
            'draft_courses': draft_courses,
            'total_students': total_students,
            'action_items': len(action_queue),
            'at_risk_students': len(at_risk_students),
        },
        'action_queue': action_queue,
        'quality_cards': quality_cards,
        'at_risk_students': at_risk_students,
        'pipeline': pipeline[:8],
        'recent_activity': {
            'enrollments': recent_enrollments,
            'completions': recent_completions,
            'ratings': recent_ratings,
        },
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def course_analytics(request, course_id):
    """
    Get detailed analytics for a specific course
    """
    user = request.user
    
    try:
        course = Course.objects.get(id=course_id, instructor=user)
    except Course.DoesNotExist:
        return Response(
            {'error': 'Course not found or access denied'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    # Enrollment stats
    enrollments = Enrollment.objects.filter(course=course, is_active=True)
    total_enrolled = enrollments.count()
    completed = enrollments.filter(completed_at__isnull=False).count()
    in_progress = total_enrolled - completed
    
    # Chapter stats
    total_chapters = sum(
        module.chapters.count()
        for module in course.modules.all()
    )
    
    # Student engagement
    students_with_progress = enrollments.filter(
        student__chapter_progress__chapter__module__course=course
    ).distinct().count()
    
    engagement_rate = (
        (students_with_progress / total_enrolled * 100)
        if total_enrolled > 0 else 0
    )
    
    # Module completion rates
    module_stats = []
    for module in course.modules.all().prefetch_related('chapters'):
        chapters = module.chapters.all()
        chapter_count = chapters.count()
        
        if chapter_count > 0:
            completed_views = ChapterProgress.objects.filter(
                chapter__in=chapters,
                is_completed=True
            ).count()
            
            completion_rate = (
                (completed_views / (chapter_count * total_enrolled) * 100)
                if total_enrolled > 0 else 0
            )
            
            module_stats.append({
                'module_id': module.id,
                'module_title': module.title,
                'chapter_count': chapter_count,
                'completion_rate': round(completion_rate, 1)
            })
    
    return Response({
        'course': {
            'id': course.id,
            'title': course.title,
            'status': course.status
        },
        'enrollments': {
            'total': total_enrolled,
            'completed': completed,
            'in_progress': in_progress,
            'completion_rate': round((completed / total_enrolled * 100) if total_enrolled > 0 else 0, 1)
        },
        'engagement': {
            'total_chapters': total_chapters,
            'active_students': students_with_progress,
            'engagement_rate': round(engagement_rate, 1)
        },
        'module_stats': module_stats
    })
