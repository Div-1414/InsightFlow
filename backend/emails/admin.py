from django.contrib import admin
from .models import EmailLog

@admin.register(EmailLog)
class EmailLogAdmin(admin.ModelAdmin):
    list_display = ['email_type', 'recipient', 'subject', 'status', 'sent_at']
    list_filter = ['email_type', 'status', 'sent_at']
    search_fields = ['recipient', 'subject']
