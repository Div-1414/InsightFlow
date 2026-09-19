from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import (
    Company, PricingPlan, SubscriptionFeature, Subscription, Payment, User, TrialExtensionRequest,
    AuditLog, ActivityLog, CompanyBlockLog,
    EmailTemplate, TrialRequest, DemoRequest, UpgradeRequest,
    CompanySettings, SystemSettings, DiscountCoupon, Invoice, InvoiceItem,
    SubscriptionHistory, RenewalHistory, FeatureAccess, EmployeeProfile,
    TreasuryTransaction
)

User = get_user_model()


class CompanySerializer(serializers.ModelSerializer):
    user_count = serializers.IntegerField(source='users.count', read_only=True)
    subscription_status = serializers.SerializerMethodField()
    subscription_plan = serializers.SerializerMethodField()
    admin_password = serializers.CharField(write_only=True, required=False)
    plan_id = serializers.UUIDField(write_only=True, required=False, allow_null=True)
    owner_name = serializers.CharField(required=True, allow_blank=False, trim_whitespace=True)

    class Meta:
        model = Company
        fields = [
            'id', 'name', 'email', 'phone', 'gst_number', 'business_type', 'industry',
            'address', 'city', 'state', 'country', 'timezone', 'website', 'logo',
            'brand_color', 'status', 'status_reason', 'status_updated_at', 'status_updated_by', 'is_active', 'expiry_date', 'user_count',
            'subscription_status', 'subscription_plan', 'created_at', 'updated_at',
            'admin_password', 'plan_id', 'owner_name'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'status_updated_at', 'status_updated_by']

    def get_subscription_status(self, obj):
        try:
            return obj.subscription.status
        except Exception:
            return None

    def get_subscription_plan(self, obj):
        try:
            return obj.subscription.plan.name if obj.subscription.plan else None
        except Exception:
            return None


class CompanySettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanySettings
        fields = [
            'id', 'company', 'theme', 'language', 'currency', 'timezone',
            'date_format', 'email_notifications', 'sms_notifications',
            'low_stock_alert', 'expiry_alert', 'payment_reminder',
            'report_schedule', 'updated_at'
        ]
        read_only_fields = ['id', 'updated_at']


class PricingPlanSerializer(serializers.ModelSerializer):
    features = serializers.SerializerMethodField()
    features_count = serializers.SerializerMethodField()
    yearly_savings = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    yearly_savings_percentage = serializers.FloatField(read_only=True)
    is_available_on_website = serializers.BooleanField(read_only=True)
    plan_type_display = serializers.CharField(source='get_plan_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    class Meta:
        model = PricingPlan
        fields = [
            'id', 'name', 'slug', 'description', 'plan_type', 'plan_type_display', 'has_inventory', 'has_analytics',
            'price_monthly', 'price_yearly', 'currency', 'free_trial_available', 'trial_duration_days',
            'display_order', 'is_popular', 'is_recommended', 'is_active', 'is_default', 'status', 'status_display',
            'is_available_on_website', 'yearly_savings', 'yearly_savings_percentage', 'notes',
            'features', 'features_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'name', 'slug', 'plan_type', 'has_inventory', 'has_analytics', 'currency', 'created_at', 'updated_at']
    
    def validate_price_monthly(self, value):
        if value < 0:
            raise serializers.ValidationError("Monthly price cannot be negative.")
        return value
        
    def validate_price_yearly(self, value):
        if value < 0:
            raise serializers.ValidationError("Yearly price cannot be negative.")
        return value
        
    def validate_trial_duration_days(self, value):
        if value < 0:
            raise serializers.ValidationError("Trial duration cannot be negative.")
        return value
    
    def get_features(self, obj):
        return list(obj.features.order_by('display_order').values(
            'id', 'name', 'description', 'feature_type', 'icon', 'display_order', 'is_enabled', 'is_highlighted'
        ))

    def get_features_count(self, obj):
        return obj.features.filter(is_enabled=True).count()


class SubscriptionFeatureSerializer(serializers.ModelSerializer):
    plan_name = serializers.CharField(source='plan.name', read_only=True)
    feature_type_display = serializers.CharField(source='get_feature_type_display', read_only=True)
    
    class Meta:
        model = SubscriptionFeature
        fields = ['id', 'plan', 'plan_name', 'name', 'description', 'feature_type', 'feature_type_display', 'icon', 'display_order', 'is_enabled', 'is_highlighted', 'created_at']


class SubscriptionSerializer(serializers.ModelSerializer):
    plan_name = serializers.SerializerMethodField()
    plan_type = serializers.SerializerMethodField()
    company_name = serializers.CharField(source='company.name', read_only=True)
    company_status = serializers.CharField(source='company.status', read_only=True)
    can_access_inventory = serializers.BooleanField(read_only=True)
    can_access_analytics = serializers.BooleanField(read_only=True)
    can_access_business_advisor = serializers.BooleanField(read_only=True)
    current_price = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    final_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    billing_cycle_display = serializers.CharField(source='get_billing_cycle_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    coupon_code = serializers.SerializerMethodField()
    
    class Meta:
        model = Subscription
        fields = [
            'id', 'company', 'company_name', 'company_status', 'plan', 'plan_name', 'plan_type',
            'status', 'status_display', 'start_date', 'end_date', 'next_billing_date',
            'is_trial', 'auto_renew', 'billing_cycle', 'billing_cycle_display',
            'has_inventory', 'has_analytics', 'can_access_inventory', 'can_access_analytics', 'can_access_business_advisor',
            'discount_applied', 'coupon', 'coupon_code', 'current_price', 'final_amount',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_plan_name(self, obj):
        return obj.plan.name if obj.plan else None

    def get_plan_type(self, obj):
        return obj.plan.plan_type if obj.plan else None

    def get_coupon_code(self, obj):
        return obj.coupon.code if obj.coupon else None


class PaymentSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    plan_name = serializers.SerializerMethodField()
    subscription_status = serializers.CharField(source='subscription.status', read_only=True)
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id', 'company', 'company_name', 'subscription', 'subscription_status',
            'plan', 'plan_name', 'amount', 'status', 'status_display',
            'payment_method', 'payment_method_display',
            'invoice_number', 'due_date', 'paid_date', 'notes',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_plan_name(self, obj):
        return obj.plan.name if obj.plan else None


class UserSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    company_status = serializers.CharField(source='company.status', read_only=True)
    company_status_reason = serializers.CharField(source='company.status_reason', read_only=True)
    company_status_updated_at = serializers.DateTimeField(source='company.status_updated_at', read_only=True)
    company_status_updated_by_name = serializers.CharField(source='company.status_updated_by.get_full_name', read_only=True)
    full_name = serializers.CharField(source='get_full_name', read_only=True)
    can_access_inventory = serializers.BooleanField(read_only=True)
    can_access_analytics = serializers.BooleanField(read_only=True)
    can_access_business_advisor = serializers.BooleanField(read_only=True)
    company_currency = serializers.CharField(source='company.currency', read_only=True)
    employee_role = serializers.CharField(read_only=True)
    department = serializers.CharField(read_only=True)
    designation = serializers.CharField(read_only=True)
    company_plan_name = serializers.SerializerMethodField()

    def get_company_plan_name(self, obj):
        """Return the current plan name from the company's active subscription."""
        try:
            if obj.company and hasattr(obj.company, 'subscription'):
                plan = obj.company.subscription.plan
                if plan:
                    return plan.name
            return None
        except Exception:
            return None

    permissions = serializers.SerializerMethodField()
    
    def get_permissions(self, obj):
        try:
            if hasattr(obj, 'employee_profile'):
                return obj.employee_profile.permissions or {}
            return {}
        except Exception:
            return {}

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'full_name', 'role',
            'company', 'company_name', 'company_status', 'company_status_reason',
            'company_status_updated_at', 'company_status_updated_by_name',
            'phone', 'avatar', 'is_active',
            'can_access_inventory', 'can_access_analytics', 'can_access_business_advisor',
            'company_currency', 'company_plan_name',
            'employee_role', 'department', 'designation', 'permissions',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


from .models import EmployeeSeatRequest

class EmployeeSeatRequestSerializer(serializers.ModelSerializer):
    requested_by_name = serializers.CharField(source='requested_by.get_full_name', read_only=True)
    approved_by_name = serializers.CharField(source='approved_by.get_full_name', read_only=True)
    
    class Meta:
        model = EmployeeSeatRequest
        fields = '__all__'
        read_only_fields = ['company', 'status', 'approved_quantity', 'price_per_seat', 'requested_by', 'approved_by', 'requested_by_name', 'approved_by_name']

class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8, required=False)
    permissions = serializers.JSONField(write_only=True, required=False)
    
    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name', 'role', 'company', 'phone', 'password', 'permissions']
        extra_kwargs = {
            'company': {'read_only': True}
        }
    
    def create(self, validated_data):
        permissions = validated_data.pop('permissions', {})
        password = validated_data.pop('password')
        
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        
        if user.role == 'company_employee':
            EmployeeProfile.objects.create(
                user=user,
                permissions=permissions,
                employee_role='staff', # default legacy
                department='other', # default legacy
                designation=''
            )
            
        return user

    def update(self, instance, validated_data):
        permissions = validated_data.pop('permissions', None)
        # Password is excluded on update (handled by reset_password action)
        validated_data.pop('password', None)

        # Update User fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Sync EmployeeProfile
        if instance.role == 'company_employee' and permissions is not None:
            profile, _ = EmployeeProfile.objects.get_or_create(user=instance)
            profile.permissions = permissions
            profile.save()

        return instance


class EmployeeProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeProfile
        fields = ['id', 'user', 'department', 'designation', 'employee_role', 'joining_date', 'permissions', 'emergency_contact', 'notes']


class AuditLogSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True)
    
    class Meta:
        model = AuditLog
        fields = ['id', 'user', 'user_email', 'company', 'action', 'entity_type', 'entity_id', 'description', 'ip_address', 'created_at']
        read_only_fields = ['id', 'created_at']


class ActivityLogSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True)
    
    class Meta:
        model = ActivityLog
        fields = ['id', 'user', 'user_email', 'company', 'action', 'module', 'details', 'ip_address', 'created_at']
        read_only_fields = ['id', 'created_at']


class CompanyBlockLogSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    performed_by_name = serializers.CharField(source='performed_by.get_full_name', read_only=True)
    
    class Meta:
        model = CompanyBlockLog
        fields = ['id', 'company', 'company_name', 'action', 'reason', 'performed_by', 'performed_by_name', 'created_at']
        read_only_fields = ['id', 'created_at']




class EmailTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmailTemplate
        fields = ['id', 'template_type', 'subject', 'body_html', 'body_text', 'is_active', 'created_at', 'updated_at']


class TrialRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = TrialRequest
        fields = [
            'id', 'company_name', 'email', 'phone', 'contact_person',
            'business_type', 'industry', 'message', 'status',
            'approved_by', 'approved_at', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class DemoRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = DemoRequest
        fields = [
            'id', 'company_name', 'email', 'phone', 'contact_person',
            'preferred_date', 'preferred_time', 'message', 'status',
            'scheduled_by', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class UpgradeRequestSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    current_plan_name = serializers.CharField(source='current_plan.name', read_only=True)
    requested_plan_name = serializers.CharField(source='requested_plan.name', read_only=True)
    
    class Meta:
        model = UpgradeRequest
        fields = [
            'id', 'company', 'company_name', 'requested_by', 'current_plan', 'current_plan_name',
            'requested_plan', 'requested_plan_name', 'reason', 'preferred_start_date', 'internal_notes', 'status',
            'approved_by', 'approved_at', 'created_at'
        ]
        read_only_fields = [
            'id', 'created_at', 'company', 'requested_by', 'current_plan',
            'status', 'approved_by', 'approved_at', 'internal_notes'
        ]

class TrialExtensionRequestSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    
    class Meta:
        model = TrialExtensionRequest
        fields = [
            'id', 'company', 'company_name', 'requested_by', 'reason', 
            'extension_days_requested', 'extension_days_approved', 'status', 
            'internal_notes', 'approved_by', 'approved_at', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']



class SystemSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemSettings
        fields = [
            'id', 'platform_name', 'platform_tagline', 'support_email', 'support_phone',
            'address', 'terms_url', 'privacy_url', 'default_currency', 'default_timezone',
            'allow_self_registration', 'trial_days', 'updated_at'
        ]
        read_only_fields = ['id', 'updated_at']


class DiscountCouponSerializer(serializers.ModelSerializer):
    discount_type_display = serializers.CharField(source='get_discount_type_display', read_only=True)
    is_valid = serializers.BooleanField(read_only=True)
    is_expired = serializers.BooleanField(read_only=True)
    is_usage_exhausted = serializers.BooleanField(read_only=True)
    applicable_plan_ids = serializers.ListField(source='applicable_plans.values_list', read_only=True)
    
    class Meta:
        model = DiscountCoupon
        fields = [
            'id', 'code', 'name', 'description', 'discount_type', 'discount_type_display', 'discount_value',
            'max_discount_amount', 'expiry_date', 'usage_limit', 'used_count', 'is_active',
            'is_valid', 'is_expired', 'is_usage_exhausted', 'applicable_plans', 'applicable_plan_ids',
            'created_at', 'updated_at'
        ]


class InvoiceItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = InvoiceItem
        fields = ['id', 'invoice', 'description', 'quantity', 'unit_price', 'total_price']


class InvoiceSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    items = InvoiceItemSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    class Meta:
        model = Invoice
        fields = [
            'id', 'company', 'company_name', 'subscription', 'invoice_number',
            'billing_period_start', 'billing_period_end', 'subtotal', 'tax_amount',
            'discount_amount', 'total_amount', 'currency', 'status', 'status_display',
            'notes', 'paid_date', 'items', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class SubscriptionHistorySerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    subscription_id = serializers.CharField(source='subscription.id', read_only=True)
    old_plan_name = serializers.CharField(source='old_plan.name', read_only=True)
    new_plan_name = serializers.CharField(source='new_plan.name', read_only=True)
    action_display = serializers.CharField(source='get_action_display', read_only=True)
    performed_by_name = serializers.CharField(source='performed_by.get_full_name', read_only=True)
    
    class Meta:
        model = SubscriptionHistory
        fields = [
            'id', 'subscription', 'subscription_id', 'company', 'company_name', 'action', 'action_display',
            'old_plan', 'old_plan_name', 'new_plan', 'new_plan_name',
            'old_status', 'new_status', 'old_billing_cycle', 'new_billing_cycle',
            'amount_changed', 'discount_applied', 'coupon_code', 'notes',
            'performed_by', 'performed_by_name', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class RenewalHistorySerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    old_plan_name = serializers.CharField(source='old_plan.name', read_only=True)
    new_plan_name = serializers.CharField(source='new_plan.name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    class Meta:
        model = RenewalHistory
        fields = [
            'id', 'subscription', 'company', 'company_name', 'old_end_date', 'new_end_date',
            'old_plan', 'old_plan_name', 'new_plan', 'new_plan_name',
            'amount', 'discount_amount', 'final_amount', 'billing_cycle', 'coupon_code',
            'status', 'status_display', 'notes', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class FeatureAccessSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    feature_type_display = serializers.CharField(source='get_feature_type_display', read_only=True)
    source_display = serializers.CharField(source='get_source_display', read_only=True)
    
    class Meta:
        model = FeatureAccess
        fields = [
            'id', 'company', 'company_name', 'feature_name', 'feature_type', 'feature_type_display',
            'is_enabled', 'source', 'source_display', 'notes', 'updated_at'
        ]
        read_only_fields = ['id', 'updated_at']


class SuperAdminDashboardSerializer(serializers.Serializer):
    total_companies = serializers.IntegerField()
    active_companies = serializers.IntegerField()
    suspended_companies = serializers.IntegerField()
    trial_companies = serializers.IntegerField()
    blocked_companies = serializers.IntegerField()
    active_users = serializers.IntegerField()
    monthly_revenue = serializers.DecimalField(max_digits=12, decimal_places=2)
    active_subscriptions = serializers.IntegerField()
    expired_subscriptions = serializers.IntegerField()
    reports_generated = serializers.IntegerField()
    data_uploads = serializers.IntegerField()

    pending_upgrade_requests = serializers.IntegerField()
    pending_trial_requests = serializers.IntegerField()
    open_support_requests = serializers.IntegerField()
    pending_payments = serializers.IntegerField()
    emails_sent = serializers.IntegerField()
    notifications = serializers.IntegerField()
    new_companies_this_month = serializers.IntegerField()

    # Subscription type breakdown
    inventory_subscribers = serializers.IntegerField()
    analytics_subscribers = serializers.IntegerField()
    suite_subscribers = serializers.IntegerField()

    # Monthly revenue chart — list of {month, revenue, companies}
    monthly_revenue_chart = serializers.ListField(child=serializers.DictField())


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, min_length=8)


class TreasuryTransactionSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    transaction_type = serializers.CharField(required=False)
    transaction_type_display = serializers.CharField(source='get_transaction_type_display', read_only=True)
    reference_type_display = serializers.CharField(source='get_reference_type_display', read_only=True)
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True, default='System')
    running_balance = serializers.FloatField(read_only=True, default=0.0)
    
    class Meta:
        model = TreasuryTransaction
        fields = [
            'id', 'company', 'category', 'category_display',
            'transaction_type', 'transaction_type_display',
            'amount', 'transaction_source', 'reference_type', 'reference_type_display',
            'reference_id', 'remarks', 'date', 'created_by', 'created_by_name',
            'created_at', 'updated_at', 'running_balance'
        ]
        read_only_fields = ['id', 'company', 'created_by', 'created_at', 'updated_at', 'running_balance', 'reference_type', 'reference_id', 'transaction_source']
        extra_kwargs = {'transaction_type': {'required': False}}

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Transaction amount must be greater than zero.")
        return value


class TreasurySummarySerializer(serializers.Serializer):
    opening_balance = serializers.DecimalField(max_digits=20, decimal_places=2)
    total_cash_in = serializers.DecimalField(max_digits=20, decimal_places=2)
    total_cash_out = serializers.DecimalField(max_digits=20, decimal_places=2)
    current_balance = serializers.DecimalField(max_digits=20, decimal_places=2)
    net_movement = serializers.DecimalField(max_digits=20, decimal_places=2)
    total_credits_count = serializers.IntegerField()
    total_debits_count = serializers.IntegerField()
    total_transactions_count = serializers.IntegerField()
    last_transaction_date = serializers.DateField(allow_null=True)

