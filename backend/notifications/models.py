from django.db import models
from accounts.models import Company, User
import uuid

class NotificationCategory(models.TextChoices):
    ALERT = 'alert', 'Alert'
    ANNOUNCEMENT = 'announcement', 'Announcement'
    SYSTEM = 'system', 'System'
    REMINDER = 'reminder', 'Reminder'

class NotificationPriority(models.TextChoices):
    LOW = 'low', 'Low'
    NORMAL = 'normal', 'Normal'
    HIGH = 'high', 'High'
    CRITICAL = 'critical', 'Critical'

class NotificationSource(models.TextChoices):
    INVENTORY = 'inventory', 'Inventory'
    SALES = 'sales', 'Sales'
    PURCHASES = 'purchases', 'Purchases'
    ANALYTICS = 'analytics', 'Analytics'
    REPORTS = 'reports', 'Reports'
    EMPLOYEES = 'employees', 'Employees'
    PLATFORM = 'platform', 'Platform'
    SUPPORT = 'support', 'Support'
    SUBSCRIPTION = 'subscription', 'Subscription'
    OTHER = 'other', 'Other'

class RecipientType(models.TextChoices):
    SPECIFIC_USER = 'specific_user', 'Specific User'
    SPECIFIC_COMPANY = 'specific_company', 'Specific Company'
    PLATFORM_OWNER = 'platform_owner', 'Platform Owner'
    ALL_COMPANIES = 'all_companies', 'All Companies'
    INVENTORY_PLAN = 'inventory_plan', 'Inventory Plan Companies'
    ANALYTICS_PLAN = 'analytics_plan', 'Analytics Plan Companies'
    BUSINESS_SUITE = 'business_suite', 'Business Suite Companies'
    SELECTED_COMPANIES = 'selected_companies', 'Selected Companies'

class Notification(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    # Scopes
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='notifications', null=True, blank=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications', null=True, blank=True)
    
    # Enum Classifications
    recipient_type = models.CharField(max_length=50, choices=RecipientType.choices, default=RecipientType.SPECIFIC_COMPANY)
    notification_type = models.CharField(max_length=100) # Open string for specific types, or mapped to Enums if desired
    category = models.CharField(max_length=50, choices=NotificationCategory.choices, default=NotificationCategory.SYSTEM)
    priority = models.CharField(max_length=20, choices=NotificationPriority.choices, default=NotificationPriority.NORMAL)
    source_module = models.CharField(max_length=50, choices=NotificationSource.choices, default=NotificationSource.OTHER)
    
    # Content
    title = models.CharField(max_length=255)
    message = models.TextField()
    action_url = models.CharField(max_length=500, null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    
    # State & Audit
    is_read = models.BooleanField(default=False)
    is_archived = models.BooleanField(default=False)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, related_name='created_notifications', null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    # Delivery Channels tracking
    sent_via_email = models.BooleanField(default=False)
    sent_via_push = models.BooleanField(default=False)
    sent_via_sms = models.BooleanField(default=False)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.title} [{self.priority}]"

class NotificationTemplate(models.Model):
    template_id = models.CharField(max_length=100, unique=True, help_text="e.g., inventory_low_stock")
    title_template = models.CharField(max_length=255)
    message_template = models.TextField()
    recipient_type = models.CharField(max_length=50, choices=RecipientType.choices, default=RecipientType.SPECIFIC_COMPANY)
    category = models.CharField(max_length=50, choices=NotificationCategory.choices, default=NotificationCategory.SYSTEM)
    priority = models.CharField(max_length=20, choices=NotificationPriority.choices, default=NotificationPriority.NORMAL)
    source_module = models.CharField(max_length=50, choices=NotificationSource.choices, default=NotificationSource.OTHER)
    
    def __str__(self):
        return self.template_id
