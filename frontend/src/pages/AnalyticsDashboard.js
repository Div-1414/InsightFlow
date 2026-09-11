import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import SmartChart from '../components/SmartChart';
import IntelligentKPICard from '../components/IntelligentKPICard';
import FinancialSummaryCard from '../components/FinancialSummaryCard';
import CashFlowCard from '../components/CashFlowCard';
import AnalyticsFilterBar from '../components/AnalyticsFilterBar';
import FilterChips from '../components/FilterChips';
import AnalyticsInsightsPanel from '../components/AnalyticsInsightsPanel';
import AdvancedChartFilter from '../components/AdvancedChartFilter';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

// ─── Default filter state ───────────────────────────────────────────────
const DEFAULT_FILTERS = {
  period:      'last_30_days',
  date_from:   '',
  date_to:     '',
  source:      'insightflow',
  product_id:  '',
  category_id: '',
  customer_id: '',
  supplier_id: '',
};

// ─── Build query string from filters ───────────────────────────────────
function buildQueryString(filters) {
  const params = new URLSearchParams();

  // Source
  if (filters.source) params.set('source', filters.source);

  // Date range: custom takes priority
  if (filters.period === 'custom' && filters.date_from && filters.date_to) {
    params.set('date_from', filters.date_from);
    params.set('date_to',   filters.date_to);
  } else if (filters.period !== 'custom') {
    params.set('period', filters.period || 'last_30_days');
  }

  // Business filters — only append when set
  if (filters.product_id)  params.set('product_id',  filters.product_id);
  if (filters.category_id) params.set('category_id', filters.category_id);
  if (filters.customer_id) params.set('customer_id', filters.customer_id);
  if (filters.supplier_id) params.set('supplier_id', filters.supplier_id);

  return params.toString();
}

// ─── Period label for display ───────────────────────────────────────────
const PERIOD_LABELS = {
  today: 'Today', yesterday: 'Yesterday',
  last_7_days: 'Last 7 Days', last_30_days: 'Last 30 Days',
  this_month: 'This Month', last_month: 'Last Month',
  this_quarter: 'This Quarter', this_year: 'This Year',
  custom: 'Custom Range',
};

// ─── Currency helper ────────────────────────────────────────────────────
const fmtCurrency = (val) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0);

const fmtNumber = (val) =>
  new Intl.NumberFormat('en-IN').format(val || 0);

// ─── Empty state ────────────────────────────────────────────────────────
const EmptyChart = ({ icon = 'fa-chart-bar', message = 'No data available for the selected filters.' }) => (
  <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '16px' }}>
    <div className="card-body d-flex flex-column align-items-center justify-content-center py-5 text-center">
      <div style={{ width: 52, height: 52, borderRadius: '16px', background: 'rgba(184,115,51,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
        <i className={`fa-solid ${icon}`} style={{ fontSize: 22, color: '#B87333' }} />
      </div>
      <p className="text-muted mb-0" style={{ fontSize: '13px' }}>{message}</p>
    </div>
  </div>
);

// ─── Period Summary Banner ──────────────────────────────────────────────
const PeriodBanner = ({ activeFilters, periodLabel }) => {
  if (!activeFilters) return null;
  const { period_start, period_end, has_product_filter, has_category_filter, has_customer_filter, has_supplier_filter } = activeFilters;
  const busFiltersActive = has_product_filter || has_category_filter || has_customer_filter || has_supplier_filter;

  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
        padding: '8px 16px', borderRadius: '12px',
        background: 'rgba(184,115,51,0.07)',
        border: '1px solid rgba(184,115,51,0.14)',
        marginBottom: 20, fontSize: '12.5px', fontWeight: 600, color: '#8B7355',
      }}
    >
      <i className="fa-solid fa-calendar-check" style={{ color: '#B87333' }} />
      <span>{periodLabel}</span>
      <span style={{ opacity: 0.4 }}>·</span>
      <span>{period_start} → {period_end}</span>
      {busFiltersActive && (
        <>
          <span style={{ opacity: 0.4 }}>·</span>
          <span style={{ color: '#B87333' }}>
            <i className="fa-solid fa-filter me-1" style={{ fontSize: '10px' }} />
            Business filters active
          </span>
        </>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// AnalyticsDashboard
// ═══════════════════════════════════════════════════════════════════════
const AnalyticsDashboard = () => {
  const { API_URL } = useAuth();

  // ── Shared filter state (persists while user stays on this page) ──
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  // ── Analytics data state ──
  const [kpi, setKpi]           = useState(null);
  const [charts, setCharts]     = useState(null);
  const [cashFlow, setCashFlow] = useState(null); // Sprint 13.4
  const [insights, setInsights] = useState([]);   // Sprint 13.5
  const [loading, setLoading]   = useState(true);
  const [exporting, setExporting] = useState(false);

  // ── Hoisted filter options state (Option A) ──
  const [filterOptions, setFilterOptions] = useState({
    products: [], categories: [], customers: [], suppliers: [],
  });
  const [loadingOptions, setLoadingOptions] = useState(false);

  // ── Debounce ref: avoid double-fetching on rapid filter changes ──
  const debounceRef = useRef(null);

  // ── Per-chart advanced filter state (Sprint 14) ──
  const [chartFilters, setChartFilters] = useState({
    category_distribution: {},
    top_products: {},
    top_customers: {},
  });
  const [advFilterDialog, setAdvFilterDialog] = useState({ show: false, chartKey: null });


  // ── Fetch filter options once on mount ─────────────────────────────
  useEffect(() => {
    setLoadingOptions(true);
    axios.get(`${API_URL}/analytics/data/filter_options/`)
      .then(res => setFilterOptions(res.data))
      .catch(() => {})
      .finally(() => setLoadingOptions(false));
  }, [API_URL]);

  // ── Fetch analytics data whenever filters change ──────────────────
  const fetchAnalytics = useCallback(async (currentFilters) => {
    // For custom range: only fetch when both dates are filled
    if (currentFilters.period === 'custom' && (!currentFilters.date_from || !currentFilters.date_to)) {
      return;
    }

    setLoading(true);
    try {
      const qs = buildQueryString(currentFilters);
      // Sprint 13.5: Use unified summary API to replace 3 parallel requests
      const res = await axios.get(`${API_URL}/analytics/data/summary/?${qs}`);
      setKpi(res.data.kpi);
      setCharts(res.data.charts);
      setCashFlow(res.data.cash_flow);
      setInsights(res.data.insights || []);
    } catch (error) {
      toast.error('Failed to fetch analytics data.');
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    // Debounce 300ms to avoid firing for every keystroke in date inputs
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchAnalytics(filters);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [filters, fetchAnalytics]);

  // ── Cross-filtering handler ─────────────────────────────────────────
  const handleChartClick = useCallback((type, entry) => {
    if (!entry) return;
    if (type === 'category' && entry.name) {
      const found = filterOptions.categories.find(c => c.name.toLowerCase() === entry.name.toLowerCase());
      if (found) {
        setFilters(prev => ({ ...prev, category_id: found.id }));
        toast.info(`Filtered dashboard by category: ${entry.name}`);
      }
    } else if (type === 'product' && entry.product) {
      const found = filterOptions.products.find(p => p.name.toLowerCase() === entry.product.toLowerCase());
      if (found) {
        setFilters(prev => ({ ...prev, product_id: found.id }));
        toast.info(`Filtered dashboard by product: ${entry.product}`);
      }
    } else if (type === 'customer' && entry.customer) {
      const found = filterOptions.customers.find(c => c.name.toLowerCase() === entry.customer.toLowerCase());
      if (found) {
        setFilters(prev => ({ ...prev, customer_id: found.id }));
        toast.info(`Filtered dashboard by customer: ${entry.customer}`);
      }
    }
  }, [filterOptions]);

  // ── Per-chart data fetch (Sprint 14) ────────────────────────────────
  const fetchChartData = useCallback(async (chartKey, chartSpecificFilters) => {
    try {
      // Merge: global filters are the base, chart-specific filters override only the dimensions they set
      const merged = { ...filters };
      if (chartSpecificFilters.category_id) merged.category_id = chartSpecificFilters.category_id;
      if (chartSpecificFilters.supplier_id) merged.supplier_id = chartSpecificFilters.supplier_id;
      if (chartSpecificFilters.customer_id) merged.customer_id = chartSpecificFilters.customer_id;
      if (chartSpecificFilters.product_id) merged.product_id = chartSpecificFilters.product_id;

      const qs = buildQueryString(merged);
      const extras = new URLSearchParams();
      if (chartSpecificFilters.top_n) extras.set('top_n', chartSpecificFilters.top_n);
      if (chartSpecificFilters.sort_dir) extras.set('sort_dir', chartSpecificFilters.sort_dir);
      const extraStr = extras.toString();
      const fullQs = extraStr ? `${qs}&${extraStr}` : qs;

      const res = await axios.get(`${API_URL}/analytics/data/charts/?${fullQs}`);
      // Update only the specific chart key in charts state
      setCharts(prev => {
        if (!prev) return prev;
        const updated = { ...prev };
        if (chartKey === 'category_distribution') updated.category_distribution = res.data.category_distribution;
        if (chartKey === 'top_products') updated.top_products = res.data.top_products;
        if (chartKey === 'top_customers') updated.top_customers = res.data.top_customers;
        return updated;
      });
      toast.success('Chart updated with applied filters');
    } catch {
      toast.error('Failed to update chart data.');
    }
  }, [API_URL, filters]);

  // ── Chart filter dialog handlers ───────────────────────────────────
  const openAdvancedFilter = (chartKey) => setAdvFilterDialog({ show: true, chartKey });
  const closeAdvancedFilter = () => setAdvFilterDialog({ show: false, chartKey: null });

  const applyChartFilter = (chartKey, filterConfig) => {
    setChartFilters(prev => ({ ...prev, [chartKey]: filterConfig }));
    closeAdvancedFilter();
    // If filter has any values, re-fetch chart-specific data
    const hasValues = Object.values(filterConfig).some(v => v !== '' && v !== null && v !== undefined);
    if (hasValues) {
      fetchChartData(chartKey, filterConfig);
    } else {
      // Reset: re-fetch global data
      fetchAnalytics(filters);
    }
  };

  const handleRefreshChart = () => fetchAnalytics(filters);


  // ── Export ──────────────────────────────────────────────────────────
  const handleExport = async (format) => {
    setExporting(true);
    try {
      const qs = buildQueryString(filters);
      const response = await axios.get(`${API_URL}/analytics/data/export/?${qs}&format=${format}`);
      if (response.data.url) {
        window.open(response.data.url, '_blank');
        toast.success(`Analytics report exported as ${format.toUpperCase()}`);
      }
    } catch (error) {
      toast.error('Failed to export analytics report.');
    } finally {
      setExporting(false);
    }
  };

  // ── Helpers ─────────────────────────────────────────────────────────
  const periodLabel = PERIOD_LABELS[filters.period] || 'Last 30 Days';
  const activeFilters = kpi?.active_filters || null;

  // ─── Render ─────────────────────────────────────────────────────────
  return (
    <div>

      {/* ── Page Header ── */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h2 className="mb-1 fw-bold" style={{ color: '#1F1408', letterSpacing: '-0.02em' }}>
            Analytics Dashboard
          </h2>
          <p className="text-muted mb-0" style={{ fontSize: '13.5px' }}>
            Business intelligence powered by your real sales and inventory data.
          </p>
        </div>
        <div className="dropdown">
          <button
            className="btn btn-outline-secondary rounded-pill px-4 shadow-sm fw-semibold"
            data-bs-toggle="dropdown"
            disabled={exporting}
          >
            {exporting
              ? <span className="spinner-border spinner-border-sm me-2" />
              : <i className="fa-solid fa-download me-2" />}
            Export Report
          </button>
          <ul className="dropdown-menu dropdown-menu-end shadow-sm border-0">
            <li className="dropdown-header small fw-bold text-uppercase text-muted px-3">Export with active filters</li>
            <li><button className="dropdown-item" onClick={() => handleExport('pdf')}>
              <i className="fa-solid fa-file-pdf text-danger me-2" />PDF Report
            </button></li>
            <li><button className="dropdown-item" onClick={() => handleExport('excel')}>
              <i className="fa-solid fa-file-excel text-success me-2" />Excel Spreadsheet
            </button></li>
            <li><button className="dropdown-item" onClick={() => handleExport('csv')}>
              <i className="fa-solid fa-file-csv text-secondary me-2" />CSV Raw Data
            </button></li>
          </ul>
        </div>
      </div>

      {/* ── Global Filter Bar ── */}
      <AnalyticsFilterBar
        filters={filters}
        setFilters={setFilters}
        filterOptions={filterOptions}
        loadingOptions={loadingOptions}
      />

      {/* ── Active Filter Chips (Sprint 13.5) ── */}
      <FilterChips
        filters={filters}
        setFilters={setFilters}
        filterOptions={filterOptions}
      />

      {/* ── Loading Progress Bar ── */}
      {loading && (
        <div className="progress mb-4" style={{ height: '3px', borderRadius: 0 }}>
          <div
            className="progress-bar progress-bar-striped progress-bar-animated"
            style={{ width: '100%', background: 'linear-gradient(90deg, #B87333, #D4A017)' }}
          />
        </div>
      )}

      {/* ── Period Summary Banner ── */}
      {!loading && activeFilters && (
        <PeriodBanner activeFilters={activeFilters} periodLabel={periodLabel} />
      )}

      {/* ── KPI Cards (Intelligent) ── */}
      {loading && !kpi ? (
        <div className="row g-3 mb-4">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="col-lg-2 col-sm-6">
              <IntelligentKPICard isLoading={true} title="" icon="fa-circle" />
            </div>
          ))}
        </div>
      ) : kpi && (() => {
        const dailyRaw      = kpi.daily_data || [];
        const revSparkline  = dailyRaw.map(d => ({ date: d.date, value: d.revenue }));
        const salesSparkline = dailyRaw.map(d => ({ date: d.date, value: d.count }));
        const avgSparkline  = dailyRaw.map(d => ({
          date: d.date,
          value: d.count > 0 ? parseFloat((d.revenue / d.count).toFixed(2)) : 0,
        }));
        const custSparkline  = revSparkline;
        // Sprint 13.3: profit sparkline from daily_data.profit
        const profitSparkline = dailyRaw.map(d => ({ date: d.date, value: d.profit || 0 }));
        const marginSparkline = dailyRaw.map(d => ({
          date: d.date,
          value: d.revenue > 0 ? parseFloat(((d.profit || 0) / d.revenue * 100).toFixed(2)) : 0,
        }));

        const cmp = kpi.comparison || {};
        const compLabel = cmp.label || '';

        return (
          <div className="row g-3 mb-4">
            {/* Row 1: 4 existing KPI cards */}
            <div className="col-lg-3 col-sm-6">
              <IntelligentKPICard
                title="Total Revenue"
                icon="fa-indian-rupee-sign"
                color="#10B981"
                bgColor="rgba(16,185,129,0.10)"
                displayValue={fmtCurrency(kpi.total_revenue)}
                rawValue={kpi.total_revenue}
                comparison={cmp.revenue}
                sparklineData={revSparkline}
                sparklineKey="value"
                formatValue={fmtCurrency}
                compLabel={compLabel}
              />
            </div>
            <div className="col-lg-3 col-sm-6">
              <IntelligentKPICard
                title="Total Transactions"
                icon="fa-receipt"
                color="#3B82F6"
                bgColor="rgba(59,130,246,0.10)"
                displayValue={fmtNumber(kpi.total_sales)}
                rawValue={kpi.total_sales}
                comparison={cmp.sales}
                sparklineData={salesSparkline}
                sparklineKey="value"
                formatValue={v => fmtNumber(Math.round(v))}
                compLabel={compLabel}
              />
            </div>
            <div className="col-lg-3 col-sm-6">
              <IntelligentKPICard
                title="Avg. Transaction Value"
                icon="fa-chart-line"
                color="#B87333"
                bgColor="rgba(184,115,51,0.10)"
                displayValue={fmtCurrency(kpi.average_order_value)}
                rawValue={kpi.average_order_value}
                comparison={cmp.avg_order}
                sparklineData={avgSparkline}
                sparklineKey="value"
                formatValue={fmtCurrency}
                compLabel={compLabel}
              />
            </div>
            <div className="col-lg-3 col-sm-6">
              <IntelligentKPICard
                title="Unique Customers"
                icon="fa-users"
                color="#8B5CF6"
                bgColor="rgba(139,92,246,0.10)"
                displayValue={fmtNumber(kpi.total_customers)}
                rawValue={kpi.total_customers}
                comparison={cmp.customers}
                sparklineData={custSparkline}
                sparklineKey="value"
                formatValue={v => fmtNumber(Math.round(v))}
                compLabel={compLabel}
              />
            </div>
            {/* Sprint 13.3: Gross Profit + Gross Margin */}
            <div className="col-lg-6 col-sm-6">
              <IntelligentKPICard
                title="Gross Profit"
                icon="fa-sack-dollar"
                color="#EC4899"
                bgColor="rgba(236,72,153,0.10)"
                displayValue={fmtCurrency(kpi.gross_profit)}
                rawValue={kpi.gross_profit}
                comparison={cmp.profit}
                sparklineData={profitSparkline}
                sparklineKey="value"
                formatValue={fmtCurrency}
                compLabel={compLabel}
              />
            </div>
            <div className="col-lg-6 col-sm-6">
              <IntelligentKPICard
                title="Gross Margin %"
                icon="fa-percent"
                color={(kpi.gross_margin_pct || 0) >= 30 ? '#10B981' :
                       (kpi.gross_margin_pct || 0) >= 10 ? '#F59E0B' : '#EF4444'}
                bgColor={(kpi.gross_margin_pct || 0) >= 30 ? 'rgba(16,185,129,0.10)' :
                         (kpi.gross_margin_pct || 0) >= 10 ? 'rgba(245,158,11,0.10)' : 'rgba(239,68,68,0.10)'}
                displayValue={`${(kpi.gross_margin_pct || 0).toFixed(1)}%`}
                rawValue={kpi.gross_margin_pct || 0}
                comparison={cmp.margin}
                sparklineData={marginSparkline}
                sparklineKey="value"
                formatValue={v => `${v.toFixed(1)}%`}
                compLabel={compLabel}
              />
            </div>
          </div>
        );
      })()
      }

      {/* ── Charts ── */}
      {charts && (
        <>
          {/* Row 1: Revenue vs Profit Trend — FULL WIDTH */}
          <div className="row g-4 mb-4">
            <div className="col-12">
              {charts.sales_trend?.length > 0 ? (
                <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 16, overflow: 'hidden' }}>
                  <div className="card-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <h6 className="fw-bold mb-0" style={{ fontSize: '13.5px', color: '#1F1408' }}>
                        <i className="fa-solid fa-chart-area me-2" style={{ color: '#10B981' }} />
                        Revenue vs. Gross Profit Trend
                      </h6>
                      <span style={{ fontSize: '10px', color: '#9CA3AF', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                        Daily view
                      </span>
                    </div>
                    <ResponsiveContainer width="100%" height={260}>
                      <AreaChart data={charts.sales_trend} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                        <defs>
                          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="#10B981" stopOpacity={0.18} />
                            <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="#3B82F6" stopOpacity={0.18} />
                            <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9CA3AF' }} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} tickLine={false} axisLine={false}
                          tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                        <Tooltip
                          formatter={(v, name) => [
                            new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v),
                            name === 'revenue' ? 'Revenue' : 'Gross Profit',
                          ]}
                          contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.10)', fontSize: 12 }}
                        />
                        <Legend formatter={v => v === 'revenue' ? 'Revenue' : 'Gross Profit'} />
                        <Area type="monotone" dataKey="revenue" stroke="#10B981" strokeWidth={2}
                          fill="url(#revGrad)" dot={false} activeDot={{ r: 4 }} />
                        <Area type="monotone" dataKey="profit" stroke="#3B82F6" strokeWidth={2}
                          fill="url(#profGrad)" dot={false} activeDot={{ r: 4 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : <EmptyChart icon="fa-chart-area" message="No revenue trend data for the selected filters and date range." />}
            </div>
          </div>

          {/* Row 2: Revenue by Category (Donut) + Top Products */}
          <div className="row g-4 mb-4">
            <div className="col-lg-6">
              {charts.category_distribution?.length > 0
                ? <SmartChart
                    title="Revenue by Category"
                    data={charts.category_distribution}
                    dataKey="value"
                    nameKey="name"
                    defaultType="Pie"
                    typeHint={false}
                    onDataClick={(entry) => handleChartClick('category', entry)}
                    onRefresh={handleRefreshChart}
                    onAdvancedFilter={() => openAdvancedFilter('category_distribution')}
                    chartFilters={chartFilters.category_distribution}
                  />
                : <EmptyChart icon="fa-chart-pie" message="No category data for the selected filters." />}
            </div>
            <div className="col-lg-6">
              {charts.top_products?.length > 0
                ? <SmartChart
                    title="Top Products by Revenue"
                    data={charts.top_products}
                    dataKey="revenue"
                    nameKey="product"
                    defaultType="Bar"
                    typeHint={false}
                    legendDefault={false}
                    onDataClick={(entry) => handleChartClick('product', entry)}
                    onRefresh={handleRefreshChart}
                    onAdvancedFilter={() => openAdvancedFilter('top_products')}
                    chartFilters={chartFilters.top_products}
                  />
                : <EmptyChart icon="fa-box" message="No product data for the selected filters." />}
            </div>
          </div>

          {/* Row 3: Top Customers */}
          <div className="row g-4 mb-4">
            <div className="col-lg-6">
              {charts.top_customers?.length > 0
                ? <SmartChart
                    title="Top Customers by Revenue"
                    data={charts.top_customers}
                    dataKey="revenue"
                    nameKey="customer"
                    defaultType="Bar"
                    typeHint={false}
                    legendDefault={false}
                    onDataClick={(entry) => handleChartClick('customer', entry)}
                    onRefresh={handleRefreshChart}
                    onAdvancedFilter={() => openAdvancedFilter('top_customers')}
                    chartFilters={chartFilters.top_customers}
                  />
                : <EmptyChart icon="fa-user-group" message="No customer data for the selected filters." />}
            </div>
          </div>

          {/* Sprint 13.5 ── Executive Insights Panel */}
          {insights && insights.length > 0 && (
            <div className="row g-4 mb-4">
              <div className="col-12">
                <AnalyticsInsightsPanel insights={insights} isLoading={loading} />
              </div>
            </div>
          )}

          {/* Sprint 13.3 ── Financial Intelligence Card */}
          {(kpi && (kpi.total_revenue > 0 || kpi.gross_profit !== undefined)) && (
            <div className="row g-4 mb-4">
              <div className="col-12">
                <FinancialSummaryCard
                  kpi={kpi}
                  charts={charts}
                  isLoading={loading}
                />
              </div>
            </div>
          )}

          {/* Sprint 13.4 ── Cash Flow Intelligence Card */}
          {(cashFlow || loading) && (
            <div className="row g-4 mb-4">
              <div className="col-12">
                <CashFlowCard
                  cashFlow={cashFlow}
                  isLoading={loading && !cashFlow}
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Zero state when no data at all ── */}
      {!loading && kpi && kpi.total_sales === 0 && (
        <div
          className="text-center py-5 mt-4"
          style={{
            background: 'rgba(184,115,51,0.04)',
            borderRadius: 20,
            border: '1px dashed rgba(184,115,51,0.2)',
          }}
        >
          <div style={{ width: 64, height: 64, borderRadius: 20, background: 'rgba(184,115,51,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <i className="fa-solid fa-magnifying-glass-chart" style={{ fontSize: 26, color: '#B87333' }} />
          </div>
          <h5 className="fw-bold mb-2" style={{ color: '#1F1408' }}>No Data Found</h5>
          <p className="text-muted mb-3" style={{ maxWidth: 380, margin: '0 auto', fontSize: '13.5px' }}>
            No completed sales were found for the selected filters and date range. Try adjusting the period or removing business filters.
          </p>
          <button
            className="btn btn-sm rounded-pill fw-semibold px-4"
            style={{ background: 'rgba(184,115,51,0.12)', color: '#B87333', border: 'none' }}
            onClick={() => setFilters(DEFAULT_FILTERS)}
          >
            <i className="fa-solid fa-rotate-left me-2" />Reset All Filters
          </button>
        </div>
      )}

      {/* ── Advanced Chart Filter Dialog (Sprint 14) ── */}
      <AdvancedChartFilter
        show={advFilterDialog.show}
        onClose={closeAdvancedFilter}
        onApply={(filterConfig) => applyChartFilter(advFilterDialog.chartKey, filterConfig)}
        chartKey={advFilterDialog.chartKey}
        filterOptions={filterOptions}
        currentFilters={chartFilters[advFilterDialog.chartKey] || {}}
        globalFilters={filters}
        apiUrl={API_URL}
      />

    </div>
  );
};

export default AnalyticsDashboard;
