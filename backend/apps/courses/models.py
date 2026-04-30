"""
Course models
"""

from django.db import models
from django.conf import settings
from core.utils import generate_unique_slug


class Category(models.Model):
    """
    Course category model
    """
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True, null=True)
    slug = models.SlugField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'categories'
        verbose_name_plural = 'Categories'
        ordering = ['name']
    
    def __str__(self):
        return self.name


class Course(models.Model):
    """
    Course model
    """
    title = models.CharField(max_length=200)
    subtitle = models.CharField(max_length=240, blank=True, null=True)
    slug = models.SlugField(unique=True, blank=True)
    description = models.TextField()
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, related_name='courses')
    secondary_category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='secondary_courses',
    )
    instructor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='courses_taught',
        limit_choices_to={'role': 'instructor'}
    )
    syllabus = models.TextField(blank=True, null=True)
    thumbnail = models.ImageField(upload_to='course_thumbnails/', blank=True, null=True)
    promo_video_url = models.URLField(blank=True, null=True)
    difficulty_level = models.CharField(
        max_length=20,
        choices=[('beginner', 'Beginner'), ('intermediate', 'Intermediate'), ('advanced', 'Advanced')],
        default='beginner'
    )
    language = models.CharField(max_length=60, default='English')
    tags = models.JSONField(default=list, blank=True)
    what_you_will_learn = models.JSONField(default=list, blank=True)
    requirements = models.JSONField(default=list, blank=True)
    target_audience = models.TextField(blank=True, null=True)
    status = models.CharField(
        max_length=20,
        choices=[('draft', 'Draft'), ('published', 'Published')],
        default='draft'
    )
    average_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    max_students = models.IntegerField(default=30)
    start_date = models.DateField(blank=True, null=True)
    end_date = models.DateField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'courses'
        ordering = ['-created_at']
    
    def __str__(self):
        return self.title
    
    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = generate_unique_slug(self.title)
        self.is_published = self.status == 'published'
        super().save(*args, **kwargs)
    
    @property
    def enrolled_count(self):
        return self.enrollments.filter(is_active=True).count()
    
    @property
    def is_full(self):
        return self.enrolled_count >= self.max_students


class Enrollment(models.Model):
    """
    Course enrollment model
    """
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='enrollments')
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='enrollments',
        limit_choices_to={'role': 'student'}
    )
    enrolled_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)
    completed_at = models.DateTimeField(blank=True, null=True)
    
    class Meta:
        db_table = 'enrollments'
        unique_together = ['course', 'student']
        ordering = ['-enrolled_at']
    
    def __str__(self):
        return f"{self.student.email} enrolled in {self.course.title}"


class CourseMaterial(models.Model):
    """
    Course materials (files, videos, etc.)
    """
    MATERIAL_TYPES = [
        ('document', 'Document'),
        ('video', 'Video'),
        ('link', 'Link'),
        ('other', 'Other'),
    ]
    
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='materials')
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, null=True)
    material_type = models.CharField(max_length=20, choices=MATERIAL_TYPES, default='document')
    file = models.FileField(upload_to='course_materials/', blank=True, null=True)
    link = models.URLField(blank=True, null=True)
    order = models.IntegerField(default=0)
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'course_materials'
        ordering = ['order', 'created_at']
    
    def __str__(self):
        return f"{self.title} - {self.course.title}"


class CourseModule(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='modules')
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, null=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'course_modules'
        ordering = ['order', 'id']

    def __str__(self):
        return f"{self.course.title} - {self.title}"


class CourseChapter(models.Model):
    CONTENT_TYPES = [
        ('video', 'Video'),
        ('article', 'Article'),
        ('quiz', 'Quiz'),
    ]

    module = models.ForeignKey(CourseModule, on_delete=models.CASCADE, related_name='chapters')
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, null=True)
    content_type = models.CharField(max_length=20, choices=CONTENT_TYPES, default='video')
    video_file = models.FileField(upload_to='lesson_videos/', blank=True, null=True)
    video_url = models.URLField(blank=True, null=True)
    text_content = models.TextField(blank=True, null=True)
    transcript = models.TextField(blank=True, null=True)
    quiz_questions = models.JSONField(default=list, blank=True)
    resource_links = models.JSONField(default=list, blank=True)
    resource_pdfs = models.JSONField(default=list, blank=True)
    duration_minutes = models.PositiveIntegerField(default=5)
    is_preview = models.BooleanField(default=False)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'course_chapters'
        ordering = ['order', 'id']

    def __str__(self):
        return f"{self.module.title} - {self.title}"


class ChapterResourceDocument(models.Model):
    chapter = models.ForeignKey(
        CourseChapter,
        on_delete=models.CASCADE,
        related_name='resource_documents',
    )
    file = models.FileField(upload_to='lesson_documents/')
    original_name = models.CharField(max_length=255, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'chapter_resource_documents'
        ordering = ['created_at', 'id']

    def __str__(self):
        return self.original_name or self.file.name


class ChapterProgress(models.Model):
    chapter = models.ForeignKey(CourseChapter, on_delete=models.CASCADE, related_name='progress_records')
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='chapter_progress',
        limit_choices_to={'role': 'student'}
    )
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(blank=True, null=True)
    last_position_seconds = models.PositiveIntegerField(default=0)
    last_accessed_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'chapter_progress'
        unique_together = ['chapter', 'student']
        ordering = ['-completed_at']

    def __str__(self):
        return f"{self.student.email} - {self.chapter.title}"


class CourseRating(models.Model):
    RATING_CHOICES = [(1, '1'), (2, '2'), (3, '3'), (4, '4'), (5, '5')]

    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='ratings')
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='course_ratings',
        limit_choices_to={'role': 'student'},
    )
    rating = models.PositiveSmallIntegerField(choices=RATING_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'course_ratings'
        unique_together = ['course', 'student']
        ordering = ['-updated_at']

    def __str__(self):
        return f"{self.course.title} - {self.student.email} ({self.rating}/5)"
