from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import CategoryViewSet, CourseViewSet, CourseMaterialViewSet, CourseModuleViewSet, CourseChapterViewSet
from .analytics_views import (
    instructor_analytics,
    course_analytics,
    student_dashboard,
    instructor_dashboard,
)

router = DefaultRouter()
router.register('categories', CategoryViewSet)
router.register('courses', CourseViewSet)
router.register('materials', CourseMaterialViewSet)
router.register('modules', CourseModuleViewSet)
router.register('chapters', CourseChapterViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('analytics/instructor/', instructor_analytics, name='instructor-analytics'),
    path('analytics/course/<int:course_id>/', course_analytics, name='course-analytics'),
    path('analytics/dashboard/student/', student_dashboard, name='student-dashboard'),
    path('analytics/dashboard/instructor/', instructor_dashboard, name='instructor-dashboard'),
]
