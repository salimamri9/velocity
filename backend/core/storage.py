"""
Custom storage backend for MinIO with proper URL generation
"""
from storages.backends.s3boto3 import S3Boto3Storage
from django.conf import settings


class MinIOMediaStorage(S3Boto3Storage):
    """
    Custom storage backend for MinIO that generates proper URLs
    accessible from the browser
    """
    bucket_name = settings.AWS_STORAGE_BUCKET_NAME
    
    def url(self, name, parameters=None, expire=None, http_method=None):
        """
        Override URL generation to use localhost:9002 instead of minio:9000
        """
        # Get the signed URL from parent
        url = super().url(name, parameters, expire, http_method)
        
        # Replace internal Docker hostname with public endpoint
        if hasattr(settings, 'MINIO_PUBLIC_ENDPOINT'):
            # Replace minio:9000 with localhost:9002
            internal_endpoint = settings.AWS_S3_ENDPOINT_URL.replace('http://', '').replace('https://', '')
            public_endpoint = settings.MINIO_PUBLIC_ENDPOINT
            url = url.replace(internal_endpoint, public_endpoint)
            
            # Ensure http (not https) since we're not using SSL
            if url.startswith('https://'):
                url = url.replace('https://', 'http://')
        
        return url
