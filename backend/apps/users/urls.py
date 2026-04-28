"""
User URLs
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)
from .views import UserViewSet

router = DefaultRouter()
router.register('users', UserViewSet, basename='users')

urlpatterns = [
    # JWT Authentication
    path('login/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    # User registration
    path('send-otp/', UserViewSet.as_view({'post': 'send_registration_otp'}), name='send-registration-otp'),
    path('register/', UserViewSet.as_view({'post': 'register'}), name='register'),
    
    # Router URLs
    path('', include(router.urls)),
]
