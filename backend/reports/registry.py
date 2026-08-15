"""
Centralized Report Registry
===========================
This registry is the single source of truth for all report permissions, classifications,
and metadata. All API endpoints, permissions, exports, and frontend components must
derive their logic from here to prevent scattered authorization rules.

Subscriptions:
- 'inventory': Inventory & Operations Management
- 'analytics': Business Intelligence & Analytics
- 'suite': Complete ERP Experience (receives both)
"""

REPORT_REGISTRY = {
    # ── Inventory Reports ──
    'inventory_current': {
        'name': 'Current Inventory Report',
        'plan': 'inventory',
        'category': 'Inventory'
    },
    'inventory_valuation': {
        'name': 'Stock Valuation Report',
        'plan': 'inventory',
        'category': 'Inventory'
    },
    'inventory_low_stock': {
        'name': 'Low Stock Report',
        'plan': 'inventory',
        'category': 'Inventory'
    },
    'inventory_out_of_stock': {
        'name': 'Out Of Stock Report',
        'plan': 'inventory',
        'category': 'Inventory'
    },
    'inventory_movement': {
        'name': 'Stock Movement History',
        'plan': 'inventory',
        'category': 'Inventory'
    },
    'purchase_history': {
        'name': 'Purchase History',
        'plan': 'inventory',
        'category': 'Purchases'
    },
    'purchase_supplier': {
        'name': 'Supplier Purchases',
        'plan': 'inventory',
        'category': 'Purchases'
    },
    
    # ── Analytics & Sales Reports ──
    'sales_daily': {
        'name': 'Daily Sales Report',
        'plan': 'inventory',
        'category': 'Sales'
    },
    'sales_weekly': {
        'name': 'Weekly Sales Report',
        'plan': 'inventory',
        'category': 'Sales'
    },
    'sales_monthly': {
        'name': 'Monthly Sales Report',
        'plan': 'inventory',
        'category': 'Sales'
    },
    'sales_custom': {
        'name': 'Sales by Date Range',
        'plan': 'inventory',
        'category': 'Sales'
    },
    'customer_history': {
        'name': 'Customer Purchase History',
        'plan': 'inventory',
        'category': 'Customers'
    },
    'customer_top': {
        'name': 'Top Customers',
        'plan': 'inventory',
        'category': 'Customers'
    },
    'financial_revenue': {
        'name': 'Revenue Summary',
        'plan': 'analytics',
        'category': 'Financials'
    },
    'financial_tax': {
        'name': 'Tax Summary',
        'plan': 'analytics',
        'category': 'Financials'
    },
    'analytics': {
        'name': 'Analytics / Forecasting Report',
        'plan': 'analytics',
        'category': 'Advanced'
    },
    'health': {
        'name': 'Business Health Report',
        'plan': 'analytics',
        'category': 'Advanced'
    },
    
    # ── Legacy fallbacks (sometimes requested as just 'inventory' or 'sales') ──
    'inventory': {
        'name': 'Inventory Report',
        'plan': 'inventory',
        'category': 'Inventory'
    },
    'sales': {
        'name': 'Sales Report',
        'plan': 'analytics',
        'category': 'Sales'
    },

    # ── Business Suite Specific Reports (Generated from Treasury Dashboard) ──
    'suite_treasury_executive_summary': {
        'name': 'Suite Treasury Executive Summary',
        'plan': 'suite',
        'category': 'Treasury'
    },
    'suite_treasury_cash_flow_statement': {
        'name': 'Suite Treasury Cash Flow Statement',
        'plan': 'suite',
        'category': 'Treasury'
    },
    'suite_treasury_inflow_analysis': {
        'name': 'Suite Treasury Inflow Analysis',
        'plan': 'suite',
        'category': 'Treasury'
    },
    'suite_treasury_outflow_analysis': {
        'name': 'Suite Treasury Outflow Analysis',
        'plan': 'suite',
        'category': 'Treasury'
    }
}

def get_report_plan(report_type):
    """Returns the required subscription plan for a report type."""
    report = REPORT_REGISTRY.get(report_type)
    return report['plan'] if report else None

def is_inventory_report(report_type):
    return get_report_plan(report_type) == 'inventory'

def is_analytics_report(report_type):
    return get_report_plan(report_type) == 'analytics'

def is_suite_report(report_type):
    return get_report_plan(report_type) == 'suite'

def can_generate_report(user, report_type):
    """
    Validates if a user can generate a specific report based on their subscription tier.
    Uses the user's computed access properties (which check company plan & status).
    """
    if getattr(user, 'is_platform_owner', False):
        return True
        
    plan = get_report_plan(report_type)
    if not plan:
        # If it's completely unknown, we deny it by default to be secure
        return False
        
    if plan == 'inventory':
        return getattr(user, 'can_access_inventory', False)
        
    if plan == 'analytics':
        return getattr(user, 'can_access_analytics', False)
        
    if plan == 'suite':
        # Suite reports explicitly require BOTH inventory and analytics access 
        # (which defines the Business Suite plan). Or, we can check business advisor access.
        # Typically, a Suite plan has both inventory and analytics enabled.
        can_inv = getattr(user, 'can_access_inventory', False)
        can_ana = getattr(user, 'can_access_analytics', False)
        return can_inv and can_ana

    return False
