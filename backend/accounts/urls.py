from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CompanyViewSet, PricingPlanViewSet, SubscriptionFeatureViewSet, SubscriptionViewSet,
    PaymentViewSet, UserViewSet, AuditLogViewSet, ActivityLogViewSet,
    CompanyBlockLogViewSet,
    EmailTemplateViewSet, TrialRequestViewSet, DemoRequestViewSet,
    UpgradeRequestViewSet, TrialExtensionRequestViewSet, SystemSettingsViewSet,
    SuperAdminDashboardView, DiscountCouponViewSet, InvoiceViewSet,
    SubscriptionHistoryViewSet, RenewalHistoryViewSet, FeatureAccessViewSet,
    RevenueDashboardView, CompanyDashboardView,
    EmployeeSeatRequestViewSet
)
from .treasury_views import TreasuryViewSet
from .suite_treasury_views import SuiteTreasuryViewSet

router = DefaultRouter()
router.register('companies', CompanyViewSet, basename='company')
router.register('pricing-plans', PricingPlanViewSet, basename='pricing-plan')
router.register('subscription-features', SubscriptionFeatureViewSet, basename='subscription-feature')
router.register('subscriptions', SubscriptionViewSet, basename='subscription')
router.register('payments', PaymentViewSet, basename='payment')
router.register('invoices', InvoiceViewSet, basename='invoice')
router.register('discount-coupons', DiscountCouponViewSet, basename='discount-coupon')
router.register('subscription-history', SubscriptionHistoryViewSet, basename='subscription-history')
router.register('renewal-history', RenewalHistoryViewSet, basename='renewal-history')
router.register('feature-access', FeatureAccessViewSet, basename='feature-access')
router.register('treasury', TreasuryViewSet, basename='treasury')
router.register('suite-treasury', SuiteTreasuryViewSet, basename='suite-treasury')

router.register('users', UserViewSet, basename='user')
router.register('audit-logs', AuditLogViewSet, basename='auditlog')
router.register('activity-logs', ActivityLogViewSet, basename='activitylog')
router.register('block-logs', CompanyBlockLogViewSet, basename='block-log')
router.register('email-templates', EmailTemplateViewSet, basename='email-template')
router.register('trial-requests', TrialRequestViewSet, basename='trial-request')
router.register('demo-requests', DemoRequestViewSet, basename='demo-request')
router.register('upgrade-requests', UpgradeRequestViewSet, basename='upgrade-request')
router.register('system-settings', SystemSettingsViewSet, basename='system-settings')
router.register('employee-seat-requests', EmployeeSeatRequestViewSet, basename='employee-seat-request')

urlpatterns = [
    path('', include(router.urls)),
    path('dashboard/', SuperAdminDashboardView.as_view(), name='super-admin-dashboard'),
    path('revenue-dashboard/', RevenueDashboardView.as_view(), name='revenue-dashboard'),
    path('company-dashboard/', CompanyDashboardView.as_view(), name='company-dashboard'),
]
