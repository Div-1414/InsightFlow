import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

// ── Scoped CSS ────────────────────────────────────────────────────────────────
const ACF_CSS = `
  .acf-backdrop {
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(0,0,0,0.5);
    backdrop-filter: blur(4px);
    z-index: 1055;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
  }
  .acf-dialog {
    background: #fff;
    border-radius: 16px;
    width: 100%;
    max-width: 460px;
    box-shadow: 0 16px 48px rgba(0,0,0,0.18);
    border: 1px solid rgba(184,115,51,0.18);
    animation: acf-enter 0.2s ease-out;
  }
  @keyframes acf-enter {
    from { opacity: 0; transform: scale(0.95) translateY(8px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  .acf-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 20px;
    border-bottom: 1px solid rgba(184,115,51,0.12);
  }
  .acf-header h5 {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    color: #2D241E;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .acf-body {
    padding: 20px;
    max-height: 420px;
    overflow-y: auto;
  }
  .acf-info-banner {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 10px 14px;
    border-radius: 10px;
    background: rgba(184,115,51,0.07);
    border: 1px solid rgba(184,115,51,0.12);
    font-size: 12px;
    color: #8B7355;
    margin-bottom: 16px;
    line-height: 1.4;
  }
  .acf-field {
    margin-bottom: 14px;
  }
  .acf-field label {
    display: block;
    font-size: 12px;
    font-weight: 600;
    color: #6B5B4E;
    margin-bottom: 5px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  .acf-select {
    width: 100%;
    padding: 8px 12px;
    border: 1px solid rgba(184,115,51,0.25);
    border-radius: 10px;
    font-size: 13px;
    color: #2D241E;
    background: #fff;
    transition: border-color 0.2s;
    outline: none;
    appearance: auto;
  }
  .acf-select:focus {
    border-color: #B87333;
    box-shadow: 0 0 0 3px rgba(184,115,51,0.1);
  }
  .acf-select:disabled {
    background: rgba(184,115,51,0.04);
    color: #aaa;
    cursor: not-allowed;
  }
  .acf-cascade-hint {
    font-size: 10.5px;
    color: #B87333;
    margin-top: 3px;
    font-style: italic;
  }
  .acf-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14px 20px;
    border-top: 1px solid rgba(184,115,51,0.12);
    gap: 10px;
  }
  .acf-btn-reset {
    padding: 7px 16px;
    border-radius: 10px;
    border: 1px solid rgba(184,115,51,0.25);
    background: transparent;
    color: #8B7355;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
  }
  .acf-btn-reset:hover {
    background: rgba(184,115,51,0.08);
    border-color: rgba(184,115,51,0.4);
  }
  .acf-btn-apply {
    padding: 7px 20px;
    border-radius: 10px;
    border: none;
    background: linear-gradient(135deg, #B87333, #D4A017);
    color: #fff;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 2px 8px rgba(184,115,51,0.25);
  }
  .acf-btn-apply:hover {
    box-shadow: 0 4px 14px rgba(184,115,51,0.35);
    transform: translateY(-1px);
  }
  /* Dark mode */
  [data-bs-theme="dark"] .acf-dialog {
    background: #140e04;
    border-color: rgba(212,160,23,0.18);
  }
  [data-bs-theme="dark"] .acf-header {
    border-bottom-color: rgba(212,160,23,0.12);
  }
  [data-bs-theme="dark"] .acf-header h5 { color: rgba(255,248,220,0.92); }
  [data-bs-theme="dark"] .acf-field label { color: rgba(255,248,220,0.6); }
  [data-bs-theme="dark"] .acf-select {
    background: rgba(255,255,255,0.05);
    border-color: rgba(212,160,23,0.2);
    color: rgba(255,248,220,0.9);
  }
  [data-bs-theme="dark"] .acf-select:focus {
    border-color: #D4A017;
    box-shadow: 0 0 0 3px rgba(212,160,23,0.12);
  }
  [data-bs-theme="dark"] .acf-select:disabled {
    background: rgba(255,255,255,0.02);
    color: rgba(255,248,220,0.3);
  }
  [data-bs-theme="dark"] .acf-info-banner {
    background: rgba(212,160,23,0.08);
    border-color: rgba(212,160,23,0.12);
    color: rgba(255,248,220,0.6);
  }
  [data-bs-theme="dark"] .acf-footer {
    border-top-color: rgba(212,160,23,0.12);
  }
  [data-bs-theme="dark"] .acf-btn-reset {
    color: rgba(255,248,220,0.6);
    border-color: rgba(212,160,23,0.2);
  }
  [data-bs-theme="dark"] .acf-btn-reset:hover {
    background: rgba(212,160,23,0.1);
  }
`;

// ── Filter matrix ─────────────────────────────────────────────────────────────
const FILTER_CONFIG = {
  category_distribution: {
    label: 'Revenue by Category',
    showCategory: true,
    showSupplier: false,
    showProduct: false,
  },
  top_products: {
    label: 'Top Products by Revenue',
    showCategory: true,
    showSupplier: true,
    showProduct: true,
  },
  top_customers: {
    label: 'Top Customers by Revenue',
    showCategory: false,
    showSupplier: false,
    showProduct: false,
  },
};

const TOP_N_OPTIONS = [5, 8, 10, 15, 20];

const PERIOD_LABELS = {
  today: 'Today', yesterday: 'Yesterday',
  last_7_days: 'Last 7 Days', last_30_days: 'Last 30 Days',
  this_month: 'This Month', last_month: 'Last Month',
  this_quarter: 'This Quarter', this_year: 'This Year',
  custom: 'Custom Range',
};


const AdvancedChartFilter = ({
  show,
  onClose,
  onApply,
  chartKey,
  filterOptions = {},
  currentFilters = {},
  globalFilters = {},
  apiUrl,
}) => {
  const [draft, setDraft] = useState({});
  // Cascaded options — starts as full filterOptions, narrowed by user selections
  const [cascadedOptions, setCascadedOptions] = useState(filterOptions);
  const [loadingCascade, setLoadingCascade] = useState(false);
  const abortRef = useRef(null);
  // Track which field triggered the cascade to avoid loops
  const cascadeSourceRef = useRef(null);

  // Reset draft & cascaded options when dialog opens
  useEffect(() => {
    if (show) {
      setDraft({ ...currentFilters });
      setCascadedOptions(filterOptions);
      cascadeSourceRef.current = null;
    }
  }, [show, currentFilters, filterOptions]);

  // ESC key
  useEffect(() => {
    if (!show) return;
    const handleEsc = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [show, onClose]);

  // ── Cascade: Category/Supplier → narrow Products ──────────────────────────
  useEffect(() => {
    if (!show || !apiUrl) return;
    if (cascadeSourceRef.current === 'product') return; // Don't cascade when product changed

    const categoryId = draft.category_id || '';
    const supplierId = draft.supplier_id || '';

    // No context params = use full filterOptions (no fetch needed)
    if (!categoryId && !supplierId) {
      setCascadedOptions(prev => ({ ...prev, products: filterOptions.products || [] }));
      return;
    }

    // Abort any in-flight request
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingCascade(true);

    const params = new URLSearchParams();
    if (categoryId) params.set('category_id', categoryId);
    if (supplierId) params.set('supplier_id', supplierId);

    axios.get(`${apiUrl}/analytics/data/filter_options/?${params.toString()}`, {
      signal: controller.signal,
    })
      .then(res => {
        const newProducts = res.data.products || [];
        setCascadedOptions(prev => ({ ...prev, products: newProducts }));

        // Auto-clear invalid product selection
        if (draft.product_id) {
          const stillValid = newProducts.some(p => p.id === draft.product_id);
          if (!stillValid) {
            setDraft(prev => ({ ...prev, product_id: '' }));
          }
        }
        setLoadingCascade(false);
      })
      .catch(err => {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setLoadingCascade(false);
        }
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, apiUrl, draft.category_id, draft.supplier_id]);

  // ── Reverse cascade: Product → narrow Category/Supplier ───────────────────
  useEffect(() => {
    if (!show || !apiUrl) return;
    if (cascadeSourceRef.current !== 'product') return; // Only run when product changed

    const productId = draft.product_id || '';

    if (!productId) {
      // Product cleared — restore full category/supplier lists
      setCascadedOptions(prev => ({
        ...prev,
        categories: filterOptions.categories || [],
        suppliers: filterOptions.suppliers || [],
      }));
      cascadeSourceRef.current = null;
      return;
    }

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingCascade(true);

    axios.get(`${apiUrl}/analytics/data/filter_options/?product_id=${productId}`, {
      signal: controller.signal,
    })
      .then(res => {
        const newCategories = res.data.categories || [];
        const newSuppliers = res.data.suppliers || [];
        setCascadedOptions(prev => ({
          ...prev,
          categories: newCategories,
          suppliers: newSuppliers,
        }));

        // Auto-clear invalid category/supplier
        if (draft.category_id) {
          const stillValid = newCategories.some(c => c.id === draft.category_id);
          if (!stillValid) {
            setDraft(prev => ({ ...prev, category_id: '' }));
          }
        }
        if (draft.supplier_id) {
          const stillValid = newSuppliers.some(s => s.id === draft.supplier_id);
          if (!stillValid) {
            setDraft(prev => ({ ...prev, supplier_id: '' }));
          }
        }
        setLoadingCascade(false);
        cascadeSourceRef.current = null;
      })
      .catch(err => {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setLoadingCascade(false);
        }
        cascadeSourceRef.current = null;
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, apiUrl, draft.product_id]);

  if (!show || !chartKey) return null;

  const config = FILTER_CONFIG[chartKey] || {};

  const updateDraft = (key, value) => {
    // Track cascade source to prevent loops
    if (key === 'product_id') {
      cascadeSourceRef.current = 'product';
    } else if (key === 'category_id' || key === 'supplier_id') {
      cascadeSourceRef.current = 'parent';
    }
    setDraft(prev => ({ ...prev, [key]: value }));
  };

  const handleApply = () => onApply(draft);

  const handleReset = () => {
    cascadeSourceRef.current = null;
    setDraft({});
    setCascadedOptions(filterOptions);
  };

  // Build global filter info banner
  const globalActive = [];
  if (globalFilters.period && globalFilters.period !== 'last_30_days') {
    globalActive.push(PERIOD_LABELS[globalFilters.period] || globalFilters.period);
  }
  if (globalFilters.category_id) {
    const cat = (filterOptions.categories || []).find(c => c.id === globalFilters.category_id);
    if (cat) globalActive.push(`Category: ${cat.name}`);
  }
  if (globalFilters.product_id) {
    const prod = (filterOptions.products || []).find(p => p.id === globalFilters.product_id);
    if (prod) globalActive.push(`Product: ${prod.name}`);
  }
  if (globalFilters.customer_id) {
    const cust = (filterOptions.customers || []).find(c => c.id === globalFilters.customer_id);
    if (cust) globalActive.push(`Customer: ${cust.name}`);
  }
  if (globalFilters.supplier_id) {
    const sup = (filterOptions.suppliers || []).find(s => s.id === globalFilters.supplier_id);
    if (sup) globalActive.push(`Supplier: ${sup.name}`);
  }

  const activeCount = Object.values(draft).filter(v => v !== '' && v !== null && v !== undefined).length;

  // Use cascaded options for dropdowns
  const productList = cascadedOptions.products || filterOptions.products || [];
  const categoryList = cascadedOptions.categories || filterOptions.categories || [];
  const supplierList = cascadedOptions.suppliers || filterOptions.suppliers || [];

  return (
    <>
      <style>{ACF_CSS}</style>
      <div className="acf-backdrop" onClick={onClose}>
        <div className="acf-dialog" onClick={e => e.stopPropagation()}>
          {/* Header */}
          <div className="acf-header">
            <h5>
              <i className="fa-solid fa-sliders" style={{ color: '#B87333', fontSize: 14 }} />
              Advanced Filters
              {activeCount > 0 && (
                <span style={{
                  fontSize: 10, background: 'rgba(184,115,51,0.15)', color: '#B87333',
                  padding: '2px 8px', borderRadius: 12, fontWeight: 700,
                }}>{activeCount} active</span>
              )}
              {loadingCascade && (
                <span className="spinner-border spinner-border-sm ms-1" style={{ width: 14, height: 14, borderWidth: 2, color: '#B87333' }} />
              )}
            </h5>
            <button
              onClick={onClose}
              style={{
                background: 'none', border: 'none', cursor: 'pointer', padding: 4,
                color: '#9CA3AF', fontSize: 16,
              }}
              aria-label="Close advanced filters"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>

          {/* Body */}
          <div className="acf-body">
            <div style={{ fontSize: 11, color: '#9CA3AF', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>
              {config.label || chartKey}
            </div>

            {globalActive.length > 0 && (
              <div className="acf-info-banner">
                <i className="fa-solid fa-circle-info" style={{ color: '#B87333', marginTop: 1, flexShrink: 0 }} />
                <span>Dashboard filters also apply: <strong>{globalActive.join(', ')}</strong></span>
              </div>
            )}

            {/* Category */}
            {config.showCategory && (
              <div className="acf-field">
                <label>Category</label>
                <select
                  className="acf-select"
                  value={draft.category_id || ''}
                  onChange={e => updateDraft('category_id', e.target.value)}
                >
                  <option value="">All Categories</option>
                  {categoryList.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {draft.category_id && config.showProduct && (
                  <div className="acf-cascade-hint">
                    <i className="fa-solid fa-arrow-down me-1" style={{ fontSize: 8 }} />
                    Product options narrowed to this category
                  </div>
                )}
              </div>
            )}

            {/* Supplier */}
            {config.showSupplier && (
              <div className="acf-field">
                <label>Supplier</label>
                <select
                  className="acf-select"
                  value={draft.supplier_id || ''}
                  onChange={e => updateDraft('supplier_id', e.target.value)}
                >
                  <option value="">All Suppliers</option>
                  {supplierList.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                {draft.supplier_id && config.showProduct && (
                  <div className="acf-cascade-hint">
                    <i className="fa-solid fa-arrow-down me-1" style={{ fontSize: 8 }} />
                    Product options narrowed to this supplier
                  </div>
                )}
              </div>
            )}

            {/* Product (cascaded) */}
            {config.showProduct && (
              <div className="acf-field">
                <label>Product</label>
                <select
                  className="acf-select"
                  value={draft.product_id || ''}
                  onChange={e => updateDraft('product_id', e.target.value)}
                  disabled={loadingCascade}
                >
                  <option value="">
                    {loadingCascade
                      ? 'Loading products…'
                      : productList.length === 0
                        ? 'No products available'
                        : 'All Products'}
                  </option>
                  {productList.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                {productList.length === 0 && !loadingCascade && (draft.category_id || draft.supplier_id) && (
                  <div className="acf-cascade-hint" style={{ color: '#EF4444' }}>
                    No products match the selected category/supplier.
                  </div>
                )}
              </div>
            )}

            {/* Top N */}
            <div className="acf-field">
              <label>Show Top</label>
              <select className="acf-select" value={draft.top_n || ''} onChange={e => updateDraft('top_n', e.target.value)}>
                <option value="">Default</option>
                {TOP_N_OPTIONS.map(n => (
                  <option key={n} value={n}>Top {n}</option>
                ))}
              </select>
            </div>

            {/* Sort Direction */}
            <div className="acf-field">
              <label>Sort Order</label>
              <select className="acf-select" value={draft.sort_dir || ''} onChange={e => updateDraft('sort_dir', e.target.value)}>
                <option value="">Default (Highest first)</option>
                <option value="desc">Highest first</option>
                <option value="asc">Lowest first</option>
              </select>
            </div>
          </div>

          {/* Footer */}
          <div className="acf-footer">
            <button className="acf-btn-reset" onClick={handleReset}>
              <i className="fa-solid fa-rotate-left me-1" style={{ fontSize: 11 }} />
              Reset Filters
            </button>
            <button className="acf-btn-apply" onClick={handleApply}>
              <i className="fa-solid fa-check me-1" style={{ fontSize: 11 }} />
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default AdvancedChartFilter;
