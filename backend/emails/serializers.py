from rest_framework import serializers
from .models import EmailLog


class EmailLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmailLog
        fields = ['id', 'email_type', 'recipient', 'subject', 'status', 'sent_at', 'error_message']
        read_only_fields = ['id', 'sent_at']
