from django.contrib import admin
from .models import Quiz, Question, Choice, QuizAttempt, QuizAnswer

class ChoiceInline(admin.TabularInline):
    model = Choice
    extra = 3

@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = ['title', 'course', 'duration_minutes', 'total_points', 'created_at']
    list_filter = ['course']
    search_fields = ['title', 'course__title']

@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ['get_short_text', 'quiz', 'question_type', 'points', 'order']
    list_filter = ['question_type', 'quiz']
    search_fields = ['text', 'quiz__title']
    inlines = [ChoiceInline]

    def get_short_text(self, obj):
        return obj.text[:50] + '...' if len(obj.text) > 50 else obj.text
    get_short_text.short_description = 'Text'

@admin.register(Choice)
class ChoiceAdmin(admin.ModelAdmin):
    list_display = ['text', 'question', 'is_correct', 'order']
    list_filter = ['is_correct', 'question__quiz']
    search_fields = ['text', 'question__text']

@admin.register(QuizAttempt)
class QuizAttemptAdmin(admin.ModelAdmin):
    list_display = ['quiz', 'student', 'score', 'max_score', 'started_at', 'submitted_at']
    list_filter = ['quiz', 'started_at']
    search_fields = ['student__email', 'quiz__title']

@admin.register(QuizAnswer)
class QuizAnswerAdmin(admin.ModelAdmin):
    list_display = ['attempt', 'question', 'is_correct', 'points_earned']
    list_filter = ['is_correct']
    search_fields = ['attempt__student__email', 'question__text']
