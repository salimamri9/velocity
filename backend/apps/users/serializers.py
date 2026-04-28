"""
User serializers
"""

from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from django.utils import timezone
from .models import User, Profile, EmailOTP


class ProfileSerializer(serializers.ModelSerializer):
    """
    Profile serializer
    """
    class Meta:
        model = Profile
        fields = [
            'student_id', 'department', 'enrollment_year',
            'address', 'city', 'country', 'postal_code',
            'emergency_contact_name', 'emergency_contact_phone'
        ]


class UserSerializer(serializers.ModelSerializer):
    """
    User serializer for reading user data
    """
    profile = ProfileSerializer(read_only=True)
    full_name = serializers.CharField(read_only=True)
    
    class Meta:
        model = User
        fields = [
            'id', 'email', 'username', 'first_name', 'last_name',
            'full_name', 'role', 'phone', 'avatar', 'bio',
            'date_of_birth', 'date_joined', 'is_email_verified', 'is_active',
            'created_at', 'updated_at', 'profile'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'is_email_verified']


class UserCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for user registration
    """
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True, required=True)
    otp_code = serializers.CharField(write_only=True, required=True, min_length=6, max_length=6)
    
    class Meta:
        model = User
        fields = [
            'email', 'username', 'password', 'password2', 'otp_code',
            'first_name', 'last_name', 'role', 'phone'
        ]
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Passwords don't match."})

        email = str(attrs.get('email', '')).strip().lower()
        otp_code = str(attrs.get('otp_code', '')).strip()
        otp_record = EmailOTP.objects.filter(
            email__iexact=email,
            purpose='registration',
            code=otp_code,
            is_used=False,
            expires_at__gt=timezone.now(),
        ).first()
        if not otp_record:
            raise serializers.ValidationError({'otp_code': 'OTP is invalid or expired.'})

        attrs['_otp_record'] = otp_record
        attrs['email'] = email
        return attrs
    
    def create(self, validated_data):
        otp_record = validated_data.pop('_otp_record', None)
        validated_data.pop('otp_code')
        validated_data.pop('password2')
        password = validated_data.pop('password')
        user = User.objects.create(**validated_data)
        user.set_password(password)
        user.save()
        
        # Create profile
        Profile.objects.create(user=user)

        if otp_record:
            otp_record.is_used = True
            otp_record.save(update_fields=['is_used'])
        
        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating user profile
    """
    profile = ProfileSerializer(required=False)
    
    class Meta:
        model = User
        fields = [
            'first_name', 'last_name', 'phone', 'avatar',
            'bio', 'date_of_birth', 'profile'
        ]
    
    def update(self, instance, validated_data):
        profile_data = validated_data.pop('profile', None)
        
        # Update user fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Update profile fields
        if profile_data and hasattr(instance, 'profile'):
            profile = instance.profile
            for attr, value in profile_data.items():
                setattr(profile, attr, value)
            profile.save()
        
        return instance


class ChangePasswordSerializer(serializers.Serializer):
    """
    Serializer for password change
    """
    old_password = serializers.CharField(required=True, write_only=True)
    new_password = serializers.CharField(required=True, write_only=True, validators=[validate_password])
    new_password2 = serializers.CharField(required=True, write_only=True)
    
    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password2']:
            raise serializers.ValidationError({"new_password": "Passwords don't match."})
        return attrs
    
    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Old password is incorrect.")
        return value
