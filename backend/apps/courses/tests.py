"""
Course app tests
"""

from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from .models import Course, Category, Enrollment

User = get_user_model()


class CourseModelTest(TestCase):
    def setUp(self):
        self.instructor = User.objects.create_user(
            email='instructor@example.com',
            username='instructor',
            password='pass123',
            role='instructor'
        )
        self.category = Category.objects.create(
            name='Programming',
            slug='programming'
        )
        self.course = Course.objects.create(
            title='Python Basics',
            description='Learn Python',
            instructor=self.instructor,
            category=self.category,
            max_students=30
        )
    
    def test_course_creation(self):
        self.assertEqual(self.course.title, 'Python Basics')
        self.assertEqual(self.course.instructor, self.instructor)
        self.assertIsNotNone(self.course.slug)
    
    def test_course_enrollment_count(self):
        self.assertEqual(self.course.enrolled_count, 0)
        
        student = User.objects.create_user(
            email='student@example.com',
            username='student',
            password='pass123',
            role='student'
        )
        Enrollment.objects.create(course=self.course, student=student)
        
        self.assertEqual(self.course.enrolled_count, 1)
    
    def test_course_full_status(self):
        self.assertFalse(self.course.is_full)
