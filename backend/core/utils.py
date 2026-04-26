"""
Utility functions
"""

import uuid
from django.utils.text import slugify


def generate_unique_slug(title):
    """
    Generate a unique slug from title
    """
    slug = slugify(title)
    unique_slug = f"{slug}-{uuid.uuid4().hex[:8]}"
    return unique_slug


def get_file_upload_path(instance, filename):
    """
    Generate file upload path
    """
    model_name = instance.__class__.__name__.lower()
    return f'{model_name}/{instance.id}/{filename}'
