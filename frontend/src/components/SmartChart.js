import React, { useState, useRef } from 'react';
import { toastUtils as toast } from './ui/InsightToast';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, AreaChart, Area,
  Treemap, RadialBarChart, RadialBar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';

// Premium HSL-tailored palette led by InsightFlow Amber/Gold (#B87333, #D4A017)
const COLORS = [
  '#B87333', '#D4A017', '#10B981', '#3B82F6', 
  '#8B5CF6', '#EC4899', '#06B6D4', '#F59E0B', 
  '#6366F1', '#14B8A6'
];

// Custom Treemap Content Renderer for clean aesthetics
const CustomizedTreemapContent = ({ root, depth, x, y, width, height, index, name, value, colors, onDataClick, payload }) => {
  const bg = colors[index % colors.length];
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: bg,
          stroke: '#fff',
          strokeWidth: 2 / (depth + 1e-10),
          strokeOpacity: 1 / (depth + 1e-10),
          cursor: onDataClick ? 'pointer' : 'default',
          transition: 'all 0.2s ease',
        }}
        onClick={() => onDataClick && onDataClick(payload || { name, value }, index)}
      />
      {width > 40 && height > 30 && (
        <text
          x={x + width / 2}
          y={y + height / 2}
          textAnchor="middle"
          fill="#fff"
          fontSize={12}
          fontWeight={600}
          style={{ pointerEvents: 'none' }}
        >
          {name}
        </text>
      )}
    </g>
  );
};

const SmartChart = ({ data = [], dataKey, nameKey, title, defaultType, typeHint, onDataClick }) => {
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
  const [showLegend, setShowLegend] = useState(true);
  const chartRef = useRef(null);

  const handleDownloadPNG = () => {
    toast.info("Downloading chart as PNG...");
  };

  const handleDownloadSVG = () => {
    toast.info("Downloading chart as SVG...");
  };

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (val) => {
    if (typeof val !== 'number') return val;
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);
  };

  const handleClick = (entry, idx) => {
    if (onDataClick && entry) {
      onDataClick(entry, idx);
    }
  };

  const renderChart = () => {
    if (!data || data.length === 0) {
      return (
        <div className="d-flex flex-column align-items-center justify-content-center h-100 text-muted">
          <i className="fa-solid fa-chart-simple mb-2" style={{ fontSize: '28px', opacity: 0.4 }} />
          <span style={{ fontSize: '14px', fontWeight: 500 }}>No data available for active filters</span>
        </div>
      );
    }

    switch (chartType) {
      case 'Line':
        return (
          <LineChart data={data}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="rgba(184,115,51,0.1)" />}
            <XAxis dataKey={nameKey} tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(value) => formatCurrency(value)} />
            {showLegend && <Legend wrapperStyle={{ fontSize: 12 }} />}
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={COLORS[0]}
              strokeWidth={3}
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
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={COLORS[0]} stopOpacity={0.4} />
                <stop offset="95%" stopColor={COLORS[0]} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="rgba(184,115,51,0.1)" />}
            <XAxis dataKey={nameKey} tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(value) => formatCurrency(value)} />
            {showLegend && <Legend wrapperStyle={{ fontSize: 12 }} />}
            <Area
              type="monotone"
              dataKey={dataKey}
              stroke={COLORS[0]}
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorArea)"
              activeDot={{
                r: 8,
                onClick: (e, payload) => handleClick(payload ? payload.payload : null, payload ? payload.index : 0),
                cursor: onDataClick ? 'pointer' : 'default',
              }}
            />
          </AreaChart>
        );

      case 'Pie':
        return (
          <PieChart>
            <Tooltip formatter={(value) => formatCurrency(value)} />
            {showLegend && <Legend wrapperStyle={{ fontSize: 12 }} />}
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={95}
              dataKey={dataKey}
              nameKey={nameKey}
              paddingAngle={4}
              label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
              labelLine={false}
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

      case 'Treemap':
        return (
          <Treemap
            data={data}
            dataKey={dataKey}
            nameKey={nameKey}
            aspectRatio={4 / 3}
            stroke="#fff"
            content={<CustomizedTreemapContent colors={COLORS} onDataClick={handleClick} />}
          >
            <Tooltip formatter={(value) => formatCurrency(value)} />
          </Treemap>
        );

      case 'RadialBar':
        return (
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="20%"
            outerRadius="90%"
            barSize={14}
            data={data.map((item, idx) => ({ ...item, fill: COLORS[idx % COLORS.length] }))}
          >
            <Tooltip formatter={(value) => formatCurrency(value)} />
            {showLegend && <Legend iconSize={10} layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: 12 }} />}
            <RadialBar
              minAngle={15}
              label={{ fill: '#4A3B2C', position: 'insideStart', fontSize: 11, fontWeight: 600 }}
              background={{ fill: 'rgba(184,115,51,0.08)' }}
              clockWise
              dataKey={dataKey}
              onClick={(entry, idx) => handleClick(entry, idx)}
              cursor={onDataClick ? 'pointer' : 'default'}
            />
          </RadialBarChart>
        );

      case 'Bar':
      default:
        return (
          <BarChart data={data}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="rgba(184,115,51,0.1)" />}
            <XAxis dataKey={nameKey} tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(value) => formatCurrency(value)} />
            {showLegend && <Legend wrapperStyle={{ fontSize: 12 }} />}
            <Bar
              dataKey={dataKey}
              radius={[6, 6, 0, 0]}
              cursor={onDataClick ? 'pointer' : 'default'}
            >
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

  return (
    <div
      className="card border-0 shadow-sm h-100"
      style={{
        borderRadius: '16px',
        background: 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(184,115,51,0.15)',
        transition: 'all 0.2s ease',
      }}
    >
      <div className="card-header bg-transparent border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2 py-3 px-4">
        <div className="d-flex align-items-center gap-2">
          <h5 className="mb-0 fw-bold" style={{ color: '#2D241E', fontSize: '15px' }}>{title}</h5>
          {onDataClick && (
            <span
              className="badge rounded-pill"
              style={{ background: 'rgba(184,115,51,0.12)', color: '#B87333', fontSize: '10.5px', fontWeight: 600 }}
              title="Click any data point in chart to filter dashboard"
            >
              <i className="fa-solid fa-hand-pointer me-1" /> Interactive
            </span>
          )}
        </div>
        <div className="d-flex gap-2 align-items-center">
          <select
            className="form-select form-select-sm w-auto shadow-none"
            style={{ borderRadius: '8px', fontSize: '12px', border: '1px solid rgba(184,115,51,0.25)' }}
            value={chartType}
            onChange={e => setChartType(e.target.value)}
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
              style={{ borderRadius: '8px' }}
              type="button"
              data-bs-toggle="dropdown"
            >
              <i className="fa-solid fa-ellipsis-vertical text-muted"></i>
            </button>
            <ul className="dropdown-menu dropdown-menu-end shadow-sm border-0" style={{ borderRadius: '12px', fontSize: '13px' }}>
              <li><button className="dropdown-item" onClick={() => setShowGrid(!showGrid)}><i className="fa-solid fa-border-all me-2 text-muted" /> {showGrid ? 'Hide Grid' : 'Show Grid'}</button></li>
              <li><button className="dropdown-item" onClick={() => setShowLegend(!showLegend)}><i className="fa-solid fa-list me-2 text-muted" /> {showLegend ? 'Hide Legend' : 'Show Legend'}</button></li>
              <li><hr className="dropdown-divider" /></li>
              <li><button className="dropdown-item" onClick={handleDownloadPNG}><i className="fa-solid fa-image me-2 text-muted" /> Download PNG</button></li>
              <li><button className="dropdown-item" onClick={handleDownloadSVG}><i className="fa-solid fa-file-code me-2 text-muted" /> Download SVG</button></li>
              <li><button className="dropdown-item" onClick={handlePrint}><i className="fa-solid fa-print me-2 text-muted" /> Print Chart</button></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="card-body p-4">
        {typeHint !== false && (
          <div
            className="alert border-0 d-flex align-items-center py-2 px-3 mb-3"
            style={{
              background: 'rgba(184, 115, 51, 0.08)',
              color: '#4A3B2C',
              fontSize: '12.5px',
              borderRadius: '10px',
            }}
          >
            <i className="fa-solid fa-lightbulb me-2" style={{ color: '#B87333' }}></i>
            <span>{recommendationReason}</span>
          </div>
        )}
        <div ref={chartRef} style={{ width: '100%', height: '300px' }}>
          <ResponsiveContainer>
            {renderChart()}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default SmartChart;
