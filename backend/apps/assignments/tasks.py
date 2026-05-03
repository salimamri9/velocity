"""
Celery tasks for assignment operations
"""

from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings
from .models import Assignment, AssignmentSubmission


@shared_task
def send_assignment_reminder(assignment_id):
    """
    Send assignment deadline reminder
    """
    try:
        assignment = Assignment.objects.get(id=assignment_id)
        enrollments = assignment.course.enrollments.filter(is_active=True)
        student_emails = [e.student.email for e in enrollments]
        
        subject = f'Assignment Due Soon: {assignment.title}'
        message = f'Reminder: {assignment.title} is due on {assignment.due_date}'
        
        if student_emails:
            send_mail(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                student_emails,
                fail_silently=False,
            )
            return f'Reminder sent to {len(student_emails)} students'
        return 'No enrolled students'
    except Assignment.DoesNotExist:
        return 'Assignment not found'


@shared_task
def send_grade_notification(submission_id):
    """
    Notify student when assignment is graded
    """
    try:
        submission = AssignmentSubmission.objects.get(id=submission_id)
        if submission.grade is not None:
            subject = f'Assignment Graded: {submission.assignment.title}'
            message = f'Your assignment has been graded.\n\nGrade: {submission.grade}/{submission.assignment.max_points}\n\nFeedback: {submission.feedback or "No feedback provided"}'
            send_mail(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                [submission.student.email],
                fail_silently=False,
            )
            return f'Grade notification sent to {submission.student.email}'
        return 'Assignment not graded yet'
    except AssignmentSubmission.DoesNotExist:
        return 'Submission not found'
