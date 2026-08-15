/**
 * Centralized Report Registry (Frontend)
 * ======================================
 * Mirrors the backend `registry.py` as the single source of truth for
 * report classifications, categorization, and permission mapping.
 */

export const REPORT_REGISTRY = {
  // ── Inventory Reports ──
  'inventory_current': {
      name: 'Current Inventory Report',
      plan: 'inventory',
      category: 'Inventory',
      icon: 'fa-box'
  },
  'inventory_valuation': {
      name: 'Stock Valuation Report',
      plan: 'inventory',
      category: 'Inventory',
      icon: 'fa-box'
  },
  'inventory_low_stock': {
      name: 'Low Stock Report',
      plan: 'inventory',
      category: 'Inventory',
      icon: 'fa-box'
  },
  'inventory_out_of_stock': {
      name: 'Out Of Stock Report',
      plan: 'inventory',
      category: 'Inventory',
      icon: 'fa-box'
  },
  'inventory_movement': {
      name: 'Stock Movement History',
      plan: 'inventory',
      category: 'Inventory',
      icon: 'fa-box'
  },
  'purchase_history': {
      name: 'Purchase History',
      plan: 'inventory',
      category: 'Purchases',
      icon: 'fa-truck-fast'
  },
  'purchase_supplier': {
      name: 'Supplier Purchases',
      plan: 'inventory',
      category: 'Purchases',
      icon: 'fa-truck-fast'
  },
  
  // ── Analytics & Sales Reports ──
  'sales_daily': {
      name: 'Daily Sales Report',
      plan: 'inventory',
      category: 'Sales',
      icon: 'fa-chart-line'
  },
  'sales_weekly': {
      name: 'Weekly Sales Report',
      plan: 'inventory',
      category: 'Sales',
      icon: 'fa-chart-line'
  },
  'sales_monthly': {
      name: 'Monthly Sales Report',
      plan: 'inventory',
      category: 'Sales',
      icon: 'fa-chart-line'
  },
  'sales_custom': {
      name: 'Sales by Date Range',
      plan: 'inventory',
      category: 'Sales',
      icon: 'fa-chart-line'
  },
  'customer_history': {
      name: 'Customer Purchase History',
      plan: 'inventory',
      category: 'Customers',
      icon: 'fa-users'
  },
  'customer_top': {
      name: 'Top Customers',
      plan: 'inventory',
      category: 'Customers',
      icon: 'fa-users'
  },
  'financial_revenue': {
      name: 'Revenue Summary',
      plan: 'analytics',
      category: 'Financials',
      icon: 'fa-file-invoice-dollar'
  },
  'financial_tax': {
      name: 'Tax Summary',
      plan: 'analytics',
      category: 'Financials',
      icon: 'fa-file-invoice-dollar'
  },
  'analytics': {
      name: 'Analytics / Forecasting Report',
      plan: 'analytics',
      category: 'Advanced',
      icon: 'fa-chart-pie'
  },
  'health': {
      name: 'Business Health Report',
      plan: 'analytics',
      category: 'Advanced',
      icon: 'fa-chart-pie'
  },

  // ── Legacy fallbacks ──
  'inventory': {
      name: 'Inventory Report',
      plan: 'inventory',
      category: 'Inventory',
      icon: 'fa-box'
  },
  'sales': {
      name: 'Sales Report',
      plan: 'analytics',
      category: 'Sales',
      icon: 'fa-chart-line'
  },

  // ── Business Suite Specific Reports ──
  'suite_treasury_executive_summary': {
      name: 'Suite Treasury Executive Summary',
      plan: 'suite',
      category: 'Treasury',
      icon: 'fa-building-columns'
  },
  'suite_treasury_cash_flow_statement': {
      name: 'Suite Treasury Cash Flow Statement',
      plan: 'suite',
      category: 'Treasury',
      icon: 'fa-building-columns'
  },
  'suite_treasury_inflow_analysis': {
      name: 'Suite Treasury Inflow Analysis',
      plan: 'suite',
      category: 'Treasury',
      icon: 'fa-building-columns'
  },
  'suite_treasury_outflow_analysis': {
      name: 'Suite Treasury Outflow Analysis',
      plan: 'suite',
      category: 'Treasury',
      icon: 'fa-building-columns'
  }
};

/**
 * Validates if the current user has access to a specific report type based on their subscription tier.
 * @param {object} user - The authenticated user object (or auth context flags).
 * @param {string} reportType - The key of the report type.
 * @param {boolean} canAccessInventory - Whether the user has the inventory flag.
 * @param {boolean} canAccessAnalytics - Whether the user has the analytics flag.
 * @returns {boolean}
 */
export const canGenerateReport = (user, reportType, canAccessInventory, canAccessAnalytics) => {
  if (user?.role === 'platform_owner') return true;

  const report = REPORT_REGISTRY[reportType];
  if (!report) return false;

  if (report.plan === 'inventory') return canAccessInventory;
  if (report.plan === 'analytics') return canAccessAnalytics;
  if (report.plan === 'suite') return canAccessInventory && canAccessAnalytics;

  return false;
};

/**
 * Returns a list of structured categories containing only the reports the user is allowed to see.
 */
export const getFilteredReportCategories = (user, canAccessInventory, canAccessAnalytics) => {
  // First, group the allowed reports by their predefined UI categories
  const categoriesMap = {
    'Inventory': { key: 'inventory', label: 'Inventory Reports', icon: 'fa-box', types: [] },
    'Sales': { key: 'sales', label: 'Sales Reports', icon: 'fa-chart-line', types: [] },
    'Purchases': { key: 'purchases', label: 'Purchase Reports', icon: 'fa-truck-fast', types: [] },
    'Customers': { key: 'customers', label: 'Customer Reports', icon: 'fa-users', types: [] },
    'Financials': { key: 'financials', label: 'Financial Reports', icon: 'fa-file-invoice-dollar', types: [] },
    'Advanced': { key: 'legacy', label: 'Advanced & Analytics', icon: 'fa-chart-pie', types: [] },
    'Treasury': { key: 'treasury', label: 'Treasury Reports', icon: 'fa-building-columns', types: [] }
  };

  // Iterate over registry and populate available types
  Object.keys(REPORT_REGISTRY).forEach((reportKey) => {
    // Skip legacy fallbacks and suite_treasury (they have their own dashboard)
    if (reportKey === 'inventory' || reportKey === 'sales' || reportKey.startsWith('suite_treasury')) {
      return;
    }

    const report = REPORT_REGISTRY[reportKey];
    if (canGenerateReport(user, reportKey, canAccessInventory, canAccessAnalytics)) {
      if (categoriesMap[report.category]) {
        categoriesMap[report.category].types.push({
          key: reportKey,
          label: report.name
        });
      }
    }
  });

  // Convert to array and filter out empty categories
  return Object.values(categoriesMap).filter(cat => cat.types.length > 0);
};
