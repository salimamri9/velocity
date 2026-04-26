"""
Custom permission classes for role-based access control
"""

from rest_framework import permissions


class IsAdmin(permissions.BasePermission):
    """
    Permission check for Admin role
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'admin'


class IsInstructor(permissions.BasePermission):
    """
    Permission check for Instructor role
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'instructor'


class IsStudent(permissions.BasePermission):
    """
    Permission check for Student role
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'student'


class IsAdminOrInstructor(permissions.BasePermission):
    """
    Permission check for Admin or Instructor roles
    """
    def has_permission(self, request, view):
        return (request.user and request.user.is_authenticated and 
                request.user.role in ['admin', 'instructor'])


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Object-level permission to only allow owners or admins to edit an object
    """
    def has_object_permission(self, request, view, obj):
        if request.user.role == 'admin':
            return True
        
        # Check if object has 'user' attribute
        if hasattr(obj, 'user'):
            return obj.user == request.user
        
        # Check if object has 'student' attribute
        if hasattr(obj, 'student'):
            return obj.student == request.user
        
        return False


class ReadOnly(permissions.BasePermission):
    """
    Permission to only allow read-only operations
    """
    def has_permission(self, request, view):
        return request.method in permissions.SAFE_METHODS
