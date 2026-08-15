import React, { useEffect, useState } from 'react';

const styles = `
  .pf-stat-card {
    border-radius: 20px;
    border: 1px solid rgba(212,160,23,0.14);
    background: rgba(255,255,255,0.75);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    box-shadow: 0 2px 12px rgba(184,115,51,0.06), 0 1px 4px rgba(0,0,0,0.04);
    transition: all 0.45s cubic-bezier(0.16,1,0.3,1);
    cursor: default;
    height: 100%;
    overflow: hidden;
    position: relative;
  }
  .pf-stat-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 16px 40px rgba(184,115,51,0.13), 0 4px 16px rgba(0,0,0,0.06);
    border-color: rgba(212,160,23,0.28);
  }

  /* Top accent bar */
  .pf-stat-accent {
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 3px;
    border-radius: 20px 20px 0 0;
  }

  .pf-stat-body {
    padding: 18px 20px 16px;
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .pf-stat-icon {
    width: 46px; height: 46px;
    border-radius: 14px;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
    transition: transform 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .pf-stat-card:hover .pf-stat-icon { transform: scale(1.1) rotate(-3deg); }

  .pf-stat-label {
    font-size: 11.5px;
    font-weight: 600;
    color: #8B7355;
    letter-spacing: 0.3px;
    margin-bottom: 4px;
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .pf-stat-value {
    font-size: 1.65rem;
    font-weight: 700;
    color: #1F1408;
    letter-spacing: -0.03em;
    line-height: 1;
  }

  .pf-stat-change {
    display: inline-flex; align-items: center; gap: 4px;
    font-size: 11.5px; font-weight: 600;
    padding: 2px 7px;
    border-radius: 6px;
    margin-top: 5px;
  }

  /* Skeleton shimmer */
  .pf-stat-shimmer {
    background: linear-gradient(90deg, #f0ebe1 25%, #f9f5ee 50%, #f0ebe1 75%);
    background-size: 200% 100%;
    animation: pf-shimmer 1.6s ease-in-out infinite;
    border-radius: 8px;
  }
  @keyframes pf-shimmer {
    from { background-position: 200% 0; }
    to   { background-position: -200% 0; }
  }

  /* ── Dark mode overrides ── */
  [data-bs-theme="dark"] .pf-stat-card {
    background: rgba(255,255,255,0.04) !important;
    border-color: rgba(212,160,23,0.12) !important;
    box-shadow: 0 2px 12px rgba(0,0,0,0.25), 0 1px 4px rgba(0,0,0,0.12) !important;
  }
  [data-bs-theme="dark"] .pf-stat-card:hover {
    box-shadow: 0 14px 38px rgba(0,0,0,0.38) !important;
    border-color: rgba(212,160,23,0.22) !important;
  }
  [data-bs-theme="dark"] .pf-stat-label { color: rgba(255,248,220,0.38) !important; }
  [data-bs-theme="dark"] .pf-stat-value { color: rgba(255,248,220,0.92) !important; }
  [data-bs-theme="dark"] .pf-stat-shimmer {
    background: linear-gradient(90deg, #1A0E00 25%, #241400 50%, #1A0E00 75%) !important;
    background-size: 200% 100% !important;
  }
`;

const StatCard = ({
  title, value, icon,
  color = '#B87333',
  bgColor = 'rgba(212,160,23,0.12)',
  change, changeType,
  isLoading,
  prefix = '', suffix = ''
}) => {
  const [animatedValue, setAnimatedValue] = useState(0);
  const numericValue = parseFloat(String(value).replace(/[^0-9.-]/g, '')) || 0;

  useEffect(() => {
    if (isLoading) return;
    let startTime;
    const duration = 1400;
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setAnimatedValue(Math.floor(numericValue * easeOut));
      if (progress < 1) requestAnimationFrame(step);
      else setAnimatedValue(numericValue);
    };
    requestAnimationFrame(step);
  }, [numericValue, isLoading]);

  // Skeleton loading state
  if (isLoading) {
    return (
      <div className="pf-stat-card" style={{ height: '100%' }}>
        <style>{styles}</style>
        <div className="pf-stat-accent pf-stat-shimmer" style={{ height: '3px' }} />
        <div className="pf-stat-body">
          <div className="pf-stat-shimmer" style={{ width: '46px', height: '46px', borderRadius: '14px', flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div className="pf-stat-shimmer" style={{ height: '11px', width: '65%', marginBottom: '8px' }} />
            <div className="pf-stat-shimmer" style={{ height: '26px', width: '45%' }} />
          </div>
        </div>
      </div>
    );
  }

  const displayValue = String(value).includes('₹') || String(value).includes('$') || String(value).includes('%')
    ? value
    : `${prefix}${animatedValue.toLocaleString()}${suffix}`;

  const changeColors = {
    up:   { bg: 'rgba(74,222,128,0.12)', text: '#16a34a' },
    down: { bg: 'rgba(239,68,68,0.12)',  text: '#dc2626' },
    flat: { bg: 'rgba(184,115,51,0.1)',  text: '#8B7355' },
  };
  const changeStyle = changeColors[changeType] || changeColors.flat;

  return (
    <div className="pf-stat-card">
      <style>{styles}</style>
      {/* Top accent bar with card color */}
      <div className="pf-stat-accent" style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }} />
      <div className="pf-stat-body">
        <div className="pf-stat-icon" style={{ backgroundColor: bgColor, color }}>
          <i className={`fa-solid ${icon}`} style={{ fontSize: '18px' }} />
        </div>
        <div className="flex-grow-1 min-w-0">
          <div className="pf-stat-label">{title}</div>
          <div className="pf-stat-value">{displayValue}</div>
          {change && (
            <div className="pf-stat-change" style={{ background: changeStyle.bg, color: changeStyle.text }}>
              <i className={`fa-solid fa-arrow-${changeType === 'up' ? 'up' : changeType === 'down' ? 'down' : 'minus'}`} style={{ fontSize: '9px' }} />
              {change}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatCard;
