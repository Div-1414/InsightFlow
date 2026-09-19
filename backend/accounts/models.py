from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.utils.translation import gettext_lazy as _
from django.utils import timezone
import uuid
from decimal import Decimal


class Company(models.Model):
    STATUS_CHOICES = [
        ('trial', 'Trial'),
        ('active', 'Active'),
        ('blocked', 'Blocked'),
        ('suspended', 'Suspended'),
        ('expired', 'Expired'),
        ('inactive', 'Inactive'),
    ]
    
    BUSINESS_TYPE_CHOICES = [
        ('retail', 'Retail'),
        ('wholesale', 'Wholesale'),
        ('manufacturing', 'Manufacturing'),
        ('restaurant', 'Restaurant'),
        ('healthcare', 'Healthcare'),
        ('technology', 'Technology'),
        ('logistics', 'Logistics'),
        ('education', 'Education'),
        ('other', 'Other'),
    ]
    
    INDUSTRY_CHOICES = [
        ('retail', 'Retail'),
        ('ecommerce', 'E-Commerce'),
        ('manufacturing', 'Manufacturing'),
        ('food_beverage', 'Food & Beverage'),
        ('healthcare', 'Healthcare'),
        ('technology', 'Technology'),
        ('logistics', 'Logistics & Transportation'),
        ('education', 'Education'),
        ('finance', 'Finance'),
        ('real_estate', 'Real Estate'),
        ('other', 'Other'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20, blank=True)
    gst_number = models.CharField(max_length=50, blank=True, verbose_name='GST Number')
    business_type = models.CharField(max_length=50, choices=BUSINESS_TYPE_CHOICES, blank=True)
    industry = models.CharField(max_length=50, choices=INDUSTRY_CHOICES, blank=True)
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, blank=True, default='India')
    timezone = models.CharField(max_length=50, default='UTC')
    currency = models.CharField(max_length=10, default='USD')
    invoice_prefix = models.CharField(max_length=10, default='INV')
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    website = models.URLField(blank=True)
    logo = models.ImageField(upload_to='company_logos/', blank=True)
    brand_color = models.CharField(max_length=7, default='#10B981') # Kept for backward compatibility, mapped to primary_color
    secondary_color = models.CharField(max_length=7, default='#059669')
    tagline = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='trial')
    is_active = models.BooleanField(default=True)
    status_reason = models.TextField(blank=True, help_text='Reason for current status (e.g., blocked or suspended)')
    status_updated_at = models.DateTimeField(null=True, blank=True)
    status_updated_by = models.ForeignKey(
        'accounts.User', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='company_status_updates'
    )
    created_by = models.ForeignKey(
        'accounts.User', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='companies_created'
    )
    updated_by = models.ForeignKey(
        'accounts.User', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='companies_updated'
    )
    expiry_date = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Company'
        verbose_name_plural = 'Companies'
        ordering = ['-created_at']
    
    def __str__(self):
        return self.name
    
    @property
    def is_blocked(self):
        return self.status == 'blocked'
    
    @property
    def is_suspended(self):
        return self.status == 'suspended'
    
    @property
    def is_expired(self):
        if self.expiry_date:
            return timezone.now() > self.expiry_date
        return False

    @property
    def owner_name(self):
        admin = self.users.filter(role='company_admin').first()
        return admin.first_name if admin and admin.first_name else "Not Specified"

PLAN_CORE = 'inventory'
PLAN_BUSINESS_SUITE = 'business_suite'
PLAN_TRIAL = 'trial'

SYSTEM_PLAN_SLUGS = [
    PLAN_CORE,
    PLAN_BUSINESS_SUITE,
    PLAN_TRIAL,
]

class PricingPlan(models.Model):
    PLAN_TYPE_CHOICES = [
        ('inventory', 'InsightFlow Core'),
        ('business_suite', 'InsightFlow Business Suite'),
    ]
    
    CURRENCY_CHOICES = [
        ('INR', 'Indian Rupee (₹)'),
    ]
    
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('active', 'Active'),
        ('inactive', 'Inactive'),
        ('archived', 'Archived'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    plan_type = models.CharField(max_length=50, choices=PLAN_TYPE_CHOICES, default='inventory')
    has_inventory = models.BooleanField(default=False, help_text='Includes Inventory Management')
    has_analytics = models.BooleanField(default=False, help_text='Includes Business Intelligence & Analytics')
    price_monthly = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    price_yearly = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    currency = models.CharField(max_length=10, choices=CURRENCY_CHOICES, default='INR')
    free_trial_available = models.BooleanField(default=True, help_text='Allow free trial for this plan')
    trial_duration_days = models.IntegerField(default=14, help_text='Trial duration in days')
    display_order = models.IntegerField(default=0, help_text='Display order on pricing page (lower = first)')
    is_popular = models.BooleanField(default=False, help_text='Show popular badge on pricing page')
    is_recommended = models.BooleanField(default=False, help_text='Show recommended badge on pricing page')
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    notes = models.TextField(blank=True, help_text='Internal notes for platform owner')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['display_order', 'price_monthly']
    
    def __str__(self):
        return f"{self.name} ({self.get_plan_type_display()})"
    
    @property
    def is_available_on_website(self):
        return self.status == 'active' and self.is_active
    
    @property
    def yearly_savings(self):
        if self.price_monthly and self.price_yearly:
            monthly_total = self.price_monthly * 12
            return monthly_total - self.price_yearly
        return 0
    
    @property
    def yearly_savings_percentage(self):
        if self.price_monthly and self.price_yearly:
            monthly_total = self.price_monthly * 12
            if monthly_total > 0:
                return round(((monthly_total - self.price_yearly) / monthly_total) * 100, 1)
        return 0
    
    def save(self, *args, **kwargs):
        if self.is_default:
            PricingPlan.objects.filter(is_default=True).exclude(pk=self.pk).update(is_default=False)
        super().save(*args, **kwargs)


class SubscriptionFeature(models.Model):
    FEATURE_TYPE_CHOICES = [
        ('inventory', 'Inventory Management'),
        ('general', 'General'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    plan = models.ForeignKey(PricingPlan, on_delete=models.CASCADE, related_name='features')
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    feature_type = models.CharField(max_length=50, choices=FEATURE_TYPE_CHOICES, default='general')
    icon = models.CharField(max_length=50, blank=True, help_text='FontAwesome icon class (e.g., fa-box)')
    display_order = models.IntegerField(default=0, help_text='Display order (lower = first)')
    is_enabled = models.BooleanField(default=True)
    is_highlighted = models.BooleanField(default=False, help_text='Show as highlighted feature on pricing cards')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['display_order', 'name']
    
    def __str__(self):
        return f"{self.plan.name} - {self.name}"


class Subscription(models.Model):
    STATUS_CHOICES = [
        ('trial', 'Trial'),
        ('active', 'Active'),
        ('expired', 'Expired'),
        ('suspended', 'Suspended'),
    ]
    
    BILLING_CYCLE_CHOICES = [
        ('monthly', 'Monthly'),
        ('yearly', 'Yearly'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.OneToOneField(Company, on_delete=models.CASCADE, related_name='subscription')
    plan = models.ForeignKey(PricingPlan, on_delete=models.SET_NULL, null=True, related_name='subscriptions')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='trial')
    start_date = models.DateTimeField(default=timezone.now)
    end_date = models.DateTimeField()
    next_billing_date = models.DateTimeField(null=True, blank=True, help_text='Date of next billing cycle')
    is_trial = models.BooleanField(default=True)
    auto_renew = models.BooleanField(default=True)
    billing_cycle = models.CharField(max_length=20, choices=BILLING_CYCLE_CHOICES, default='monthly')
    has_inventory = models.BooleanField(default=False, help_text='Override: enable inventory features')
    has_analytics = models.BooleanField(default=False, help_text='Override: enable analytics features')
    discount_applied = models.DecimalField(max_digits=12, decimal_places=2, default=0, help_text='Discount amount applied')
    coupon = models.ForeignKey('DiscountCoupon', on_delete=models.SET_NULL, null=True, blank=True, related_name='subscriptions')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.company.name} - {self.plan.name if self.plan else 'No Plan'}"
    
    @property
    def can_access_inventory(self):
        if self.status not in ['active', 'trial']:
            return False
        from django.utils import timezone
        if self.end_date and self.end_date < timezone.now():
            return False
        return self.has_inventory or (self.plan.has_inventory if self.plan else False)
    
    @property
    def can_access_analytics(self):
        if self.status not in ['active', 'trial']:
            return False
        from django.utils import timezone
        if self.end_date and self.end_date < timezone.now():
            return False
        return self.has_analytics or (self.plan.has_analytics if self.plan else False)
    
    @property
    def can_access_business_advisor(self):
        if self.status not in ['active', 'trial']:
            return False
        from django.utils import timezone
        if self.end_date and self.end_date < timezone.now():
            return False
        return self.plan and self.plan.plan_type == 'business_suite'

    
    @property
    def current_price(self):
        if self.plan:
            if self.billing_cycle == 'yearly':
                return self.plan.price_yearly
            return self.plan.price_monthly
        return 0
    
    @property
    def final_amount(self):
        return max(0, self.current_price - (self.discount_applied or 0))


class Payment(models.Model):
    STATUS_CHOICES = [
        ('paid', 'Paid'),
        ('pending', 'Pending'),
        ('partially_paid', 'Partially Paid'),
        ('overdue', 'Overdue'),
        ('trial', 'Trial'),
        ('expired', 'Expired'),
        ('suspended', 'Suspended'),
    ]

    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('bank_transfer', 'Bank Transfer'),
        ('upi', 'UPI'),
        ('credit_card', 'Credit Card'),
        ('cheque', 'Cheque'),
        ('other', 'Other'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='payments')
    subscription = models.ForeignKey(Subscription, on_delete=models.CASCADE, related_name='payments')
    plan = models.ForeignKey(
        'PricingPlan', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='payments'
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    payment_method = models.CharField(
        max_length=20, choices=PAYMENT_METHOD_CHOICES,
        default='bank_transfer', blank=True
    )
    invoice_number = models.CharField(max_length=100, unique=True)
    due_date = models.DateTimeField()
    paid_date = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.invoice_number} - {self.company.name}"


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', 'platform_owner')
        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    ROLE_CHOICES = [
        ('platform_owner', 'Platform Owner'),
        ('company_admin', 'Company Admin'),
        ('company_employee', 'Company Employee'),
    ]
    
    username = None
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=150)
    last_name = models.CharField(max_length=150)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, null=True, blank=True, related_name='users')
    phone = models.CharField(max_length=20, blank=True)
    avatar = models.ImageField(upload_to='user_avatars/', blank=True)
    is_active = models.BooleanField(default=True)
    last_login_ip = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    groups = models.ManyToManyField(
        'auth.Group',
        related_name='insightflow_user_groups',
        blank=True,
        help_text='The groups this user belongs to.'
    )
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        related_name='insightflow_user_permissions',
        blank=True,
        help_text='Specific permissions for this user.'
    )
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name', 'role']
    
    objects = UserManager()
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.get_full_name()} ({self.email})"
    
    @property
    def is_platform_owner(self):
        return self.role == 'platform_owner'
    
    @property
    def is_company_admin(self):
        return self.role == 'company_admin'
    
    @property
    def is_company_employee(self):
        return self.role == 'company_employee'
    
    @property
    def is_company_user(self):
        return self.role in ['company_admin', 'company_employee']
    
    def has_permission(self, permission_name):
        if self.is_platform_owner:
            return True
            
        if not self.company or not hasattr(self.company, 'subscription'):
            return False
            
        # 1. SUBSCRIPTION CHECK
        sub = self.company.subscription
        # Inventory Module
        inventory_perms = [
            'view_inventory', 'manage_inventory', 'manage_stock', 
            'view_purchases', 'manage_purchases', 
            'view_suppliers', 'manage_suppliers', 'manage_warehouses'
        ]
        if permission_name in inventory_perms and not sub.can_access_inventory:
            return False
            
        # Analytics Module
        analytics_perms = ['view_analytics', 'view_reports']
        if permission_name in analytics_perms and not sub.can_access_analytics:
            return False
            
        # Business Advisor
        advisor_perms = ['view_business_advisor', 'view_forecasts']
        if permission_name in advisor_perms and not sub.can_access_business_advisor:
            return False
            
        # Suite Treasury
        treasury_perms = ['view_treasury', 'manual_treasury']
        if permission_name in treasury_perms and (not sub.plan or sub.plan.slug != 'business_suite'):
            return False
            
        # 2. ROLE / EXPLICIT PERMISSION CHECK
        if self.is_company_admin:
            return True
            
        if not self.is_company_employee:
            return False
            
        try:
            profile = self.employee_profile
            return bool(profile.permissions.get(permission_name, False))
        except Exception:
            return False
            
    @property
    def employee_role(self):
        try:
            return self.employee_profile.employee_role
        except Exception:
            return None

    @property
    def department(self):
        try:
            return self.employee_profile.department
        except Exception:
            return None

    @property
    def designation(self):
        try:
            return self.employee_profile.designation
        except Exception:
            return None
            
    def activate(self, performed_by=None):
        self.is_active = True
        self.save()
        AuditLog.objects.create(
            user=performed_by,
            company=self.company,
            action='update',
            entity_type='user',
            entity_id=str(self.id),
            description=f"Activated user account for {self.email}"
        )
        
    def deactivate(self, performed_by=None):
        self.is_active = False
        self.save()
        # Invalidate sessions by updating a field or we rely on token expiry + is_active check
        AuditLog.objects.create(
            user=performed_by,
            company=self.company,
            action='update',
            entity_type='user',
            entity_id=str(self.id),
            description=f"Deactivated user account for {self.email}"
        )
    
    @property
    def can_access_inventory(self):
        if self.is_platform_owner:
            return False
        if not self.company or not hasattr(self.company, 'subscription'):
            return False
        return self.company.subscription.can_access_inventory
    
    @property
    def can_access_analytics(self):
        if self.is_platform_owner:
            return False
        if not self.company or not hasattr(self.company, 'subscription'):
            return False
        return self.company.subscription.can_access_analytics

    @property
    def can_access_business_advisor(self):
        if self.is_platform_owner:
            return False
        if not self.company or not hasattr(self.company, 'subscription'):
            return False
        return self.company.subscription.can_access_business_advisor


class EmployeeProfile(models.Model):
    EMPLOYEE_ROLE_CHOICES = [
        ('staff', 'Staff'),
        ('manager', 'Manager'),
        ('inventory_manager', 'Inventory Manager'),
        ('sales_manager', 'Sales Manager'),
        ('analytics_manager', 'Analytics Manager'),
    ]

    DEPARTMENT_CHOICES = [
        ('management', 'Management'),
        ('sales', 'Sales'),
        ('inventory', 'Inventory & Operations'),
        ('general', 'General / Support'),
        ('finance', 'Finance'),
        ('hr', 'Human Resources'),
        ('other', 'Other'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='employee_profile')
    department = models.CharField(max_length=50, choices=DEPARTMENT_CHOICES, default='other')
    designation = models.CharField(max_length=150, blank=True)
    employee_role = models.CharField(max_length=50, choices=EMPLOYEE_ROLE_CHOICES, default='staff')
    joining_date = models.DateField(null=True, blank=True)
    permissions = models.JSONField(default=dict, blank=True, help_text='Granular permission overrides')
    emergency_contact = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.get_full_name()} - {self.get_employee_role_display()}"


class CompanySettings(models.Model):
    THEME_CHOICES = [
        ('light', 'Light'),
        ('dark', 'Dark'),
        ('auto', 'Auto'),
    ]
    
    LANGUAGE_CHOICES = [
        ('en', 'English'),
        ('hi', 'Hindi'),
    ]
    
    CURRENCY_CHOICES = [
        ('INR', 'Indian Rupee (₹)'),
        ('USD', 'US Dollar ($)'),
    ]
    
    DATE_FORMAT_CHOICES = [
        ('DD/MM/YYYY', 'DD/MM/YYYY'),
        ('MM/DD/YYYY', 'MM/DD/YYYY'),
        ('YYYY-MM-DD', 'YYYY-MM-DD'),
    ]
    
    company = models.OneToOneField(Company, on_delete=models.CASCADE, related_name='settings')
    theme = models.CharField(max_length=20, choices=THEME_CHOICES, default='light')
    language = models.CharField(max_length=10, choices=LANGUAGE_CHOICES, default='en')
    currency = models.CharField(max_length=10, choices=CURRENCY_CHOICES, default='INR')
    timezone = models.CharField(max_length=50, default='Asia/Kolkata')
    date_format = models.CharField(max_length=20, choices=DATE_FORMAT_CHOICES, default='DD/MM/YYYY')
    email_notifications = models.BooleanField(default=True)
    sms_notifications = models.BooleanField(default=False)
    low_stock_alert = models.BooleanField(default=True)
    expiry_alert = models.BooleanField(default=True)
    payment_reminder = models.BooleanField(default=True)
    low_balance_threshold = models.DecimalField(max_digits=15, decimal_places=2, default=Decimal('25000.00'), help_text='Low balance alert threshold for Business Suite Treasury')
    low_balance_alert = models.BooleanField(default=True, help_text='Enable low balance alerts for Suite Treasury')
    low_balance_alert_triggered = models.BooleanField(default=False, help_text='Tracks anti-spam state: True when balance is currently below threshold')
    report_schedule = models.CharField(max_length=50, blank=True, help_text='Cron expression for scheduled reports')
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Company Settings'
        verbose_name_plural = 'Company Settings'
        ordering = ['company__name']
    
    def __str__(self):
        return f"{self.company.name} Settings"


class SystemSettings(models.Model):
    platform_name = models.CharField(max_length=100, default='InsightFlow')
    platform_tagline = models.CharField(max_length=200, default='AI-Powered Business Intelligence')
    support_email = models.EmailField(blank=True)
    support_phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)
    terms_url = models.URLField(blank=True)
    privacy_url = models.URLField(blank=True)
    default_currency = models.CharField(max_length=10, default='INR')
    default_timezone = models.CharField(max_length=50, default='Asia/Kolkata')
    allow_self_registration = models.BooleanField(default=True)
    trial_days = models.IntegerField(default=14)
    additional_employee_seat_price = models.DecimalField(max_digits=10, decimal_places=2, default=500.00, help_text="Price per additional employee seat")
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'System Settings'
        verbose_name_plural = 'System Settings'
        ordering = ['id']
    
    def __str__(self):
        return self.platform_name
    
    def save(self, *args, **kwargs):
        self.__class__.objects.exclude(id=self.id).delete()
        super().save(*args, **kwargs)


class AuditLog(models.Model):
    ACTION_CHOICES = [
        ('login', 'User Login'),
        ('logout', 'User Logout'),
        ('create', 'Create'),
        ('update', 'Update'),
        ('delete', 'Delete'),
        ('data_upload', 'Data Upload'),
        ('subscription_change', 'Subscription Change'),
        ('admin_action', 'Admin Action'),
        ('report_generation', 'Report Generation'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, null=True, blank=True)
    action = models.CharField(max_length=50, choices=ACTION_CHOICES)
    entity_type = models.CharField(max_length=100)
    entity_id = models.CharField(max_length=100, blank=True)
    description = models.TextField()
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.action} - {self.user} - {self.created_at}"


class ActivityLog(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, null=True, blank=True)
    action = models.CharField(max_length=100)
    module = models.CharField(max_length=50, blank=True)
    details = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.action} - {self.module} - {self.created_at}"


class CompanyBlockLog(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='block_logs')
    action = models.CharField(max_length=20, choices=[('block', 'Block'), ('unblock', 'Unblock'), ('suspend', 'Suspend'), ('activate', 'Activate')])
    reason = models.TextField(blank=True)
    performed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.company.name} - {self.action} - {self.created_at}"



class EmailTemplate(models.Model):
    TEMPLATE_TYPE_CHOICES = [
        ('welcome', 'Welcome Email'),
        ('trial_start', 'Trial Started'),
        ('trial_expiry', 'Trial Expiry Reminder'),
        ('subscription_activation', 'Subscription Activation'),
        ('subscription_expiry', 'Subscription Expiry'),
        ('payment_due', 'Payment Due'),
        ('payment_received', 'Payment Received'),
        ('account_blocked', 'Account Blocked'),
        ('account_suspended', 'Account Suspended'),
        ('account_reactivated', 'Account Reactivated'),
        ('password_reset', 'Password Reset'),
        ('user_invitation', 'User Invitation'),
        ('upgrade_request', 'Upgrade Request'),
        ('support_response', 'Support Response'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    template_type = models.CharField(max_length=50, choices=TEMPLATE_TYPE_CHOICES, unique=True)
    subject = models.CharField(max_length=255)
    body_html = models.TextField()
    body_text = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['template_type']
    
    def __str__(self):
        return f"{self.template_type} - {self.subject}"


class TrialRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company_name = models.CharField(max_length=255)
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True)
    contact_person = models.CharField(max_length=150, blank=True)
    business_type = models.CharField(max_length=50, blank=True)
    industry = models.CharField(max_length=50, blank=True)
    message = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.company_name} - {self.status}"


class TrialExtensionRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey('Company', on_delete=models.CASCADE, related_name='trial_extensions')
    requested_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    reason = models.TextField(blank=True, help_text='Business reason for extension')
    extension_days_requested = models.PositiveIntegerField(default=14)
    extension_days_approved = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    internal_notes = models.TextField(blank=True, help_text='Notes by platform owner')
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='approved_trial_extensions')
    approved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.company.name} - {self.extension_days_requested} days - {self.status}"


class DemoRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('scheduled', 'Scheduled'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company_name = models.CharField(max_length=255)
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True)
    contact_person = models.CharField(max_length=150, blank=True)
    preferred_date = models.DateField(null=True, blank=True)
    preferred_time = models.TimeField(null=True, blank=True)
    message = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    scheduled_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.company_name} - {self.status}"


class UpgradeRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('completed', 'Completed'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='upgrade_requests')
    requested_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    current_plan = models.ForeignKey(PricingPlan, on_delete=models.SET_NULL, null=True, blank=True, related_name='upgrade_from')
    requested_plan = models.ForeignKey(PricingPlan, on_delete=models.SET_NULL, null=True, blank=True, related_name='upgrade_to')
    reason = models.TextField(blank=True)
    preferred_start_date = models.DateField(null=True, blank=True)
    internal_notes = models.TextField(blank=True, help_text='Notes by platform owner')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='approved_upgrades')
    approved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.company.name} - {self.status}"



class DiscountCoupon(models.Model):
    DISCOUNT_TYPE_CHOICES = [
        ('percentage', 'Percentage (%)'),
        ('flat', 'Flat Amount (₹)'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=50, unique=True, help_text='Unique coupon code (e.g., SUMMER25)')
    name = models.CharField(max_length=100, help_text='Display name for the coupon')
    description = models.TextField(blank=True)
    discount_type = models.CharField(max_length=20, choices=DISCOUNT_TYPE_CHOICES, default='percentage')
    discount_value = models.DecimalField(max_digits=12, decimal_places=2, help_text='Discount percentage or flat amount')
    max_discount_amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True, help_text='Maximum discount for percentage type')
    expiry_date = models.DateTimeField(null=True, blank=True)
    usage_limit = models.IntegerField(default=0, help_text='0 = unlimited')
    used_count = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    applicable_plans = models.ManyToManyField(PricingPlan, blank=True, related_name='coupons', help_text='Leave empty for all plans')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.code} ({self.name})"
    
    @property
    def is_expired(self):
        if self.expiry_date:
            return timezone.now() > self.expiry_date
        return False
    
    @property
    def is_usage_exhausted(self):
        if self.usage_limit > 0:
            return self.used_count >= self.usage_limit
        return False
    
    @property
    def is_valid(self):
        return self.is_active and not self.is_expired and not self.is_usage_exhausted
    
    def calculate_discount(self, original_amount):
        if self.discount_type == 'percentage':
            discount = (original_amount * self.discount_value) / 100
            if self.max_discount_amount:
                discount = min(discount, self.max_discount_amount)
            return discount
        return min(self.discount_value, original_amount)


class Invoice(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('sent', 'Sent'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
        ('cancelled', 'Cancelled'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='invoices')
    subscription = models.ForeignKey(Subscription, on_delete=models.CASCADE, related_name='invoices', null=True, blank=True)
    invoice_number = models.CharField(max_length=100, unique=True)
    billing_period_start = models.DateTimeField()
    billing_period_end = models.DateTimeField()
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    currency = models.CharField(max_length=10, default='INR')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    notes = models.TextField(blank=True)
    paid_date = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.invoice_number} - {self.company.name}"
    
    def save(self, *args, **kwargs):
        self.total_amount = self.subtotal + self.tax_amount - self.discount_amount
        super().save(*args, **kwargs)


class InvoiceItem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='items')
    description = models.CharField(max_length=255)
    quantity = models.IntegerField(default=1)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    total_price = models.DecimalField(max_digits=12, decimal_places=2)
    
    class Meta:
        ordering = ['description']
    
    def __str__(self):
        return f"{self.description} - ₹{self.total_price}"
    
    def save(self, *args, **kwargs):
        self.total_price = self.quantity * self.unit_price
        super().save(*args, **kwargs)


class SubscriptionHistory(models.Model):
    ACTION_CHOICES = [
        ('created', 'Subscription Created'),
        ('upgraded', 'Plan Upgraded'),
        ('downgraded', 'Plan Downgraded'),
        ('renewed', 'Subscription Renewed'),
        ('extended', 'Subscription Extended'),
        ('cancelled', 'Subscription Cancelled'),
        ('trial_started', 'Trial Started'),
        ('trial_expired', 'Trial Expired'),
        ('trial_converted', 'Trial Converted to Paid'),
        ('suspended', 'Subscription Suspended'),
        ('reactivated', 'Subscription Reactivated'),
        ('discount_applied', 'Discount Applied'),
        ('coupon_removed', 'Coupon Removed'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    subscription = models.ForeignKey(Subscription, on_delete=models.CASCADE, related_name='history')
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='subscription_history')
    action = models.CharField(max_length=50, choices=ACTION_CHOICES)
    old_plan = models.ForeignKey(PricingPlan, on_delete=models.SET_NULL, null=True, blank=True, related_name='history_old')
    new_plan = models.ForeignKey(PricingPlan, on_delete=models.SET_NULL, null=True, blank=True, related_name='history_new')
    old_status = models.CharField(max_length=50, blank=True)
    new_status = models.CharField(max_length=50, blank=True)
    old_billing_cycle = models.CharField(max_length=50, blank=True)
    new_billing_cycle = models.CharField(max_length=50, blank=True)
    amount_changed = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    discount_applied = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    coupon_code = models.CharField(max_length=50, blank=True)
    notes = models.TextField(blank=True)
    performed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.company.name} - {self.action} - {self.created_at}"


class RenewalHistory(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    subscription = models.ForeignKey('Subscription', on_delete=models.CASCADE, related_name='renewals')
    company = models.ForeignKey('Company', on_delete=models.CASCADE, related_name='renewal_history')
    old_end_date = models.DateTimeField()
    new_end_date = models.DateTimeField()
    old_plan = models.ForeignKey('PricingPlan', on_delete=models.SET_NULL, null=True, blank=True, related_name='renewal_old')
    new_plan = models.ForeignKey('PricingPlan', on_delete=models.SET_NULL, null=True, blank=True, related_name='renewal_new')
    amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    final_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    billing_cycle = models.CharField(max_length=20, blank=True)
    coupon_code = models.CharField(max_length=50, blank=True)
    status = models.CharField(max_length=20, default='success', choices=[('success', 'Success'), ('failed', 'Failed'), ('pending', 'Pending')])
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.company.name} - Renewal - {self.created_at}"


class FeatureAccess(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey('Company', on_delete=models.CASCADE, related_name='feature_access')
    feature_name = models.CharField(max_length=100)
    feature_type = models.CharField(max_length=50, default='general', choices=[
        ('inventory', 'Inventory Management'),
        ('general', 'General'),
    ])
    is_enabled = models.BooleanField(default=True)
    source = models.CharField(max_length=50, default='plan', choices=[
        ('plan', 'From Subscription Plan'),
        ('override', 'Manual Override'),
        ('trial', 'Trial Access'),
    ])
    notes = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['company', 'feature_name']
        ordering = ['feature_name']
    
    def __str__(self):
        return f"{self.company.name} - {self.feature_name} ({'Enabled' if self.is_enabled else 'Disabled'})"


class TreasuryTransaction(models.Model):
    CATEGORY_CHOICES = [
        ('opening_balance', 'Opening Balance'),
        ('manual_deposit', 'Manual Deposit'),
        ('manual_withdrawal', 'Manual Withdrawal'),
        ('miscellaneous', 'Miscellaneous'),
        ('sale_income', 'Sale Income'),
        ('purchase_expense', 'Purchase Expense'),
    ]
    TRANSACTION_TYPE_CHOICES = [
        ('in', 'Cash In'),
        ('out', 'Cash Out'),
    ]
    REFERENCE_TYPE_CHOICES = [
        ('manual', 'Manual Entry'),
        ('sale', 'Sale Order'),
        ('purchase', 'Purchase Order'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='treasury_transactions')
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    transaction_type = models.CharField(max_length=10, choices=TRANSACTION_TYPE_CHOICES)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    transaction_source = models.CharField(max_length=150)
    reference_type = models.CharField(max_length=20, choices=REFERENCE_TYPE_CHOICES, default='manual')
    reference_id = models.CharField(max_length=100, blank=True)
    remarks = models.TextField(blank=True)
    date = models.DateField(default=timezone.localdate)
    created_by = models.ForeignKey('accounts.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='treasury_created')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-date', '-created_at']
        
    def __str__(self):
        return f"{self.company.name} - {self.get_category_display()} - {self.amount}"


class SuiteTreasury(models.Model):
    CATEGORY_CHOICES = [
        ('opening_balance', 'Opening Balance'),
        ('manual_deposit', 'Manual Deposit'),
        ('manual_withdrawal', 'Manual Withdrawal'),
        ('miscellaneous', 'Miscellaneous'),
        ('sale_income', 'Sale Income'),
        ('purchase_expense', 'Purchase Expense'),
        ('investment', 'Investment'),
        ('dividend', 'Dividend'),
        ('loan_inflow', 'Loan / Financing'),
        ('debt_repayment', 'Debt Repayment / Interest'),
        ('tax_payment', 'Tax Payment'),
    ]
    TRANSACTION_TYPE_CHOICES = [
        ('in', 'Cash In'),
        ('out', 'Cash Out'),
    ]
    REFERENCE_TYPE_CHOICES = [
        ('manual', 'Manual Entry'),
        ('sale', 'Sale Order'),
        ('purchase', 'Purchase Order'),
        ('cashflow', 'Cash Flow Integration'),
        ('investment', 'Investment Entry'),
        ('loan', 'Loan Entry'),
        ('tax', 'Tax Entry'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='suite_treasury_transactions')
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    transaction_type = models.CharField(max_length=10, choices=TRANSACTION_TYPE_CHOICES)
    amount = models.DecimalField(max_digits=15, decimal_places=2)
    transaction_source = models.CharField(max_length=150)
    reference_type = models.CharField(max_length=20, choices=REFERENCE_TYPE_CHOICES, default='manual')
    reference_id = models.CharField(max_length=100, blank=True)
    remarks = models.TextField(blank=True)
    date = models.DateField(default=timezone.localdate)
    created_by = models.ForeignKey('accounts.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='suite_treasury_created')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-date', '-created_at']
        verbose_name = 'Suite Treasury Transaction'
        verbose_name_plural = 'Suite Treasury Transactions'
        
    def __str__(self):
        return f"{self.company.name} [Suite] - {self.get_category_display()} - ₹{self.amount}"

    @property
    def is_read_only(self):
        return self.reference_type != 'manual'

    @property
    def credit(self):
        return self.amount if self.transaction_type == 'in' else Decimal('0.00')

    @property
    def debit(self):
        return self.amount if self.transaction_type == 'out' else Decimal('0.00')

    @property
    def balance_before(self):
        earlier = SuiteTreasury.objects.filter(
            company=self.company
        ).filter(
            models.Q(date__lt=self.date) |
            models.Q(date=self.date, created_at__lt=self.created_at) |
            models.Q(date=self.date, created_at=self.created_at, id__lt=self.id)
        )
        in_amt = earlier.filter(transaction_type='in').aggregate(t=models.Sum('amount'))['t'] or Decimal('0.00')
        out_amt = earlier.filter(transaction_type='out').aggregate(t=models.Sum('amount'))['t'] or Decimal('0.00')
        return in_amt - out_amt

    @property
    def balance_after(self):
        if self.transaction_type == 'in':
            return self.balance_before + self.amount
        else:
            return self.balance_before - self.amount
class EmployeeSeatRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('cancelled', 'Cancelled')
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey('accounts.Company', on_delete=models.CASCADE, related_name='seat_requests')
    requested_quantity = models.IntegerField(default=1)
    approved_quantity = models.IntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    reason = models.TextField(blank=True)
    price_per_seat = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    requested_by = models.ForeignKey('accounts.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='requested_seats')
    approved_by = models.ForeignKey('accounts.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='approved_seats')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
        
    def __str__(self):
        return f"{self.company.name} - {self.requested_quantity} seats ({self.status})"
