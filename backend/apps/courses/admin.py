from django.contrib import admin
from .models import (
    Category, Course, Enrollment, CourseMaterial, CourseModule,
    CourseChapter, ChapterResourceDocument, ChapterProgress, CourseRating
)

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'created_at']
    prepopulated_fields = {'slug': ('name',)}
    search_fields = ['name']

@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ['title', 'instructor', 'category', 'status', 'is_published', 'created_at']
    list_filter = ['status', 'is_published', 'category', 'difficulty_level', 'created_at']
    search_fields = ['title', 'description', 'instructor__email']
    prepopulated_fields = {'slug': ('title',)}

@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    list_display = ['student', 'course', 'enrolled_at', 'is_active', 'completed_at']
    list_filter = ['is_active', 'enrolled_at', 'completed_at']
    search_fields = ['student__email', 'course__title']

@admin.register(CourseMaterial)
class CourseMaterialAdmin(admin.ModelAdmin):
    list_display = ['title', 'course', 'material_type', 'is_published', 'order']
    list_filter = ['material_type', 'is_published']
    search_fields = ['title', 'course__title']

@admin.register(CourseModule)
class CourseModuleAdmin(admin.ModelAdmin):
    list_display = ['title', 'course', 'order', 'created_at']
    list_filter = ['course']
    search_fields = ['title', 'course__title']

@admin.register(CourseChapter)
class CourseChapterAdmin(admin.ModelAdmin):
    list_display = ['title', 'module', 'content_type', 'is_preview', 'order']
    list_filter = ['content_type', 'is_preview']
    search_fields = ['title', 'module__title']

@admin.register(ChapterResourceDocument)
class ChapterResourceDocumentAdmin(admin.ModelAdmin):
    list_display = ['original_name', 'chapter', 'created_at']
    search_fields = ['original_name', 'chapter__title']

@admin.register(ChapterProgress)
class ChapterProgressAdmin(admin.ModelAdmin):
    list_display = ['student', 'chapter', 'is_completed', 'last_accessed_at']
    list_filter = ['is_completed']
    search_fields = ['student__email', 'chapter__title']

@admin.register(CourseRating)
class CourseRatingAdmin(admin.ModelAdmin):
    list_display = ['course', 'student', 'rating', 'created_at']
    list_filter = ['rating']
    search_fields = ['course__title', 'student__email']
