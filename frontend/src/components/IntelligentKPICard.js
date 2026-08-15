import React, { useEffect, useState } from 'react';
import {
  AreaChart, Area, ResponsiveContainer, Tooltip,
} from 'recharts';

// ─── Status configuration ─────────────────────────────────────────────
const STATUS_CONFIG = {
  excellent:       { label: 'Excellent',       color: '#10B981', bg: 'rgba(16,185,129,0.11)',  icon: 'fa-arrow-trend-up' },
  good:            { label: 'Good',            color: '#3B82F6', bg: 'rgba(59,130,246,0.11)',  icon: 'fa-thumbs-up' },
  stable:          { label: 'Stable',          color: '#F59E0B', bg: 'rgba(245,158,11,0.11)',  icon: 'fa-minus' },
  needs_attention: { label: 'Needs Attention', color: '#F97316', bg: 'rgba(249,115,22,0.11)', icon: 'fa-triangle-exclamation' },
  critical:        { label: 'Critical',        color: '#EF4444', bg: 'rgba(239,68,68,0.11)',   icon: 'fa-circle-exclamation' },
};

const DIRECTION_CONFIG = {
  up:   { icon: 'fa-arrow-up',   color: '#10B981', label: '▲' },
  down: { icon: 'fa-arrow-down', color: '#EF4444', label: '▼' },
  flat: { icon: 'fa-minus',      color: '#9CA3AF', label: '■' },
};

// ─── Card-level CSS ───────────────────────────────────────────────────
const CSS = `
  .ikpi-card {
    border-radius: 20px;
    border: 1px solid rgba(184,115,51,0.14);
    background: rgba(255,255,255,0.88);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    box-shadow: 0 2px 14px rgba(184,115,51,0.07), 0 1px 4px rgba(0,0,0,0.04);
    transition: all 0.42s cubic-bezier(0.16,1,0.3,1);
    overflow: hidden;
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  .ikpi-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 18px 44px rgba(184,115,51,0.14), 0 4px 18px rgba(0,0,0,0.07);
    border-color: rgba(184,115,51,0.26);
  }
  .ikpi-card:hover .ikpi-icon {
    transform: scale(1.1) rotate(-3deg);
  }
  .ikpi-icon {
    transition: transform 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .ikpi-value {
    font-feature-settings: 'tnum';
    font-variant-numeric: tabular-nums;
  }
  .ikpi-explanation {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    cursor: default;
    transition: all 0.25s ease;
  }
  .ikpi-explanation.expanded {
    -webkit-line-clamp: unset;
  }
  /* Shimmer loading */
  .ikpi-shimmer {
    background: linear-gradient(90deg, #f0ebe1 25%, #f9f5ee 50%, #f0ebe1 75%);
    background-size: 200% 100%;
    animation: ikpi-shimmer-anim 1.6s ease-in-out infinite;
    border-radius: 8px;
  }
  @keyframes ikpi-shimmer-anim {
    from { background-position: 200% 0; }
    to   { background-position: -200% 0; }
  }
  /* Dark mode */
  [data-bs-theme="dark"] .ikpi-card {
    background: rgba(26,14,0,0.84) !important;
    border-color: rgba(212,160,23,0.13) !important;
    box-shadow: 0 2px 14px rgba(0,0,0,0.28) !important;
  }
  [data-bs-theme="dark"] .ikpi-card:hover {
    box-shadow: 0 18px 44px rgba(0,0,0,0.4) !important;
    border-color: rgba(212,160,23,0.24) !important;
  }
  [data-bs-theme="dark"] .ikpi-shimmer {
    background: linear-gradient(90deg, #1A0E00 25%, #241400 50%, #1A0E00 75%) !important;
    background-size: 200% 100% !important;
  }
`;

// ─── Animated counter hook ────────────────────────────────────────────
function useAnimatedCounter(target, isLoading) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (isLoading) { setValue(0); return; }
    const num = parseFloat(String(target || 0).replace(/[^0-9.-]/g, '')) || 0;
    let startTs;
    const duration = 1400;
    const step = (ts) => {
      if (!startTs) startTs = ts;
      const progress = Math.min((ts - startTs) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setValue(Math.floor(num * ease));
      if (progress < 1) requestAnimationFrame(step);
      else setValue(num);
    };
    requestAnimationFrame(step);
  }, [target, isLoading]);
  return value;
}

// ─── Custom sparkline tooltip ─────────────────────────────────────────
const SparkTooltip = ({ active, payload, formatValue }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(30,18,0,0.82)', color: '#fff',
      padding: '4px 9px', borderRadius: 7, fontSize: 11, fontWeight: 600,
    }}>
      {formatValue ? formatValue(payload[0].value) : payload[0].value.toLocaleString('en-IN')}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// IntelligentKPICard
// ═══════════════════════════════════════════════════════════════════════
/**
 * Props:
 *   title         – KPI label (e.g. "Total Revenue")
 *   icon          – FontAwesome class (e.g. "fa-indian-rupee-sign")
 *   color         – accent / icon color
 *   bgColor       – icon background color
 *   displayValue  – formatted string to show as main value (e.g. "₹1,20,000")
 *   rawValue      – numeric value for the counter animation
 *   comparison    – { current, previous, growth, direction, status, explanation }
 *   sparklineData – array of { date, value } or { date, revenue, count }
 *   sparklineKey  – key inside sparklineData to plot (default "value")
 *   formatValue   – fn(num) => string for tooltip and previous value display
 *   compLabel     – comparison period label (e.g. "vs. Last Month")
 *   isLoading     – show skeleton
 */
const IntelligentKPICard = ({
  title,
  icon = 'fa-chart-line',
  color = '#B87333',
  bgColor = 'rgba(184,115,51,0.10)',
  displayValue,
  rawValue,
  comparison,
  sparklineData = [],
  sparklineKey = 'value',
  formatValue,
  compLabel,
  isLoading = false,
}) => {
  const [explanationExpanded, setExplanationExpanded] = useState(false);
  const animatedCount = useAnimatedCounter(rawValue, isLoading);

  // Resolved values
  const status    = comparison?.status    || 'stable';
  const direction = comparison?.direction || 'flat';
  const growth    = comparison?.growth;
  const statusCfg = STATUS_CONFIG[status]    || STATUS_CONFIG.stable;
  const dirCfg    = DIRECTION_CONFIG[direction] || DIRECTION_CONFIG.flat;

  const growthStr = (growth !== null && growth !== undefined)
    ? `${growth > 0 ? '+' : ''}${Math.abs(growth).toFixed(1)}%`
    : null;

  const prevFormatted = (comparison?.previous !== null && comparison?.previous !== undefined && formatValue)
    ? formatValue(comparison.previous)
    : null;

  const explanation = comparison?.explanation;
  const hasSparkline = sparklineData && sparklineData.length > 1;

  // ── Skeleton loading ──────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="ikpi-card">
        <style>{CSS}</style>
        <div style={{ height: 3, background: 'rgba(184,115,51,0.15)', borderRadius: '20px 20px 0 0' }} />
        <div style={{ padding: '16px 18px 10px', flex: 1 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 12 }}>
            <div className="ikpi-shimmer" style={{ width: 44, height: 44, borderRadius: 14, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div className="ikpi-shimmer" style={{ height: 10, width: '60%', marginBottom: 7 }} />
              <div className="ikpi-shimmer" style={{ height: 14, width: '45%' }} />
            </div>
          </div>
          <div className="ikpi-shimmer" style={{ height: 30, width: '70%', marginBottom: 8 }} />
          <div className="ikpi-shimmer" style={{ height: 12, width: '50%', marginBottom: 4 }} />
          <div className="ikpi-shimmer" style={{ height: 10, width: '40%' }} />
        </div>
        <div className="ikpi-shimmer" style={{ height: 56, margin: '0 0 10px' }} />
        <div style={{ padding: '8px 18px 14px' }}>
          <div className="ikpi-shimmer" style={{ height: 10, marginBottom: 4 }} />
          <div className="ikpi-shimmer" style={{ height: 10, width: '80%' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="ikpi-card">
      <style>{CSS}</style>

      {/* ── Accent bar ── */}
      <div style={{
        height: 3,
        background: `linear-gradient(90deg, ${color}, ${color}55)`,
        borderRadius: '20px 20px 0 0',
        flexShrink: 0,
      }} />

      {/* ── Main body ── */}
      <div style={{ padding: '15px 18px 8px', flex: 1 }}>

        {/* Title row: icon + label + status badge */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 10 }}>
          <div
            className="ikpi-icon"
            style={{
              width: 44, height: 44, borderRadius: 14,
              background: bgColor, color,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <i className={`fa-solid ${icon}`} style={{ fontSize: 18 }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.45px',
              textTransform: 'uppercase', color: '#8B7355', marginBottom: 4,
            }}>
              {title}
            </div>
            {/* Status badge */}
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '2px 9px', borderRadius: 6,
              background: statusCfg.bg, color: statusCfg.color,
              fontSize: '10px', fontWeight: 700, letterSpacing: '0.15px',
              border: `1px solid ${statusCfg.color}22`,
            }}>
              <i className={`fa-solid ${statusCfg.icon}`} style={{ fontSize: 8 }} />
              {statusCfg.label}
            </span>
          </div>
        </div>

        {/* Main KPI value */}
        <div
          className="ikpi-value"
          style={{
            fontSize: '1.72rem', fontWeight: 800, color: '#1F1408',
            letterSpacing: '-0.03em', lineHeight: 1, marginBottom: 8,
          }}
        >
          {displayValue || animatedCount.toLocaleString('en-IN')}
        </div>

        {/* Growth badge + comparison label */}
        {growthStr && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, flexWrap: 'wrap' }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '3px 10px', borderRadius: 50,
              background: direction === 'up'   ? 'rgba(16,185,129,0.1)' :
                          direction === 'down' ? 'rgba(239,68,68,0.1)'  : 'rgba(156,163,175,0.1)',
              color: dirCfg.color,
              fontSize: '12.5px', fontWeight: 700,
              border: `1px solid ${dirCfg.color}22`,
            }}>
              <i className={`fa-solid ${dirCfg.icon}`} style={{ fontSize: 9 }} />
              {growthStr}
            </span>
            <span style={{ fontSize: '11.5px', color: '#9CA3AF', fontWeight: 500 }}>
              {compLabel || comparison?.label || ''}
            </span>
          </div>
        )}

        {/* Previous period value */}
        {prevFormatted && (
          <div style={{ fontSize: '11.5px', marginBottom: 2 }}>
            <span style={{ color: '#B5A68A', fontWeight: 500 }}>Prev: </span>
            <span style={{ color: '#8B7355', fontWeight: 700 }}>{prevFormatted}</span>
          </div>
        )}
      </div>

      {/* ── Sparkline chart ── */}
      {hasSparkline && (
        <div style={{ height: 60, flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={sparklineData}
              margin={{ top: 5, right: 0, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id={`ikpi-grad-${title.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="10%"  stopColor={color} stopOpacity={0.25} />
                  <stop offset="95%"  stopColor={color} stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <Tooltip
                content={<SparkTooltip formatValue={formatValue} />}
                cursor={{ stroke: color, strokeWidth: 1, strokeDasharray: '3 3' }}
              />
              <Area
                type="monotone"
                dataKey={sparklineKey}
                stroke={color}
                strokeWidth={2.2}
                fill={`url(#ikpi-grad-${title.replace(/\s+/g, '')})`}
                dot={false}
                activeDot={{ r: 3.5, fill: color, stroke: '#fff', strokeWidth: 2 }}
                animationDuration={1200}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Executive explanation ── */}
      {explanation && (
        <div
          style={{
            padding: '9px 18px 13px',
            borderTop: '1px solid rgba(184,115,51,0.08)',
            flexShrink: 0,
          }}
          onClick={() => setExplanationExpanded(v => !v)}
        >
          <p
            className={`ikpi-explanation ${explanationExpanded ? 'expanded' : ''}`}
            style={{
              margin: 0,
              fontSize: '11.5px',
              color: '#8B7355',
              lineHeight: 1.6,
              fontStyle: 'italic',
              cursor: 'pointer',
            }}
          >
            {explanation}
          </p>
          {explanation.length > 80 && (
            <span style={{ fontSize: '10px', color: color, fontWeight: 600, cursor: 'pointer' }}>
              {explanationExpanded ? '▲ less' : '▼ more'}
            </span>
          )}
        </div>
      )}

    </div>
  );
};

export default IntelligentKPICard;
