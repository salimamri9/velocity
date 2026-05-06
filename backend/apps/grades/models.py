from django.db import models
from apps.courses.models import Course
from django.conf import settings

class Grade(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='grades')
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    grade = models.DecimalField(max_digits=5, decimal_places=2)
    letter_grade = models.CharField(max_length=2, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'grades'
        unique_together = ['course', 'student']
    
    def __str__(self):
        return f"{self.student.email} - {self.course.title}: {self.grade}"
