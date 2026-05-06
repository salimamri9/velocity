from django.contrib import admin
from .models import Grade

@admin.register(Grade)
class GradeAdmin(admin.ModelAdmin):
    list_display = ['student', 'course', 'grade', 'letter_grade', 'created_at']
    list_filter = ['course', 'letter_grade', 'created_at']
    search_fields = ['student__email', 'course__title']
