import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

// ─── Design tokens (match InsightFlow amber/gold brand) ───
const styles = `
  .afb-root {
    font-family: 'Inter', -apple-system, sans-serif;
  }

  /* ── Filter Card ── */
  .afb-card {
    background: rgba(255,255,255,0.88);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border: 1px solid rgba(184,115,51,0.16);
    border-radius: 20px;
    box-shadow: 0 4px 24px rgba(184,115,51,0.08), 0 1px 6px rgba(0,0,0,0.04);
    transition: box-shadow 0.3s ease;
    overflow: hidden;
  }
  .afb-card:hover {
    box-shadow: 0 8px 32px rgba(184,115,51,0.14), 0 2px 10px rgba(0,0,0,0.06);
  }
  [data-bs-theme="dark"] .afb-card {
    background: rgba(30,18,0,0.82) !important;
    border-color: rgba(212,160,23,0.14) !important;
    box-shadow: 0 4px 24px rgba(0,0,0,0.32), 0 1px 6px rgba(0,0,0,0.18) !important;
  }

  /* ── Header row ── */
  .afb-header {
    padding: 14px 20px;
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    border-bottom: 1px solid rgba(184,115,51,0.10);
  }

  /* ── Period pills ── */
  .afb-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    flex: 1;
  }
  .afb-pill {
    padding: 5px 14px;
    border-radius: 50px;
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0.2px;
    border: 1.5px solid rgba(184,115,51,0.22);
    background: transparent;
    color: #6B5C3E;
    cursor: pointer;
    transition: all 0.18s cubic-bezier(0.16,1,0.3,1);
    white-space: nowrap;
  }
  .afb-pill:hover {
    border-color: #B87333;
    background: rgba(184,115,51,0.08);
    color: #8B5E2A;
    transform: translateY(-1px);
  }
  .afb-pill.active {
    background: linear-gradient(135deg, #B87333, #D4A017);
    border-color: transparent;
    color: #fff;
    box-shadow: 0 3px 12px rgba(184,115,51,0.35);
    transform: translateY(-1px);
  }
  [data-bs-theme="dark"] .afb-pill {
    color: rgba(255,248,220,0.55);
    border-color: rgba(212,160,23,0.2);
  }
  [data-bs-theme="dark"] .afb-pill:hover {
    background: rgba(212,160,23,0.1);
    color: rgba(255,248,220,0.9);
  }
  [data-bs-theme="dark"] .afb-pill.active {
    color: #fff;
  }

  /* ── Active badge ── */
  .afb-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 11px;
    border-radius: 50px;
    background: linear-gradient(135deg, #B87333, #D4A017);
    color: #fff;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.2px;
    animation: afb-badge-pop 0.25s cubic-bezier(0.16,1,0.3,1);
  }
  @keyframes afb-badge-pop {
    from { transform: scale(0.7); opacity: 0; }
    to   { transform: scale(1);   opacity: 1; }
  }

  /* ── Reset button ── */
  .afb-reset {
    padding: 5px 14px;
    border-radius: 50px;
    font-size: 12px;
    font-weight: 600;
    border: 1.5px solid rgba(239,68,68,0.25);
    background: transparent;
    color: #dc2626;
    cursor: pointer;
    transition: all 0.18s ease;
    white-space: nowrap;
  }
  .afb-reset:hover {
    background: rgba(239,68,68,0.08);
    border-color: rgba(239,68,68,0.5);
    transform: translateY(-1px);
  }
  [data-bs-theme="dark"] .afb-reset {
    color: #f87171;
    border-color: rgba(239,68,68,0.2);
  }

  /* ── Custom range row ── */
  .afb-custom-range {
    padding: 10px 20px;
    display: flex;
    align-items: center;
    gap: 10px;
    background: rgba(184,115,51,0.04);
    border-bottom: 1px solid rgba(184,115,51,0.08);
    animation: afb-slide-down 0.2s cubic-bezier(0.16,1,0.3,1);
  }
  @keyframes afb-slide-down {
    from { opacity: 0; transform: translateY(-6px); }
    to   { opacity: 1; transform: translateY(0);    }
  }
  .afb-date-input {
    padding: 6px 12px;
    border-radius: 10px;
    border: 1.5px solid rgba(184,115,51,0.22);
    background: #fff;
    font-size: 13px;
    font-weight: 500;
    color: #1F1408;
    outline: none;
    transition: border-color 0.15s;
    width: 148px;
  }
  .afb-date-input:focus {
    border-color: #B87333;
    box-shadow: 0 0 0 3px rgba(184,115,51,0.14);
  }
  [data-bs-theme="dark"] .afb-date-input {
    background: rgba(30,18,0,0.6);
    color: rgba(255,248,220,0.9);
    border-color: rgba(212,160,23,0.2);
  }

  /* ── Advanced filters section ── */
  .afb-advanced {
    padding: 12px 20px;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 10px;
    animation: afb-slide-down 0.22s cubic-bezier(0.16,1,0.3,1);
    border-top: 1px solid rgba(184,115,51,0.09);
    background: rgba(184,115,51,0.025);
  }

  .afb-select-wrap {
    position: relative;
  }
  .afb-select-wrap label {
    display: block;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: #8B7355;
    margin-bottom: 5px;
  }
  [data-bs-theme="dark"] .afb-select-wrap label {
    color: rgba(255,248,220,0.38);
  }

  /* Searchable select: a custom input-driven dropdown */
  .afb-select-input {
    width: 100%;
    padding: 7px 32px 7px 12px;
    border-radius: 11px;
    border: 1.5px solid rgba(184,115,51,0.22);
    background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%23B87333'/%3E%3C/svg%3E") no-repeat right 12px center;
    background-size: 10px;
    font-size: 13px;
    font-weight: 500;
    color: #1F1408;
    outline: none;
    cursor: pointer;
    transition: border-color 0.15s;
    appearance: none;
    -webkit-appearance: none;
  }
  .afb-select-input:focus {
    border-color: #B87333;
    box-shadow: 0 0 0 3px rgba(184,115,51,0.14);
  }
  .afb-select-input.has-value {
    border-color: #B87333;
    background-color: rgba(184,115,51,0.05);
    font-weight: 600;
  }
  [data-bs-theme="dark"] .afb-select-input {
    background-color: rgba(30,18,0,0.6);
    color: rgba(255,248,220,0.9);
    border-color: rgba(212,160,23,0.2);
  }
  [data-bs-theme="dark"] .afb-select-input.has-value {
    background-color: rgba(212,160,23,0.08);
  }

  /* ── Advanced toggle button ── */
  .afb-adv-toggle {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 14px;
    border-radius: 50px;
    font-size: 12px;
    font-weight: 600;
    border: 1.5px solid rgba(184,115,51,0.22);
    background: transparent;
    color: #8B7355;
    cursor: pointer;
    transition: all 0.18s ease;
    white-space: nowrap;
  }
  .afb-adv-toggle:hover, .afb-adv-toggle.open {
    background: rgba(184,115,51,0.08);
    border-color: #B87333;
    color: #B87333;
  }
  .afb-adv-toggle .afb-chevron {
    display: inline-block;
    transition: transform 0.2s ease;
    font-size: 10px;
  }
  .afb-adv-toggle.open .afb-chevron {
    transform: rotate(180deg);
  }
  [data-bs-theme="dark"] .afb-adv-toggle {
    color: rgba(255,248,220,0.45);
    border-color: rgba(212,160,23,0.18);
  }
  [data-bs-theme="dark"] .afb-adv-toggle:hover,
  [data-bs-theme="dark"] .afb-adv-toggle.open {
    color: #D4A017;
    border-color: #D4A017;
    background: rgba(212,160,23,0.08);
  }

  /* ── Source toggle ── */
  .afb-source-group {
    display: flex;
    gap: 4px;
    background: rgba(184,115,51,0.07);
    border-radius: 12px;
    padding: 3px;
    border: 1px solid rgba(184,115,51,0.12);
  }
  .afb-source-btn {
    padding: 5px 13px;
    border-radius: 9px;
    font-size: 12px;
    font-weight: 600;
    border: none;
    background: transparent;
    color: #8B7355;
    cursor: pointer;
    transition: all 0.15s ease;
    white-space: nowrap;
  }
  .afb-source-btn.active {
    background: #fff;
    color: #B87333;
    box-shadow: 0 2px 8px rgba(184,115,51,0.18);
  }
  [data-bs-theme="dark"] .afb-source-group { background: rgba(30,18,0,0.5); }
  [data-bs-theme="dark"] .afb-source-btn { color: rgba(255,248,220,0.4); }
  [data-bs-theme="dark"] .afb-source-btn.active {
    background: rgba(212,160,23,0.15);
    color: #D4A017;
  }
`;

const PERIOD_PRESETS = [
  { label: 'Today',       value: 'today' },
  { label: 'Yesterday',   value: 'yesterday' },
  { label: 'Last 7 Days', value: 'last_7_days' },
  { label: 'Last 30 Days',value: 'last_30_days' },
  { label: 'This Month',  value: 'this_month' },
  { label: 'Last Month',  value: 'last_month' },
  { label: 'This Quarter',value: 'this_quarter' },
  { label: 'This Year',   value: 'this_year' },
  { label: 'Custom',      value: 'custom' },
];

const SOURCE_OPTIONS = [
  { label: 'InsightFlow', value: 'insightflow', icon: 'fa-server' },
  { label: 'Uploads',     value: 'uploaded',    icon: 'fa-file-import' },
  { label: 'Combined',    value: 'combined',    icon: 'fa-layer-group' },
];

/**
 * AnalyticsFilterBar
 *
 * Props:
 *   filters     – current filter state object (from AnalyticsDashboard)
 *   setFilters  – setter to update the shared filter state
 *
 * Does NOT fetch any data. Only manages filter UI state and propagates
 * changes up to the parent via setFilters().
 */
const AnalyticsFilterBar = ({ filters, setFilters, filterOptions: propOptions, loadingOptions: propLoading }) => {
  const { API_URL } = useAuth();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [localOptions, setLocalOptions] = useState({
    products: [], categories: [], customers: [], suppliers: [],
  });
  const [localLoading, setLocalLoading] = useState(false);
  const hasLoadedOptions = useRef(false);

  // Use hoisted options if passed from parent dashboard; otherwise fall back to local state
  const filterOptions = propOptions || localOptions;
  const loadingOptions = propLoading !== undefined ? propLoading : localLoading;

  // Lazy-load filter options when Advanced panel is first opened (only if not passed via props)
  useEffect(() => {
    if (!propOptions && showAdvanced && !hasLoadedOptions.current) {
      hasLoadedOptions.current = true;
      setLocalLoading(true);
      axios.get(`${API_URL}/analytics/data/filter_options/`)
        .then(res => setLocalOptions(res.data))
        .catch(() => {}) // silently fail — filters just won't be populated
        .finally(() => setLocalLoading(false));
    }
  }, [showAdvanced, API_URL, propOptions]);

  // ─── Helpers ───
  const setPeriod = (value) => {
    if (value === 'custom') {
      setFilters(prev => ({ ...prev, period: 'custom', date_from: prev.date_from || '', date_to: prev.date_to || '' }));
    } else {
      setFilters(prev => ({ ...prev, period: value, date_from: '', date_to: '' }));
    }
  };

  const setSource = (value) => setFilters(prev => ({ ...prev, source: value }));

  const setBusinessFilter = (key, value) => setFilters(prev => ({ ...prev, [key]: value }));

  const handleReset = () => setFilters({
    period: 'last_30_days',
    date_from: '', date_to: '',
    source: 'insightflow',
    product_id: '', category_id: '', customer_id: '', supplier_id: '',
  });

  // Count active (non-default) filters for badge
  const activeCount = [
    filters.period !== 'last_30_days',
    filters.date_from,
    filters.source !== 'insightflow',
    filters.product_id,
    filters.category_id,
    filters.customer_id,
    filters.supplier_id,
  ].filter(Boolean).length;

  const isCustom = filters.period === 'custom';
  const hasAdvancedActive = filters.product_id || filters.category_id || filters.customer_id || filters.supplier_id;

  return (
    <div className="afb-root mb-4">
      <style>{styles}</style>
      <div className="afb-card">

        {/* ── Header Row: Period Pills + Controls ── */}
        <div className="afb-header">
          {/* Period pill buttons */}
          <div className="afb-pills">
            {PERIOD_PRESETS.map(({ label, value }) => (
              <button
                key={value}
                className={`afb-pill ${filters.period === value ? 'active' : ''}`}
                onClick={() => setPeriod(value)}
              >
                {value === 'custom' && <i className="fa-solid fa-calendar-days me-1" style={{ fontSize: '10px' }} />}
                {label}
              </button>
            ))}
          </div>

          {/* Right side controls */}
          <div className="d-flex align-items-center gap-2 flex-wrap">
            {/* Source selector */}
            <div className="afb-source-group">
              {SOURCE_OPTIONS.map(({ label, value, icon }) => (
                <button
                  key={value}
                  className={`afb-source-btn ${filters.source === value ? 'active' : ''}`}
                  onClick={() => setSource(value)}
                >
                  <i className={`fa-solid ${icon} me-1`} style={{ fontSize: '10px' }} />
                  {label}
                </button>
              ))}
            </div>

            {/* Advanced filters toggle */}
            <button
              className={`afb-adv-toggle ${showAdvanced ? 'open' : ''}`}
              onClick={() => setShowAdvanced(v => !v)}
            >
              <i className="fa-solid fa-sliders" style={{ fontSize: '11px' }} />
              Advanced
              {hasAdvancedActive && (
                <span className="afb-badge" style={{ padding: '2px 7px', fontSize: '10px' }}>
                  {[filters.product_id, filters.category_id, filters.customer_id, filters.supplier_id].filter(Boolean).length}
                </span>
              )}
              <span className="afb-chevron">▼</span>
            </button>

            {/* Active filter badge */}
            {activeCount > 0 && (
              <span className="afb-badge">
                <i className="fa-solid fa-filter" style={{ fontSize: '10px' }} />
                {activeCount} active
              </span>
            )}

            {/* Reset */}
            {activeCount > 0 && (
              <button className="afb-reset" onClick={handleReset}>
                <i className="fa-solid fa-rotate-left me-1" style={{ fontSize: '10px' }} />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* ── Custom Date Range Row ── */}
        {isCustom && (
          <div className="afb-custom-range">
            <i className="fa-solid fa-calendar-range text-muted" style={{ fontSize: '13px' }} />
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#8B7355' }}>From</span>
            <input
              type="date"
              className="afb-date-input"
              value={filters.date_from || ''}
              max={filters.date_to || undefined}
              onChange={e => setFilters(prev => ({ ...prev, date_from: e.target.value }))}
            />
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#8B7355' }}>To</span>
            <input
              type="date"
              className="afb-date-input"
              value={filters.date_to || ''}
              min={filters.date_from || undefined}
              onChange={e => setFilters(prev => ({ ...prev, date_to: e.target.value }))}
            />
            {filters.date_from && filters.date_to && (
              <span style={{ fontSize: '11.5px', color: '#B87333', fontWeight: 600 }}>
                <i className="fa-solid fa-check-circle me-1" />
                {Math.ceil((new Date(filters.date_to) - new Date(filters.date_from)) / 86400000) + 1} days
              </span>
            )}
          </div>
        )}

        {/* ── Advanced Filters Panel ── */}
        {showAdvanced && (
          <div className="afb-advanced">
            {/* Product */}
            <div className="afb-select-wrap">
              <label><i className="fa-solid fa-box me-1" />Product</label>
              <select
                className={`afb-select-input ${filters.product_id ? 'has-value' : ''}`}
                value={filters.product_id || ''}
                onChange={e => setBusinessFilter('product_id', e.target.value)}
                disabled={loadingOptions}
              >
                <option value="">All Products</option>
                {filterOptions.products.map(p => (
                  <option key={p.id} value={p.id}>{p.name} {p.sku ? `(${p.sku})` : ''}</option>
                ))}
              </select>
            </div>

            {/* Category */}
            <div className="afb-select-wrap">
              <label><i className="fa-solid fa-tag me-1" />Category</label>
              <select
                className={`afb-select-input ${filters.category_id ? 'has-value' : ''}`}
                value={filters.category_id || ''}
                onChange={e => setBusinessFilter('category_id', e.target.value)}
                disabled={loadingOptions}
              >
                <option value="">All Categories</option>
                {filterOptions.categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Customer */}
            <div className="afb-select-wrap">
              <label><i className="fa-solid fa-user me-1" />Customer</label>
              <select
                className={`afb-select-input ${filters.customer_id ? 'has-value' : ''}`}
                value={filters.customer_id || ''}
                onChange={e => setBusinessFilter('customer_id', e.target.value)}
                disabled={loadingOptions}
              >
                <option value="">All Customers</option>
                {filterOptions.customers.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Supplier */}
            <div className="afb-select-wrap">
              <label><i className="fa-solid fa-truck me-1" />Supplier</label>
              <select
                className={`afb-select-input ${filters.supplier_id ? 'has-value' : ''}`}
                value={filters.supplier_id || ''}
                onChange={e => setBusinessFilter('supplier_id', e.target.value)}
                disabled={loadingOptions}
              >
                <option value="">All Suppliers</option>
                {filterOptions.suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            {loadingOptions && (
              <div style={{ gridColumn: '1 / -1', fontSize: '12px', color: '#8B7355', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="spinner-border spinner-border-sm" style={{ width: '12px', height: '12px', borderWidth: '2px' }} />
                Loading filter options…
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default AnalyticsFilterBar;
