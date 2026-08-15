import logging
from rest_framework import serializers
from accounts.models import Company

logger = logging.getLogger(__name__)

class CompanyBrandingSerializer(serializers.ModelSerializer):
    # Map the old CompanyBranding fields to Company fields
    name = serializers.CharField(required=False, allow_blank=True)
    primary_color = serializers.CharField(source='brand_color', required=False, max_length=7)
    secondary_color = serializers.CharField(required=False, max_length=7)
    tagline = serializers.CharField(required=False, allow_blank=True)
    contact_email = serializers.EmailField(source='email', required=False)
    phone_number = serializers.CharField(source='phone', required=False, allow_blank=True)
    website = serializers.URLField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    logo = serializers.ImageField(required=False, allow_null=True)
    logo_url = serializers.SerializerMethodField(read_only=True)
    
    class Meta:
        model = Company
        fields = ['id', 'logo', 'logo_url', 'name', 'tagline', 'primary_color', 'secondary_color', 
                  'contact_email', 'phone_number', 'website', 'address', 'timezone', 'currency', 'invoice_prefix', 'tax_rate', 'updated_at']
        read_only_fields = ['id', 'updated_at']

    def get_logo_url(self, obj):
        if obj.logo and hasattr(obj.logo, 'url'):
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.logo.url)
            return obj.logo.url
        return None

    def validate_logo(self, value):
        if not value:
            return value
            
        from PIL import Image
        import io
        from django.core.files.uploadedfile import InMemoryUploadedFile
        import sys
        
        # Max file size 2MB
        if value.size > 2 * 1024 * 1024:
            raise serializers.ValidationError("Logo file size cannot exceed 2MB.")
            
        try:
            img = Image.open(value)
            
            # Convert to RGB if necessary
            if img.mode != 'RGB' and img.mode != 'RGBA':
                img = img.convert('RGBA')
                
            # Resize if too large
            max_size = (512, 512)
            img.thumbnail(max_size, Image.Resampling.LANCZOS)
            
            # Save optimized image
            output = io.BytesIO()
            fmt = 'PNG' if img.mode == 'RGBA' else 'JPEG'
            img.save(output, format=fmt, optimize=True, quality=85)
            output.seek(0)
            
            # Create a new InMemoryUploadedFile
            optimized_file = InMemoryUploadedFile(
                output,
                'ImageField',
                f"{value.name.split('.')[0]}.{fmt.lower()}",
                f'image/{fmt.lower()}',
                sys.getsizeof(output),
                None
            )
            return optimized_file
        except Exception as e:
            logger.error(f"Error optimizing logo: {str(e)}")
            raise serializers.ValidationError("Invalid image format.")

    def update(self, instance, validated_data):
        # We manually update because DRF might have trouble with source fields when partial=True
        # and we mapped contact_email to email, primary_color to brand_color, phone_number to phone.
        if 'brand_color' in validated_data:
            instance.brand_color = validated_data.pop('brand_color')
        if 'email' in validated_data:
            instance.email = validated_data.pop('email')
        if 'phone' in validated_data:
            instance.phone = validated_data.pop('phone')
            
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
            
        instance.save()
        return instance
