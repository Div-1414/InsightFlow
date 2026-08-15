import uuid
from django.db import models
from django.utils import timezone
from accounts.models import Company, User

class TicketCategory(models.TextChoices):
    TECHNICAL = 'technical', 'Technical Issue'
    BUG = 'bug', 'Bug Report'
    BILLING = 'billing', 'Billing'
    SUBSCRIPTION = 'subscription', 'Subscription'
    FEATURE = 'feature', 'Feature Request'
    PERFORMANCE = 'performance', 'Performance'
    SECURITY = 'security', 'Security'
    OTHER = 'other', 'Other'

class TicketPriority(models.TextChoices):
    LOW = 'low', 'Low'
    MEDIUM = 'medium', 'Medium'
    HIGH = 'high', 'High'
    CRITICAL = 'critical', 'Critical'

class TicketStatus(models.TextChoices):
    OPEN = 'open', 'Open'
    IN_PROGRESS = 'in_progress', 'In Progress'
    WAITING_CUSTOMER = 'waiting_customer', 'Waiting For Customer'
    WAITING_PLATFORM = 'waiting_platform', 'Waiting For Platform'
    RESOLVED = 'resolved', 'Resolved'
    CLOSED = 'closed', 'Closed'

class Ticket(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ticket_number = models.CharField(max_length=50, unique=True, editable=False, db_index=True)
    
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='tickets')
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_tickets')
    assigned_to = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_tickets')
    
    subject = models.CharField(max_length=255)
    description = models.TextField()
    category = models.CharField(max_length=20, choices=TicketCategory.choices, default=TicketCategory.OTHER)
    priority = models.CharField(max_length=20, choices=TicketPriority.choices, default=TicketPriority.MEDIUM)
    status = models.CharField(max_length=20, choices=TicketStatus.choices, default=TicketStatus.OPEN)
    
    internal_notes = models.TextField(blank=True, help_text="Notes visible only to platform owners.")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # SLA Fields
    first_response_at = models.DateTimeField(null=True, blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.ticket_number} - {self.subject}"

    def save(self, *args, **kwargs):
        if not self.ticket_number:
            year_month = timezone.now().strftime('%Y%m')
            # Generate TKT-YYYYMM-XXXX
            last_ticket = Ticket.objects.filter(ticket_number__startswith=f'TKT-{year_month}').order_by('ticket_number').last()
            if not last_ticket:
                new_seq = 1
            else:
                try:
                    last_seq = int(last_ticket.ticket_number.split('-')[-1])
                    new_seq = last_seq + 1
                except ValueError:
                    new_seq = 1
            self.ticket_number = f"TKT-{year_month}-{new_seq:04d}"
        super().save(*args, **kwargs)

class TicketMessage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_ticket_messages')
    message = models.TextField()
    is_internal = models.BooleanField(default=False, help_text="If True, only platform owners can see this message.")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"Message on {self.ticket.ticket_number} by {self.sender.email}"

class TicketAttachment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE, related_name='attachments')
    message = models.ForeignKey(TicketMessage, on_delete=models.CASCADE, related_name='attachments', null=True, blank=True)
    file = models.FileField(upload_to='support_tickets/')
    filename = models.CharField(max_length=255, blank=True)
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def save(self, *args, **kwargs):
        if self.file and not self.filename:
            self.filename = self.file.name
        super().save(*args, **kwargs)
