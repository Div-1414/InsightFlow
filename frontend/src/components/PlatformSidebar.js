import React from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap');

  /* ─── Sidebar Shell ───────────────────────────────────────────── */
  .pf-sidebar {
    width: 260px;
    min-width: 260px;
    height: 100vh;
    display: flex;
    flex-direction: column;
    background: linear-gradient(180deg, #1A1000 0%, #221400 60%, #1A0E00 100%);
    border-right: 1px solid rgba(212,160,23,0.12);
    font-family: 'Inter', system-ui, sans-serif;
    position: relative;
    overflow: hidden;
    transition: width 0.4s cubic-bezier(0.16,1,0.3,1);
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

  /* ─── Logo Section ────────────────────────────────────────────── */
  .pf-sidebar-brand {
    padding: 22px 20px 18px;
    border-bottom: 1px solid rgba(212,160,23,0.1);
    position: relative;
    z-index: 1;
    flex-shrink: 0;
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
  }

  /* ─── User Profile ────────────────────────────────────────────── */
  .pf-sidebar-user {
    padding: 14px 18px;
    border-bottom: 1px solid rgba(212,160,23,0.1);
    position: relative; z-index: 1;
    flex-shrink: 0;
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
  .pf-nav-item:hover {
    color: rgba(255,248,220,0.88);
    background: rgba(212,160,23,0.1);
    border-color: rgba(212,160,23,0.15);
    transform: translateX(3px);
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
  .pf-nav-icon {
    width: 18px;
    text-align: center;
    font-size: 13px;
    flex-shrink: 0;
    transition: color 0.3s;
  }
  .pf-nav-item:hover .pf-nav-icon { color: #FFD97A; }
  .pf-nav-item.active .pf-nav-icon { color: #FFD97A; }

  /* ─── Logout Button ───────────────────────────────────────────── */
  .pf-sidebar-footer {
    padding: 14px 10px;
    border-top: 1px solid rgba(212,160,23,0.1);
    position: relative; z-index: 1;
    flex-shrink: 0;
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
  }
  .pf-logout-btn:hover {
    background: rgba(239,68,68,0.15);
    border-color: rgba(239,68,68,0.4);
    color: #fca5a5;
    transform: translateY(-1px);
  }
`;

const navGroups = [
  {
    label: 'Overview',
    items: [
      { path: '/platform/dashboard', icon: 'fa-chart-line', label: 'Dashboard' },
    ]
  },
  {
    label: 'Tenants',
    items: [
      { path: '/platform/companies', icon: 'fa-building', label: 'Companies' },
      { path: '/platform/subscriptions', icon: 'fa-credit-card', label: 'Subscriptions' },
      { path: '/platform/pricing', icon: 'fa-tags', label: 'Pricing Plans' },
    ]
  },
  {
    label: 'Requests',
    items: [
      { path: '/platform/upgrade-requests', icon: 'fa-arrow-up', label: 'Upgrade Requests' },
      { path: '/platform/seat-requests', icon: 'fa-user-plus', label: 'Seat Requests' },
      { path: '/platform/trial-requests', icon: 'fa-clock', label: 'Trial Requests' },
      { path: '/platform/support-tickets', icon: 'fa-ticket', label: 'Support Tickets' },
    ]
  },
  {
    label: 'Finance',
    items: [
      { path: '/platform/payments', icon: 'fa-money-bill', label: 'Payments' },
      { path: '/platform/revenue', icon: 'fa-chart-bar', label: 'Revenue' },
    ]
  },
  {
    label: 'Logs & Reports',
    items: [
      { path: '/platform/notifications', icon: 'fa-bell', label: 'Notifications' },
      { path: '/platform/announcements', icon: 'fa-satellite-dish', label: 'Announcements' },
      { path: '/platform/email-logs', icon: 'fa-envelope', label: 'Email Logs' },
      { path: '/platform/audit-logs', icon: 'fa-shield-halved', label: 'Audit Logs' },
      { path: '/platform/reports', icon: 'fa-file-alt', label: 'Reports' },
    ]
  },
  {
    label: 'Account',
    items: [
      { path: '/platform/settings', icon: 'fa-cog', label: 'Settings' },
      { path: '/platform/profile', icon: 'fa-user', label: 'Profile' },
    ]
  },
];

const PlatformSidebar = () => {
  const { user, logout, isPlatformOwner } = useAuth();
  const { darkMode } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  if (!isPlatformOwner()) return null;

  const initials = `${user?.first_name?.[0] || ''}${user?.last_name?.[0] || ''}` || 'A';

  return (
    <div className="pf-sidebar">
      <style>{styles}</style>

      {/* Brand */}
      <div className="pf-sidebar-brand">
        <div className="d-flex align-items-center gap-2">
          <div className="pf-brand-logo">
            <i className="fa-solid fa-bolt text-white" style={{ fontSize: '15px' }} />
          </div>
          <div>
            <div className="pf-brand-name">InsightFlow</div>
            <div className="pf-brand-role">Platform Owner</div>
          </div>
        </div>
      </div>

      {/* User */}
      <div className="pf-sidebar-user">
        <div className="d-flex align-items-center gap-2">
          <div className="pf-user-avatar">{initials}</div>
          <div className="overflow-hidden flex-grow-1">
            <div className="pf-user-name">{user?.full_name || user?.first_name || 'Admin'}</div>
            <div className="pf-user-email">{user?.email}</div>
          </div>
          <div className="pf-online-dot" title="Online" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="pf-sidebar-nav" aria-label="Platform navigation">
        {navGroups.map(group => (
          <div key={group.label}>
            <div className="pf-nav-section">{group.label}</div>
            {group.items.map(item => {
              const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`pf-nav-item${isActive ? ' active' : ''}`}
                  style={{ textDecoration: 'none' }}
                >
                  <i className={`fa-solid ${item.icon} pf-nav-icon`} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Logout */}
      <div className="pf-sidebar-footer">
        <button className="pf-logout-btn" onClick={() => { logout(); navigate('/'); }}>
          <i className="fa-solid fa-sign-out-alt" />
          Sign Out
        </button>
      </div>
    </div>
  );
};

export default PlatformSidebar;
