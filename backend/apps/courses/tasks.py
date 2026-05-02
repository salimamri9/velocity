"""
Celery tasks for course operations
"""

from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings
from .models import Course, Enrollment


@shared_task
def send_enrollment_confirmation(enrollment_id):
    """
    Send enrollment confirmation email
    """
    try:
        enrollment = Enrollment.objects.get(id=enrollment_id)
        subject = f'Enrolled in {enrollment.course.title}'
        message = f'You have successfully enrolled in {enrollment.course.title}.\n\nInstructor: {enrollment.course.instructor.get_full_name()}'
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [enrollment.student.email],
            fail_silently=False,
        )
        return f'Enrollment confirmation sent to {enrollment.student.email}'
    except Enrollment.DoesNotExist:
        return 'Enrollment not found'


@shared_task
def send_course_announcement(course_id, announcement_title, announcement_content):
    """
    Send course announcement to all enrolled students
    """
    try:
        course = Course.objects.get(id=course_id)
        enrollments = course.enrollments.filter(is_active=True)
        student_emails = [e.student.email for e in enrollments]
        
        if student_emails:
            send_mail(
                f'[{course.title}] {announcement_title}',
                announcement_content,
                settings.DEFAULT_FROM_EMAIL,
                student_emails,
                fail_silently=False,
            )
            return f'Announcement sent to {len(student_emails)} students'
        return 'No enrolled students'
    except Course.DoesNotExist:
        return 'Course not found'
