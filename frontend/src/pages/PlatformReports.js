import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-toastify';

// ── Design tokens (matches Sprint 4.5 design system) ───────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap');

  .pfr-page { font-family: 'Inter', system-ui, sans-serif; }

  /* ── Hero banner ── */
  .pfr-hero {
    border-radius: 24px;
    background: linear-gradient(135deg, #1A1000 0%, #2D1A00 50%, #3D2200 100%);
    padding: 28px 32px;
    margin-bottom: 28px;
    position: relative; overflow: hidden;
    border: 1px solid rgba(212,160,23,0.2);
    box-shadow: 0 8px 32px rgba(26,16,0,0.2);
  }
  .pfr-hero-grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(212,160,23,0.07) 1px, transparent 1px),
      linear-gradient(90deg, rgba(212,160,23,0.07) 1px, transparent 1px);
    background-size: 44px 44px;
    mask-image: radial-gradient(ellipse at 30% 50%, black 15%, transparent 70%);
    -webkit-mask-image: radial-gradient(ellipse at 30% 50%, black 15%, transparent 70%);
    pointer-events: none;
  }
  .pfr-hero-orb {
    position: absolute; top: -60px; right: -40px;
    width: 200px; height: 200px;
    background: radial-gradient(circle, rgba(212,160,23,0.25) 0%, transparent 70%);
    pointer-events: none;
    animation: pfrOrb 10s ease-in-out infinite;
  }
  @keyframes pfrOrb {
    0%,100% { transform: scale(1) translate(0,0); }
    50%      { transform: scale(1.15) translate(-10px, 10px); }
  }

  /* ── Card ── */
  .pfr-card {
    background: rgba(255,255,255,0.78);
    backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
    border: 1px solid rgba(212,160,23,0.14);
    border-radius: 20px;
    box-shadow: 0 2px 12px rgba(184,115,51,0.06), 0 1px 4px rgba(0,0,0,0.03);
    transition: box-shadow 0.4s ease, border-color 0.4s ease;
    overflow: hidden;
  }
  .pfr-card:hover { box-shadow: 0 8px 28px rgba(184,115,51,0.1); border-color: rgba(212,160,23,0.24); }
  .pfr-card-header {
    padding: 16px 22px 14px;
    border-bottom: 1px solid rgba(212,160,23,0.1);
    display: flex; align-items: center; justify-content: space-between;
  }
  .pfr-card-title { font-size: 15px; font-weight: 700; color: #1F1408; display: flex; align-items: center; gap: 8px; }
  .pfr-card-subtitle { font-size: 12px; color: #B8A080; margin-top: 2px; }

  /* Dark mode card */
  [data-bs-theme="dark"] .pfr-card {
    background: rgba(255,255,255,0.04);
    border-color: rgba(212,160,23,0.12);
  }
  [data-bs-theme="dark"] .pfr-card-title { color: rgba(255,248,220,0.9); }
  [data-bs-theme="dark"] .pfr-card-subtitle { color: rgba(255,248,220,0.35); }
  [data-bs-theme="dark"] .pfr-card-header { border-bottom-color: rgba(212,160,23,0.08); }

  /* ── Report type tabs ── */
  .pfr-tab-bar {
    display: flex; gap: 6px; flex-wrap: wrap;
    padding: 12px;
    background: rgba(212,160,23,0.04);
    border-bottom: 1px solid rgba(212,160,23,0.1);
  }
  .pfr-tab {
    display: flex; align-items: center; gap: 8px;
    padding: 10px 16px; border-radius: 12px;
    border: 1.5px solid transparent;
    background: transparent;
    font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 500;
    cursor: pointer; color: #6B5236;
    transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
    white-space: nowrap;
  }
  .pfr-tab:hover { background: rgba(212,160,23,0.1); color: #B87333; border-color: rgba(212,160,23,0.2); }
  .pfr-tab.active {
    background: linear-gradient(135deg, rgba(212,160,23,0.18), rgba(255,140,0,0.12));
    border-color: rgba(212,160,23,0.35); color: #8B6914; font-weight: 600;
    box-shadow: 0 2px 10px rgba(212,160,23,0.15);
  }
  .pfr-tab-icon { font-size: 14px; }

  [data-bs-theme="dark"] .pfr-tab { color: rgba(255,248,220,0.45); }
  [data-bs-theme="dark"] .pfr-tab:hover { color: rgba(255,248,220,0.75); background: rgba(212,160,23,0.1); }
  [data-bs-theme="dark"] .pfr-tab.active { color: #FFD97A; }
  [data-bs-theme="dark"] .pfr-tab-bar { background: rgba(212,160,23,0.04); border-bottom-color: rgba(212,160,23,0.08); }

  /* ── Date filter bar ── */
  .pfr-filter-bar {
    display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    padding: 14px 22px;
    border-bottom: 1px solid rgba(212,160,23,0.1);
  }
  .pfr-filter-label { font-size: 12px; font-weight: 600; color: #8B7355; letter-spacing: 0.3px; text-transform: uppercase; margin-right: 4px; }
  .pfr-period-btn {
    padding: 7px 14px; border-radius: 10px;
    border: 1.5px solid rgba(212,160,23,0.18);
    background: transparent;
    font-family: 'Inter', sans-serif; font-size: 12.5px; font-weight: 500;
    color: #6B5236; cursor: pointer;
    transition: all 0.28s ease;
    white-space: nowrap;
  }
  .pfr-period-btn:hover { background: rgba(212,160,23,0.1); border-color: rgba(212,160,23,0.35); color: #B87333; }
  .pfr-period-btn.active {
    background: linear-gradient(135deg, #D4A017, #FF8C00);
    border-color: transparent; color: white; font-weight: 600;
    box-shadow: 0 3px 10px rgba(212,160,23,0.35);
  }
  .pfr-date-input {
    padding: 7px 12px; border-radius: 10px;
    border: 1.5px solid rgba(212,160,23,0.22);
    background: rgba(255,252,245,0.8);
    font-family: 'Inter', sans-serif; font-size: 12.5px; color: #1F1408;
    outline: none; transition: border-color 0.25s;
  }
  .pfr-date-input:focus { border-color: rgba(212,160,23,0.55); box-shadow: 0 0 0 3px rgba(212,160,23,0.1); }

  [data-bs-theme="dark"] .pfr-filter-bar { border-bottom-color: rgba(212,160,23,0.08); }
  [data-bs-theme="dark"] .pfr-filter-label { color: rgba(255,248,220,0.4); }
  [data-bs-theme="dark"] .pfr-period-btn { color: rgba(255,248,220,0.5); border-color: rgba(212,160,23,0.15); }
  [data-bs-theme="dark"] .pfr-period-btn:hover { color: rgba(255,248,220,0.85); }
  [data-bs-theme="dark"] .pfr-date-input { background: rgba(255,255,255,0.05); border-color: rgba(212,160,23,0.18); color: rgba(255,248,220,0.85); }

  /* ── Preview stat cards ── */
  .pfr-stat-card {
    border-radius: 16px;
    border: 1px solid rgba(212,160,23,0.14);
    background: rgba(255,255,255,0.78);
    backdrop-filter: blur(12px);
    padding: 16px;
    display: flex; align-items: center; gap: 14px;
    transition: all 0.4s cubic-bezier(0.16,1,0.3,1);
    overflow: hidden; position: relative;
  }
  .pfr-stat-card:hover { transform: translateY(-4px); box-shadow: 0 12px 32px rgba(184,115,51,0.12); border-color: rgba(212,160,23,0.28); }
  .pfr-stat-card::before {
    content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
  }
  .pfr-stat-icon { width: 44px; height: 44px; border-radius: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: transform 0.3s ease; }
  .pfr-stat-card:hover .pfr-stat-icon { transform: scale(1.1) rotate(-4deg); }
  .pfr-stat-label { font-size: 11px; font-weight: 600; color: #8B7355; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 3px; }
  .pfr-stat-value { font-size: 1.3rem; font-weight: 700; color: #1F1408; letter-spacing: -0.03em; line-height: 1; }

  [data-bs-theme="dark"] .pfr-stat-card { background: rgba(255,255,255,0.04); border-color: rgba(212,160,23,0.1); }
  [data-bs-theme="dark"] .pfr-stat-label { color: rgba(255,248,220,0.4); }
  [data-bs-theme="dark"] .pfr-stat-value { color: rgba(255,248,220,0.9); }

  /* ── Generate panel ── */
  .pfr-generate-panel {
    padding: 20px 22px;
    display: flex; align-items: center; gap: 14px; flex-wrap: wrap;
    border-top: 1px solid rgba(212,160,23,0.1);
  }
  .pfr-format-btn {
    display: flex; align-items: center; gap: 8px;
    padding: 10px 18px; border-radius: 12px;
    border: 1.5px solid rgba(212,160,23,0.22);
    background: rgba(255,252,245,0.7);
    font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 500;
    color: #6B5236; cursor: pointer;
    transition: all 0.3s ease;
  }
  .pfr-format-btn:hover { background: rgba(212,160,23,0.1); border-color: rgba(212,160,23,0.35); color: #B87333; }
  .pfr-format-btn.selected {
    background: linear-gradient(135deg, rgba(212,160,23,0.18), rgba(255,140,0,0.12));
    border-color: rgba(212,160,23,0.45); color: #8B6914; font-weight: 600;
  }
  .pfr-generate-btn {
    display: flex; align-items: center; gap: 9px;
    padding: 11px 24px; border-radius: 13px; border: none;
    background: linear-gradient(135deg, #D4A017 0%, #FF8C00 55%, #B87333 100%);
    color: white; font-family: 'Inter', sans-serif; font-size: 14px; font-weight: 700;
    cursor: pointer; transition: all 0.4s cubic-bezier(0.16,1,0.3,1);
    box-shadow: 0 5px 16px rgba(212,160,23,0.35);
    position: relative; overflow: hidden;
  }
  .pfr-generate-btn::before {
    content: ''; position: absolute; top: 0; left: -100%; width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent);
    transition: left 0.7s ease;
  }
  .pfr-generate-btn:hover:not(:disabled)::before { left: 100%; }
  .pfr-generate-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 10px 28px rgba(212,160,23,0.45); }
  .pfr-generate-btn:disabled { opacity: 0.65; cursor: not-allowed; }

  [data-bs-theme="dark"] .pfr-generate-panel { border-top-color: rgba(212,160,23,0.08); }
  [data-bs-theme="dark"] .pfr-format-btn { background: rgba(255,255,255,0.04); border-color: rgba(212,160,23,0.15); color: rgba(255,248,220,0.5); }
  [data-bs-theme="dark"] .pfr-format-btn:hover { color: rgba(255,248,220,0.85); }
  [data-bs-theme="dark"] .pfr-format-btn.selected { color: #FFD97A; }

  /* ── Report history table ── */
  .pfr-table-wrap { overflow-x: auto; }
  .pfr-table {
    width: 100%; border-collapse: collapse;
    font-size: 13.5px;
  }
  .pfr-table thead th {
    padding: 12px 16px; font-size: 11px; font-weight: 700;
    color: #8B7355; text-transform: uppercase; letter-spacing: 0.5px;
    background: rgba(212,160,23,0.06); border-bottom: 1px solid rgba(212,160,23,0.12);
    white-space: nowrap;
  }
  .pfr-table tbody tr { border-bottom: 1px solid rgba(212,160,23,0.07); transition: background 0.2s; }
  .pfr-table tbody tr:last-child { border-bottom: none; }
  .pfr-table tbody tr:hover { background: rgba(212,160,23,0.04); }
  .pfr-table tbody td { padding: 13px 16px; color: #1F1408; vertical-align: middle; }

  [data-bs-theme="dark"] .pfr-table thead th { background: rgba(212,160,23,0.08); color: rgba(255,248,220,0.4); border-bottom-color: rgba(212,160,23,0.1); }
  [data-bs-theme="dark"] .pfr-table tbody tr { border-bottom-color: rgba(212,160,23,0.06); }
  [data-bs-theme="dark"] .pfr-table tbody tr:hover { background: rgba(212,160,23,0.05); }
  [data-bs-theme="dark"] .pfr-table tbody td { color: rgba(255,248,220,0.8); }

  /* ── Badges ── */
  .pfr-badge {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 4px 10px; border-radius: 999px;
    font-size: 11.5px; font-weight: 600;
  }
  .pfr-badge-ready    { background: rgba(74,222,128,0.12);   color: #16a34a; border: 1px solid rgba(74,222,128,0.25); }
  .pfr-badge-error    { background: rgba(239,68,68,0.12);    color: #ef4444; border: 1px solid rgba(239,68,68,0.25); }
  .pfr-badge-gen      { background: rgba(212,160,23,0.12);   color: #8B6914; border: 1px solid rgba(212,160,23,0.25); }
  .pfr-badge-pdf      { background: rgba(239,68,68,0.1);     color: #ef4444; }
  .pfr-badge-excel    { background: rgba(74,222,128,0.1);    color: #16a34a; }
  .pfr-badge-csv      { background: rgba(212,160,23,0.1);    color: #8B6914; }

  /* ── Download button ── */
  .pfr-dl-btn {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 7px 14px; border-radius: 10px;
    border: 1.5px solid rgba(212,160,23,0.25);
    background: rgba(212,160,23,0.08);
    color: #8B6914; font-family: 'Inter', sans-serif; font-size: 12.5px; font-weight: 600;
    cursor: pointer; transition: all 0.3s ease;
  }
  .pfr-dl-btn:hover { background: rgba(212,160,23,0.16); border-color: rgba(212,160,23,0.4); transform: translateY(-1px); }
  .pfr-dl-btn:disabled { opacity: 0.4; cursor: not-allowed; }

  /* ── Empty / loading states ── */
  .pfr-empty { display: flex; flex-direction: column; align-items: center; padding: 52px 24px; text-align: center; color: #B8A080; }
  .pfr-empty i { font-size: 2.2rem; opacity: 0.22; margin-bottom: 12px; }
  .pfr-empty p { font-size: 14px; margin: 0; font-weight: 500; }
  .pfr-empty small { font-size: 12.5px; color: #C4AA88; }

  .pfr-spinner { width: 24px; height: 24px; border: 2.5px solid rgba(212,160,23,0.2); border-top-color: #D4A017; border-radius: 50%; animation: pfrspin 0.8s linear infinite; }
  @keyframes pfrspin { to { transform: rotate(360deg); } }

  /* Shimmer for preview */
  .pfr-shimmer {
    background: linear-gradient(90deg, #f0ebe1 25%, #f9f5ee 50%, #f0ebe1 75%);
    background-size: 200% 100%; border-radius: 8px;
    animation: pfrshim 1.5s ease-in-out infinite;
  }
  @keyframes pfrshim { from { background-position: 200% 0; } to { background-position: -200% 0; } }
  [data-bs-theme="dark"] .pfr-shimmer {
    background: linear-gradient(90deg, #1A0E00 25%, #241400 50%, #1A0E00 75%);
    background-size: 200% 100%;
  }
`;

// ── Constants ───────────────────────────────────────────────────────────────
const REPORT_TYPES = [
  { key: 'platform_companies',     label: 'Company Report',      icon: 'fa-building',      desc: 'Company registrations, status distribution & history' },
  { key: 'platform_subscriptions', label: 'Subscription Report', icon: 'fa-credit-card',   desc: 'Subscription plans, status & plan popularity' },
  { key: 'platform_payments',      label: 'Payment Report',      icon: 'fa-money-bill',    desc: 'Payment history, status & method breakdown' },
  { key: 'platform_revenue',       label: 'Revenue Report',      icon: 'fa-chart-bar',     desc: 'Monthly revenue, plan revenue & growth trends' },
  { key: 'platform_summary',       label: 'Executive Summary',   icon: 'fa-file-lines',    desc: 'Complete platform overview — all metrics combined' },
];

const PERIODS = [
  { key: 'today',   label: 'Today' },
  { key: 'week',    label: 'This Week' },
  { key: 'month',   label: 'This Month' },
  { key: 'quarter', label: 'This Quarter' },
  { key: 'year',    label: 'This Year' },
  { key: 'custom',  label: 'Custom' },
];

const FORMATS = [
  { key: 'pdf',   label: 'PDF',   icon: 'fa-file-pdf',   color: '#ef4444' },
  { key: 'excel', label: 'Excel', icon: 'fa-file-excel',  color: '#16a34a' },
  { key: 'csv',   label: 'CSV',   icon: 'fa-file-csv',   color: '#B87333' },
];

// ── Helper: get period dates ────────────────────────────────────────────────
const getPeriodDates = (period) => {
  const today = new Date();
  const fmt = (d) => d.toISOString().split('T')[0];
  if (period === 'today')   return { from: fmt(today), to: fmt(today) };
  if (period === 'week') {
    const start = new Date(today); start.setDate(today.getDate() - today.getDay());
    return { from: fmt(start), to: fmt(today) };
  }
  if (period === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { from: fmt(start), to: fmt(today) };
  }
  if (period === 'quarter') {
    const qStart = Math.floor(today.getMonth() / 3) * 3;
    const start = new Date(today.getFullYear(), qStart, 1);
    return { from: fmt(start), to: fmt(today) };
  }
  if (period === 'year') {
    return { from: fmt(new Date(today.getFullYear(), 0, 1)), to: fmt(today) };
  }
  return { from: fmt(today), to: fmt(today) };
};

// ── Main Component ──────────────────────────────────────────────────────────
const PlatformReports = () => {
  const { API_URL } = useAuth();
  const { darkMode } = useTheme();

  const [activeType, setActiveType]   = useState(REPORT_TYPES[0].key);
  const [period, setPeriod]           = useState('month');
  const [dateFrom, setDateFrom]       = useState('');
  const [dateTo, setDateTo]           = useState('');
  const [format, setFormat]           = useState('pdf');
  const [reportName, setReportName]   = useState('');
  const [generating, setGenerating]   = useState(false);
  const [previewStats, setPreviewStats] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [history, setHistory]         = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  // Compute date range from period choice
  const effectiveDates = period === 'custom'
    ? { from: dateFrom, to: dateTo }
    : getPeriodDates(period);

  // ── Fetch preview stats ──────────────────────────────────────────────────
  const fetchPreview = useCallback(async () => {
    if (period === 'custom' && (!dateFrom || !dateTo)) return;
    setPreviewLoading(true);
    try {
      const params = new URLSearchParams({
        report_type: activeType,
        period,
        date_from: effectiveDates.from,
        date_to:   effectiveDates.to,
      });
      const res = await axios.get(`${API_URL}/reports/reports/platform-stats/?${params}`);
      setPreviewStats(res.data?.stats || []);
    } catch (e) {
      setPreviewStats([]);
    } finally {
      setPreviewLoading(false);
    }
  }, [API_URL, activeType, period, dateFrom, dateTo]);

  // ── Fetch report history ─────────────────────────────────────────────────
  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await axios.get(`${API_URL}/reports/reports/?scope=platform&ordering=-report_date`);
      setHistory(res.data?.results || res.data || []);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // eslint-disable-next-line
  }, [API_URL]);

  useEffect(() => { fetchPreview(); }, [fetchPreview]);
  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  // Auto-name the report
  useEffect(() => {
    const type = REPORT_TYPES.find(t => t.key === activeType);
    const periodLabel = PERIODS.find(p => p.key === period)?.label || period;
    if (type) {
      setReportName(`${type.label} — ${periodLabel}`);
    }
  }, [activeType, period]);

  // ── Generate report ──────────────────────────────────────────────────────
  const handleGenerate = async () => {
    if (!reportName.trim()) { toast.error('Please enter a report name'); return; }
    if (period === 'custom' && (!dateFrom || !dateTo)) {
      toast.error('Please select a custom date range'); return;
    }
    setGenerating(true);
    try {
      await axios.post(`${API_URL}/reports/reports/`, {
        name:         reportName,
        report_type:  activeType,
        format:       format,
        period:       period,
        period_start: effectiveDates.from,
        period_end:   effectiveDates.to,
        description:  REPORT_TYPES.find(t => t.key === activeType)?.desc || '',
      });
      toast.success('Report generated successfully!');
      fetchHistory();
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Failed to generate report');
    } finally {
      setGenerating(false);
    }
  };

  // ── Download report ──────────────────────────────────────────────────────
  const handleDownload = async (report) => {
    try {
      const res = await axios.get(
        `${API_URL}/reports/reports/${report.id}/download/`,
        { responseType: 'blob' }
      );
      const extMap = { pdf: 'pdf', excel: 'xlsx', csv: 'csv' };
      const ext = extMap[report.format] || report.format;
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${report.name.replace(/[^a-z0-9]/gi, '_')}.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Download failed. Please try again.');
    }
  };

  const activeTypeMeta = REPORT_TYPES.find(t => t.key === activeType);

  return (
    <div className="pfr-page pb-5">
      <style>{styles}</style>

      {/* ── Hero Banner ─────────────────────────────────────────── */}
      <div className="pfr-hero">
        <div className="pfr-hero-grid" />
        <div className="pfr-hero-orb" />
        <div className="position-relative" style={{ zIndex: 2 }}>
          <p style={{ fontSize: '11px', color: 'rgba(255,248,220,0.4)', fontWeight: 600, letterSpacing: '1.2px', textTransform: 'uppercase', marginBottom: '6px' }}>
            PLATFORM OWNER · REPORTING CENTRE
          </p>
          <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: '1.7rem', fontWeight: 700, color: '#FFF8DC', letterSpacing: '-0.02em', marginBottom: '6px' }}>
            Platform Reports
          </h1>
          <p style={{ color: 'rgba(255,248,220,0.5)', fontSize: '14px', marginBottom: '20px' }}>
            Generate professional reports for companies, subscriptions, payments, and revenue from real database data.
          </p>
          <div className="d-flex gap-3 flex-wrap">
            {[
              { icon: 'fa-file-pdf',   label: 'PDF Export' },
              { icon: 'fa-file-excel', label: 'Excel Export' },
              { icon: 'fa-file-csv',   label: 'CSV Export' },
            ].map((f, i) => (
              <div key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '7px 14px', borderRadius: '999px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(212,160,23,0.25)', fontSize: '12.5px', fontWeight: 600, color: 'rgba(255,248,220,0.8)' }}>
                <i className={`fa-solid ${f.icon}`} style={{ color: '#FFD97A' }} />
                {f.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Report Builder ───────────────────────────────────────── */}
      <div className="pfr-card mb-4">
        {/* Report type tabs */}
        <div className="pfr-tab-bar">
          {REPORT_TYPES.map(rt => (
            <button
              key={rt.key}
              className={`pfr-tab${activeType === rt.key ? ' active' : ''}`}
              onClick={() => setActiveType(rt.key)}
            >
              <i className={`fa-solid ${rt.icon} pfr-tab-icon`} />
              {rt.label}
            </button>
          ))}
        </div>

        {/* Date filter bar */}
        <div className="pfr-filter-bar">
          <span className="pfr-filter-label">Period</span>
          {PERIODS.map(p => (
            <button
              key={p.key}
              className={`pfr-period-btn${period === p.key ? ' active' : ''}`}
              onClick={() => setPeriod(p.key)}
            >
              {p.label}
            </button>
          ))}
          {period === 'custom' && (
            <>
              <input type="date" className="pfr-date-input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} max={dateTo || undefined} aria-label="From date" />
              <span style={{ color: '#B8A080', fontSize: '12px' }}>to</span>
              <input type="date" className="pfr-date-input" value={dateTo} onChange={e => setDateTo(e.target.value)} min={dateFrom || undefined} aria-label="To date" />
            </>
          )}
        </div>

        {/* Live Preview Stats */}
        <div style={{ padding: '18px 22px', borderBottom: '1px solid rgba(212,160,23,0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <div style={{ width: '4px', height: '18px', borderRadius: '2px', background: 'linear-gradient(180deg, #D4A017, #FF8C00)' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'rgba(255,248,220,0.85)' : '#1F1408' }}>
              Live Data Preview
            </span>
            <span style={{ fontSize: '11.5px', color: '#B8A080', marginLeft: '4px' }}>
              {activeTypeMeta?.desc}
            </span>
          </div>

          <div className="row g-3">
            {previewLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div className="col-xl-2 col-lg-4 col-md-4 col-6" key={i}>
                  <div className="pfr-stat-card">
                    <div className="pfr-shimmer" style={{ width: '44px', height: '44px', borderRadius: '13px', flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div className="pfr-shimmer" style={{ height: '10px', width: '70%', marginBottom: '8px' }} />
                      <div className="pfr-shimmer" style={{ height: '22px', width: '50%' }} />
                    </div>
                  </div>
                </div>
              ))
            ) : previewStats.length > 0 ? (
              previewStats.map((s, i) => (
                <div className="col-xl-2 col-lg-4 col-md-4 col-6" key={i}>
                  <div className="pfr-stat-card" style={{ '--accent': s.color }}>
                    <style>{`.pfr-stat-card:nth-child(${i+1})::before { background: linear-gradient(90deg, ${s.color}, ${s.color}88); }`}</style>
                    <div className="pfr-stat-icon" style={{ background: s.color + '18', color: s.color }}>
                      <i className={`fa-solid ${s.icon}`} style={{ fontSize: '17px' }} />
                    </div>
                    <div className="flex-grow-1 min-w-0">
                      <div className="pfr-stat-label">{s.label}</div>
                      <div className="pfr-stat-value">{s.value}</div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-12">
                <div style={{ padding: '20px', textAlign: 'center', color: '#B8A080', fontSize: '14px' }}>
                  <i className="fa-solid fa-chart-bar me-2" style={{ opacity: 0.3 }} />
                  No preview data available for this period.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Report name input + Generate panel */}
        <div className="pfr-generate-panel">
          <div style={{ flex: 1, minWidth: '200px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: darkMode ? 'rgba(255,248,220,0.45)' : '#8B7355', letterSpacing: '0.3px', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>
              Report Name
            </label>
            <input
              type="text"
              value={reportName}
              onChange={e => setReportName(e.target.value)}
              placeholder="Enter a report name..."
              style={{
                width: '100%', padding: '10px 14px', borderRadius: '12px',
                border: `1.5px solid rgba(212,160,23,${darkMode ? '0.18' : '0.25'})`,
                background: darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(255,252,245,0.8)',
                fontFamily: "'Inter', sans-serif", fontSize: '13.5px',
                color: darkMode ? 'rgba(255,248,220,0.85)' : '#1F1408',
                outline: 'none',
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: darkMode ? 'rgba(255,248,220,0.45)' : '#8B7355', letterSpacing: '0.3px', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>
              Export Format
            </label>
            <div className="d-flex gap-2">
              {FORMATS.map(f => (
                <button
                  key={f.key}
                  className={`pfr-format-btn${format === f.key ? ' selected' : ''}`}
                  onClick={() => setFormat(f.key)}
                >
                  <i className={`fa-solid ${f.icon}`} style={{ color: format === f.key ? f.color : 'inherit', fontSize: '14px' }} />
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button
              className="pfr-generate-btn"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? (
                <><span className="pfr-spinner" style={{ width: '16px', height: '16px', borderWidth: '2px', borderColor: 'rgba(255,255,255,0.3)', borderTopColor: 'white' }} /> Generating…</>
              ) : (
                <><i className="fa-solid fa-file-arrow-down" /> Generate Report</>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Report History ───────────────────────────────────────── */}
      <div className="pfr-card">
        <div className="pfr-card-header">
          <div>
            <div className="pfr-card-title">
              <i className="fa-solid fa-clock-rotate-left" style={{ color: '#B87333' }} />
              Report History
            </div>
            <div className="pfr-card-subtitle">All platform reports generated — click to download</div>
          </div>
          <button
            onClick={fetchHistory}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#B87333', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <i className="fa-solid fa-rotate" />
            Refresh
          </button>
        </div>

        {historyLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px' }}>
            <div className="pfr-spinner" style={{ width: '32px', height: '32px' }} />
          </div>
        ) : history.length === 0 ? (
          <div className="pfr-empty">
            <i className="fa-solid fa-file-lines" />
            <p>No platform reports generated yet</p>
            <small>Use the builder above to generate your first report</small>
          </div>
        ) : (
          <div className="pfr-table-wrap">
            <table className="pfr-table">
              <thead>
                <tr>
                  <th>Report Name</th>
                  <th>Type</th>
                  <th>Format</th>
                  <th>Period</th>
                  <th>Status</th>
                  <th>Generated</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {history.map(report => (
                  <tr key={report.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: darkMode ? 'rgba(255,248,220,0.9)' : '#1F1408', fontSize: '13.5px' }}>
                        {report.name}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#B8A080', marginTop: '2px' }}>
                        {report.period_start} — {report.period_end}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: '12.5px', color: '#6B5236' }}>
                        {report.report_type_display || report.report_type}
                      </span>
                    </td>
                    <td>
                      <span className={`pfr-badge pfr-badge-${report.format}`}>
                        <i className={`fa-solid fa-file-${report.format === 'excel' ? 'excel' : report.format === 'csv' ? 'csv' : 'pdf'}`} />
                        {(report.format || '').toUpperCase()}
                      </span>
                    </td>
                    <td style={{ fontSize: '12.5px', color: '#8B7355' }}>
                      {PERIODS.find(p => p.key === report.period)?.label || report.period}
                    </td>
                    <td>
                      <span className={`pfr-badge pfr-badge-${report.status === 'ready' ? 'ready' : report.status === 'error' ? 'error' : 'gen'}`}>
                        {report.status === 'ready' ? <><i className="fa-solid fa-check" /> Ready</> :
                         report.status === 'error' ? <><i className="fa-solid fa-xmark" /> Error</> :
                         <><span className="pfr-spinner" style={{ width: '10px', height: '10px', borderWidth: '2px' }} /> Generating</>}
                      </span>
                    </td>
                    <td style={{ fontSize: '12px', color: '#B8A080', whiteSpace: 'nowrap' }}>
                      {new Date(report.report_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td>
                      <button
                        className="pfr-dl-btn"
                        onClick={() => handleDownload(report)}
                        disabled={report.status !== 'ready'}
                        title={report.status !== 'ready' ? 'Report not ready' : 'Download'}
                      >
                        <i className="fa-solid fa-download" />
                        Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlatformReports;
