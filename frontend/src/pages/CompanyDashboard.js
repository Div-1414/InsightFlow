import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import {
  ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip,
  AreaChart, Area
} from 'recharts';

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

const CompanyDashboard = () => {
  const { API_URL, user, isCompanyAdmin, getCurrencySymbol } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState({ inventory: null, analytics: null, support: null, subscription: null });
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/accounts/company-dashboard/`);
      if (res.data) {
        setData(res.data);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data', error);
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const { inventory, subscription, recent_sales = [], low_stock_products = [], active_employees = [], pending_tickets = [] } = data;

  const kpis = [
    { title: 'Total Products', value: inventory?.total_products ?? 0, icon: 'fa-box', color: '#B87333', bgColor: 'rgba(212,160,23,0.12)' },
    { title: 'Low Stock', value: inventory?.low_stock ?? 0, icon: 'fa-exclamation-triangle', color: '#ef4444', bgColor: 'rgba(239,68,68,0.12)' },
    { title: 'Total Value', value: `${getCurrencySymbol()}${inventory?.total_stock_value?.toLocaleString() ?? 0}`, icon: 'fa-money-bill-wave', color: '#16a34a', bgColor: 'rgba(74,222,128,0.12)' },
    { title: 'Total Users', value: data.active_users ?? 0, icon: 'fa-users', color: '#B87333', bgColor: 'rgba(139,92,246,0.12)' },
  ];

  const quickActions = [
    { label: 'Add New Product', desc: 'Update your catalog inventory', icon: 'fa-plus', color: '#D4A017', route: '/company/products' },
    { label: 'Create Invoice', desc: 'Record a new sales transaction', icon: 'fa-file-invoice', color: '#10B981', route: '/company/sales' },
    { label: 'Purchase Order', desc: 'Restock from suppliers', icon: 'fa-cart-shopping', color: '#B87333', route: '/company/purchases' },
    { label: 'Invite Member', desc: 'Manage employee access', icon: 'fa-user-plus', color: '#EF4444', route: '/company/users' },
  ];

  const revenueData = inventory?.revenue_chart || [];

  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'high': return '#ef4444';
      case 'medium': return '#D4A017';
      default: return '#16a34a';
    }
  };

  return (
    <div className="pf-dash pb-5">
      <div className="pf-hero-banner">
        <div className="pf-hero-grid" />
        <div className="pf-hero-orb1" />
        <div className="pf-hero-orb2" />

        <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 position-relative" style={{ zIndex: 2 }}>
          <div>
            <p style={{ fontSize: '11.5px', color: 'rgba(255,248,220,0.4)', fontWeight: 600, letterSpacing: '1.2px', textTransform: 'uppercase', marginBottom: '6px' }}>
              ENTERPRISE OVERVIEW
            </p>
            <h1 className="pf-hero-title">Company Dashboard</h1>
            <p className="pf-hero-sub">
              Welcome back, <strong style={{ color: 'rgba(255,248,220,0.85)' }}>{user?.first_name || 'Admin'}</strong>. Monitor your performance, stock, and revenue.
            </p>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            {isCompanyAdmin() && (
              <button className="pf-hero-btn" onClick={() => navigate('/company/subscription')}>
                <i className="fa-solid fa-arrow-up" />Upgrade Plan
              </button>
            )}
            <button className="pf-hero-btn-ghost" onClick={fetchDashboardData}>
              <i className="fa-solid fa-rotate" />Refresh
            </button>
          </div>
        </div>

        <div className="d-flex gap-3 mt-4 flex-wrap position-relative" style={{ zIndex: 2 }}>
          {subscription && (
            <>
              <div className="pf-hero-chip">
                <i className="fa-solid fa-star" style={{ color: '#FFD97A' }} />
                <strong>{subscription.plan_name || 'Standard Plan'}</strong>
                <span style={{ opacity: 0.6 }}>Current Plan</span>
              </div>
              <div className="pf-hero-chip">
                <i className="fa-solid fa-check-circle" style={{ color: '#FFD97A' }} />
                <strong style={{textTransform: 'uppercase'}}>{subscription.status}</strong>
                <span style={{ opacity: 0.6 }}>Status</span>
              </div>
              <div className="pf-hero-chip">
                <i className="fa-solid fa-calendar-alt" style={{ color: '#FFD97A' }} />
                <strong>{subscription.is_trial ? 'Trial' : 'Monthly'}</strong>
                <span style={{ opacity: 0.6 }}>Billing</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="row g-3 mb-4">
        {kpis.map((kpi, i) => (
          <div className="col-xl-3 col-lg-6 col-md-6 col-sm-6" key={i}>
            <StatCard {...kpi} isLoading={loading} />
          </div>
        ))}
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-8">
          <div className="pf-card">
            <div className="pf-card-header">
              <div>
                <div className="pf-card-title">
                  <i className="fa-solid fa-chart-area" style={{ color: '#B87333' }} />
                  Revenue Trend
                </div>
                <div className="pf-card-subtitle">Last 6 months performance</div>
              </div>
              <span className="pf-badge">
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#D4A017', display: 'inline-block', marginRight: '5px', boxShadow: '0 0 0 3px rgba(212,160,23,0.2)', animation: 'pfpulse2 2s ease-in-out infinite' }} />
                Live
              </span>
            </div>
            <div style={{ padding: '16px 12px 12px' }}>
              {loading ? (
                <div className="pf-spinner-center" style={{ height: 310 }}><div className="pf-spinner" /></div>
              ) : revenueData.length > 0 ? (
                <ResponsiveContainer width="100%" height={310}>
                  <AreaChart data={revenueData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#D4A017" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#D4A017" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(184,115,51,0.1)" />
                    <XAxis dataKey="month" stroke="#B8A080" fontSize={12} tickLine={false} />
                    <YAxis stroke="#B8A080" fontSize={12} tickLine={false} axisLine={false} tickFormatter={v => `${getCurrencySymbol()}${v}`} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area type="monotone" dataKey="sales" stroke="#D4A017" strokeWidth={2.5} fill="url(#gradRev)" name="Revenue" dot={false} activeDot={{ r: 5, fill: '#D4A017' }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="pf-empty" style={{ height: 310 }}>
                  <i className="fa-solid fa-chart-area" />
                  <p>No revenue data available yet</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="pf-card">
            <div className="pf-card-header">
              <div>
                <div className="pf-card-title">
                  <i className="fa-solid fa-bolt" style={{ color: '#D4A017' }} />
                  Quick Actions
                </div>
              </div>
            </div>
            <div>
              {quickActions.map((item, i) => (
                <div key={i} className="pf-action-item" onClick={() => navigate(item.route)}>
                  <div className="d-flex align-items-center gap-3">
                    <div className="pf-action-icon" style={{ background: item.color + '18', color: item.color }}>
                      <i className={`fa-solid ${item.icon}`} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, color: '#1F1408', fontSize: '14px' }}>{item.label}</div>
                      <div style={{ color: '#B8A080', fontSize: '12px' }}>{item.desc}</div>
                    </div>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <i className="fa-solid fa-chevron-right" style={{ fontSize: '11px', color: '#C4AA88' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="pf-card">
            <div className="pf-card-header">
              <div className="pf-card-title">
                <i className="fa-solid fa-exclamation-triangle" style={{ color: '#ef4444' }} />
                Low Stock Alerts
              </div>
              <button className="pf-quick-btn" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }} onClick={() => navigate('/company/products')}>
                View All <i className="fa-solid fa-arrow-right" style={{ fontSize: '11px' }} />
              </button>
            </div>
            <div>
              {loading ? (
                <div className="pf-spinner-center py-4"><div className="pf-spinner" /></div>
              ) : low_stock_products.length > 0 ? (
                low_stock_products.map(p => (
                  <div key={p.id} className="pf-action-item" onClick={() => navigate('/company/products')}>
                    <div className="d-flex align-items-center gap-3">
                      <div className="pf-action-icon" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                        <i className="fa-solid fa-box-open" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: '#1F1408', fontSize: '13.5px' }}>{p.name}</div>
                        <div style={{ color: '#B8A080', fontSize: '12px' }}>SKU: {p.sku || 'N/A'}</div>
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, color: '#ef4444', fontSize: '14px' }}>
                      {p.quantity_in_stock} left
                    </div>
                  </div>
                ))
              ) : (
                <div className="pf-empty py-4">
                  <i className="fa-solid fa-check-circle" style={{ color: '#16a34a', fontSize: '2rem' }} />
                  <p>Stock levels are healthy</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="pf-card">
            <div className="pf-card-header">
              <div className="pf-card-title">
                <i className="fa-solid fa-shopping-cart" style={{ color: '#16a34a' }} />
                Recent Sales
              </div>
              <button className="pf-quick-btn" style={{ background: 'rgba(22,163,74,0.1)', color: '#16a34a' }} onClick={() => navigate('/company/sales')}>
                View All <i className="fa-solid fa-arrow-right" style={{ fontSize: '11px' }} />
              </button>
            </div>
            <div>
              {loading ? (
                <div className="pf-spinner-center py-4"><div className="pf-spinner" /></div>
              ) : recent_sales.length > 0 ? (
                recent_sales.map(sale => (
                  <div key={sale.id} className="pf-action-item" onClick={() => navigate('/company/sales')}>
                    <div className="d-flex align-items-center gap-3">
                      <div className="pf-action-icon" style={{ background: 'rgba(22,163,74,0.1)', color: '#16a34a' }}>
                        <i className="fa-solid fa-arrow-trend-up" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: '#1F1408', fontSize: '13.5px' }}>{sale.product_name || 'Sale'}</div>
                        <div style={{ color: '#B8A080', fontSize: '12px' }}>
                          {new Date(sale.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, color: '#16a34a', fontSize: '14px' }}>
                      +{getCurrencySymbol()}{sale.total_value}
                    </div>
                  </div>
                ))
              ) : (
                <div className="pf-empty py-4">
                  <i className="fa-solid fa-receipt" />
                  <p>No recent sales</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="pf-card">
            <div className="pf-card-header">
              <div className="pf-card-title">
                <i className="fa-solid fa-users" style={{ color: '#8b5cf6' }} />
                Active Employees
              </div>
              <button className="pf-quick-btn" style={{ background: 'rgba(139,92,246,0.1)', color: '#8b5cf6' }} onClick={() => navigate('/company/users')}>
                Manage <i className="fa-solid fa-arrow-right" style={{ fontSize: '11px' }} />
              </button>
            </div>
            <div>
              {loading ? (
                <div className="pf-spinner-center py-4"><div className="pf-spinner" /></div>
              ) : active_employees.length > 0 ? (
                active_employees.map(emp => (
                  <div key={emp.id} className="pf-action-item" onClick={() => navigate('/company/users')}>
                    <div className="d-flex align-items-center gap-3">
                      <div className="pf-action-icon" style={{ background: 'rgba(139,92,246,0.1)', color: '#8b5cf6' }}>
                        <i className="fa-solid fa-user" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: '#1F1408', fontSize: '13.5px' }}>{emp.first_name} {emp.last_name}</div>
                        <div style={{ color: '#B8A080', fontSize: '12px' }}>{emp.email}</div>
                      </div>
                    </div>
                    <span className="pf-badge" style={{ background: 'rgba(139,92,246,0.1)', color: '#8b5cf6', borderColor: 'rgba(139,92,246,0.2)' }}>
                      {emp.role || 'Staff'}
                    </span>
                  </div>
                ))
              ) : (
                <div className="pf-empty py-4">
                  <i className="fa-solid fa-user-slash" />
                  <p>No active employees</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="pf-card">
            <div className="pf-card-header">
              <div className="pf-card-title">
                <i className="fa-solid fa-ticket" style={{ color: '#f97316' }} />
                Open Support Tickets
              </div>
              <button className="pf-quick-btn" style={{ background: 'rgba(249,115,22,0.1)', color: '#f97316' }} onClick={() => navigate('/company/support')}>
                View All <i className="fa-solid fa-arrow-right" style={{ fontSize: '11px' }} />
              </button>
            </div>
            <div>
              {loading ? (
                <div className="pf-spinner-center py-4"><div className="pf-spinner" /></div>
              ) : pending_tickets.length > 0 ? (
                pending_tickets.map(ticket => (
                  <div key={ticket.id} className="pf-action-item" onClick={() => navigate('/company/support')}>
                    <div className="d-flex align-items-center gap-3">
                      <div className="pf-action-icon" style={{ background: 'rgba(249,115,22,0.1)', color: '#f97316' }}>
                        <i className="fa-solid fa-headset" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: '#1F1408', fontSize: '13.5px' }}>{ticket.subject}</div>
                        <div style={{ color: '#B8A080', fontSize: '12px' }}>#{ticket.ticket_number}</div>
                      </div>
                    </div>
                    <span className="pf-badge" style={{ background: getPriorityColor(ticket.priority) + '18', color: getPriorityColor(ticket.priority), borderColor: getPriorityColor(ticket.priority) + '33' }}>
                      {ticket.priority || 'Normal'}
                    </span>
                  </div>
                ))
              ) : (
                <div className="pf-empty py-4">
                  <i className="fa-solid fa-check-circle" style={{ color: '#16a34a', fontSize: '2rem' }} />
                  <p>No pending tickets</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default CompanyDashboard;
