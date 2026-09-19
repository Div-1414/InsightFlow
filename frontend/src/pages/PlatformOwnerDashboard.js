import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import {
  ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts';

// ── Custom Tooltip for charts ─────────────────────────────────────
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const isDark = document.body.getAttribute('data-bs-theme') === 'dark';
  return (
    <div style={{
      background: isDark ? 'rgba(18,10,0,0.95)' : 'rgba(255,252,245,0.95)',
      backdropFilter: 'blur(16px)',
      border: isDark ? '1px solid rgba(212,160,23,0.18)' : '1px solid rgba(212,160,23,0.2)',
      borderRadius: '14px',
      padding: '12px 16px',
      boxShadow: isDark ? '0 8px 28px rgba(0,0,0,0.45)' : '0 8px 28px rgba(184,115,51,0.18)',
      fontFamily: "'Inter', sans-serif",
      fontSize: '13px',
    }}>
      <div style={{ color: isDark ? 'rgba(255,248,220,0.4)' : '#8B7355', fontWeight: 600, marginBottom: '6px', fontSize: '12px' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: p.color, display: 'inline-block' }} />
          <span style={{ color: isDark ? 'rgba(255,248,220,0.75)' : '#4A3928', fontWeight: 500 }}>{p.name}:</span>
          <span>{p.name?.includes('Revenue') ? `₹${Number(p.value).toLocaleString()}` : p.value}</span>
        </div>
      ))}
    </div>
  );
};


const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap');

  .pf-dash {
    font-family: 'Inter', system-ui, sans-serif;
    color: #1F1408;
  }

  /* ─── Hero Banner ─────────────────────────────────────────── */
  .pf-hero-banner {
    border-radius: 24px;
    background: linear-gradient(135deg, #1A1000 0%, #2D1A00 45%, #3D2200 100%);
    padding: 32px;
    margin-bottom: 28px;
    position: relative;
    overflow: hidden;
    border: 1px solid rgba(212,160,23,0.2);
    box-shadow: 0 8px 32px rgba(26,16,0,0.2);
  }
  .pf-hero-grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(212,160,23,0.07) 1px, transparent 1px),
      linear-gradient(90deg, rgba(212,160,23,0.07) 1px, transparent 1px);
    background-size: 44px 44px;
    mask-image: radial-gradient(ellipse at 30% 50%, black 15%, transparent 70%);
    -webkit-mask-image: radial-gradient(ellipse at 30% 50%, black 15%, transparent 70%);
    pointer-events: none;
  }
  .pf-hero-orb1 {
    position: absolute; top: -60px; right: -60px;
    width: 220px; height: 220px;
    background: radial-gradient(circle, rgba(212,160,23,0.25) 0%, transparent 70%);
    pointer-events: none;
    animation: heroOrb 10s ease-in-out infinite;
  }
  .pf-hero-orb2 {
    position: absolute; bottom: -40px; right: 100px;
    width: 160px; height: 160px;
    background: radial-gradient(circle, rgba(255,140,0,0.15) 0%, transparent 70%);
    pointer-events: none;
    animation: heroOrb 14s ease-in-out infinite reverse;
  }
  @keyframes heroOrb {
    0%,100% { transform: scale(1) translate(0,0); }
    50%      { transform: scale(1.15) translate(-10px, 10px); }
  }

  .pf-hero-title {
    font-family: 'Fraunces', serif;
    font-size: 1.8rem;
    font-weight: 700;
    color: #FFF8DC;
    letter-spacing: -0.02em;
    margin-bottom: 4px;
  }
  .pf-hero-sub { color: rgba(255,248,220,0.55); font-size: 14.5px; }

  .pf-hero-chip {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 8px 16px;
    border-radius: 999px;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(212,160,23,0.25);
    font-size: 13px; font-weight: 600;
    color: rgba(255,248,220,0.85);
    backdrop-filter: blur(10px);
    transition: all 0.3s ease;
  }
  .pf-hero-chip:hover {
    background: rgba(212,160,23,0.15);
    border-color: rgba(212,160,23,0.45);
    transform: translateY(-1px);
  }

  .pf-hero-btn {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 9px 18px;
    border-radius: 12px;
    border: none;
    background: linear-gradient(135deg, #D4A017, #FF8C00);
    color: white; font-size: 13.5px; font-weight: 700;
    cursor: pointer;
    transition: all 0.4s cubic-bezier(0.16,1,0.3,1);
    box-shadow: 0 4px 14px rgba(212,160,23,0.4);
    white-space: nowrap;
    font-family: 'Inter', sans-serif;
  }
  .pf-hero-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(212,160,23,0.5); }

  .pf-hero-btn-ghost {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 9px 18px;
    border-radius: 12px;
    border: 1px solid rgba(212,160,23,0.3);
    background: rgba(255,255,255,0.08);
    color: rgba(255,248,220,0.8); font-size: 13.5px; font-weight: 600;
    cursor: pointer;
    transition: all 0.35s ease;
    white-space: nowrap;
    font-family: 'Inter', sans-serif;
  }
  .pf-hero-btn-ghost:hover { background: rgba(255,255,255,0.14); border-color: rgba(212,160,23,0.5); }

  /* ─── Section Cards ───────────────────────────────────────── */
  .pf-card {
    background: rgba(255,255,255,0.78);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid rgba(212,160,23,0.14);
    border-radius: 20px;
    box-shadow: 0 2px 12px rgba(184,115,51,0.06), 0 1px 4px rgba(0,0,0,0.03);
    height: 100%;
    transition: box-shadow 0.4s ease, border-color 0.4s ease;
    overflow: hidden;
  }
  .pf-card:hover {
    box-shadow: 0 8px 28px rgba(184,115,51,0.1);
    border-color: rgba(212,160,23,0.24);
  }

  .pf-card-header {
    padding: 18px 22px 14px;
    border-bottom: 1px solid rgba(212,160,23,0.1);
    display: flex; align-items: center; justify-content: space-between;
    background: transparent;
  }
  .pf-card-title {
    font-size: 15px; font-weight: 700;
    color: #1F1408;
    display: flex; align-items: center; gap: 8px;
  }
  .pf-card-subtitle { font-size: 12px; color: #B8A080; margin-top: 2px; }

  .pf-badge {
    display: inline-flex; align-items: center;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 11.5px; font-weight: 600;
    border: 1px solid rgba(212,160,23,0.2);
    background: rgba(212,160,23,0.1);
    color: #8B6914;
  }

  /* ─── Pending Actions List ─────────────────────────────────── */
  .pf-action-item {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px 22px;
    border-bottom: 1px solid rgba(212,160,23,0.07);
    cursor: pointer;
    transition: background 0.25s ease;
  }
  .pf-action-item:last-child { border-bottom: none; }
  .pf-action-item:hover { background: rgba(212,160,23,0.05); }

  .pf-action-icon {
    width: 40px; height: 40px;
    border-radius: 12px;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
    transition: transform 0.3s ease;
  }
  .pf-action-item:hover .pf-action-icon { transform: scale(1.08); }

  .pf-count-badge {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 32px; height: 26px;
    padding: 0 8px;
    border-radius: 999px;
    font-size: 12px; font-weight: 700;
    color: white;
  }

  /* ─── Platform Stats Grid ──────────────────────────────────── */
  .pf-platform-stat {
    padding: 16px;
    border-radius: 16px;
    display: flex; align-items: center; gap: 12px;
    transition: all 0.35s cubic-bezier(0.16,1,0.3,1);
    border: 1px solid transparent;
  }
  .pf-platform-stat:hover {
    transform: translateY(-3px);
    border-color: rgba(212,160,23,0.2);
    box-shadow: 0 8px 24px rgba(184,115,51,0.08);
  }

  .pf-platform-stat-icon {
    width: 44px; height: 44px;
    border-radius: 13px;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
    color: white;
    transition: transform 0.3s ease;
  }
  .pf-platform-stat:hover .pf-platform-stat-icon { transform: scale(1.1) rotate(-4deg); }

  /* ─── Activity Feed ────────────────────────────────────────── */
  .pf-activity-item {
    display: flex; align-items: center; gap: 14px;
    padding: 13px 22px;
    border-bottom: 1px solid rgba(212,160,23,0.07);
    transition: background 0.2s ease;
  }
  .pf-activity-item:last-child { border-bottom: none; }
  .pf-activity-item:hover { background: rgba(212,160,23,0.04); }

  .pf-activity-dot {
    width: 36px; height: 36px;
    border-radius: 11px;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
    font-size: 13px;
  }

  /* ─── Empty state ──────────────────────────────────────────── */
  .pf-empty {
    display: flex; flex-direction: column; align-items: center;
    justify-content: center; padding: 48px 24px; text-align: center;
    color: #B8A080;
  }
  .pf-empty i { font-size: 2.5rem; opacity: 0.25; margin-bottom: 12px; display: block; }
  .pf-empty p { font-size: 14px; margin: 0; }
  .pf-empty small { font-size: 12.5px; color: #C4AA88; }

  /* ─── Inline spinner ───────────────────────────────────────── */
  .pf-spinner-center {
    display: flex; align-items: center; justify-content: center;
  }
  .pf-spinner {
    width: 28px; height: 28px;
    border: 3px solid rgba(212,160,23,0.2);
    border-top-color: #D4A017;
    border-radius: 50%;
    animation: pf-spin 0.8s linear infinite;
  }
  @keyframes pf-spin { to { transform: rotate(360deg); } }

  /* ─── Quick action buttons ─────────────────────────────────── */
  .pf-quick-btn {
    display: inline-flex; align-items: center; gap: 7px;
    padding: 8px 15px;
    border-radius: 10px; border: none;
    font-family: 'Inter', sans-serif;
    font-size: 12.5px; font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
  }
  .pf-quick-btn:hover { transform: translateY(-1px); }

  /* ── Dark mode overrides ── */
  [data-bs-theme="dark"] .pf-dash { color: rgba(255,248,220,0.9); }

  [data-bs-theme="dark"] .pf-card {
    background: rgba(255,255,255,0.04) !important;
    border-color: rgba(212,160,23,0.12) !important;
    box-shadow: 0 2px 16px rgba(0,0,0,0.25) !important;
  }
  [data-bs-theme="dark"] .pf-card:hover {
    box-shadow: 0 10px 32px rgba(0,0,0,0.38) !important;
    border-color: rgba(212,160,23,0.2) !important;
  }
  [data-bs-theme="dark"] .pf-card-header {
    border-bottom-color: rgba(212,160,23,0.08) !important;
  }
  [data-bs-theme="dark"] .pf-card-title { color: rgba(255,248,220,0.9); }
  [data-bs-theme="dark"] .pf-card-subtitle { color: rgba(255,248,220,0.32); }

  [data-bs-theme="dark"] .pf-badge {
    background: rgba(212,160,23,0.14);
    border-color: rgba(212,160,23,0.22);
    color: #FFD97A;
  }

  [data-bs-theme="dark"] .pf-action-item {
    border-bottom-color: rgba(212,160,23,0.06);
  }
  [data-bs-theme="dark"] .pf-action-item:hover { background: rgba(212,160,23,0.06); }

  [data-bs-theme="dark"] .pf-activity-item {
    border-bottom-color: rgba(212,160,23,0.06);
  }
  [data-bs-theme="dark"] .pf-activity-item:hover { background: rgba(212,160,23,0.05); }

  [data-bs-theme="dark"] .pf-empty { color: rgba(255,248,220,0.3); }
  [data-bs-theme="dark"] .pf-empty small { color: rgba(255,248,220,0.22); }

  [data-bs-theme="dark"] .pf-platform-stat:hover {
    border-color: rgba(212,160,23,0.18);
    box-shadow: 0 8px 24px rgba(0,0,0,0.3);
    background: rgba(212,160,23,0.04);
  }
`;


const PlatformOwnerDashboard = () => {
  const { API_URL, user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState([]);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/accounts/dashboard/`);
      setStats(res.data || {});
      setActivities(res.data?.recent_activities || []);
    } catch (error) {
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // KPI cards — all values from database via stats
  const kpis = [
    { title: 'Total Companies', value: stats?.total_companies ?? 0,    icon: 'fa-building',     color: '#B87333', bgColor: 'rgba(212,160,23,0.12)' },
    { title: 'Active Companies', value: stats?.active_companies ?? 0,  icon: 'fa-check-circle', color: '#16a34a', bgColor: 'rgba(74,222,128,0.12)' },
    { title: 'Trial',            value: stats?.trial_companies ?? 0,   icon: 'fa-clock',        color: '#D4A017', bgColor: 'rgba(212,160,23,0.12)' },
    { title: 'Suspended',        value: stats?.suspended_companies ?? 0, icon: 'fa-pause-circle', color: '#f97316', bgColor: 'rgba(249,115,22,0.12)' },
    { title: 'Blocked',          value: stats?.blocked_companies ?? 0, icon: 'fa-ban',          color: '#ef4444', bgColor: 'rgba(239,68,68,0.12)' },
    { title: 'Active Users',     value: stats?.active_users ?? 0,      icon: 'fa-users',        color: '#B87333', bgColor: 'rgba(139,92,246,0.12)' },
  ];

  // Revenue chart — real monthly data
  const revenueData = stats?.monthly_revenue_chart || [];

  // Subscription type pie — real counts from DB
  const subscriptionPie = [
    { name: 'Inventory Only',  value: stats?.inventory_subscribers ?? 0, color: '#B87333' },
    { name: 'Analytics Only',  value: stats?.analytics_subscribers ?? 0, color: '#D4A017' },
    { name: 'Business Suite',  value: stats?.suite_subscribers ?? 0,     color: '#FF8C00' },
    { name: 'Trial',           value: stats?.trial_companies ?? 0,        color: '#B87333' },
  ];
  const totalPie = subscriptionPie.reduce((a, b) => a + b.value, 0);

  // Pending actions — real counts from DB
  const pendingItems = [
    { label: 'Upgrade Requests', value: stats?.pending_upgrade_requests ?? 0, icon: 'fa-arrow-up',   color: '#D4A017', route: '/platform/upgrade-requests' },
    { label: 'Seat Requests',    value: stats?.pending_seat_requests ?? 0,    icon: 'fa-user-plus',  color: '#B87333', route: '/platform/seat-requests' },
    { label: 'Trial Requests',   value: stats?.pending_trial_requests ?? 0,   icon: 'fa-clock',      color: '#B87333', route: '/platform/trial-requests' },
    { label: 'Support Tickets',  value: stats?.open_support_requests ?? 0,    icon: 'fa-ticket',     color: '#ef4444', route: '/platform/support-tickets' },
    { label: 'Pending Payments', value: stats?.pending_payments ?? 0,         icon: 'fa-money-bill', color: '#16a34a', route: '/platform/payments' },
  ];

  // Platform stats
  const platformStats = [
    { label: 'Emails Sent',      value: stats?.emails_sent ?? 0,             icon: 'fa-envelope',  color: '#B87333' },
    { label: 'Notifications',    value: stats?.notifications ?? 0,           icon: 'fa-bell',      color: '#D4A017' },
    { label: 'Reports Generated',value: stats?.reports_generated ?? 0,       icon: 'fa-file-alt',  color: '#B87333' },
    { label: 'New This Month',   value: stats?.new_companies_this_month ?? 0, icon: 'fa-plus',     color: '#16a34a' },
  ];

  const getActivityIcon = (action = '') => {
    if (action.includes('login')) return 'fa-sign-in-alt';
    if (action.includes('logout')) return 'fa-sign-out-alt';
    if (action.includes('create')) return 'fa-plus';
    if (action.includes('update')) return 'fa-edit';
    if (action.includes('delete')) return 'fa-trash';
    if (action.includes('block')) return 'fa-ban';
    if (action.includes('subscription')) return 'fa-credit-card';
    return 'fa-circle';
  };

  const getActivityColor = (action = '') => {
    if (action.includes('login')) return '#16a34a';
    if (action.includes('logout')) return '#8B7355';
    if (action.includes('create')) return '#B87333';
    if (action.includes('update')) return '#D4A017';
    if (action.includes('delete')) return '#ef4444';
    if (action.includes('block')) return '#ef4444';
    return '#B87333';
  };

  return (
    <div className="pf-dash pb-5">
      <style>{styles}</style>

      {/* ── Hero Banner ──────────────────────────────────────── */}
      <div className="pf-hero-banner">
        <div className="pf-hero-grid" />
        <div className="pf-hero-orb1" />
        <div className="pf-hero-orb2" />

        <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 position-relative" style={{ zIndex: 2 }}>
          <div>
            <p style={{ fontSize: '11.5px', color: 'rgba(255,248,220,0.4)', fontWeight: 600, letterSpacing: '1.2px', textTransform: 'uppercase', marginBottom: '6px' }}>
              PLATFORM CONTROL CENTER
            </p>
            <h1 className="pf-hero-title">Platform Dashboard</h1>
            <p className="pf-hero-sub">
              Welcome back, <strong style={{ color: 'rgba(255,248,220,0.85)' }}>{user?.full_name || user?.first_name || 'Admin'}</strong>. Here's your real-time platform overview.
            </p>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button className="pf-hero-btn" onClick={() => navigate('/platform/companies')}>
              <i className="fa-solid fa-plus" />Add Company
            </button>
            <button className="pf-hero-btn-ghost" onClick={fetchDashboard}>
              <i className="fa-solid fa-rotate" />Refresh
            </button>
          </div>
        </div>

        {/* Quick stats chips */}
        <div className="d-flex gap-3 mt-4 flex-wrap position-relative" style={{ zIndex: 2 }}>
          <div className="pf-hero-chip">
            <i className="fa-solid fa-indian-rupee-sign" style={{ color: '#FFD97A' }} />
            <strong>₹{Number(stats?.monthly_revenue ?? 0).toLocaleString()}</strong>
            <span style={{ opacity: 0.6 }}>this month</span>
          </div>
          <div className="pf-hero-chip">
            <i className="fa-solid fa-credit-card" style={{ color: '#FFD97A' }} />
            <strong>{stats?.active_subscriptions ?? 0}</strong>
            <span style={{ opacity: 0.6 }}>active subscriptions</span>
          </div>
          <div className="pf-hero-chip">
            <i className="fa-solid fa-building" style={{ color: '#FFD97A' }} />
            <strong>{stats?.new_companies_this_month ?? 0}</strong>
            <span style={{ opacity: 0.6 }}>new this month</span>
          </div>
        </div>
      </div>

      {/* ── KPI Cards ─────────────────────────────────────────── */}
      <div className="row g-3 mb-4">
        {kpis.map((kpi, i) => (
          <div className="col-xl-2 col-lg-4 col-md-4 col-sm-6" key={i}>
            <StatCard {...kpi} isLoading={loading} />
          </div>
        ))}
      </div>

      {/* ── Inquiries Premium Widget ─────────────────────────────────────────── */}
      <div className="pf-card mb-4">
        <div className="pf-card-header">
          <div>
            <div className="pf-card-title">
              <i className="fa-solid fa-envelope-open-text" style={{ color: '#D4A017' }} />
              Contact Inquiries
            </div>
            <div className="pf-card-subtitle">Real-time website contact inquiries</div>
          </div>
          <button className="pf-quick-btn" style={{ background: 'rgba(212,160,23,0.12)', color: '#8B6914' }} onClick={() => navigate('/platform/inquiries')}>
            Manage <i className="fa-solid fa-arrow-right" />
          </button>
        </div>
        <div style={{ padding: '20px' }}>
          <div className="row g-4">
            <div className="col-md-3 col-sm-6">
              <div className="pf-platform-stat" style={{ background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                <div className="pf-platform-stat-icon" style={{ background: 'linear-gradient(135deg, #3B82F6, #2563EB)' }}>
                  <i className="fa-solid fa-inbox text-white" />
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#3B82F6', textTransform: 'uppercase', letterSpacing: '0.3px' }}>Total</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#1F1408', lineHeight: 1.1 }}>
                    {loading ? <span className="pf-spinner" style={{ width: '20px', height: '20px' }} /> : stats?.inquiries_total ?? 0}
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-3 col-sm-6">
              <div className="pf-platform-stat" style={{ background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                <div className="pf-platform-stat-icon" style={{ background: 'linear-gradient(135deg, #EF4444, #DC2626)' }}>
                  <i className="fa-solid fa-envelope text-white" />
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#EF4444', textTransform: 'uppercase', letterSpacing: '0.3px' }}>Unread (New)</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#1F1408', lineHeight: 1.1 }}>
                    {loading ? <span className="pf-spinner" style={{ width: '20px', height: '20px' }} /> : stats?.inquiries_unread ?? 0}
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-3 col-sm-6">
              <div className="pf-platform-stat" style={{ background: 'rgba(245, 158, 11, 0.05)', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                <div className="pf-platform-stat-icon" style={{ background: 'linear-gradient(135deg, #F59E0B, #D97706)' }}>
                  <i className="fa-solid fa-spinner text-white" />
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#F59E0B', textTransform: 'uppercase', letterSpacing: '0.3px' }}>In Progress</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#1F1408', lineHeight: 1.1 }}>
                    {loading ? <span className="pf-spinner" style={{ width: '20px', height: '20px' }} /> : stats?.inquiries_in_progress ?? 0}
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-3 col-sm-6">
              <div className="pf-platform-stat" style={{ background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                <div className="pf-platform-stat-icon" style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}>
                  <i className="fa-solid fa-check text-white" />
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#10B981', textTransform: 'uppercase', letterSpacing: '0.3px' }}>Closed</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#1F1408', lineHeight: 1.1 }}>
                    {loading ? <span className="pf-spinner" style={{ width: '20px', height: '20px' }} /> : stats?.inquiries_closed ?? 0}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Charts Row ────────────────────────────────────────── */}
      <div className="row g-4 mb-4">
        {/* Revenue & Growth Chart */}
        <div className="col-lg-8">
          <div className="pf-card">
            <div className="pf-card-header">
              <div>
                <div className="pf-card-title">
                  <i className="fa-solid fa-chart-area" style={{ color: '#B87333' }} />
                  Revenue &amp; Company Growth
                </div>
                <div className="pf-card-subtitle">Last 12 months — live payment data</div>
              </div>
              <span className="pf-badge">
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#D4A017', display: 'inline-block', marginRight: '5px', boxShadow: '0 0 0 3px rgba(212,160,23,0.2)', animation: 'pfpulse2 2s ease-in-out infinite' }} />
                Live
              </span>
            </div>
            <div style={{ padding: '16px 12px 12px' }}>
              {loading ? (
                <div className="pf-spinner-center" style={{ height: 310 }}>
                  <div className="pf-spinner" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={310}>
                  <AreaChart data={revenueData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#D4A017" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#D4A017" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gradCompanies" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#16a34a" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(184,115,51,0.1)" />
                    <XAxis dataKey="month" stroke="#B8A080" fontSize={12} tickLine={false} />
                    <YAxis yAxisId="left"  stroke="#B8A080" fontSize={12} tickLine={false} axisLine={false} tickFormatter={v => `₹${v}`} />
                    <YAxis yAxisId="right" orientation="right" stroke="#B8A080" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area yAxisId="left"  type="monotone" dataKey="revenue"   stroke="#D4A017" strokeWidth={2.5} fill="url(#gradRevenue)"   name="Revenue (₹)" dot={false} activeDot={{ r: 5, fill: '#D4A017' }} />
                    <Area yAxisId="right" type="monotone" dataKey="companies" stroke="#16a34a" strokeWidth={2.5} fill="url(#gradCompanies)" name="New Companies" dot={false} activeDot={{ r: 5, fill: '#16a34a' }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Subscription Pie */}
        <div className="col-lg-4">
          <div className="pf-card">
            <div className="pf-card-header">
              <div>
                <div className="pf-card-title">
                  <i className="fa-solid fa-chart-pie" style={{ color: '#B87333' }} />
                  Subscription Types
                </div>
                <div className="pf-card-subtitle">Active &amp; trial subscriptions</div>
              </div>
            </div>
            <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '280px' }}>
              {loading ? (
                <div className="pf-spinner" />
              ) : totalPie === 0 ? (
                <div className="pf-empty">
                  <i className="fa-solid fa-chart-pie" />
                  <p>No active subscriptions yet</p>
                  <small>Create companies to see distribution</small>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={270}>
                  <PieChart>
                    <Pie
                      data={subscriptionPie.filter(d => d.value > 0)}
                      cx="50%" cy="50%"
                      innerRadius={62} outerRadius={100}
                      paddingAngle={3} dataKey="value"
                    >
                      {subscriptionPie.filter(d => d.value > 0).map((entry, i) => (
                        <Cell key={`cell-${i}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: 'rgba(255,252,245,0.95)',
                        border: '1px solid rgba(212,160,23,0.2)',
                        borderRadius: '14px',
                        boxShadow: '0 8px 28px rgba(184,115,51,0.18)',
                        fontFamily: "'Inter', sans-serif",
                        fontSize: '13px',
                      }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" iconSize={9} wrapperStyle={{ fontSize: '12px', color: '#8B7355' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Pending Actions + Platform Stats ──────────────────── */}
      <div className="row g-4 mb-4">
        {/* Pending Actions */}
        <div className="col-lg-6">
          <div className="pf-card">
            <div className="pf-card-header">
              <div>
                <div className="pf-card-title">
                  <i className="fa-solid fa-bell" style={{ color: '#D4A017' }} />
                  Pending Actions
                </div>
              </div>
              <span className="pf-badge" style={{ background: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.2)', color: '#ef4444' }}>
                {pendingItems.reduce((a, b) => a + b.value, 0)} total
              </span>
            </div>
            <div>
              {pendingItems.map((item, i) => (
                <div key={i} className="pf-action-item" onClick={() => navigate(item.route)}>
                  <div className="d-flex align-items-center gap-3">
                    <div className="pf-action-icon" style={{ background: item.color + '18', color: item.color }}>
                      <i className={`fa-solid ${item.icon}`} />
                    </div>
                    <span style={{ fontWeight: 600, color: '#1F1408', fontSize: '14px' }}>{item.label}</span>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <span className="pf-count-badge" style={{ background: item.color }}>
                      {loading ? '–' : item.value}
                    </span>
                    <i className="fa-solid fa-chevron-right" style={{ fontSize: '11px', color: '#C4AA88' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Platform Activity */}
        <div className="col-lg-6">
          <div className="pf-card">
            <div className="pf-card-header">
              <div>
                <div className="pf-card-title">
                  <i className="fa-solid fa-chart-bar" style={{ color: '#B87333' }} />
                  Platform Activity
                </div>
                <div className="pf-card-subtitle">All-time counts from database</div>
              </div>
            </div>
            <div style={{ padding: '16px' }}>
              <div className="row g-3">
                {platformStats.map((stat, i) => (
                  <div className="col-6" key={i}>
                    <div className="pf-platform-stat" style={{ background: stat.color + '0d' }}>
                      <div className="pf-platform-stat-icon" style={{ background: `linear-gradient(135deg, ${stat.color}, ${stat.color}bb)` }}>
                        <i className={`fa-solid ${stat.icon}`} />
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', fontWeight: 600, color: '#B8A080', textTransform: 'uppercase', letterSpacing: '0.3px' }}>{stat.label}</div>
                        <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#1F1408', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                          {loading ? <span className="pf-spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }} /> : stat.value.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="d-flex gap-2 flex-wrap mt-3">
                <button className="pf-quick-btn" style={{ background: 'rgba(212,160,23,0.12)', color: '#8B6914' }} onClick={() => navigate('/platform/audit-logs')}>
                  <i className="fa-solid fa-history" />Audit Logs
                </button>
                <button className="pf-quick-btn" style={{ background: 'rgba(74,222,128,0.1)', color: '#16a34a' }} onClick={() => navigate('/platform/email-logs')}>
                  <i className="fa-solid fa-envelope" />Email Logs
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Recent Activity ────────────────────────────────────── */}
      <div className="pf-card">
        <div className="pf-card-header">
          <div className="pf-card-title">
            <i className="fa-solid fa-list" style={{ color: '#B87333' }} />
            Recent Activity
          </div>
          <button
            className="pf-quick-btn"
            style={{ background: 'rgba(212,160,23,0.1)', color: '#8B6914' }}
            onClick={() => navigate('/platform/audit-logs')}
          >
            View All <i className="fa-solid fa-arrow-right" style={{ fontSize: '11px' }} />
          </button>
        </div>
        <div>
          {loading ? (
            <div className="pf-spinner-center py-5">
              <div className="pf-spinner" />
            </div>
          ) : activities.length > 0 ? (
            activities.map((act, i) => (
              <div key={i} className="pf-activity-item">
                <div className="pf-activity-dot" style={{ background: getActivityColor(act.action) + '18', color: getActivityColor(act.action) }}>
                  <i className={`fa-solid ${getActivityIcon(act.action)}`} style={{ fontSize: '12px' }} />
                </div>
                <div className="flex-grow-1 min-w-0">
                  <div style={{ fontWeight: 600, color: '#1F1408', fontSize: '13.5px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {act.action}
                  </div>
                  <div style={{ color: '#B8A080', fontSize: '12px' }}>
                    {act.description || act.module || 'Platform action'}
                  </div>
                </div>
                <div style={{ fontSize: '11.5px', color: '#C4AA88', whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {new Date(act.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))
          ) : (
            <div className="pf-empty">
              <i className="fa-solid fa-inbox" />
              <p>No recent activities found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlatformOwnerDashboard;
