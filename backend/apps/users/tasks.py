"""
Celery tasks for user operations
"""

from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings


@shared_task
def send_welcome_email(user_email, user_name):
    """
    Send welcome email to new users
    """
    subject = 'Welcome to LMS Portal'
    message = f'Hello {user_name},\n\nWelcome to our Learning Management System!\n\nBest regards,\nLMS Team'
    send_mail(
        subject,
        message,
        settings.DEFAULT_FROM_EMAIL,
        [user_email],
        fail_silently=False,
    )
    return f'Welcome email sent to {user_email}'


@shared_task
def send_password_reset_email(user_email, reset_link):
    """
    Send password reset email
    """
    subject = 'Password Reset Request'
    message = f'Click the link to reset your password:\n{reset_link}'
    send_mail(
        subject,
        message,
        settings.DEFAULT_FROM_EMAIL,
        [user_email],
        fail_silently=False,
    )
    return f'Password reset email sent to {user_email}'
