import React, { useState } from 'react';
import {
  AreaChart, Area,
  BarChart, Bar, Cell,
  XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

// ─── Currency / number formatters ────────────────────────────────────────────
const fmt = (v) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(v || 0);

const fmtPct = (v, decimals = 1) => `${(v || 0).toFixed(decimals)}%`;
const fmtShort = (v) => {
  const n = Math.abs(v || 0);
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(1)}Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(1)}L`;
  if (n >= 1e3) return `₹${(n / 1e3).toFixed(1)}K`;
  return fmt(v);
};

// ─── Health colours ───────────────────────────────────────────────────────────
const HEALTH = {
  Excellent:       { color: '#10B981', bg: 'rgba(16,185,129,0.11)',  border: 'rgba(16,185,129,0.22)',  icon: 'fa-arrow-trend-up' },
  Healthy:         { color: '#3B82F6', bg: 'rgba(59,130,246,0.11)',  border: 'rgba(59,130,246,0.22)',  icon: 'fa-thumbs-up' },
  Stable:          { color: '#F59E0B', bg: 'rgba(245,158,11,0.11)',  border: 'rgba(245,158,11,0.22)',  icon: 'fa-minus' },
  'Needs Attention':{ color: '#F97316', bg: 'rgba(249,115,22,0.11)', border: 'rgba(249,115,22,0.22)', icon: 'fa-triangle-exclamation' },
  Critical:        { color: '#EF4444', bg: 'rgba(239,68,68,0.11)',   border: 'rgba(239,68,68,0.22)',   icon: 'fa-circle-exclamation' },
};

const INSIGHT_STYLE = {
  success:  { color: '#10B981', bg: 'rgba(16,185,129,0.08)',  border: 'rgba(16,185,129,0.18)' },
  info:     { color: '#3B82F6', bg: 'rgba(59,130,246,0.08)',  border: 'rgba(59,130,246,0.18)' },
  warning:  { color: '#F97316', bg: 'rgba(249,115,22,0.08)',  border: 'rgba(249,115,22,0.18)' },
  critical: { color: '#EF4444', bg: 'rgba(239,68,68,0.08)',   border: 'rgba(239,68,68,0.18)' },
};

// ─── Shimmer skeleton ─────────────────────────────────────────────────────────
const Shimmer = ({ h = 12, w = '100%', r = 8, mb = 10 }) => (
  <div style={{
    height: h, width: w, borderRadius: r, marginBottom: mb,
    background: 'linear-gradient(90deg,#f0ebe1 25%,#faf5ee 50%,#f0ebe1 75%)',
    backgroundSize: '200% 100%',
    animation: 'cf-shimmer 1.6s ease-in-out infinite',
  }} />
);

// ─── Shared card shell ────────────────────────────────────────────────────────
const CardShell = ({ accentColor = '#10B981', children, style = {} }) => (
  <div style={{
    borderRadius: 20,
    border: '1px solid rgba(184,115,51,0.13)',
    background: 'rgba(255,255,255,0.93)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    boxShadow: '0 2px 14px rgba(184,115,51,0.07),0 1px 4px rgba(0,0,0,0.04)',
    overflow: 'hidden',
    transition: 'all 0.38s cubic-bezier(0.16,1,0.3,1)',
    ...style,
  }}>
    {/* accent bar */}
    <div style={{ height: 3, background: `linear-gradient(90deg,${accentColor},${accentColor}44)` }} />
    {children}
  </div>
);

// ─── KPI pill ─────────────────────────────────────────────────────────────────
const KpiPill = ({ label, value, growth, color, icon }) => {
  const up = growth != null && growth >= 0;
  return (
    <div style={{
      flex: 1, minWidth: 120,
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '12px 10px', borderRadius: 14,
      background: 'rgba(184,115,51,0.04)', border: '1px solid rgba(184,115,51,0.08)',
      transition: 'background 0.2s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
        <i className={`fa-solid ${icon}`} style={{ color, fontSize: 11 }} />
        <span style={{ fontSize: '9.5px', fontWeight: 700, textTransform: 'uppercase',
          letterSpacing: '0.4px', color: '#9CA3AF' }}>
          {label}
        </span>
      </div>
      <span style={{ fontSize: '15px', fontWeight: 800, color: '#1F1408', lineHeight: 1, marginBottom: 3 }}>
        {value}
      </span>
      {growth != null && (
        <span style={{ fontSize: '10px', fontWeight: 700, color: up ? '#10B981' : '#EF4444' }}>
          {up ? '▲' : '▼'} {Math.abs(growth).toFixed(1)}%
        </span>
      )}
    </div>
  );
};

// ─── Expense row (supplier / category) ───────────────────────────────────────
const ExpenseRow = ({ item, rank, barColor }) => (
  <div style={{
    padding: '10px 14px', borderRadius: 12, marginBottom: 8,
    background: 'rgba(184,115,51,0.03)', border: '1px solid rgba(184,115,51,0.07)',
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
      <span style={{
        width: 22, height: 22, borderRadius: 7, flexShrink: 0,
        background: 'rgba(184,115,51,0.10)', color: '#B87333',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 10, fontWeight: 800,
      }}>{rank}</span>
      <span style={{ flex: 1, fontSize: '12.5px', fontWeight: 700, color: '#1F1408',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {item.name}
      </span>
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '2px 9px', borderRadius: 6,
        fontSize: 10, fontWeight: 700,
        background: `${barColor}18`, color: barColor,
        border: `1px solid ${barColor}33`, flexShrink: 0,
      }}>
        {fmtPct(item.pct)} of total
      </span>
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#1F1408', minWidth: 80 }}>
        {fmt(item.amount)}
      </span>
      <div style={{ flex: 1, height: 5, borderRadius: 3, background: 'rgba(0,0,0,0.06)' }}>
        <div style={{
          height: '100%', borderRadius: 3, background: barColor,
          width: `${Math.min(100, item.pct)}%`,
          transition: 'width 0.7s cubic-bezier(0.16,1,0.3,1)',
        }} />
      </div>
    </div>
  </div>
);

// ─── Custom Tooltip for charts ────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#fff', borderRadius: 10, padding: '10px 14px',
      boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
      border: '1px solid rgba(184,115,51,0.10)',
      fontSize: 12,
    }}>
      <div style={{ fontWeight: 700, marginBottom: 6, color: '#1F1408' }}>{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 3 }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: p.color, display: 'inline-block' }} />
          <span style={{ color: '#6B7280' }}>{p.name}:</span>
          <span style={{ fontWeight: 700, color: '#1F1408' }}>{fmt(Math.abs(p.value))}</span>
        </div>
      ))}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// CashFlowCard — Main component
// ═══════════════════════════════════════════════════════════════════════════════
/**
 * Props:
 *   cashFlow  – Response from /analytics/data/cash_flow/
 *   isLoading – Boolean
 */
const CashFlowCard = ({ cashFlow, isLoading = false }) => {
  const [expTab, setExpTab]           = useState('supplier'); // 'supplier' | 'category'
  const [summaryExpanded, setSummary] = useState(false);
  const [trendTab, setTrendTab]       = useState('dual');     // 'dual' | 'net'

  // ── Shimmer skeleton ────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <CardShell accentColor="#10B981">
        <style>{`
          @keyframes cf-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        `}</style>
        <div style={{ padding: 24 }}>
          <Shimmer h={18} w="55%" mb={14} />
          <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
            {[1, 2, 3, 4].map((i) => <Shimmer key={i} h={72} w="25%" mb={0} r={14} />)}
          </div>
          {[100, 70, 90, 50].map((w, i) => <Shimmer key={i} h={12} w={`${w}%`} />)}
        </div>
      </CardShell>
    );
  }

  if (!cashFlow) return null;

  const {
    cash_in = 0, cash_out = 0, net_cash_flow = 0, net_pct_of_inflow = 0,
    total_transactions = 0, total_purchases = 0,
    comparison = {}, daily_trend = [],
    supplier_breakdown = [], category_breakdown = [],
    waterfall = [], health = {}, executive_summary = '', insights = [],
    active_filters = {},
  } = cashFlow;

  const healthCfg = HEALTH[health.status] || HEALTH['Stable'];
  const cmp = comparison;
  const noData = cash_in === 0 && cash_out === 0;

  // ── No data state ───────────────────────────────────────────────────────
  if (noData) {
    return (
      <CardShell accentColor="#9CA3AF">
        <style>{`@keyframes cf-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
        <div style={{ padding: 40, textAlign: 'center' }}>
          <i className="fa-solid fa-droplet-slash" style={{ fontSize: 36, color: '#D1D5DB', marginBottom: 14, display: 'block' }} />
          <div style={{ fontSize: 14, fontWeight: 700, color: '#6B7280', marginBottom: 6 }}>No Cash Flow Data</div>
          <div style={{ fontSize: 12, color: '#9CA3AF' }}>
            Record completed sales and received purchase orders to generate Cash Flow Intelligence for the selected period and filters.
          </div>
        </div>
      </CardShell>
    );
  }

  // ── Net CF bar colour helper ────────────────────────────────────────────
  const netBarColor = (v) => (v >= 0 ? '#10B981' : '#EF4444');

  return (
    <CardShell accentColor={healthCfg.color}>
      <style>{`
        @keyframes cf-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        .cf-tab-btn:hover{background:rgba(184,115,51,0.07)!important}
      `}</style>

      <div style={{ padding: '18px 22px 4px' }}>
        {/* ── Header ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
          <div style={{
            width: 42, height: 42, borderRadius: 14, flexShrink: 0,
            background: healthCfg.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <i className={`fa-solid ${healthCfg.icon}`} style={{ color: healthCfg.color, fontSize: 18 }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.45px', color: '#8B7355', marginBottom: 3 }}>
              Cash Flow Intelligence
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '15px', fontWeight: 800, color: '#1F1408' }}>
                Cash Flow Dashboard
              </span>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                padding: '2px 9px', borderRadius: 6, fontSize: 10, fontWeight: 700,
                background: healthCfg.bg, color: healthCfg.color,
                border: `1px solid ${healthCfg.border}`,
              }}>
                <i className={`fa-solid ${healthCfg.icon}`} style={{ fontSize: 8 }} />
                {health.status}
              </span>
            </div>
          </div>
          {/* Meta */}
          <div style={{ textAlign: 'right', fontSize: '10px', color: '#9CA3AF', fontWeight: 600 }}>
            <div>{total_transactions} sales · {total_purchases} POs</div>
            <div>{active_filters.period_start} → {active_filters.period_end}</div>
          </div>
        </div>

        {/* ── KPI strip: 4 cards ── */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
          <KpiPill
            label="Cash In"
            value={fmt(cash_in)}
            growth={cmp.cash_in?.growth}
            color="#10B981"
            icon="fa-arrow-down-to-line"
          />
          <KpiPill
            label="Cash Out"
            value={fmt(cash_out)}
            growth={cmp.cash_out?.growth}
            color="#EF4444"
            icon="fa-arrow-up-from-line"
          />
          <KpiPill
            label="Net Cash Flow"
            value={fmt(net_cash_flow)}
            growth={cmp.net_cf?.growth}
            color={net_cash_flow >= 0 ? '#10B981' : '#EF4444'}
            icon="fa-coins"
          />
          <KpiPill
            label="Net % of Inflow"
            value={fmtPct(net_pct_of_inflow)}
            color={net_pct_of_inflow >= 10 ? '#3B82F6' : net_pct_of_inflow >= 0 ? '#F59E0B' : '#EF4444'}
            icon="fa-percent"
          />
        </div>

        {/* ── Waterfall ── */}
        {waterfall.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.45px', color: '#8B7355', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <i className="fa-solid fa-water" style={{ color: '#3B82F6' }} />
              Cash Flow Waterfall
            </div>
            <div style={{ display: 'flex', gap: 0, alignItems: 'stretch', borderRadius: 14,
              overflow: 'hidden', border: '1px solid rgba(184,115,51,0.08)' }}>
              {[
                { label: 'Cash In', value: cash_in, color: '#10B981', icon: 'fa-arrow-down-to-line', arrow: '↓' },
                { label: 'Cash Out', value: cash_out, color: '#EF4444', icon: 'fa-arrow-up-from-line', arrow: '↓' },
                { label: 'Net Cash Flow', value: net_cash_flow, color: net_cash_flow >= 0 ? '#3B82F6' : '#EF4444', icon: 'fa-coins', arrow: '' },
              ].map((item, i) => (
                <React.Fragment key={item.label}>
                  <div style={{
                    flex: 1, padding: '14px 12px', textAlign: 'center',
                    background: `${item.color}09`,
                    borderRight: i < 2 ? `1px solid rgba(184,115,51,0.08)` : 'none',
                  }}>
                    <div style={{ marginBottom: 6 }}>
                      <i className={`fa-solid ${item.icon}`} style={{ color: item.color, fontSize: 16 }} />
                    </div>
                    <div style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase',
                      letterSpacing: '0.4px', color: '#9CA3AF', marginBottom: 4 }}>
                      {item.label}
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#1F1408' }}>
                      {fmtShort(item.value)}
                    </div>
                    {/* Bar visualisation */}
                    <div style={{ marginTop: 8, height: 6, borderRadius: 3, background: 'rgba(0,0,0,0.06)' }}>
                      <div style={{
                        height: '100%', borderRadius: 3, background: item.color,
                        width: cash_in > 0 ? `${Math.min(100, (Math.abs(item.value) / cash_in) * 100)}%` : '0%',
                        transition: 'width 0.7s cubic-bezier(0.16,1,0.3,1)',
                      }} />
                    </div>
                  </div>
                  {i < 2 && (
                    <div style={{
                      width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: 'rgba(184,115,51,0.04)', color: '#B87333',
                      fontSize: 16, fontWeight: 800,
                    }}>
                      {i === 0 ? '−' : '='}
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        {/* ── Trend Charts ── */}
        {daily_trend.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            {/* Tab switcher */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 12,
              padding: 4, borderRadius: 12, background: 'rgba(184,115,51,0.06)',
              border: '1px solid rgba(184,115,51,0.09)' }}>
              {[
                { key: 'dual', label: '📊 Cash In vs Out', },
                { key: 'net',  label: '📈 Net Cash Flow', },
              ].map(t => (
                <button key={t.key} className="cf-tab-btn" onClick={() => setTrendTab(t.key)} style={{
                  flex: 1, padding: '7px 10px', borderRadius: 9, border: 'none', cursor: 'pointer',
                  fontSize: '11px', fontWeight: 700, transition: 'all 0.2s',
                  background: trendTab === t.key ? 'rgba(255,255,255,0.85)' : 'transparent',
                  color: trendTab === t.key ? '#1F1408' : '#9CA3AF',
                  boxShadow: trendTab === t.key ? '0 1px 6px rgba(0,0,0,0.08)' : 'none',
                }}>{t.label}</button>
              ))}
            </div>

            {/* Dual trend: Cash In vs Cash Out */}
            {trendTab === 'dual' && (
              <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={daily_trend} margin={{ top: 5, right: 8, left: 0, bottom: 5 }}>
                  <defs>
                    <linearGradient id="cfInGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#10B981" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="cfOutGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#EF4444" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9CA3AF' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} tickLine={false} axisLine={false}
                    tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend formatter={v => v === 'cash_in' ? 'Cash In' : 'Cash Out'} />
                  <Area type="monotone" dataKey="cash_in" name="cash_in" stroke="#10B981" strokeWidth={2}
                    fill="url(#cfInGrad)" dot={false} activeDot={{ r: 4 }} />
                  <Area type="monotone" dataKey="cash_out" name="cash_out" stroke="#EF4444" strokeWidth={2}
                    fill="url(#cfOutGrad)" dot={false} activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}

            {/* Net Cash Flow bar chart */}
            {trendTab === 'net' && (
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={daily_trend} margin={{ top: 5, right: 8, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9CA3AF' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} tickLine={false} axisLine={false}
                    tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`} />
                  <Tooltip content={<ChartTooltip />} />
                  {/* Reference line at 0 */}
                  <CartesianGrid strokeDasharray="" stroke="rgba(0,0,0,0.08)" vertical={false} />
                  <Bar dataKey="net" name="Net Cash Flow" radius={[4, 4, 0, 0]}>
                    {daily_trend.map((entry, index) => (
                      <Cell key={`net-${index}`} fill={netBarColor(entry.net)} fillOpacity={0.85} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        )}

        {/* ── Expense Breakdown ── */}
        {(supplier_breakdown.length > 0 || category_breakdown.length > 0) && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.45px', color: '#8B7355', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <i className="fa-solid fa-chart-bar" style={{ color: '#EF4444' }} />
              Expense Breakdown
            </div>

            {/* Sub-tabs */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 12,
              padding: 4, borderRadius: 12, background: 'rgba(184,115,51,0.06)',
              border: '1px solid rgba(184,115,51,0.09)' }}>
              {[
                { key: 'supplier', label: '🏢 By Supplier' },
                { key: 'category', label: '📦 By Category' },
              ].map(t => (
                <button key={t.key} className="cf-tab-btn" onClick={() => setExpTab(t.key)} style={{
                  flex: 1, padding: '7px 10px', borderRadius: 9, border: 'none', cursor: 'pointer',
                  fontSize: '11px', fontWeight: 700, transition: 'all 0.2s',
                  background: expTab === t.key ? 'rgba(239,68,68,0.09)' : 'transparent',
                  color: expTab === t.key ? '#EF4444' : '#9CA3AF',
                  boxShadow: expTab === t.key ? '0 0 0 1px rgba(239,68,68,0.22)' : 'none',
                }}>{t.label}</button>
              ))}
            </div>

            {expTab === 'supplier' && (
              supplier_breakdown.length > 0
                ? supplier_breakdown.map((item, i) => (
                    <ExpenseRow key={item.name} item={item} rank={i + 1}
                      barColor={i === 0 ? '#EF4444' : i === 1 ? '#F97316' : '#F59E0B'} />
                  ))
                : <div style={{ textAlign: 'center', padding: '16px 0', fontSize: 12, color: '#9CA3AF' }}>
                    No supplier expense data for this period.
                  </div>
            )}
            {expTab === 'category' && (
              category_breakdown.length > 0
                ? category_breakdown.map((item, i) => (
                    <ExpenseRow key={item.name} item={item} rank={i + 1}
                      barColor={i === 0 ? '#8B5CF6' : i === 1 ? '#6366F1' : '#A78BFA'} />
                  ))
                : <div style={{ textAlign: 'center', padding: '16px 0', fontSize: 12, color: '#9CA3AF' }}>
                    No category expense data for this period.
                  </div>
            )}
          </div>
        )}

        {/* ── Executive Summary ── */}
        {executive_summary && (
          <div
            style={{
              padding: '12px 16px', borderRadius: 12, marginBottom: 16,
              background: 'rgba(184,115,51,0.04)', border: '1px solid rgba(184,115,51,0.10)',
              cursor: 'pointer',
            }}
            onClick={() => setSummary(v => !v)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
              <i className="fa-solid fa-file-contract" style={{ color: '#B87333', fontSize: 12 }} />
              <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase',
                letterSpacing: '0.45px', color: '#B87333' }}>
                Executive Cash Flow Summary
              </span>
              <i className={`fa-solid ${summaryExpanded ? 'fa-chevron-up' : 'fa-chevron-down'}`}
                style={{ fontSize: 9, color: '#B87333', marginLeft: 'auto' }} />
            </div>
            <p style={{
              margin: 0, fontSize: '12px', color: '#6B7280', lineHeight: 1.65, fontStyle: 'italic',
              display: summaryExpanded ? 'block' : '-webkit-box',
              WebkitLineClamp: summaryExpanded ? 'unset' : 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}>
              {executive_summary}
            </p>
          </div>
        )}
      </div>

      {/* ── Insights Strip ── */}
      {insights.length > 0 && (
        <div style={{ padding: '0 22px 22px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '0.45px', color: '#8B7355', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <i className="fa-solid fa-lightbulb" style={{ color: '#F59E0B' }} />
            Cash Flow Insights
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {insights.map((ins, i) => {
              const s = INSIGHT_STYLE[ins.type] || INSIGHT_STYLE.info;
              return (
                <div key={i} style={{
                  display: 'flex', gap: 12, alignItems: 'flex-start',
                  padding: '10px 14px', borderRadius: 12,
                  background: s.bg, border: `1px solid ${s.border}`,
                }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                    background: `${s.color}18`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <i className={`fa-solid ${ins.icon}`} style={{ color: s.color, fontSize: 12 }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: s.color, marginBottom: 2 }}>
                      {ins.title}
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#6B7280', lineHeight: 1.55 }}>
                      {ins.text}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </CardShell>
  );
};

export default CashFlowCard;
