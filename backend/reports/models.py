from django.db import models
from accounts.models import Company, User
import uuid


class Report(models.Model):
    """
    Unified Report model for both Company-level and Platform-level reports.
    company is nullable: NULL means this is a platform-level report (no tenant scope).
    """

    # ── Company report types (company scoped) ────────────────────────────────
    COMPANY_REPORT_TYPES = [
        # Inventory Reports
        ('inventory_current',  'Current Inventory'),
        ('inventory_valuation', 'Stock Valuation'),
        ('inventory_low_stock', 'Low Stock Report'),
        ('inventory_out_of_stock', 'Out Of Stock Report'),
        ('inventory_movement', 'Stock Movement History'),
        
        # Sales Reports
        ('sales_daily', 'Daily Sales'),
        ('sales_weekly', 'Weekly Sales'),
        ('sales_monthly', 'Monthly Sales'),
        ('sales_custom', 'Sales by Date Range'),
        
        # Purchase Reports
        ('purchase_history', 'Purchase History'),
        ('purchase_supplier', 'Supplier Purchases'),
        
        # Customer Reports
        ('customer_history', 'Customer Purchase History'),
        ('customer_top', 'Top Customers'),
        
        # Financial Reports
        ('financial_revenue', 'Revenue Summary'),
        ('financial_tax', 'Tax Summary'),
        ('suite_treasury_executive_summary', 'Business Suite Treasury Executive Summary'),
        ('suite_treasury_cash_flow_statement', 'Business Suite Treasury Cash Flow Statement'),
        ('suite_treasury_inflow_analysis', 'Business Suite Treasury Inflow Analysis'),
        ('suite_treasury_outflow_analysis', 'Business Suite Treasury Outflow Analysis'),

        # Legacy/Other
        ('analytics',  'Analytics Report'),
        ('health',     'Business Health Report'),
        ('custom',     'Custom Report'),
    ]

    # ── Platform report types (platform owner scoped, company=NULL) ──────────
    PLATFORM_REPORT_TYPES = [
        ('platform_companies',     'Platform — Company Report'),
        ('platform_subscriptions', 'Platform — Subscription Report'),
        ('platform_payments',      'Platform — Payment Report'),
        ('platform_revenue',       'Platform — Revenue Report'),
        ('platform_summary',       'Platform — Executive Summary'),
    ]

    REPORT_TYPE_CHOICES = COMPANY_REPORT_TYPES + PLATFORM_REPORT_TYPES

    FORMAT_CHOICES = [
        ('pdf',   'PDF'),
        ('excel', 'Excel'),
        ('csv',   'CSV'),
    ]

    PERIOD_CHOICES = [
        ('today',   'Today'),
        ('week',    'This Week'),
        ('month',   'This Month'),
        ('quarter', 'This Quarter'),
        ('year',    'This Year'),
        ('custom',  'Custom Date Range'),
        # Legacy compat
        ('daily',   'Daily'),
        ('weekly',  'Weekly'),
        ('monthly', 'Monthly'),
    ]

    STATUS_CHOICES = [
        ('generating', 'Generating'),
        ('ready',      'Ready'),
        ('error',      'Error'),
    ]

    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Nullable → platform-level reports are not scoped to one company
    company     = models.ForeignKey(
        Company, on_delete=models.CASCADE,
        related_name='reports', null=True, blank=True,
    )
    created_by  = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    report_type = models.CharField(max_length=50, choices=REPORT_TYPE_CHOICES)
    format      = models.CharField(max_length=20, choices=FORMAT_CHOICES)
    period      = models.CharField(max_length=20, choices=PERIOD_CHOICES)
    name        = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    filters     = models.JSONField(default=dict, blank=True)
    file        = models.FileField(upload_to='reports/', blank=True)
    status      = models.CharField(max_length=20, choices=STATUS_CHOICES, default='generating')
    report_date = models.DateTimeField(auto_now_add=True)
    period_start = models.DateField(null=True, blank=True)
    period_end   = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ['-report_date']

    def __str__(self):
        scope = self.company.name if self.company else 'Platform'
        return f'[{scope}] {self.name} ({self.period})'

    @property
    def is_platform_report(self):
        return self.report_type.startswith('platform_')

    @property
    def scope_label(self):
        return 'Platform' if self.is_platform_report else (self.company.name if self.company else 'N/A')
