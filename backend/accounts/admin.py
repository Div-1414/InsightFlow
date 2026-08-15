from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import (
    Company, PricingPlan, SubscriptionFeature, Subscription, Payment, User,
    AuditLog, ActivityLog, CompanyBlockLog,
    EmailTemplate, TrialRequest, DemoRequest, UpgradeRequest,
    CompanySettings, SystemSettings, DiscountCoupon, Invoice, InvoiceItem,
    SubscriptionHistory, RenewalHistory, FeatureAccess
)

@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'status', 'is_active', 'business_type', 'industry', 'expiry_date', 'created_at']
    list_filter = ['status', 'is_active', 'business_type', 'industry', 'created_at']
    search_fields = ['name', 'email', 'gst_number', 'city', 'state']
    readonly_fields = ['created_at', 'updated_at']
    fieldsets = (
        ('Basic Info', {'fields': ('name', 'email', 'phone', 'website', 'logo', 'status', 'is_active')}),
        ('Business Details', {'fields': ('gst_number', 'business_type', 'industry', 'brand_color')}),
        ('Address', {'fields': ('address', 'city', 'state', 'country', 'timezone')}),
        ('System', {'fields': ('expiry_date', 'created_by', 'updated_by', 'created_at', 'updated_at')}),
    )

@admin.register(PricingPlan)
class PricingPlanAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'display_order', 'plan_type', 'has_inventory', 'has_analytics', 'price_monthly', 'price_yearly', 'currency', 'is_active', 'is_default', 'status', 'is_popular', 'is_recommended']
    list_filter = ['is_active', 'has_inventory', 'has_analytics', 'plan_type', 'status', 'is_popular', 'is_recommended']
    search_fields = ['name', 'slug', 'notes']
    list_editable = ['display_order', 'is_active']
    readonly_fields = ['yearly_savings', 'yearly_savings_percentage', 'is_available_on_website']

@admin.register(SubscriptionFeature)
class SubscriptionFeatureAdmin(admin.ModelAdmin):
    list_display = ['plan', 'name', 'feature_type', 'is_enabled', 'is_highlighted', 'display_order', 'created_at']
    list_filter = ['is_enabled', 'is_highlighted', 'feature_type', 'plan']
    search_fields = ['name', 'plan__name']
    list_editable = ['display_order', 'is_enabled', 'is_highlighted']

@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = ['company', 'plan', 'status', 'billing_cycle', 'start_date', 'end_date', 'next_billing_date', 'is_trial', 'has_inventory', 'has_analytics']
    list_filter = ['status', 'is_trial', 'billing_cycle', 'has_inventory', 'has_analytics']
    search_fields = ['company__name', 'plan__name']
    readonly_fields = ['created_at', 'updated_at', 'current_price', 'final_amount']

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['invoice_number', 'company', 'amount', 'status', 'due_date', 'paid_date']
    list_filter = ['status', 'created_at']
    search_fields = ['invoice_number', 'company__name']
    readonly_fields = ['created_at']

@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ['invoice_number', 'company', 'subscription', 'total_amount', 'currency', 'status', 'billing_period_start', 'billing_period_end']
    list_filter = ['status', 'currency', 'created_at']
    search_fields = ['invoice_number', 'company__name']
    readonly_fields = ['total_amount', 'created_at', 'updated_at']

@admin.register(InvoiceItem)
class InvoiceItemAdmin(admin.ModelAdmin):
    list_display = ['invoice', 'description', 'quantity', 'unit_price', 'total_price']
    list_filter = ['invoice']
    search_fields = ['description', 'invoice__invoice_number']

@admin.register(DiscountCoupon)
class DiscountCouponAdmin(admin.ModelAdmin):
    list_display = ['code', 'name', 'discount_type', 'discount_value', 'max_discount_amount', 'used_count', 'usage_limit', 'is_active', 'expiry_date']
    list_filter = ['discount_type', 'is_active', 'expiry_date']
    search_fields = ['code', 'name']
    readonly_fields = ['is_expired', 'is_usage_exhausted', 'is_valid']

@admin.register(SubscriptionHistory)
class SubscriptionHistoryAdmin(admin.ModelAdmin):
    list_display = ['company', 'subscription', 'action', 'old_plan', 'new_plan', 'created_at']
    list_filter = ['action', 'created_at']
    search_fields = ['company__name', 'coupon_code']
    readonly_fields = ['created_at']

@admin.register(RenewalHistory)
class RenewalHistoryAdmin(admin.ModelAdmin):
    list_display = ['company', 'subscription', 'old_end_date', 'new_end_date', 'amount', 'status', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['company__name', 'coupon_code']
    readonly_fields = ['created_at']

@admin.register(FeatureAccess)
class FeatureAccessAdmin(admin.ModelAdmin):
    list_display = ['company', 'feature_name', 'feature_type', 'is_enabled', 'source']
    list_filter = ['feature_type', 'is_enabled', 'source']
    search_fields = ['company__name', 'feature_name']

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ['email', 'first_name', 'last_name', 'role', 'company', 'is_active', 'created_at']
    list_filter = ['role', 'is_active', 'is_staff', 'created_at']
    search_fields = ['email', 'first_name', 'last_name']
    readonly_fields = ['created_at', 'updated_at']
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal info', {'fields': ('first_name', 'last_name', 'phone', 'avatar')}),
        ('Role & Company', {'fields': ('role', 'company')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login', 'created_at', 'updated_at')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'first_name', 'last_name', 'role', 'company', 'password1', 'password2'),
        }),
    )
    ordering = ['-created_at']

@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ['action', 'user', 'company', 'entity_type', 'created_at']
    list_filter = ['action', 'created_at']
    search_fields = ['user__email', 'description']
    readonly_fields = ['created_at']

@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ['action', 'module', 'user', 'company', 'created_at']
    list_filter = ['action', 'module', 'created_at']
    search_fields = ['user__email', 'action']
    readonly_fields = ['created_at']

@admin.register(CompanyBlockLog)
class CompanyBlockLogAdmin(admin.ModelAdmin):
    list_display = ['company', 'action', 'performed_by', 'created_at']
    list_filter = ['action', 'created_at']
    search_fields = ['company__name', 'reason']
    readonly_fields = ['created_at']

@admin.register(CompanySettings)
class CompanySettingsAdmin(admin.ModelAdmin):
    list_display = ['company', 'theme', 'language', 'currency', 'timezone', 'updated_at']
    list_filter = ['theme', 'language', 'currency']
    search_fields = ['company__name']

@admin.register(SystemSettings)
class SystemSettingsAdmin(admin.ModelAdmin):
    list_display = ['platform_name', 'support_email', 'support_phone', 'trial_days', 'updated_at']
    readonly_fields = ['updated_at']


@admin.register(EmailTemplate)
class EmailTemplateAdmin(admin.ModelAdmin):
    list_display = ['template_type', 'subject', 'is_active', 'updated_at']
    list_filter = ['is_active', 'template_type']
    search_fields = ['subject', 'template_type']
    readonly_fields = ['created_at', 'updated_at']

@admin.register(TrialRequest)
class TrialRequestAdmin(admin.ModelAdmin):
    list_display = ['company_name', 'email', 'status', 'approved_by', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['company_name', 'email', 'contact_person']
    readonly_fields = ['created_at']

@admin.register(DemoRequest)
class DemoRequestAdmin(admin.ModelAdmin):
    list_display = ['company_name', 'email', 'status', 'preferred_date', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['company_name', 'email', 'contact_person']
    readonly_fields = ['created_at']

@admin.register(UpgradeRequest)
class UpgradeRequestAdmin(admin.ModelAdmin):
    list_display = ['company', 'current_plan', 'requested_plan', 'status', 'approved_by', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['company__name', 'reason']
    readonly_fields = ['created_at']

from .models import SuiteTreasury

@admin.register(SuiteTreasury)
class SuiteTreasuryAdmin(admin.ModelAdmin):
    list_display = ['company', 'date', 'category', 'transaction_type', 'amount', 'credit', 'debit', 'balance_after', 'is_read_only']
    list_filter = ['transaction_type', 'category', 'reference_type', 'date']
    search_fields = ['company__name', 'remarks', 'transaction_source']
    readonly_fields = ['created_at', 'balance_before', 'credit', 'debit', 'balance_after']

