"""
User app tests
"""

from django.test import TestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APIClient
from rest_framework import status
from .models import EmailOTP

User = get_user_model()


class UserModelTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email='test@example.com',
            username='testuser',
            password='testpass123',
            first_name='Test',
            last_name='User',
            role='student'
        )
    
    def test_user_creation(self):
        self.assertEqual(self.user.email, 'test@example.com')
        self.assertEqual(self.user.role, 'student')
        self.assertTrue(self.user.check_password('testpass123'))
    
    def test_user_full_name(self):
        self.assertEqual(self.user.full_name, 'Test User')
    
    def test_user_roles(self):
        self.assertTrue(self.user.is_student())
        self.assertFalse(self.user.is_instructor())
        self.assertFalse(self.user.is_admin())


class UserAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='test@example.com',
            username='testuser',
            password='testpass123',
            first_name='Test',
            last_name='User',
            role='student'
        )
    
    def test_user_registration(self):
        EmailOTP.objects.create(
            email='newuser@example.com',
            purpose='registration',
            code='123456',
            expires_at=timezone.now() + timedelta(minutes=10),
        )
        data = {
            'email': 'newuser@example.com',
            'username': 'newuser',
            'password': 'newpass123',
            'password2': 'newpass123',
            'otp_code': '123456',
            'first_name': 'New',
            'last_name': 'User',
            'role': 'student'
        }
        response = self.client.post('/api/auth/register/', data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
    
    def test_user_login(self):
        data = {
            'email': 'test@example.com',
            'password': 'testpass123'
        }
        response = self.client.post('/api/auth/login/', data)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
