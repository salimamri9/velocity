from django.contrib import admin
from .models import Assignment, AssignmentSubmission

@admin.register(Assignment)
class AssignmentAdmin(admin.ModelAdmin):
    list_display = ['title', 'course', 'due_date', 'max_points', 'created_at']
    list_filter = ['course', 'due_date']
    search_fields = ['title', 'course__title']

@admin.register(AssignmentSubmission)
class AssignmentSubmissionAdmin(admin.ModelAdmin):
    list_display = ['assignment', 'student', 'grade', 'submitted_at']
    list_filter = ['assignment', 'submitted_at']
    search_fields = ['student__email', 'assignment__title']
