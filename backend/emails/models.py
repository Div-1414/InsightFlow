from django.db import models
from accounts.models import Company, User
import uuid


class EmailLog(models.Model):
    STATUS_CHOICES = [
        ('sent', 'Sent'),
        ('failed', 'Failed'),
        ('pending', 'Pending'),
        ('queued', 'Queued'),
    ]
    
    EMAIL_TYPE_CHOICES = [
        ('company_creation', 'Company Creation'),
        ('subscription_activation', 'Subscription Activation'),
        ('subscription_upgrade', 'Subscription Upgrade'),
        ('subscription_downgrade', 'Subscription Downgrade'),
        ('subscription_expiry_reminder', 'Subscription Expiry Reminder'),
        ('subscription_expired', 'Subscription Expired'),
        ('payment_due', 'Payment Due'),
        ('account_suspension', 'Account Suspension'),
        ('account_reactivation', 'Account Reactivation'),
        ('password_reset', 'Password Reset'),
        ('user_invitation', 'User Invitation'),
        ('low_stock', 'Low Stock Alert'),
        ('forecast_warning', 'Forecast Warning'),
        ('report_generation', 'Report Generation'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, null=True, blank=True)
    recipient = models.EmailField()
    subject = models.CharField(max_length=255)
    body = models.TextField()
    email_type = models.CharField(max_length=50, choices=EMAIL_TYPE_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    error_message = models.TextField(blank=True)
    sent_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-sent_at']
    
    def __str__(self):
        return f"{self.email_type} - {self.recipient}"
