from rest_framework import serializers
from accounts.serializers import UserSerializer, CompanySerializer
from .models import Ticket, TicketMessage, TicketAttachment

class TicketAttachmentSerializer(serializers.ModelSerializer):
    uploaded_by = UserSerializer(read_only=True)

    class Meta:
        model = TicketAttachment
        fields = ['id', 'file', 'filename', 'uploaded_by', 'created_at']
        read_only_fields = ['id', 'filename', 'uploaded_by', 'created_at']

class TicketMessageSerializer(serializers.ModelSerializer):
    sender = UserSerializer(read_only=True)
    attachments = TicketAttachmentSerializer(many=True, read_only=True)

    class Meta:
        model = TicketMessage
        fields = ['id', 'ticket', 'sender', 'message', 'is_internal', 'created_at', 'attachments']
        read_only_fields = ['id', 'sender', 'created_at', 'attachments']

class TicketListSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    assigned_to_name = serializers.CharField(source='assigned_to.get_full_name', read_only=True)

    class Meta:
        model = Ticket
        fields = [
            'id', 'ticket_number', 'company', 'company_name', 'created_by', 'created_by_name',
            'assigned_to', 'assigned_to_name', 'subject', 'category', 'priority', 'status',
            'created_at', 'updated_at'
        ]

class TicketDetailSerializer(serializers.ModelSerializer):
    company = CompanySerializer(read_only=True)
    created_by = UserSerializer(read_only=True)
    assigned_to = UserSerializer(read_only=True)
    messages = serializers.SerializerMethodField()
    attachments = serializers.SerializerMethodField()

    class Meta:
        model = Ticket
        fields = [
            'id', 'ticket_number', 'company', 'created_by', 'assigned_to',
            'subject', 'description', 'category', 'priority', 'status',
            'internal_notes', 'created_at', 'updated_at', 'first_response_at',
            'resolved_at', 'closed_at', 'messages', 'attachments'
        ]
        read_only_fields = ['id', 'ticket_number', 'created_at', 'updated_at', 'first_response_at', 'resolved_at', 'closed_at']

    def get_messages(self, obj):
        request = self.context.get('request')
        messages = obj.messages.all()
        # Filter out internal messages if user is not platform owner
        if request and request.user and not request.user.is_platform_owner:
            messages = messages.filter(is_internal=False)
        return TicketMessageSerializer(messages, many=True).data

    def get_attachments(self, obj):
        # Top-level attachments (not attached to a specific message)
        attachments = obj.attachments.filter(message__isnull=True)
        return TicketAttachmentSerializer(attachments, many=True).data

class TicketCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ticket
        fields = [
            'subject', 'description', 'category', 'priority'
        ]
