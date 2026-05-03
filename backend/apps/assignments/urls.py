from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AssignmentViewSet, AssignmentSubmissionViewSet

router = DefaultRouter()
router.register('assignments', AssignmentViewSet)
router.register('submissions', AssignmentSubmissionViewSet)

urlpatterns = [path('', include(router.urls))]
