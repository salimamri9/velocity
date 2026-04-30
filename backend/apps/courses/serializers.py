"""
Course serializers
"""

from rest_framework import serializers
from django.db.models import Sum
from django.core.validators import URLValidator
from django.core.exceptions import ValidationError as DjangoValidationError
from math import ceil
import json
from .models import (
    Category,
    Course,
    Enrollment,
    CourseMaterial,
    CourseModule,
    CourseChapter,
    ChapterProgress,
    ChapterResourceDocument,
    CourseRating,
)
from apps.users.serializers import UserSerializer


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'


class CourseMaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = CourseMaterial
        fields = '__all__'


class ChapterResourceDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChapterResourceDocument
        fields = ['id', 'file', 'original_name', 'created_at']
        read_only_fields = ['id', 'created_at']


class CourseChapterSerializer(serializers.ModelSerializer):
    is_completed = serializers.SerializerMethodField()
    is_locked = serializers.SerializerMethodField()
    resource_documents = ChapterResourceDocumentSerializer(many=True, read_only=True)
    remove_document_ids = serializers.JSONField(write_only=True, required=False)
    resource_documents_files = serializers.FileField(write_only=True, required=False)

    class Meta:
        model = CourseChapter
        fields = '__all__'
        read_only_fields = ['created_at']

    def _is_student_enrolled(self, chapter):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated or request.user.role != 'student':
            return False
        return Enrollment.objects.filter(
            course=chapter.module.course,
            student=request.user,
            is_active=True
        ).exists()

    def get_is_completed(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated or request.user.role != 'student':
            return False
        return ChapterProgress.objects.filter(
            chapter=obj,
            student=request.user,
            is_completed=True,
        ).exists()

    def validate_quiz_questions(self, value):
        if value in [None, '']:
            return []
        if not isinstance(value, list):
            raise serializers.ValidationError('quiz_questions must be a list.')

        allowed_types = {'single_choice', 'multiple_select', 'true_false', 'short_answer'}
        normalized = []
        url_validator = URLValidator()
        for idx, item in enumerate(value):
            if not isinstance(item, dict):
                raise serializers.ValidationError(f'Question #{idx + 1} must be an object.')

            question = str(item.get('question', '')).strip()
            q_type = str(item.get('type', 'single_choice')).strip()
            options = item.get('options', [])
            explanation = str(item.get('explanation', '')).strip()

            if not question:
                raise serializers.ValidationError(f'Question #{idx + 1} is missing its prompt.')
            if q_type not in allowed_types:
                raise serializers.ValidationError(
                    f'Question #{idx + 1} has unsupported type "{q_type}".'
                )

            if q_type in ['single_choice', 'multiple_select']:
                if not isinstance(options, list) or len(options) < 2:
                    raise serializers.ValidationError(
                        f'Question #{idx + 1} must include at least 2 options.'
                    )
                cleaned_options = [str(option).strip() for option in options if str(option).strip()]
                if len(cleaned_options) < 2:
                    raise serializers.ValidationError(
                        f'Question #{idx + 1} must include at least 2 non-empty options.'
                    )
            elif q_type == 'true_false':
                cleaned_options = ['True', 'False']
            else:
                cleaned_options = []

            normalized_question = {
                'type': q_type,
                'question': question,
                'options': cleaned_options,
                'explanation': explanation,
            }

            if q_type == 'single_choice':
                correct_option = item.get('correct_option', 0)
                if not isinstance(correct_option, int):
                    raise serializers.ValidationError(
                        f'Question #{idx + 1} correct_option must be an integer.'
                    )
                if correct_option < 0 or correct_option >= len(cleaned_options):
                    raise serializers.ValidationError(
                        f'Question #{idx + 1} correct_option index is out of range.'
                    )
                normalized_question['correct_option'] = correct_option

            if q_type == 'multiple_select':
                correct_options = item.get('correct_options', [])
                if not isinstance(correct_options, list) or not correct_options:
                    raise serializers.ValidationError(
                        f'Question #{idx + 1} must include at least one correct option.'
                    )
                if not all(isinstance(v, int) for v in correct_options):
                    raise serializers.ValidationError(
                        f'Question #{idx + 1} correct_options must be integers.'
                    )
                if any(v < 0 or v >= len(cleaned_options) for v in correct_options):
                    raise serializers.ValidationError(
                        f'Question #{idx + 1} contains out-of-range correct option indexes.'
                    )
                normalized_question['correct_options'] = sorted(set(correct_options))

            if q_type == 'true_false':
                correct_boolean = item.get('correct_boolean', True)
                if not isinstance(correct_boolean, bool):
                    raise serializers.ValidationError(
                        f'Question #{idx + 1} correct_boolean must be true or false.'
                    )
                normalized_question['correct_boolean'] = correct_boolean

            if q_type == 'short_answer':
                correct_answer = str(item.get('correct_answer', '')).strip()
                if not correct_answer:
                    raise serializers.ValidationError(
                        f'Question #{idx + 1} must include a correct answer.'
                    )
                normalized_question['correct_answer'] = correct_answer

            normalized.append(normalized_question)

        return normalized

    def _validate_url_list(self, value, field_name):
        if value in [None, '']:
            return []
        if not isinstance(value, list):
            raise serializers.ValidationError(f'{field_name} must be a list of URLs.')

        validator = URLValidator()
        normalized = []
        for idx, raw_url in enumerate(value):
            url = str(raw_url).strip()
            if not url:
                continue
            try:
                validator(url)
            except DjangoValidationError:
                raise serializers.ValidationError(
                    f'{field_name} item #{idx + 1} must be a valid URL.'
                )
            normalized.append(url)
        return normalized

    def validate_resource_links(self, value):
        return self._validate_url_list(value, 'resource_links')

    def validate_resource_pdfs(self, value):
        return self._validate_url_list(value, 'resource_pdfs')

    def validate_remove_document_ids(self, value):
        if value in [None, '']:
            return []
        if isinstance(value, str):
            try:
                parsed = json.loads(value)
            except json.JSONDecodeError:
                raise serializers.ValidationError('remove_document_ids must be valid JSON.')
            value = parsed
        if not isinstance(value, list):
            raise serializers.ValidationError('remove_document_ids must be a list of IDs.')
        cleaned = []
        for item in value:
            try:
                cleaned.append(int(item))
            except (TypeError, ValueError):
                raise serializers.ValidationError('remove_document_ids must only contain integers.')
        return cleaned

    def get_is_locked(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return True
        if request.user.role in ['admin', 'instructor']:
            return False
        if obj.is_preview:
            return False
        return not self._is_student_enrolled(obj)

    def _handle_resource_documents(self, chapter, remove_ids):
        request = self.context.get('request')
        if not request:
            return

        if remove_ids:
            ChapterResourceDocument.objects.filter(chapter=chapter, id__in=remove_ids).delete()

        for uploaded_file in request.FILES.getlist('resource_documents_files'):
            ChapterResourceDocument.objects.create(
                chapter=chapter,
                file=uploaded_file,
                original_name=getattr(uploaded_file, 'name', ''),
            )

    def create(self, validated_data):
        remove_document_ids = validated_data.pop('remove_document_ids', [])
        validated_data.pop('resource_documents_files', None)
        chapter = super().create(validated_data)
        self._handle_resource_documents(chapter, remove_document_ids)
        return chapter

    def update(self, instance, validated_data):
        remove_document_ids = validated_data.pop('remove_document_ids', [])
        validated_data.pop('resource_documents_files', None)
        chapter = super().update(instance, validated_data)
        self._handle_resource_documents(chapter, remove_document_ids)
        return chapter


class CourseModuleSerializer(serializers.ModelSerializer):
    chapters = CourseChapterSerializer(many=True, read_only=True)

    class Meta:
        model = CourseModule
        fields = '__all__'
        read_only_fields = ['created_at']


class CourseSerializer(serializers.ModelSerializer):
    instructor = UserSerializer(read_only=True)
    category = CategorySerializer(read_only=True)
    secondary_category = CategorySerializer(read_only=True)
    categories = serializers.SerializerMethodField()
    enrolled_count = serializers.IntegerField(read_only=True)
    is_full = serializers.BooleanField(read_only=True)
    materials = CourseMaterialSerializer(many=True, read_only=True)
    modules = serializers.SerializerMethodField()
    is_enrolled = serializers.SerializerMethodField()
    total_duration_minutes = serializers.SerializerMethodField()
    total_lessons = serializers.SerializerMethodField()
    progress_percent = serializers.SerializerMethodField()
    last_accessed_lesson_id = serializers.SerializerMethodField()
    current_user_rating = serializers.SerializerMethodField()
    can_rate = serializers.SerializerMethodField()
    
    class Meta:
        model = Course
        fields = '__all__'
        read_only_fields = ['slug', 'created_at', 'updated_at']

    def get_is_enrolled(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        if request.user.role != 'student':
            return False
        return obj.enrollments.filter(student=request.user, is_active=True).exists()

    def get_modules(self, obj):
        request = self.context.get('request')
        modules = obj.modules.all().order_by('order', 'id')
        result = []
        is_student = request and request.user.is_authenticated and request.user.role == 'student'
        is_enrolled = False
        if is_student:
            is_enrolled = Enrollment.objects.filter(course=obj, student=request.user, is_active=True).exists()

        for module in modules:
            chapters_qs = module.chapters.all().order_by('order', 'id')
            if is_student and not is_enrolled:
                chapters_qs = chapters_qs.filter(is_preview=True)
            chapter_data = CourseChapterSerializer(chapters_qs, many=True, context=self.context).data
            result.append({
                'id': module.id,
                'course': module.course_id,
                'title': module.title,
                'description': module.description,
                'order': module.order,
                'created_at': module.created_at,
                'chapters': chapter_data,
            })
        return result

    def _student(self):
        request = self.context.get('request')
        if request and request.user.is_authenticated and request.user.role == 'student':
            return request.user
        return None

    def get_total_duration_minutes(self, obj):
        total = CourseChapter.objects.filter(module__course=obj).aggregate(total=Sum('duration_minutes'))['total']
        return int(total or 0)

    def get_total_lessons(self, obj):
        return CourseChapter.objects.filter(module__course=obj).count()

    def get_progress_percent(self, obj):
        student = self._student()
        if not student:
            return 0
        total = self.get_total_lessons(obj)
        if total == 0:
            return 0
        completed = ChapterProgress.objects.filter(
            student=student, chapter__module__course=obj, is_completed=True
        ).count()
        return round((completed / total) * 100)

    def get_last_accessed_lesson_id(self, obj):
        student = self._student()
        if not student:
            return None
        last = ChapterProgress.objects.filter(
            student=student, chapter__module__course=obj
        ).order_by('-last_accessed_at').first()
        return last.chapter_id if last else None

    def get_categories(self, obj):
        categories = [obj.category, obj.secondary_category]
        return CategorySerializer([category for category in categories if category], many=True).data

    def get_current_user_rating(self, obj):
        student = self._student()
        if not student:
            return None
        rating = CourseRating.objects.filter(course=obj, student=student).first()
        return rating.rating if rating else None

    def get_can_rate(self, obj):
        student = self._student()
        if not student:
            return False

        enrolled = Enrollment.objects.filter(course=obj, student=student, is_active=True).exists()
        if not enrolled:
            return False

        total_lessons = self.get_total_lessons(obj)
        if total_lessons <= 0:
            return False

        completed_lessons = ChapterProgress.objects.filter(
            student=student, chapter__module__course=obj, is_completed=True
        ).count()
        minimum_required = max(1, ceil(total_lessons * 0.25))
        return completed_lessons >= minimum_required


class CourseCreateSerializer(serializers.ModelSerializer):
    category_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        write_only=True,
        required=False,
        allow_empty=True,
    )

    class Meta:
        model = Course
        exclude = ['instructor', 'slug', 'created_at', 'updated_at']

    def validate_category_ids(self, value):
        deduped = list(dict.fromkeys(value))
        if len(deduped) > 2:
            raise serializers.ValidationError('You can select up to 2 categories.')
        categories = list(Category.objects.filter(id__in=deduped))
        if len(categories) != len(deduped):
            raise serializers.ValidationError('One or more selected categories are invalid.')
        return deduped

    def _apply_categories(self, instance, category_ids):
        if category_ids is None:
            return
        categories = list(Category.objects.filter(id__in=category_ids))
        primary = categories[0] if len(categories) > 0 else None
        secondary = categories[1] if len(categories) > 1 else None
        instance.category = primary
        instance.secondary_category = secondary

    def create(self, validated_data):
        category_ids = validated_data.pop('category_ids', None)
        course = super().create(validated_data)
        self._apply_categories(course, category_ids)
        if category_ids is not None:
            course.save(update_fields=['category', 'secondary_category'])
        return course

    def update(self, instance, validated_data):
        category_ids = validated_data.pop('category_ids', None)
        instance = super().update(instance, validated_data)
        self._apply_categories(instance, category_ids)
        if category_ids is not None:
            instance.save(update_fields=['category', 'secondary_category', 'updated_at'])
        return instance


class EnrollmentSerializer(serializers.ModelSerializer):
    student = UserSerializer(read_only=True)
    course = CourseSerializer(read_only=True)
    
    class Meta:
        model = Enrollment
        fields = '__all__'


class ChapterProgressSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChapterProgress
        fields = '__all__'
        read_only_fields = ['student']
