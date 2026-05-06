from django.contrib import admin
from .models import Announcement

@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    list_display = ['title', 'author', 'course', 'is_global', 'created_at']
    list_filter = ['is_global', 'course', 'created_at']
    search_fields = ['title', 'content', 'author__email']
