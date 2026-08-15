from rest_framework import serializers
from .models import Notification, NotificationTemplate


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            'id', 'notification_type', 'category', 'priority', 'source_module',
            'title', 'message', 'action_url', 'metadata',
            'is_read', 'is_archived', 'sent_via_email', 'sent_via_push', 'sent_via_sms',
            'created_at', 'created_by'
        ]
        read_only_fields = ['id', 'created_at']

class NotificationTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationTemplate
        fields = '__all__'
