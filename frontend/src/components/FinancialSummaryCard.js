import React, { useState } from 'react';

// ─── CSS ─────────────────────────────────────────────────────────────────────
const CSS = `
  .fsc-card {
    border-radius: 20px;
    border: 1px solid rgba(184,115,51,0.14);
    background: rgba(255,255,255,0.9);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    box-shadow: 0 2px 14px rgba(184,115,51,0.07), 0 1px 4px rgba(0,0,0,0.04);
    transition: all 0.38s cubic-bezier(0.16,1,0.3,1);
    overflow: hidden;
  }
  .fsc-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 14px 38px rgba(184,115,51,0.12), 0 4px 14px rgba(0,0,0,0.06);
  }
  .fsc-metric {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 12px 10px;
    border-radius: 14px;
    background: rgba(184,115,51,0.04);
    border: 1px solid rgba(184,115,51,0.08);
    transition: background 0.2s;
  }
  .fsc-metric:hover { background: rgba(184,115,51,0.08); }
  .fsc-prod-bar {
    height: 5px;
    border-radius: 3px;
    background: linear-gradient(90deg, var(--fsc-bar-color, #10B981), transparent);
    transition: width 0.7s cubic-bezier(0.16,1,0.3,1);
  }
  .fsc-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 9px;
    border-radius: 6px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.15px;
  }
  /* Dark mode */
  [data-bs-theme="dark"] .fsc-card {
    background: rgba(26,14,0,0.88) !important;
    border-color: rgba(212,160,23,0.13) !important;
  }
  [data-bs-theme="dark"] .fsc-metric {
    background: rgba(184,115,51,0.07) !important;
    border-color: rgba(184,115,51,0.12) !important;
  }
`;

// ─── Currency formatter ──────────────────────────────────────────────────────
const fmt = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v || 0);

const fmtPct = (v) => `${(v || 0).toFixed(1)}%`;

// ─── Health indicator config ─────────────────────────────────────────────────
const HEALTH_COLORS = {
  Excellent:       { color: '#10B981', bg: 'rgba(16,185,129,0.11)',  icon: 'fa-arrow-trend-up',          border: 'rgba(16,185,129,0.22)'  },
  Healthy:         { color: '#3B82F6', bg: 'rgba(59,130,246,0.11)',  icon: 'fa-thumbs-up',               border: 'rgba(59,130,246,0.22)'  },
  Stable:          { color: '#F59E0B', bg: 'rgba(245,158,11,0.11)',  icon: 'fa-minus',                   border: 'rgba(245,158,11,0.22)'  },
  'Needs Attention': { color: '#F97316', bg: 'rgba(249,115,22,0.11)', icon: 'fa-triangle-exclamation',  border: 'rgba(249,115,22,0.22)'  },
  Critical:        { color: '#EF4444', bg: 'rgba(239,68,68,0.11)',   icon: 'fa-circle-exclamation',      border: 'rgba(239,68,68,0.22)'   },
};

// ─── Product Profitability Table Row ─────────────────────────────────────────
const ProfitRow = ({ prod, rank, totalProfit, isWorst = false }) => {
  const barColor = isWorst
    ? (prod.margin <= 0 ? '#EF4444' : prod.margin < 10 ? '#F97316' : '#F59E0B')
    : (prod.margin >= 40 ? '#10B981' : prod.margin >= 20 ? '#3B82F6' : '#F59E0B');

  const barWidth = isWorst
    ? Math.min(100, Math.max(0, (Math.abs(prod.margin) / 50) * 100))
    : Math.min(100, Math.max(0, (prod.profit_contribution / (totalProfit > 0 ? 50 : 1)) * 100));

  return (
    <div style={{
      padding: '10px 14px',
      borderRadius: 12,
      background: isWorst && prod.margin <= 0
        ? 'rgba(239,68,68,0.04)'
        : 'rgba(184,115,51,0.03)',
      border: '1px solid rgba(184,115,51,0.07)',
      marginBottom: 8,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
        {/* Rank */}
        <span style={{
          width: 22, height: 22, borderRadius: 7,
          background: isWorst ? 'rgba(239,68,68,0.10)' : 'rgba(184,115,51,0.10)',
          color: isWorst ? '#EF4444' : '#B87333',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '10px', fontWeight: 800, flexShrink: 0,
        }}>
          {rank}
        </span>
        {/* Product name */}
        <span style={{ flex: 1, fontSize: '12.5px', fontWeight: 700, color: '#1F1408', minWidth: 0,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {prod.product}
        </span>
        {/* Margin badge */}
        <span className="fsc-pill" style={{
          background: `${barColor}18`,
          color: barColor,
          border: `1px solid ${barColor}33`,
          flexShrink: 0,
        }}>
          {prod.margin <= 0 ? '⚠' : ''} {fmtPct(prod.margin)}
        </span>
      </div>

      {/* Metrics row */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: '11px', marginBottom: 6 }}>
        <span style={{ color: '#6B7280' }}>
          Rev: <strong style={{ color: '#1F1408' }}>{fmt(prod.revenue)}</strong>
        </span>
        <span style={{ color: '#6B7280' }}>
          Cost: <strong style={{ color: '#EF4444' }}>{fmt(prod.cost)}</strong>
        </span>
        <span style={{ color: '#6B7280' }}>
          Profit: <strong style={{ color: prod.profit >= 0 ? '#10B981' : '#EF4444' }}>{fmt(prod.profit)}</strong>
        </span>
        <span style={{ color: '#6B7280' }}>
          Units: <strong style={{ color: '#1F1408' }}>{prod.units_sold}</strong>
        </span>
      </div>

      {/* Contribution / margin bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ flex: 1, height: 5, borderRadius: 3, background: 'rgba(0,0,0,0.06)' }}>
          <div
            className="fsc-prod-bar"
            style={{
              '--fsc-bar-color': barColor,
              width: `${barWidth}%`,
              background: barColor,
            }}
          />
        </div>
        <span style={{ fontSize: '10px', fontWeight: 700, color: barColor, minWidth: 38, textAlign: 'right' }}>
          {isWorst
            ? `${fmtPct(Math.abs(prod.margin))} margin`
            : `${prod.profit_contribution}% of profit`}
        </span>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// FinancialSummaryCard
// ═══════════════════════════════════════════════════════════════════════════════
/**
 * Props:
 *   kpi             – kpi() API response (contains gross_profit, gross_margin_pct, financial_health, comparison)
 *   charts          – charts() API response (contains top_profitable_products, least_profitable_products, financial_summary_meta)
 *   executiveSummary – string from _generate_executive_summary() (built client-side from combined data)
 *   isLoading       – show skeleton
 */
const FinancialSummaryCard = ({ kpi, charts, isLoading = false }) => {
  const [tab, setTab] = useState('most'); // 'most' | 'least'
  const [summaryExpanded, setSummaryExpanded] = useState(false);

  if (isLoading) {
    return (
      <div className="fsc-card" style={{ padding: 24 }}>
        <style>{CSS}</style>
        {[100, 60, 80, 40, 90].map((w, i) => (
          <div key={i} style={{
            height: i === 0 ? 18 : 12,
            width: `${w}%`,
            borderRadius: 8,
            background: 'linear-gradient(90deg, #f0ebe1 25%, #f9f5ee 50%, #f0ebe1 75%)',
            backgroundSize: '200% 100%',
            animation: 'ikpi-shimmer-anim 1.6s ease-in-out infinite',
            marginBottom: 12,
          }} />
        ))}
      </div>
    );
  }

  if (!kpi || !charts) return null;

  const health = kpi.financial_health || {};
  const healthCfg = HEALTH_COLORS[health.status] || HEALTH_COLORS['Stable'];
  const margin = kpi.gross_margin_pct || 0;
  const profit = kpi.gross_profit || 0;
  const cogs   = kpi.total_cogs   || 0;
  const revenue = kpi.total_revenue || 0;

  const cmp = kpi.comparison || {};
  const profitGrowth = cmp.profit?.growth;
  const revenueGrowth = cmp.revenue?.growth;
  const compLabel = cmp.label || '';

  const topProducts  = charts.top_profitable_products  || [];
  const leastProducts = charts.least_profitable_products || [];
  const meta = charts.financial_summary_meta || {};

  // ── Client-side executive summary narrative ─────────────────────────────
  const buildSummary = () => {
    const parts = [];

    if (revenueGrowth != null) {
      if (revenueGrowth >= 10)
        parts.push(`Revenue expanded strongly by ${Math.abs(revenueGrowth).toFixed(1)}% ${compLabel}, reflecting robust market demand and successful sales execution.`);
      else if (revenueGrowth >= 0)
        parts.push(`Revenue held steady with a ${Math.abs(revenueGrowth).toFixed(1)}% improvement ${compLabel}.`);
      else
        parts.push(`Revenue contracted by ${Math.abs(revenueGrowth).toFixed(1)}% ${compLabel}, signalling a period of softness that warrants close monitoring.`);
    } else {
      parts.push('Revenue data for this period has been recorded for baseline benchmarking.');
    }

    if (profit > 0) {
      if (profitGrowth != null && profitGrowth >= 10)
        parts.push(`Gross profit improved ${Math.abs(profitGrowth).toFixed(1)}% ${compLabel}, demonstrating improving operational efficiency.`);
      else if (profitGrowth != null && profitGrowth < 0)
        parts.push(`Despite positive revenue, gross profit declined ${Math.abs(profitGrowth).toFixed(1)}% ${compLabel} — review procurement costs and pricing to protect margins.`);
      else
        parts.push('Gross profit is positive at the current operating margin.');
    } else if (profit === 0) {
      parts.push('Gross profit is break-even. Product pricing and cost structures should be reviewed.');
    } else {
      parts.push('Gross profit is negative, indicating that cost of goods exceeds revenue for this period. Immediate review of pricing and cost structures is recommended.');
    }

    if (margin >= 30)
      parts.push(`The ${margin.toFixed(1)}% gross margin signals a structurally healthy business with strong pricing power.`);
    else if (margin >= 10)
      parts.push(`The ${margin.toFixed(1)}% gross margin is within acceptable range — focus on reducing COGS to expand profitability.`);
    else if (margin > 0)
      parts.push(`The ${margin.toFixed(1)}% gross margin is thin and leaves little buffer for cost increases or discounting.`);

    if (meta.top_product_name)
      parts.push(`${meta.top_product_name} is the leading profit contributor for the period.`);

    if (meta.concern_product_name && meta.concern_margin != null && meta.concern_margin < 10) {
      if (meta.concern_margin <= 0)
        parts.push(`⚠ ${meta.concern_product_name} is generating a negative margin — consider revising its pricing or discontinuing the line.`);
      else
        parts.push(`${meta.concern_product_name} has a low ${meta.concern_margin.toFixed(1)}% margin and should be reviewed for pricing improvement opportunities.`);
    }

    return parts.join(' ');
  };

  const summary = buildSummary();

  return (
    <div className="fsc-card">
      <style>{CSS}</style>

      {/* ── Accent gradient bar ── */}
      <div style={{
        height: 3,
        background: `linear-gradient(90deg, ${healthCfg.color}, ${healthCfg.color}44)`,
        borderRadius: '20px 20px 0 0',
      }} />

      <div style={{ padding: '18px 22px 4px' }}>
        {/* ── Header row ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
          <div style={{
            width: 40, height: 40, borderRadius: 13, flexShrink: 0,
            background: healthCfg.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <i className={`fa-solid ${healthCfg.icon}`} style={{ color: healthCfg.color, fontSize: 17 }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.45px', color: '#8B7355', marginBottom: 3 }}>
              Financial Intelligence
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '15px', fontWeight: 800, color: '#1F1408' }}>
                Financial Health Report
              </span>
              {/* Health badge */}
              <span className="fsc-pill" style={{
                background: healthCfg.bg,
                color: healthCfg.color,
                border: `1px solid ${healthCfg.border}`,
              }}>
                <i className={`fa-solid ${healthCfg.icon}`} style={{ fontSize: 8 }} />
                {health.status || 'Calculating…'}
              </span>
            </div>
          </div>
        </div>

        {/* ── Metrics strip ── */}
        <div className="row g-2 mb-16" style={{ marginBottom: 16 }}>
          {[
            { label: 'Gross Revenue', value: fmt(revenue), color: '#10B981', icon: 'fa-indian-rupee-sign' },
            { label: 'Total COGS', value: fmt(cogs), color: '#EF4444', icon: 'fa-boxes-stacked' },
            { label: 'Gross Profit', value: fmt(profit), color: profit >= 0 ? '#3B82F6' : '#EF4444', icon: 'fa-chart-line' },
            { label: 'Gross Margin', value: fmtPct(margin), color: healthCfg.color, icon: 'fa-percent' },
          ].map((m) => (
            <div key={m.label} className="col-6 col-md-3">
              <div className="fsc-metric">
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                  <i className={`fa-solid ${m.icon}`} style={{ color: m.color, fontSize: 11 }} />
                  <span style={{ fontSize: '9.5px', fontWeight: 700, textTransform: 'uppercase',
                    letterSpacing: '0.4px', color: '#9CA3AF' }}>
                    {m.label}
                  </span>
                </div>
                <span style={{ fontSize: '15px', fontWeight: 800, color: '#1F1408', lineHeight: 1 }}>
                  {m.value}
                </span>
                {/* Period growth for profit/revenue */}
                {(m.label === 'Gross Profit' && profitGrowth != null) && (
                  <span style={{
                    fontSize: '10px', fontWeight: 700, marginTop: 3,
                    color: profitGrowth >= 0 ? '#10B981' : '#EF4444',
                  }}>
                    {profitGrowth >= 0 ? '▲' : '▼'} {Math.abs(profitGrowth).toFixed(1)}%
                  </span>
                )}
                {(m.label === 'Gross Revenue' && revenueGrowth != null) && (
                  <span style={{
                    fontSize: '10px', fontWeight: 700, marginTop: 3,
                    color: revenueGrowth >= 0 ? '#10B981' : '#EF4444',
                  }}>
                    {revenueGrowth >= 0 ? '▲' : '▼'} {Math.abs(revenueGrowth).toFixed(1)}%
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* ── Executive Summary ── */}
        {summary && (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 12,
              background: 'rgba(184,115,51,0.04)',
              border: '1px solid rgba(184,115,51,0.10)',
              marginBottom: 16,
            }}
            onClick={() => setSummaryExpanded(v => !v)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6, cursor: 'pointer' }}>
              <i className="fa-solid fa-brain" style={{ color: '#B87333', fontSize: 12 }} />
              <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase',
                letterSpacing: '0.45px', color: '#B87333' }}>
                Executive Summary
              </span>
              <i className={`fa-solid ${summaryExpanded ? 'fa-chevron-up' : 'fa-chevron-down'}`}
                style={{ fontSize: 9, color: '#B87333', marginLeft: 'auto' }} />
            </div>
            <p style={{
              margin: 0, fontSize: '12px', color: '#6B7280',
              lineHeight: 1.65, fontStyle: 'italic',
              display: summaryExpanded ? 'block' : '-webkit-box',
              WebkitLineClamp: summaryExpanded ? 'unset' : 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}>
              {summary}
            </p>
          </div>
        )}
      </div>

      {/* ── Product Profitability Tabs ── */}
      {(topProducts.length > 0 || leastProducts.length > 0) && (
        <div style={{ padding: '0 22px 20px' }}>
          {/* Tab switcher */}
          <div style={{
            display: 'flex', gap: 6, marginBottom: 14,
            padding: 4, borderRadius: 12,
            background: 'rgba(184,115,51,0.06)',
            border: '1px solid rgba(184,115,51,0.09)',
          }}>
            {[
              { key: 'most', label: '🏆 Most Profitable', color: '#10B981' },
              { key: 'least', label: '⚠ Needs Attention', color: '#EF4444' },
            ].map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                style={{
                  flex: 1, padding: '7px 10px', borderRadius: 9,
                  border: 'none', cursor: 'pointer',
                  fontSize: '11px', fontWeight: 700,
                  transition: 'all 0.2s',
                  background: tab === t.key
                    ? (t.key === 'most' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.10)')
                    : 'transparent',
                  color: tab === t.key ? t.color : '#9CA3AF',
                  boxShadow: tab === t.key ? `0 0 0 1px ${t.color}33` : 'none',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Subheader with column hints */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            marginBottom: 10,
          }}>
            <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.4px', color: '#9CA3AF' }}>
              {tab === 'most' ? 'Top products by gross profit' : 'Products with lowest margins'}
            </span>
            <span style={{ fontSize: '9px', color: '#B5A68A', fontWeight: 600 }}>
              Revenue · Cost · Profit · Margin %
            </span>
          </div>

          {/* Product rows */}
          {tab === 'most'
            ? topProducts.length > 0
              ? topProducts.map((p, i) => (
                  <ProfitRow key={p.product} prod={p} rank={i + 1}
                    totalProfit={topProducts.reduce((s, x) => s + x.profit, 0)} />
                ))
              : <p style={{ fontSize: '12px', color: '#9CA3AF', textAlign: 'center', padding: '16px 0' }}>
                  No profitability data available for the selected period and filters.
                </p>
            : leastProducts.length > 0
              ? leastProducts.map((p, i) => (
                  <ProfitRow key={p.product} prod={p} rank={i + 1}
                    totalProfit={leastProducts.reduce((s, x) => s + Math.max(0, x.profit), 0)}
                    isWorst />
                ))
              : <p style={{ fontSize: '12px', color: '#9CA3AF', textAlign: 'center', padding: '16px 0' }}>
                  No low-margin products found for the selected period.
                </p>
          }
        </div>
      )}
    </div>
  );
};

export default FinancialSummaryCard;
