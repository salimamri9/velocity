"""
Development settings
"""

from .base import *

DEBUG = True

# Development apps
INSTALLED_APPS += [
    'debug_toolbar',
]

MIDDLEWARE += [
    'debug_toolbar.middleware.DebugToolbarMiddleware',
]

# Debug Toolbar
INTERNAL_IPS = [
    '127.0.0.1',
    'localhost',
]

# Email backend now follows environment variables from base settings.
# Use SMTP values in .env for real email delivery (e.g., Gmail app password).
