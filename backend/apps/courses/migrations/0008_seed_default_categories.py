from django.db import migrations
from django.utils.text import slugify


DEFAULT_CATEGORIES = [
    ('Web Development', 'Frontend and backend web engineering courses.'),
    ('Mobile Development', 'Build Android and iOS mobile applications.'),
    ('Data Science', 'Data analysis, statistics, and machine learning.'),
    ('DevOps', 'Infrastructure, CI/CD, observability, and cloud operations.'),
    ('Design', 'UI/UX, product design, and visual communication.'),
    ('Business', 'Business strategy, operations, and management.'),
    ('Marketing', 'Digital marketing, growth, and brand strategy.'),
    ('Cybersecurity', 'Security fundamentals, defense, and secure coding.'),
    ('Programming Fundamentals', 'Core programming concepts and foundations.'),
    ('Artificial Intelligence', 'AI, LLMs, and applied intelligent systems.'),
]


def seed_categories(apps, schema_editor):
    Category = apps.get_model('courses', 'Category')
    for name, description in DEFAULT_CATEGORIES:
        slug = slugify(name)
        Category.objects.update_or_create(
            slug=slug,
            defaults={'name': name, 'description': description},
        )


class Migration(migrations.Migration):
    dependencies = [
        ('courses', '0007_course_secondary_category_and_more'),
    ]

    operations = [
        migrations.RunPython(seed_categories, migrations.RunPython.noop),
    ]

