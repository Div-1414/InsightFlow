import React, { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const EXPANDED_W = 260;
const COLLAPSED_W = 72;

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap');

  /* ─── Sidebar Shell ───────────────────────────────────────────── */
  .pf-sidebar {
    width: ${EXPANDED_W}px;
    min-width: ${EXPANDED_W}px;
    height: 100vh;
    display: flex;
    flex-direction: column;
    background: linear-gradient(180deg, #1A1000 0%, #221400 60%, #1A0E00 100%);
    border-right: 1px solid rgba(212,160,23,0.12);
    font-family: 'Inter', system-ui, sans-serif;
    position: relative;
    overflow: hidden;
    transition: width 0.4s cubic-bezier(0.16,1,0.3,1), min-width 0.4s cubic-bezier(0.16,1,0.3,1);
    will-change: width, min-width;
    flex-shrink: 0;
  }
  .pf-sidebar.collapsed {
    width: ${COLLAPSED_W}px;
    min-width: ${COLLAPSED_W}px;
  }

  /* Gold ambient glow */
  .pf-sidebar::before {
    content: '';
    position: absolute;
    top: -80px; left: -80px;
    width: 300px; height: 300px;
    background: radial-gradient(circle, rgba(212,160,23,0.1) 0%, transparent 65%);
    pointer-events: none;
    animation: sfGlow 8s ease-in-out infinite;
  }
  @keyframes sfGlow {
    0%,100% { transform: translate(0,0) scale(1); opacity: 0.7; }
    50%      { transform: translate(20px, 30px) scale(1.1); opacity: 1; }
  }

  /* ─── Collapse Toggle ──────────────────────────────────────────── */
  .pf-collapse-btn {
    position: absolute;
    top: 28px;
    right: -13px;
    width: 26px; height: 26px;
    border-radius: 50%;
    background: linear-gradient(135deg, #D4A017, #FF8C00);
    border: 2px solid #1A1000;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer;
    z-index: 20;
    box-shadow: 0 2px 10px rgba(212,160,23,0.5);
    transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
    color: white;
    font-size: 11px;
    opacity: 0;
  }
  .pf-sidebar:hover .pf-collapse-btn,
  .pf-collapse-btn:focus-visible {
    opacity: 1;
  }
  .pf-collapse-btn:hover {
    transform: scale(1.15);
    box-shadow: 0 4px 16px rgba(212,160,23,0.65);
  }
  .pf-collapse-btn:focus-visible {
    outline: 2px solid #FFD97A;
    outline-offset: 2px;
  }
  .pf-sidebar.collapsed .pf-collapse-btn {
    opacity: 1;
    right: -13px;
  }

  /* ─── Logo Section ────────────────────────────────────────────── */
  .pf-sidebar-brand {
    padding: 22px 20px 18px;
    border-bottom: 1px solid rgba(212,160,23,0.1);
    position: relative;
    z-index: 1;
    flex-shrink: 0;
    overflow: hidden;
    transition: padding 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .pf-sidebar.collapsed .pf-sidebar-brand {
    padding: 22px 12px 18px;
    display: flex;
    justify-content: center;
  }
  .pf-brand-logo {
    width: 38px; height: 38px;
    border-radius: 12px;
    background: linear-gradient(135deg, #D4A017, #FF8C00, #B87333);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 4px 14px rgba(212,160,23,0.45);
    flex-shrink: 0;
    transition: all 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .pf-brand-logo:hover { transform: rotate(-5deg) scale(1.1); box-shadow: 0 8px 22px rgba(212,160,23,0.55); }
  .pf-brand-text {
    overflow: hidden;
    white-space: nowrap;
    opacity: 1;
    max-width: 180px;
    transition: opacity 0.25s ease 0.15s, max-width 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .pf-sidebar.collapsed .pf-brand-text {
    opacity: 0;
    max-width: 0;
    transition: opacity 0.15s ease, max-width 0.4s cubic-bezier(0.16,1,0.3,1) 0.05s;
  }
  .pf-brand-name {
    font-family: 'Fraunces', serif;
    font-size: 1.15rem;
    font-weight: 700;
    color: #FFF8DC;
    letter-spacing: -0.02em;
    line-height: 1.1;
  }
  .pf-brand-role {
    font-size: 10.5px;
    color: rgba(255,248,220,0.4);
    font-weight: 600;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    margin-top: 1px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 170px;
  }

  /* ─── User Profile ────────────────────────────────────────────── */
  .pf-sidebar-user {
    padding: 14px 18px;
    border-bottom: 1px solid rgba(212,160,23,0.1);
    position: relative; z-index: 1;
    flex-shrink: 0;
    overflow: hidden;
    transition: padding 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .pf-sidebar.collapsed .pf-sidebar-user {
    padding: 14px 12px;
    display: flex;
    justify-content: center;
  }
  .pf-user-avatar {
    width: 38px; height: 38px;
    border-radius: 12px;
    background: linear-gradient(135deg, rgba(212,160,23,0.35), rgba(255,140,0,0.25));
    border: 1.5px solid rgba(212,160,23,0.35);
    display: flex; align-items: center; justify-content: center;
    font-size: 13px; font-weight: 700;
    color: #FFD97A;
    flex-shrink: 0;
    transition: all 0.3s ease;
  }
  .pf-user-avatar:hover { border-color: rgba(212,160,23,0.65); background: linear-gradient(135deg, rgba(212,160,23,0.45), rgba(255,140,0,0.35)); }
  .pf-user-details {
    overflow: hidden;
    white-space: nowrap;
    opacity: 1;
    max-width: 160px;
    transition: opacity 0.25s ease 0.15s, max-width 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .pf-sidebar.collapsed .pf-user-details,
  .pf-sidebar.collapsed .pf-online-dot {
    opacity: 0;
    max-width: 0;
    transition: opacity 0.15s ease, max-width 0.4s cubic-bezier(0.16,1,0.3,1) 0.05s;
    overflow: hidden;
  }
  .pf-user-name {
    font-size: 13px; font-weight: 600;
    color: rgba(255,248,220,0.9);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .pf-user-email {
    font-size: 11.5px;
    color: rgba(255,248,220,0.35);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    margin-top: 1px;
  }
  .pf-online-dot {
    width: 7px; height: 7px; border-radius: 50%;
    background: #4ade80;
    box-shadow: 0 0 0 2px rgba(74,222,128,0.25);
    flex-shrink: 0;
    transition: opacity 0.2s;
  }

  /* ─── Navigation ──────────────────────────────────────────────── */
  .pf-sidebar-nav {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 12px 10px;
    position: relative; z-index: 1;
    scrollbar-width: thin;
    scrollbar-color: rgba(212,160,23,0.2) transparent;
    transition: padding 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .pf-sidebar.collapsed .pf-sidebar-nav {
    padding: 12px 8px;
  }
  .pf-sidebar-nav::-webkit-scrollbar { width: 4px; }
  .pf-sidebar-nav::-webkit-scrollbar-track { background: transparent; }
  .pf-sidebar-nav::-webkit-scrollbar-thumb { background: rgba(212,160,23,0.2); border-radius: 4px; }

  .pf-nav-section {
    font-size: 10px; font-weight: 700;
    color: rgba(255,248,220,0.25);
    letter-spacing: 1.2px; text-transform: uppercase;
    padding: 14px 12px 6px;
    user-select: none;
    white-space: nowrap;
    overflow: hidden;
    transition: opacity 0.25s ease 0.15s, max-height 0.3s ease;
  }
  .pf-sidebar.collapsed .pf-nav-section {
    opacity: 0;
    max-height: 0;
    padding: 4px 0;
    transition: opacity 0.15s ease, max-height 0.3s ease;
  }

  .pf-nav-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 12px;
    border-radius: 12px;
    text-decoration: none;
    font-size: 13.5px;
    font-weight: 500;
    color: rgba(255,248,220,0.5);
    margin-bottom: 2px;
    position: relative;
    transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
    cursor: pointer;
    border: 1px solid transparent;
    white-space: nowrap;
    overflow: hidden;
  }
  .pf-sidebar.collapsed .pf-nav-item {
    justify-content: center;
    padding: 10px;
    gap: 0;
  }
  .pf-nav-item:hover {
    color: rgba(255,248,220,0.88);
    background: rgba(212,160,23,0.1);
    border-color: rgba(212,160,23,0.15);
    transform: translateX(3px);
  }
  .pf-sidebar.collapsed .pf-nav-item:hover {
    transform: translateX(0) scale(1.05);
  }
  .pf-nav-item.active {
    background: linear-gradient(135deg, rgba(212,160,23,0.22), rgba(255,140,0,0.14));
    border-color: rgba(212,160,23,0.3);
    color: #FFD97A;
    font-weight: 600;
    box-shadow: 0 2px 12px rgba(212,160,23,0.15);
    transform: translateX(0);
  }
  .pf-nav-item.active::before {
    content: '';
    position: absolute; left: 0; top: 20%; bottom: 20%;
    width: 3px; border-radius: 0 3px 3px 0;
    background: linear-gradient(180deg, #D4A017, #FF8C00);
    box-shadow: 0 0 8px rgba(212,160,23,0.5);
  }
  .pf-sidebar.collapsed .pf-nav-item.active::before {
    left: 0; top: 25%; bottom: 25%;
    width: 3px;
  }
  .pf-nav-icon {
    width: 18px;
    text-align: center;
    font-size: 13px;
    flex-shrink: 0;
    transition: color 0.3s, font-size 0.3s;
  }
  .pf-sidebar.collapsed .pf-nav-icon {
    font-size: 16px;
    width: 24px;
  }
  .pf-nav-item:hover .pf-nav-icon { color: #FFD97A; }
  .pf-nav-item.active .pf-nav-icon { color: #FFD97A; }

  .pf-nav-label {
    overflow: hidden;
    white-space: nowrap;
    opacity: 1;
    max-width: 180px;
    transition: opacity 0.25s ease 0.15s, max-width 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .pf-sidebar.collapsed .pf-nav-label {
    opacity: 0;
    max-width: 0;
    transition: opacity 0.15s ease, max-width 0.4s cubic-bezier(0.16,1,0.3,1) 0.05s;
  }

  /* ─── Tooltip ──────────────────────────────────────────────────── */
  .pf-tooltip {
    position: fixed;
    left: ${COLLAPSED_W + 10}px;
    background: #221400;
    border: 1px solid rgba(212,160,23,0.3);
    color: #FFF8DC;
    padding: 7px 14px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
    pointer-events: none;
    z-index: 9999;
    box-shadow: 0 6px 20px rgba(0,0,0,0.4);
    opacity: 0;
    transform: translateX(-6px);
    transition: opacity 0.2s ease, transform 0.2s ease;
  }
  .pf-tooltip.visible {
    opacity: 1;
    transform: translateX(0);
  }

  /* ─── Logout Button ───────────────────────────────────────────── */
  .pf-sidebar-footer {
    padding: 14px 10px;
    border-top: 1px solid rgba(212,160,23,0.1);
    position: relative; z-index: 1;
    flex-shrink: 0;
    transition: padding 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .pf-sidebar.collapsed .pf-sidebar-footer {
    padding: 14px 8px;
  }
  .pf-logout-btn {
    width: 100%;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    padding: 10px;
    border-radius: 12px;
    border: 1px solid rgba(239,68,68,0.25);
    background: rgba(239,68,68,0.07);
    color: rgba(252,165,165,0.7);
    font-family: 'Inter', sans-serif;
    font-size: 13.5px; font-weight: 600;
    cursor: pointer;
    transition: all 0.35s cubic-bezier(0.16,1,0.3,1);
    white-space: nowrap;
    overflow: hidden;
  }
  .pf-logout-btn:hover {
    background: rgba(239,68,68,0.15);
    border-color: rgba(239,68,68,0.4);
    color: #fca5a5;
    transform: translateY(-1px);
  }
  .pf-logout-label {
    overflow: hidden;
    white-space: nowrap;
    opacity: 1;
    max-width: 100px;
    transition: opacity 0.25s ease 0.15s, max-width 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .pf-sidebar.collapsed .pf-logout-label {
    opacity: 0;
    max-width: 0;
    transition: opacity 0.15s ease, max-width 0.4s cubic-bezier(0.16,1,0.3,1) 0.05s;
  }

  @media (max-width: 991px) {
    .pf-sidebar { width: ${EXPANDED_W}px !important; min-width: ${EXPANDED_W}px !important; }
    .pf-sidebar.collapsed .pf-brand-text,
    .pf-sidebar.collapsed .pf-user-details,
    .pf-sidebar.collapsed .pf-online-dot,
    .pf-sidebar.collapsed .pf-nav-section,
    .pf-sidebar.collapsed .pf-nav-label,
    .pf-sidebar.collapsed .pf-logout-label { opacity: 1; max-width: 200px; max-height: 40px; padding: initial; }
    .pf-sidebar.collapsed .pf-sidebar-brand,
    .pf-sidebar.collapsed .pf-sidebar-user { justify-content: flex-start; padding: 22px 20px 18px; }
    .pf-sidebar.collapsed .pf-sidebar-user { padding: 14px 18px; }
    .pf-sidebar.collapsed .pf-nav-item { justify-content: flex-start; padding: 9px 12px; gap: 10px; }
    .pf-sidebar.collapsed .pf-nav-icon { font-size: 13px; width: 18px; }
    .pf-sidebar.collapsed .pf-sidebar-nav { padding: 12px 10px; }
    .pf-sidebar.collapsed .pf-sidebar-footer { padding: 14px 10px; }
    .pf-collapse-btn { display: none !important; }
  }
`;

// ── Tooltip Component ──────────────────────────
const Tooltip = ({ text, visible, top }) => (
  <div
    className={`pf-tooltip${visible ? ' visible' : ''}`}
    style={{ top: top ?? 0 }}
    role="tooltip"
  >
    {text}
  </div>
);

const CompanySidebar = ({ isMobileOpen, setIsMobileOpen, isCollapsed, toggleCollapse }) => {
  const { user, logout, isCompanyAdmin, hasPermission, canAccessInventory, canAccessAnalytics, canAccessBusinessAdvisor } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Tooltip state
  const [tooltip, setTooltip] = useState({ text: '', visible: false, top: 0 });
  const tooltipTimer = useRef(null);

  const showTooltip = (e, text) => {
    if (!isCollapsed || window.innerWidth < 992) return;
    const rect = e.currentTarget.getBoundingClientRect();
    clearTimeout(tooltipTimer.current);
    tooltipTimer.current = setTimeout(() => {
      setTooltip({ text, visible: true, top: rect.top + rect.height / 2 - 16 });
    }, 200);
  };
  const hideTooltip = () => {
    clearTimeout(tooltipTimer.current);
    setTooltip(prev => ({ ...prev, visible: false }));
  };

  useEffect(() => {
    return () => clearTimeout(tooltipTimer.current);
  }, []);

  const hasInventory = canAccessInventory();
  const hasAnalytics = canAccessAnalytics();
  const hasBusinessAdvisor = canAccessBusinessAdvisor();

  const navGroups = [
    {
      label: 'Overview',
      items: [
        { path: '/company/dashboard', icon: 'fa-chart-line', label: 'Dashboard', visible: true },
        { path: '/company/sales-dashboard', icon: 'fa-chart-bar', label: 'Sales Overview', visible: hasInventory && hasPermission('view_sales') },
      ]
    },
    {
      label: 'Inventory',
      items: [
        { path: '/company/inventory', icon: 'fa-boxes', label: 'Inventory', visible: hasInventory && hasPermission('view_inventory') },
        { path: '/company/categories', icon: 'fa-tags', label: 'Categories', visible: hasInventory && hasPermission('view_inventory') },
        { path: '/company/products', icon: 'fa-box', label: 'Products', visible: hasInventory && hasPermission('view_inventory') },
        { path: '/company/warehouses', icon: 'fa-warehouse', label: 'Warehouses', visible: hasInventory && hasPermission('view_inventory') },
        { path: '/company/warehouse-transfers', icon: 'fa-arrows-left-right', label: 'Transfer History', visible: hasInventory && hasPermission('view_inventory') },
        { path: '/company/stock-movements', icon: 'fa-exchange-alt', label: 'Stock Movements', visible: hasInventory && hasPermission('view_inventory') },
      ]
    },
    {
      label: 'Business',
      items: [
        { path: '/company/sales', icon: 'fa-receipt', label: 'Invoices', visible: hasInventory && hasPermission('view_sales') },
        { path: '/company/purchases', icon: 'fa-shopping-cart', label: 'Purchases', visible: hasInventory && (hasPermission('view_purchases') || hasPermission('manage_purchases')) },
        { path: '/company/treasury', icon: 'fa-vault', label: 'Treasury Ledger', visible: hasInventory && !hasBusinessAdvisor },
        { path: '/company/suite-treasury', icon: 'fa-building-columns', label: 'Suite Treasury', visible: hasBusinessAdvisor },
        { path: '/company/suppliers', icon: 'fa-truck', label: 'Suppliers', visible: hasInventory && (hasPermission('view_suppliers') || hasPermission('manage_suppliers')) },
        { path: '/company/customers', icon: 'fa-user-tie', label: 'Customers', visible: hasInventory && (hasPermission('view_customers') || hasPermission('manage_customers')) },
      ]
    },
    {
      label: 'Intelligence',
      items: [
        { path: '/company/advisor', icon: 'fa-lightbulb', label: 'AI Advisor', visible: hasBusinessAdvisor && hasPermission('view_reports') },
        { path: '/company/analytics', icon: 'fa-chart-pie', label: 'Analytics', visible: hasAnalytics && hasPermission('view_analytics') },
        { path: '/company/datasets', icon: 'fa-database', label: 'Datasets', visible: hasAnalytics && hasPermission('view_analytics') },
        { path: '/company/forecasts', icon: 'fa-chart-bar', label: 'Forecasts', visible: hasAnalytics && (hasPermission('view_forecasts') || hasPermission('view_analytics')) },
        { path: '/company/reports', icon: 'fa-file-alt', label: 'Reports', visible: hasPermission('view_reports') },
      ]
    },
    {
      label: 'System',
      items: [
        { path: '/company/notifications', icon: 'fa-bell', label: 'Alerts', visible: true },
        { path: '/company/announcements', icon: 'fa-bullhorn', label: 'Broadcasts', visible: isCompanyAdmin() },
        { path: '/company/users', icon: 'fa-users', label: 'Team', visible: isCompanyAdmin() || hasPermission('view_team') },
        { path: '/company/audit-logs', icon: 'fa-shield-halved', label: 'Activity Logs', visible: isCompanyAdmin() },
        { path: '/company/subscription', icon: 'fa-credit-card', label: 'Billing', visible: isCompanyAdmin() },
        { path: '/company/settings', icon: 'fa-cog', label: 'Settings', visible: isCompanyAdmin() },
        { path: '/company/support-tickets', icon: 'fa-ticket', label: 'Support', visible: isCompanyAdmin() },
        { path: '/company/profile', icon: 'fa-user', label: 'Profile', visible: true },
      ]
    }
  ];

  const initials = `${user?.first_name?.[0] || ''}${user?.last_name?.[0] || ''}` || 'C';

  return (
    <div
      className={`pf-sidebar${isCollapsed ? ' collapsed' : ''}${isMobileOpen ? ' mobile-open' : ''}`}
      role="navigation"
      aria-label="Company sidebar"
    >
      <style>{styles}</style>

      {/* Collapse Toggle Button — visible on desktop */}
      <button
        className="pf-collapse-btn d-none d-lg-flex"
        onClick={toggleCollapse}
        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <i className={`fa-solid ${isCollapsed ? 'fa-chevron-right' : 'fa-chevron-left'}`} />
      </button>

      {/* Brand */}
      <div className="pf-sidebar-brand">
        <div className="d-flex align-items-center gap-2">
          <div className="pf-brand-logo">
            <i className="fa-solid fa-bolt text-white" style={{ fontSize: '15px' }} />
          </div>
          <div className="pf-brand-text">
            <div className="pf-brand-name">InsightFlow</div>
            <div className="pf-brand-role" title={user?.company_name}>{user?.company_name || 'Enterprise UI'}</div>
          </div>
        </div>
      </div>

      {/* User */}
      <div className="pf-sidebar-user">
        <div className="d-flex align-items-center gap-2">
          <div
            className="pf-user-avatar"
            onMouseEnter={(e) => showTooltip(e, user?.full_name || user?.first_name || 'Admin')}
            onMouseLeave={hideTooltip}
          >
            {initials}
          </div>
          <div className="pf-user-details flex-grow-1">
            <div className="pf-user-name">{user?.full_name || user?.first_name || 'Admin'}</div>
            <div className="pf-user-email">{isCompanyAdmin() ? 'Administrator' : 'Employee'}</div>
          </div>
          <div className="pf-online-dot" title="Online" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="pf-sidebar-nav" aria-label="Company navigation">
        {navGroups.map(group => {
          const visibleItems = group.items.filter(item => item.visible);
          if (visibleItems.length === 0) return null;
          
          return (
            <div key={group.label}>
              <div className="pf-nav-section" aria-hidden={isCollapsed}>{group.label}</div>
              {visibleItems.map(item => {
                const isActive = location.pathname.startsWith(item.path);
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => { if (window.innerWidth < 992) setIsMobileOpen(false); }}
                    className={`pf-nav-item${isActive ? ' active' : ''}`}
                    style={{ textDecoration: 'none' }}
                    onMouseEnter={(e) => showTooltip(e, item.label)}
                    onMouseLeave={hideTooltip}
                    aria-label={item.label}
                    tabIndex={0}
                  >
                    <i className={`fa-solid ${item.icon} pf-nav-icon`} />
                    <span className="pf-nav-label">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="pf-sidebar-footer">
        <button
          className="pf-logout-btn"
          onClick={() => { logout(); navigate('/'); }}
          onMouseEnter={(e) => showTooltip(e, 'Sign Out')}
          onMouseLeave={hideTooltip}
          aria-label="Sign out"
        >
          <i className="fa-solid fa-sign-out-alt" />
          <span className="pf-logout-label">Sign Out</span>
        </button>
      </div>

      {/* Tooltip Portal */}
      <Tooltip text={tooltip.text} visible={tooltip.visible} top={tooltip.top} />
    </div>
  );
};

export default CompanySidebar;
