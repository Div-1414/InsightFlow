import React, { useState, useRef, useCallback, useEffect } from 'react';
import { toastUtils as toast } from './ui/InsightToast';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, AreaChart, Area,
  Treemap, RadialBarChart, RadialBar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';

// Premium palette led by InsightFlow Amber/Gold
const COLORS = [
  '#B87333', '#D4A017', '#10B981', '#3B82F6',
  '#8B5CF6', '#EC4899', '#06B6D4', '#F59E0B',
  '#6366F1', '#14B8A6'
];

// ── Scoped CSS ────────────────────────────────────────────────────────────────
const SMART_CHART_CSS = `
  .sc-card {
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(184,115,51,0.15);
    transition: all 0.2s ease;
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  .sc-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    padding: 14px 20px;
    border-bottom: 1px solid rgba(184,115,51,0.1);
  }
  .sc-title {
    font-size: 14.5px;
    font-weight: 700;
    color: #2D241E;
    margin: 0;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sc-controls {
    display: flex;
    gap: 6px;
    align-items: center;
    flex-wrap: wrap;
  }
  .sc-body {
    flex: 1;
    padding: 16px 20px 12px 20px;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .sc-chart-area {
    flex: 1;
    min-height: 300px;
    position: relative;
  }
  .sc-filter-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border-radius: 20px;
    background: rgba(184,115,51,0.1);
    color: #B87333;
    font-size: 10.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .sc-filter-badge:hover { background: rgba(184,115,51,0.18); }
  .sc-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    min-height: 260px;
    text-align: center;
    color: #9CA3AF;
  }
  .sc-empty-icon {
    width: 48px;
    height: 48px;
    border-radius: 14px;
    background: rgba(184,115,51,0.08);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 12px;
  }
  .sc-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    min-height: 260px;
  }
  .sc-loading-shimmer {
    width: 80%;
    height: 180px;
    border-radius: 12px;
    background: linear-gradient(90deg, rgba(184,115,51,0.06) 25%, rgba(184,115,51,0.12) 50%, rgba(184,115,51,0.06) 75%);
    background-size: 200% 100%;
    animation: sc-shimmer 1.5s ease-in-out infinite;
  }
  @keyframes sc-shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  .sc-menu { border-radius: 12px; font-size: 13px; min-width: 200px; border: 1px solid rgba(184,115,51,0.12); }
  .sc-menu .dropdown-item { padding: 8px 14px; display: flex; align-items: center; gap: 8px; }
  .sc-menu .dropdown-item:hover { background: rgba(184,115,51,0.08); }
  .sc-menu .dropdown-item i { width: 16px; text-align: center; color: #8B7355; font-size: 12px; }
  .sc-fullscreen-backdrop {
    position: fixed; top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(0,0,0,0.6); backdrop-filter: blur(6px);
    z-index: 1060; display: flex; align-items: center; justify-content: center;
    padding: 24px;
  }
  .sc-fullscreen-content {
    background: #fff; border-radius: 20px; width: 100%; max-width: 1100px;
    max-height: 90vh; display: flex; flex-direction: column;
    box-shadow: 0 24px 64px rgba(0,0,0,0.2);
  }
  .sc-fullscreen-header {
    display: flex; justify-content: space-between; align-items: center;
    padding: 18px 24px; border-bottom: 1px solid rgba(184,115,51,0.12);
  }
  .sc-fullscreen-body { flex: 1; padding: 24px; min-height: 400px; }
  /* Dark mode */
  [data-bs-theme="dark"] .sc-card {
    background: rgba(16,12,4,0.92);
    border-color: rgba(212,160,23,0.15);
  }
  [data-bs-theme="dark"] .sc-title { color: rgba(255,248,220,0.92); }
  [data-bs-theme="dark"] .sc-header { border-bottom-color: rgba(212,160,23,0.12); }
  [data-bs-theme="dark"] .sc-menu {
    background: #1a1208; border-color: rgba(212,160,23,0.15);
  }
  [data-bs-theme="dark"] .sc-menu .dropdown-item { color: rgba(255,248,220,0.85); }
  [data-bs-theme="dark"] .sc-menu .dropdown-item:hover { background: rgba(212,160,23,0.12); }
  [data-bs-theme="dark"] .sc-fullscreen-content {
    background: #100c04; color: rgba(255,248,220,0.9);
  }
  [data-bs-theme="dark"] .sc-fullscreen-header { border-bottom-color: rgba(212,160,23,0.12); }
  [data-bs-theme="dark"] .sc-empty { color: rgba(255,248,220,0.5); }
  [data-bs-theme="dark"] .sc-empty-icon { background: rgba(212,160,23,0.1); }
`;

// ── Truncate helper ───────────────────────────────────────────────────────────
const truncateLabel = (str, maxLen = 15) => {
  if (!str || str.length <= maxLen) return str;
  return str.substring(0, maxLen) + '…';
};

// ── Currency formatters ───────────────────────────────────────────────────────
const formatCurrency = (val) => {
  if (typeof val !== 'number') return val;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);
};

const formatCompactCurrency = (val) => {
  if (typeof val !== 'number' || val === 0) return '₹0';
  const abs = Math.abs(val);
  if (abs >= 1e7) return `₹${(val / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `₹${(val / 1e5).toFixed(1)}L`;
  if (abs >= 1e3) return `₹${(val / 1e3).toFixed(0)}k`;
  return `₹${val.toFixed(0)}`;
};

// ── Custom Treemap Content ────────────────────────────────────────────────────
const CustomizedTreemapContent = ({ x, y, width, height, index, name, value, colors, onDataClick, payload }) => {
  const bg = colors[index % colors.length];
  const maxChars = Math.max(3, Math.floor(width / 7));
  const displayName = name && name.length > maxChars ? name.substring(0, maxChars) + '…' : name;
  return (
    <g>
      <rect
        x={x} y={y} width={width} height={height}
        style={{
          fill: bg, stroke: '#fff', strokeWidth: 2, strokeOpacity: 0.8,
          cursor: onDataClick ? 'pointer' : 'default', transition: 'all 0.2s ease',
        }}
        onClick={() => onDataClick && onDataClick(payload || { name, value }, index)}
      >
        {name && <title>{name}: {formatCurrency(value)}</title>}
      </rect>
      {width > 40 && height > 30 && (
        <text
          x={x + width / 2} y={y + height / 2}
          textAnchor="middle" fill="#fff" fontSize={11} fontWeight={600}
          style={{ pointerEvents: 'none' }}
        >
          {displayName}
        </text>
      )}
    </g>
  );
};

// ── Custom Pie label renderer ─────────────────────────────────────────────────
const renderPieLabel = (containerWidth, useSideLegend) => (props) => {
  const { cx, cy, midAngle, outerRadius, name, percent } = props;
  const RADIAN = Math.PI / 180;

  // Skip very small slices (< 3%)
  if (percent < 0.03) return null;

  const pctStr = `${(percent * 100).toFixed(0)}%`;

  // When using side legend at wider widths: show name + % outside
  if (useSideLegend) {
    const radius = outerRadius + 20;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    const maxChars = containerWidth >= 700 ? 18 : 12;
    const displayName = truncateLabel(name, maxChars);
    return (
      <text x={x} y={y} textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central" fontSize={11} fontWeight={500} fill="#4A3B2C">
        {displayName} ({pctStr})
      </text>
    );
  }

  // Narrow containers (< 480): percentage only outside
  if (containerWidth < 480) {
    const radius = outerRadius + 14;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    return (
      <text x={x} y={y} textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central" fontSize={10} fontWeight={600} fill="#6B5B4E">
        {pctStr}
      </text>
    );
  }

  // Medium containers: short name + %
  const radius = outerRadius + 18;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  const maxLabelChars = containerWidth < 600 ? 10 : 14;
  const displayName = truncateLabel(name, maxLabelChars);
  return (
    <text x={x} y={y} textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central" fontSize={11} fontWeight={500} fill="#4A3B2C">
      {displayName} ({pctStr})
    </text>
  );
};

// ── Custom X-axis tick ────────────────────────────────────────────────────────
const CustomXAxisTick = ({ x, y, payload, maxLen = 16 }) => {
  const label = payload?.value || '';
  const display = truncateLabel(label, maxLen);
  const needsRotation = label.length > 6;
  return (
    <g transform={`translate(${x},${y})`}>
      <title>{label}</title>
      <text
        x={0} y={0} dy={needsRotation ? 8 : 16}
        textAnchor={needsRotation ? 'end' : 'middle'}
        fontSize={11} fill="#6B5B4E"
        transform={needsRotation ? 'rotate(-35)' : undefined}
      >
        {display}
      </text>
    </g>
  );
};

// ── Custom Tooltip ────────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label, nameKey, isPie }) => {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload || {};
  const fullName = entry[nameKey] || entry.name || label || '';
  return (
    <div style={{
      background: 'rgba(255,255,255,0.97)', borderRadius: 12, padding: '10px 14px',
      boxShadow: '0 6px 24px rgba(0,0,0,0.12)', border: '1px solid rgba(184,115,51,0.12)',
      fontSize: 12, maxWidth: 280,
    }}>
      <div style={{ fontWeight: 700, color: '#2D241E', marginBottom: 4, wordBreak: 'break-word' }}>
        {fullName}
      </div>
      {payload.map((p, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#6B5B4E' }}>
          <span>{p.name || p.dataKey}:</span>
          <span style={{ fontWeight: 600, color: p.color || '#2D241E' }}>{formatCurrency(p.value)}</span>
        </div>
      ))}
      {isPie && entry.percent != null && (
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#6B5B4E', marginTop: 2 }}>
          <span>Share:</span>
          <span style={{ fontWeight: 600, color: '#B87333' }}>{(entry.percent * 100).toFixed(1)}%</span>
        </div>
      )}
    </div>
  );
};

// Pie tooltip wrapper — recharts passes percent in payload for Pie
const PieTooltip = ({ active, payload, nameKey }) => {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload || {};
  const fullName = entry[nameKey] || entry.name || '';
  const value = payload[0]?.value;
  const percent = payload[0]?.percent;
  return (
    <div style={{
      background: 'rgba(255,255,255,0.97)', borderRadius: 12, padding: '10px 14px',
      boxShadow: '0 6px 24px rgba(0,0,0,0.12)', border: '1px solid rgba(184,115,51,0.12)',
      fontSize: 12, maxWidth: 280,
    }}>
      <div style={{ fontWeight: 700, color: '#2D241E', marginBottom: 4, wordBreak: 'break-word' }}>
        {fullName}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#6B5B4E' }}>
        <span>Revenue:</span>
        <span style={{ fontWeight: 600, color: payload[0]?.color || '#2D241E' }}>{formatCurrency(value)}</span>
      </div>
      {percent != null && (
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#6B5B4E', marginTop: 2 }}>
          <span>Share:</span>
          <span style={{ fontWeight: 600, color: '#B87333' }}>{(percent * 100).toFixed(1)}%</span>
        </div>
      )}
    </div>
  );
};


// ═════════════════════════════════════════════════════════════════════════════
// SmartChart Component
// ═════════════════════════════════════════════════════════════════════════════
const SmartChart = ({
  data = [], dataKey, nameKey, title, defaultType, typeHint,
  onDataClick, onRefresh, onAdvancedFilter, chartFilters, loading, error,
  legendDefault = true,
}) => {
  // Infer recommended chart type
  let recommendedType = 'Bar';
  let recommendationReason = 'Bar Chart recommended for comparing discrete categories.';

  if (defaultType) {
    recommendedType = defaultType;
    if (defaultType === 'Line') recommendationReason = 'Line Chart recommended because the selected data represents values over time.';
    if (defaultType === 'Pie') recommendationReason = 'Pie Chart recommended to visualize parts of a whole (contribution).';
    if (defaultType === 'Area') recommendationReason = 'Area Chart recommended to emphasize the volume or magnitude of a trend over time.';
    if (defaultType === 'Treemap') recommendationReason = 'Treemap recommended to display proportional hierarchy and relative density.';
    if (defaultType === 'RadialBar') recommendationReason = 'Radial Bar Chart recommended for high-impact circular progress comparison.';
  } else if (nameKey && nameKey.toLowerCase().includes('date')) {
    recommendedType = 'Line';
    recommendationReason = 'Line Chart recommended because the selected data represents values over time.';
  } else if (data.length <= 5 && data.length > 0) {
    recommendedType = 'Pie';
    recommendationReason = 'Pie Chart recommended because there are few categories, ideal for showing contribution.';
  } else if (data.length > 8) {
    recommendedType = 'Treemap';
    recommendationReason = 'Treemap recommended to clearly display many proportional categories.';
  }

  const [chartType, setChartType] = useState(recommendedType);
  const [showGrid, setShowGrid] = useState(true);
  const [showLegend, setShowLegend] = useState(legendDefault);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [containerWidth, setContainerWidth] = useState(500);
  const chartRef = useRef(null);
  const cardRef = useRef(null);

  // ── Responsive width tracking ─────────────────────────────────────────────
  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (w > 0) setContainerWidth(w);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // ── Fullscreen ESC handler ────────────────────────────────────────────────
  useEffect(() => {
    if (!isFullscreen) return;
    const handleEsc = (e) => { if (e.key === 'Escape') setIsFullscreen(false); };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isFullscreen]);

  // ── Chart export: PNG ─────────────────────────────────────────────────────
  const handleDownloadPNG = useCallback(async () => {
    const target = chartRef.current;
    if (!target) return;
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(target, {
        backgroundColor: '#ffffff', scale: 2, useCORS: true, logging: false,
      });
      const link = document.createElement('a');
      link.download = `${(title || 'chart').replace(/[^a-zA-Z0-9]/g, '_')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      toast.success('Chart exported as PNG');
    } catch (err) {
      toast.error('Failed to export PNG. Please try again.');
    }
  }, [title]);

  // ── Chart export: SVG ─────────────────────────────────────────────────────
  const handleDownloadSVG = useCallback(() => {
    const target = chartRef.current;
    if (!target) return;
    const svg = target.querySelector('svg');
    if (!svg) { toast.error('No SVG chart found to export.'); return; }
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svg);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${(title || 'chart').replace(/[^a-zA-Z0-9]/g, '_')}.svg`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Chart exported as SVG');
  }, [title]);

  const handleClick = (entry, idx) => {
    if (onDataClick && entry) onDataClick(entry, idx);
  };

  const activeFilterCount = chartFilters
    ? Object.values(chartFilters).filter(v => v !== '' && v !== null && v !== undefined).length
    : 0;

  // ── Responsive Pie/Donut dimensions ───────────────────────────────────────
  const getPieDimensions = (width) => {
    const w = width || 300;
    // Scale radius with available width but cap at 120
    const outerR = Math.min(Math.floor(w * 0.22), 120);
    const innerR = Math.floor(outerR * 0.55);
    return { outerRadius: outerR, innerRadius: innerR };
  };

  // ── Chart renderer ────────────────────────────────────────────────────────
  const renderChart = (overrideWidth) => {
    const cw = overrideWidth || containerWidth;

    if (loading) {
      return (
        <div className="sc-loading">
          <div className="sc-loading-shimmer" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="sc-empty">
          <div className="sc-empty-icon">
            <i className="fa-solid fa-exclamation-triangle" style={{ fontSize: 20, color: '#EF4444' }} />
          </div>
          <span style={{ fontSize: 13, fontWeight: 500, color: '#EF4444' }}>{error}</span>
          {onRefresh && (
            <button className="btn btn-sm rounded-pill mt-2 px-3"
              style={{ background: 'rgba(184,115,51,0.12)', color: '#B87333', border: 'none', fontSize: 12, fontWeight: 600 }}
              onClick={onRefresh}>
              <i className="fa-solid fa-rotate-right me-1" />Retry
            </button>
          )}
        </div>
      );
    }

    if (!data || data.length === 0) {
      return (
        <div className="sc-empty">
          <div className="sc-empty-icon">
            <i className="fa-solid fa-chart-simple" style={{ fontSize: 20, color: '#B87333' }} />
          </div>
          <span style={{ fontSize: 13, fontWeight: 500 }}>No data available for the selected filters.</span>
          {activeFilterCount > 0 && onAdvancedFilter && (
            <button className="btn btn-sm rounded-pill mt-2 px-3"
              style={{ background: 'rgba(184,115,51,0.12)', color: '#B87333', border: 'none', fontSize: 12, fontWeight: 600 }}
              onClick={onAdvancedFilter}>
              <i className="fa-solid fa-filter-circle-xmark me-1" />Clear Chart Filters
            </button>
          )}
        </div>
      );
    }

    // Bottom margin for rotated axis labels
    const hasLongLabels = data.some(d => String(d[nameKey] || '').length > 6);
    const barBottomMargin = hasLongLabels ? 55 : 12;

    switch (chartType) {
      case 'Line':
        return (
          <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: barBottomMargin }}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="rgba(184,115,51,0.1)" />}
            <XAxis dataKey={nameKey} tick={<CustomXAxisTick />} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={formatCompactCurrency} />
            <Tooltip content={<CustomTooltip nameKey={nameKey} />} />
            {showLegend && <Legend wrapperStyle={{ fontSize: 12, paddingTop: 4 }} />}
            <Line
              type="monotone" dataKey={dataKey} stroke={COLORS[0]} strokeWidth={3}
              dot={{ r: 4, fill: COLORS[0], stroke: '#fff', strokeWidth: 1 }}
              activeDot={{
                r: 8,
                onClick: (e, payload) => handleClick(payload ? payload.payload : null, payload ? payload.index : 0),
                cursor: onDataClick ? 'pointer' : 'default',
              }}
            />
          </LineChart>
        );

      case 'Area':
        return (
          <AreaChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: barBottomMargin }}>
            <defs>
              <linearGradient id="colorArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={COLORS[0]} stopOpacity={0.4} />
                <stop offset="95%" stopColor={COLORS[0]} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="rgba(184,115,51,0.1)" />}
            <XAxis dataKey={nameKey} tick={<CustomXAxisTick />} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={formatCompactCurrency} />
            <Tooltip content={<CustomTooltip nameKey={nameKey} />} />
            {showLegend && <Legend wrapperStyle={{ fontSize: 12, paddingTop: 4 }} />}
            <Area
              type="monotone" dataKey={dataKey} stroke={COLORS[0]} strokeWidth={2.5}
              fillOpacity={1} fill="url(#colorArea)"
              activeDot={{
                r: 8,
                onClick: (e, payload) => handleClick(payload ? payload.payload : null, payload ? payload.index : 0),
                cursor: onDataClick ? 'pointer' : 'default',
              }}
            />
          </AreaChart>
        );

      case 'Pie': {
        const pieDims = getPieDimensions(cw);
        // Use side legend when container is wide enough (>= 480px)
        const useSideLegend = cw >= 480;
        const pieMargin = useSideLegend
          ? { top: 20, right: 10, bottom: 20, left: 20 }
          : { top: 20, right: 30, bottom: 20, left: 30 };
        return (
          <PieChart margin={pieMargin}>
            <Tooltip content={<PieTooltip nameKey={nameKey} />} />
            {showLegend && (
              <Legend
                layout={useSideLegend ? 'vertical' : 'horizontal'}
                align={useSideLegend ? 'right' : 'center'}
                verticalAlign={useSideLegend ? 'middle' : 'bottom'}
                wrapperStyle={{
                  fontSize: 12,
                  lineHeight: '24px',
                  ...(useSideLegend
                    ? { paddingLeft: 12, maxWidth: '38%' }
                    : { paddingTop: 8 }),
                }}
                formatter={(val) => truncateLabel(val, useSideLegend ? 22 : 18)}
              />
            )}
            <Pie
              data={data}
              cx={useSideLegend ? '35%' : '50%'}
              cy="50%"
              innerRadius={pieDims.innerRadius}
              outerRadius={pieDims.outerRadius}
              dataKey={dataKey}
              nameKey={nameKey}
              paddingAngle={3}
              label={renderPieLabel(cw, useSideLegend)}
              labelLine={useSideLegend
                ? { stroke: 'rgba(139,115,51,0.3)', strokeWidth: 1 }
                : { stroke: 'rgba(139,115,51,0.25)', strokeWidth: 1 }}
              cursor={onDataClick ? 'pointer' : 'default'}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                  onClick={() => handleClick(entry, index)}
                />
              ))}
            </Pie>
          </PieChart>
        );
      }

      case 'Treemap':
        return (
          <Treemap
            data={data} dataKey={dataKey} nameKey={nameKey}
            aspectRatio={4 / 3} stroke="#fff"
            content={<CustomizedTreemapContent colors={COLORS} onDataClick={handleClick} />}
          >
            <Tooltip content={<CustomTooltip nameKey={nameKey} />} />
          </Treemap>
        );

      case 'RadialBar':
        return (
          <RadialBarChart
            cx="50%" cy="50%" innerRadius="20%" outerRadius="90%"
            barSize={14}
            data={data.map((item, idx) => ({ ...item, fill: COLORS[idx % COLORS.length] }))}
          >
            <Tooltip content={<CustomTooltip nameKey={nameKey} />} />
            {showLegend && (
              <Legend iconSize={10} layout="vertical" verticalAlign="middle" align="right"
                wrapperStyle={{ fontSize: 12 }}
                formatter={(val) => truncateLabel(val, 18)}
              />
            )}
            <RadialBar
              minAngle={15}
              label={{ fill: '#4A3B2C', position: 'insideStart', fontSize: 11, fontWeight: 600 }}
              background={{ fill: 'rgba(184,115,51,0.08)' }}
              clockWise dataKey={dataKey}
              onClick={(entry, idx) => handleClick(entry, idx)}
              cursor={onDataClick ? 'pointer' : 'default'}
            />
          </RadialBarChart>
        );

      case 'Bar':
      default:
        return (
          <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: barBottomMargin }}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="rgba(184,115,51,0.1)" />}
            <XAxis dataKey={nameKey} tick={<CustomXAxisTick />} interval={0} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={formatCompactCurrency} />
            <Tooltip content={<CustomTooltip nameKey={nameKey} />} />
            {showLegend && <Legend wrapperStyle={{ fontSize: 12, paddingTop: 4 }} />}
            <Bar dataKey={dataKey} radius={[6, 6, 0, 0]} cursor={onDataClick ? 'pointer' : 'default'}>
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                  onClick={() => handleClick(entry, index)}
                />
              ))}
            </Bar>
          </BarChart>
        );
    }
  };

  // ── Fullscreen modal ──────────────────────────────────────────────────────
  const renderFullscreen = () => {
    if (!isFullscreen) return null;
    return (
      <div className="sc-fullscreen-backdrop" onClick={() => setIsFullscreen(false)}>
        <div className="sc-fullscreen-content" onClick={(e) => e.stopPropagation()}>
          <div className="sc-fullscreen-header">
            <h5 style={{ margin: 0, fontWeight: 700, fontSize: 16 }}>{title}</h5>
            <button className="btn btn-sm btn-light" onClick={() => setIsFullscreen(false)}
              style={{ borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              aria-label="Close fullscreen">
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
          <div className="sc-fullscreen-body">
            <ResponsiveContainer width="100%" height="100%">
              {renderChart(1000)}
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <style>{SMART_CHART_CSS}</style>
      <div className="sc-card card border-0 shadow-sm" ref={cardRef}>
        <div className="sc-header">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <h5 className="sc-title">{title}</h5>
            {onDataClick && (
              <span
                className="badge rounded-pill"
                style={{ background: 'rgba(184,115,51,0.12)', color: '#B87333', fontSize: '10.5px', fontWeight: 600 }}
                title="Click any data point in chart to filter dashboard"
              >
                <i className="fa-solid fa-hand-pointer me-1" /> Interactive
              </span>
            )}
            {activeFilterCount > 0 && (
              <span className="sc-filter-badge" onClick={onAdvancedFilter} title="Chart-specific filters active">
                <i className="fa-solid fa-filter" style={{ fontSize: 9 }} />
                {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''}
              </span>
            )}
          </div>
          <div className="sc-controls">
            <select
              className="form-select form-select-sm w-auto shadow-none"
              style={{ borderRadius: 8, fontSize: 12, border: '1px solid rgba(184,115,51,0.25)' }}
              value={chartType}
              onChange={e => setChartType(e.target.value)}
              aria-label="Chart type"
            >
              <option value="Bar">Bar Chart</option>
              <option value="Line">Line Chart</option>
              <option value="Pie">Pie / Donut</option>
              <option value="Area">Area Chart</option>
              <option value="Treemap">Treemap</option>
              <option value="RadialBar">Radial Bar</option>
            </select>
            <div className="dropdown">
              <button
                className="btn btn-sm btn-light border shadow-none"
                style={{ borderRadius: 8 }}
                type="button"
                data-bs-toggle="dropdown"
                aria-label="Chart actions"
                aria-haspopup="true"
              >
                <i className="fa-solid fa-ellipsis-vertical text-muted" />
              </button>
              <ul className="dropdown-menu dropdown-menu-end shadow-sm sc-menu" role="menu">
                <li><button className="dropdown-item" role="menuitem" onClick={() => setShowGrid(!showGrid)}>
                  <i className={`fa-solid ${showGrid ? 'fa-border-none' : 'fa-border-all'}`} />
                  {showGrid ? 'Hide Grid' : 'Show Grid'}
                </button></li>
                <li><button className="dropdown-item" role="menuitem" onClick={() => setShowLegend(!showLegend)}>
                  <i className={`fa-solid ${showLegend ? 'fa-eye-slash' : 'fa-eye'}`} />
                  {showLegend ? 'Hide Legend' : 'Show Legend'}
                </button></li>
                <li><hr className="dropdown-divider" /></li>
                <li><button className="dropdown-item" role="menuitem" onClick={() => setIsFullscreen(true)}>
                  <i className="fa-solid fa-expand" />Expand Chart
                </button></li>
                {onRefresh && (
                  <li><button className="dropdown-item" role="menuitem" onClick={onRefresh}>
                    <i className="fa-solid fa-rotate-right" />Refresh Data
                  </button></li>
                )}
                {onAdvancedFilter && (
                  <li><button className="dropdown-item" role="menuitem" onClick={onAdvancedFilter}>
                    <i className="fa-solid fa-sliders" />Advanced Filters
                  </button></li>
                )}
                <li><hr className="dropdown-divider" /></li>
                <li><button className="dropdown-item" role="menuitem" onClick={handleDownloadPNG}>
                  <i className="fa-solid fa-image" />Download PNG
                </button></li>
                <li><button className="dropdown-item" role="menuitem" onClick={handleDownloadSVG}>
                  <i className="fa-solid fa-file-code" />Download SVG
                </button></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="sc-body">
          {typeHint !== false && (
            <div
              className="alert border-0 d-flex align-items-center py-2 px-3 mb-3"
              style={{
                background: 'rgba(184, 115, 51, 0.08)', color: '#4A3B2C',
                fontSize: '12.5px', borderRadius: 10,
              }}
            >
              <i className="fa-solid fa-lightbulb me-2" style={{ color: '#B87333' }} />
              <span>{recommendationReason}</span>
            </div>
          )}
          <div ref={chartRef} className="sc-chart-area">
            <ResponsiveContainer width="100%" height="100%">
              {renderChart()}
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {renderFullscreen()}
    </>
  );
};

export default SmartChart;
