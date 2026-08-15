import React from 'react';

// ─── Design tokens (matching InsightFlow amber/gold brand & glassmorphism) ───
const styles = `
  .fc-container {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 16px;
    animation: fc-slide-in 0.25s cubic-bezier(0.16,1,0.3,1);
  }
  @keyframes fc-slide-in {
    from { opacity: 0; transform: translateY(-4px); }
    to   { opacity: 1; transform: translateY(0);    }
  }
  .fc-label {
    font-size: 11.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: #8B7355;
    margin-right: 4px;
    display: flex;
    align-items: center;
    gap: 5px;
  }
  [data-bs-theme="dark"] .fc-label {
    color: rgba(255,248,220,0.45);
  }
  .fc-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border-radius: 50px;
    font-size: 12px;
    font-weight: 600;
    background: rgba(255,255,255,0.92);
    border: 1px solid rgba(184,115,51,0.25);
    color: #4A3B2C;
    box-shadow: 0 2px 6px rgba(184,115,51,0.06);
    transition: all 0.18s cubic-bezier(0.16,1,0.3,1);
  }
  .fc-chip:hover {
    border-color: #B87333;
    background: #fff;
    box-shadow: 0 4px 12px rgba(184,115,51,0.12);
    transform: translateY(-1px);
  }
  .fc-chip.fc-chip-primary {
    background: linear-gradient(135deg, rgba(184,115,51,0.12), rgba(212,160,23,0.12));
    border-color: rgba(184,115,51,0.35);
    color: #8B5E2A;
  }
  [data-bs-theme="dark"] .fc-chip {
    background: rgba(30,18,0,0.85);
    border-color: rgba(212,160,23,0.22);
    color: rgba(255,248,220,0.9);
    box-shadow: 0 2px 8px rgba(0,0,0,0.25);
  }
  [data-bs-theme="dark"] .fc-chip:hover {
    border-color: #D4A017;
    background: rgba(30,18,0,0.95);
  }
  [data-bs-theme="dark"] .fc-chip.fc-chip-primary {
    background: linear-gradient(135deg, rgba(212,160,23,0.15), rgba(184,115,51,0.15));
    color: #D4A017;
  }
  .fc-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: none;
    background: rgba(184,115,51,0.15);
    color: #8B5E2A;
    font-size: 10px;
    cursor: pointer;
    transition: all 0.15s ease;
    padding: 0;
  }
  .fc-close:hover {
    background: #EF4444;
    color: #fff;
    transform: scale(1.1);
  }
  [data-bs-theme="dark"] .fc-close {
    background: rgba(212,160,23,0.2);
    color: #D4A017;
  }
  [data-bs-theme="dark"] .fc-close:hover {
    background: #EF4444;
    color: #fff;
  }
  .fc-clear-all {
    font-size: 11.5px;
    font-weight: 600;
    color: #EF4444;
    background: transparent;
    border: none;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 6px;
    transition: background 0.15s ease;
  }
  .fc-clear-all:hover {
    background: rgba(239,68,68,0.08);
  }
`;

const PERIOD_LABELS = {
  today: 'Today',
  yesterday: 'Yesterday',
  last_7_days: 'Last 7 Days',
  last_30_days: 'Last 30 Days',
  this_month: 'This Month',
  last_month: 'Last Month',
  this_quarter: 'This Quarter',
  this_year: 'This Year',
  all: 'All Time',
  custom: 'Custom Range',
};

const FilterChips = ({ filters, setFilters, filterOptions = {} }) => {
  const {
    products = [],
    categories = [],
    customers = [],
    suppliers = [],
  } = filterOptions;

  // Lookup helpers to resolve IDs to names
  const getProductName = (id) => {
    const found = products.find((p) => String(p.id) === String(id));
    return found ? found.name : 'Selected Product';
  };
  const getCategoryName = (id) => {
    const found = categories.find((c) => String(c.id) === String(id));
    return found ? found.name : 'Selected Category';
  };
  const getCustomerName = (id) => {
    const found = customers.find((c) => String(c.id) === String(id));
    return found ? found.name : 'Selected Customer';
  };
  const getSupplierName = (id) => {
    const found = suppliers.find((s) => String(s.id) === String(id));
    return found ? found.name : 'Selected Supplier';
  };

  const removeFilter = (key, defaultValue = '') => {
    setFilters((prev) => ({ ...prev, [key]: defaultValue }));
  };

  const handleClearAll = () => {
    setFilters({
      period: 'last_30_days',
      date_from: '',
      date_to: '',
      source: 'insightflow',
      product_id: '',
      category_id: '',
      customer_id: '',
      supplier_id: '',
    });
  };

  // Check if any non-default filters are active
  const hasActiveFilters =
    filters.period !== 'last_30_days' ||
    filters.source !== 'insightflow' ||
    filters.product_id ||
    filters.category_id ||
    filters.customer_id ||
    filters.supplier_id ||
    (filters.period === 'custom' && (filters.date_from || filters.date_to));

  if (!hasActiveFilters) return null;

  return (
    <>
      <style>{styles}</style>
      <div className="fc-container">
        <span className="fc-label">
          <i className="fa-solid fa-filter" /> Active Filters:
        </span>

        {/* Period Chip */}
        <div className="fc-chip fc-chip-primary">
          <i className="fa-regular fa-calendar-days text-muted" style={{ fontSize: '11px' }} />
          <span>
            {filters.period === 'custom' && filters.date_from && filters.date_to
              ? `${filters.date_from} → ${filters.date_to}`
              : PERIOD_LABELS[filters.period] || filters.period}
          </span>
          {filters.period !== 'last_30_days' && (
            <button
              type="button"
              className="fc-close"
              onClick={() => {
                setFilters((prev) => ({
                  ...prev,
                  period: 'last_30_days',
                  date_from: '',
                  date_to: '',
                }));
              }}
              title="Reset Period to Last 30 Days"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          )}
        </div>

        {/* Source Chip */}
        {filters.source && filters.source !== 'insightflow' && (
          <div className="fc-chip">
            <i className="fa-solid fa-layer-group text-muted" style={{ fontSize: '11px' }} />
            <span>Source: {filters.source.capitalize ? filters.source.capitalize() : filters.source}</span>
            <button
              type="button"
              className="fc-close"
              onClick={() => removeFilter('source', 'insightflow')}
              title="Reset Source"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        )}

        {/* Product Chip */}
        {filters.product_id && (
          <div className="fc-chip">
            <i className="fa-solid fa-box text-muted" style={{ fontSize: '11px' }} />
            <span>Product: <strong>{getProductName(filters.product_id)}</strong></span>
            <button
              type="button"
              className="fc-close"
              onClick={() => removeFilter('product_id')}
              title="Remove Product Filter"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        )}

        {/* Category Chip */}
        {filters.category_id && (
          <div className="fc-chip">
            <i className="fa-solid fa-tag text-muted" style={{ fontSize: '11px' }} />
            <span>Category: <strong>{getCategoryName(filters.category_id)}</strong></span>
            <button
              type="button"
              className="fc-close"
              onClick={() => removeFilter('category_id')}
              title="Remove Category Filter"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        )}

        {/* Customer Chip */}
        {filters.customer_id && (
          <div className="fc-chip">
            <i className="fa-solid fa-user text-muted" style={{ fontSize: '11px' }} />
            <span>Customer: <strong>{getCustomerName(filters.customer_id)}</strong></span>
            <button
              type="button"
              className="fc-close"
              onClick={() => removeFilter('customer_id')}
              title="Remove Customer Filter"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        )}

        {/* Supplier Chip */}
        {filters.supplier_id && (
          <div className="fc-chip">
            <i className="fa-solid fa-truck text-muted" style={{ fontSize: '11px' }} />
            <span>Supplier: <strong>{getSupplierName(filters.supplier_id)}</strong></span>
            <button
              type="button"
              className="fc-close"
              onClick={() => removeFilter('supplier_id')}
              title="Remove Supplier Filter"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        )}

        {/* Clear All button */}
        {(filters.product_id ||
          filters.category_id ||
          filters.customer_id ||
          filters.supplier_id ||
          filters.period !== 'last_30_days' ||
          filters.source !== 'insightflow') && (
          <button type="button" className="fc-clear-all" onClick={handleClearAll}>
            Clear All
          </button>
        )}
      </div>
    </>
  );
};

export default FilterChips;
