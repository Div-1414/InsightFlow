import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { NotificationContext } from '../context/NotificationContext';
import { useNavigate, useLocation } from 'react-router-dom';

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  .pf-navbar {
    font-family: 'Inter', system-ui, sans-serif;
    background: rgba(255,252,245,0.88);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-bottom: 1px solid rgba(212,160,23,0.14);
    min-height: 60px;
    padding: 0 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-shadow: 0 2px 12px rgba(184,115,51,0.06);
    position: sticky;
    top: 0;
    z-index: 100;
    flex-shrink: 0;
  }

  .pf-navbar-dark {
    background: rgba(26,16,0,0.92);
    border-bottom-color: rgba(212,160,23,0.12);
    box-shadow: 0 2px 12px rgba(0,0,0,0.25);
  }

  /* Breadcrumb */
  .pf-breadcrumb { display: flex; align-items: center; gap: 6px; list-style: none; margin: 0; padding: 0; }
  .pf-breadcrumb-item { font-size: 13px; color: rgba(107,82,54,0.6); }
  .pf-breadcrumb-item + .pf-breadcrumb-item::before {
    content: '/';
    margin-right: 6px;
    color: rgba(184,115,51,0.3);
  }
  .pf-breadcrumb-item.active { color: #4A3928; font-weight: 600; }
  .pf-breadcrumb-item span { cursor: pointer; transition: color 0.2s; }
  .pf-breadcrumb-item span:hover { color: #B87333; }

  .pf-navbar-dark .pf-breadcrumb-item { color: rgba(255,248,220,0.45); }
  .pf-navbar-dark .pf-breadcrumb-item.active { color: rgba(255,248,220,0.85); }
  .pf-navbar-dark .pf-breadcrumb-item + .pf-breadcrumb-item::before { color: rgba(212,160,23,0.3); }

  /* Search */
  .pf-search-wrap {
    position: relative;
    max-width: 340px;
    flex: 1;
    margin: 0 20px;
  }
  .pf-search-icon {
    position: absolute; left: 13px; top: 50%;
    transform: translateY(-50%);
    color: rgba(184,115,51,0.55); font-size: 12.5px;
    pointer-events: none;
  }
  .pf-search-input {
    width: 100%;
    padding: 9px 14px 9px 36px;
    border-radius: 12px;
    border: 1.5px solid rgba(212,160,23,0.18);
    background: rgba(255,252,245,0.7);
    font-family: 'Inter', sans-serif;
    font-size: 13.5px;
    color: #1F1408;
    outline: none;
    transition: all 0.3s ease;
  }
  .pf-search-input::placeholder { color: rgba(184,115,51,0.45); }
  .pf-search-input:focus {
    border-color: rgba(212,160,23,0.5);
    background: #FFFDF7;
    box-shadow: 0 0 0 3px rgba(212,160,23,0.1);
  }
  .pf-navbar-dark .pf-search-input {
    background: rgba(255,255,255,0.05);
    border-color: rgba(212,160,23,0.14);
    color: rgba(255,248,220,0.85);
  }
  .pf-navbar-dark .pf-search-input:focus {
    background: rgba(255,255,255,0.08);
    border-color: rgba(212,160,23,0.4);
  }

  /* Icon buttons */
  .pf-nav-btn {
    width: 36px; height: 36px;
    border-radius: 10px;
    border: 1px solid rgba(212,160,23,0.18);
    background: rgba(255,252,245,0.7);
    color: #8B7355;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
    font-size: 14px;
    position: relative;
  }
  .pf-nav-btn:hover {
    background: rgba(212,160,23,0.12);
    border-color: rgba(212,160,23,0.3);
    color: #B87333;
    transform: translateY(-1px);
  }
  .pf-navbar-dark .pf-nav-btn {
    background: rgba(255,255,255,0.05);
    border-color: rgba(212,160,23,0.14);
    color: rgba(255,248,220,0.5);
  }
  .pf-navbar-dark .pf-nav-btn:hover {
    background: rgba(212,160,23,0.15);
    color: #FFD97A;
  }
  .pf-notif-badge {
    position: absolute; top: -3px; right: -3px;
    width: 14px; height: 14px;
    background: #ef4444;
    border-radius: 50%;
    font-size: 8px; font-weight: 700; color: white;
    display: flex; align-items: center; justify-content: center;
    border: 1.5px solid rgba(255,252,245,1);
  }

  /* User dropdown trigger */
  .pf-user-trigger {
    display: flex; align-items: center; gap: 9px;
    padding: 5px 12px 5px 6px;
    border-radius: 12px;
    border: 1px solid rgba(212,160,23,0.18);
    background: rgba(255,252,245,0.7);
    cursor: pointer;
    transition: all 0.3s ease;
  }
  .pf-user-trigger:hover {
    background: rgba(212,160,23,0.1);
    border-color: rgba(212,160,23,0.32);
  }
  .pf-navbar-dark .pf-user-trigger {
    background: rgba(255,255,255,0.05);
    border-color: rgba(212,160,23,0.12);
  }
  .pf-navbar-dark .pf-user-trigger:hover { background: rgba(212,160,23,0.12); }

  .pf-user-avatar-sm {
    width: 28px; height: 28px;
    border-radius: 8px;
    background: linear-gradient(135deg, #D4A017, #FF8C00);
    color: white; font-size: 11px; font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 2px 8px rgba(212,160,23,0.4);
    flex-shrink: 0;
  }
  .pf-user-display-name {
    font-size: 13px; font-weight: 600;
    color: #4A3928; white-space: nowrap;
    max-width: 120px; overflow: hidden; text-overflow: ellipsis;
  }
  .pf-navbar-dark .pf-user-display-name { color: rgba(255,248,220,0.85); }

  /* Dropdown */
  .pf-dropdown {
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    min-width: 200px;
    background: rgba(255,252,245,0.95);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(212,160,23,0.2);
    border-radius: 16px;
    box-shadow: 0 16px 40px rgba(184,115,51,0.18), 0 4px 12px rgba(0,0,0,0.08);
    padding: 8px;
    z-index: 1000;
    animation: ddFadeIn 0.25s cubic-bezier(0.16,1,0.3,1);
  }
  @keyframes ddFadeIn {
    from { opacity: 0; transform: translateY(-8px) scale(0.97); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }
  .pf-dropdown-dark {
    background: rgba(26,16,0,0.95);
    border-color: rgba(212,160,23,0.18);
    box-shadow: 0 16px 40px rgba(0,0,0,0.45);
  }
  .pf-dropdown-item {
    display: flex; align-items: center; gap: 10px;
    padding: 10px 14px;
    border-radius: 10px;
    font-size: 13.5px; font-weight: 500;
    color: #4A3928;
    cursor: pointer;
    transition: all 0.25s ease;
    border: none; background: none; width: 100%; text-align: left;
  }
  .pf-dropdown-item:hover { background: rgba(212,160,23,0.1); color: #B87333; }
  .pf-dropdown-item .pf-dd-icon { width: 28px; height: 28px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; flex-shrink: 0; }
  .pf-dropdown-dark .pf-dropdown-item { color: rgba(255,248,220,0.75); }
  .pf-dropdown-dark .pf-dropdown-item:hover { color: #FFD97A; background: rgba(212,160,23,0.12); }
  .pf-dropdown-divider { height: 1px; background: rgba(184,115,51,0.15); margin: 6px 0; }
  .pf-dropdown-item.danger { color: #ef4444; }
  .pf-dropdown-item.danger:hover { background: rgba(239,68,68,0.1); color: #ef4444; }
  .pf-dropdown-dark .pf-dropdown-item.danger { color: #fca5a5; }

  /* Notification badge dark border */
  .pf-navbar-dark .pf-notif-badge { border-color: rgba(26,16,0,1); }
  /* Dropdown dark: divider */
  .pf-dropdown-dark .pf-dropdown-divider { background: rgba(212,160,23,0.12); }

  @media (max-width: 575px) {
    .pf-search-wrap { display: none; }
    .pf-user-display-name { display: none; }
  }
`;

const CompanyNavbar = ({ toggleMobileSidebar }) => {
  const { user, logout } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const { unreadCount, notifications, markRead } = React.useContext(NotificationContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);

  const getBreadcrumbs = () => {
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return [{ label: 'Dashboard', path: '/company/dashboard' }];
    return parts.slice(1).map(p => ({
      label: p.replace(/-/g, ' ').replace(/\w/g, l => l.toUpperCase()),
      path: '/' + parts.slice(0, parts.indexOf(p) + 1).join('/')
    }));
  };

  const breadcrumbs = getBreadcrumbs();
  const initials = `${user?.first_name?.[0] || ''}${user?.last_name?.[0] || ''}` || 'U';

  return (
    <nav className={`pf-navbar${darkMode ? ' pf-navbar-dark' : ''}`}>
      <style>{styles}</style>

      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button 
          className="pf-nav-btn d-lg-none" 
          onClick={toggleMobileSidebar}
          aria-label="Toggle Sidebar"
        >
          <i className="fa-solid fa-bars" />
        </button>
        <ol className="pf-breadcrumb d-none d-md-flex" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, i) => (
            <li key={i} className={`pf-breadcrumb-item${i === breadcrumbs.length - 1 ? ' active' : ''}`}>
              {i === breadcrumbs.length - 1
                ? crumb.label
                : <span onClick={() => navigate(crumb.path)}>{crumb.label}</span>
              }
            </li>
          ))}
        </ol>
      </div>

      {/* Center: Search */}
      <div className="pf-search-wrap">
        <i className="fa-solid fa-search pf-search-icon" />
        <input
          type="text"
          className="pf-search-input"
          placeholder="Search records, products..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          aria-label="Global search"
        />
      </div>

      {/* Right: Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {/* Theme toggle */}
        <button className="pf-nav-btn" onClick={toggleTheme} title={darkMode ? 'Light mode' : 'Dark mode'} aria-label="Toggle theme">
          <i className={`fa-solid ${darkMode ? 'fa-sun' : 'fa-moon'}`} />
        </button>

        {/* Notifications */}
        <div style={{ position: 'relative' }}>
          <button className="pf-nav-btn" onClick={() => setNotifDropdownOpen(o => !o)} title="Notifications" aria-label="Notifications">
            <i className="fa-solid fa-bell" />
            {unreadCount > 0 && <span className="pf-notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </button>
          
          {notifDropdownOpen && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 999 }} onClick={() => setNotifDropdownOpen(false)} />
              <div className={`pf-dropdown${darkMode ? ' pf-dropdown-dark' : ''}`} style={{ width: '300px', maxHeight: '400px', overflowY: 'auto' }}>
                <div style={{ padding: '10px 14px', borderBottom: `1px solid rgba(184,115,51,0.15)`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'rgba(255,248,220,0.9)' : '#1F1408' }}>Notifications</span>
                  <button className="btn btn-link p-0 text-decoration-none" style={{ fontSize: '12px', color: '#B87333' }} onClick={() => { setNotifDropdownOpen(false); navigate('/company/notifications'); }}>View All</button>
                </div>
                {notifications.length === 0 ? (
                  <div style={{ padding: '20px', textAlign: 'center', fontSize: '12px', color: darkMode ? 'rgba(255,248,220,0.5)' : '#8B7355' }}>No recent notifications</div>
                ) : (
                  notifications.slice(0, 5).map(n => (
                    <div key={n.id} onClick={() => { if(!n.is_read) markRead(n.id); setNotifDropdownOpen(false); if(n.action_url) navigate(n.action_url); }} style={{ padding: '12px 14px', borderBottom: `1px solid rgba(184,115,51,0.1)`, cursor: 'pointer', background: !n.is_read ? (darkMode ? 'rgba(212,160,23,0.05)' : 'rgba(212,160,23,0.08)') : 'transparent' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12.5px', fontWeight: 600, color: darkMode ? 'rgba(255,248,220,0.85)' : '#4A3928', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.title}</span>
                        {!n.is_read && <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981', flexShrink: 0 }}></span>}
                      </div>
                      <div style={{ fontSize: '11.5px', color: darkMode ? 'rgba(255,248,220,0.5)' : '#8B7355', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>

        {/* User menu */}
        <div style={{ position: 'relative' }}>
          <button
            className="pf-user-trigger"
            onClick={() => setDropdownOpen(o => !o)}
            aria-haspopup="true"
            aria-expanded={dropdownOpen}
            style={{ border: 'none' }}
          >
            <div className="pf-user-avatar-sm">{initials}</div>
            <span className="pf-user-display-name">{user?.first_name || 'User'}</span>
            <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px', color: darkMode ? 'rgba(255,248,220,0.4)' : '#B8A080', marginLeft: '2px' }} />
          </button>

          {dropdownOpen && (
            <>
              {/* Click-away overlay */}
              <div
                style={{ position: 'fixed', inset: 0, zIndex: 999 }}
                onClick={() => setDropdownOpen(false)}
              />
              <div className={`pf-dropdown${darkMode ? ' pf-dropdown-dark' : ''}`}>
                {/* User info header */}
                <div style={{ padding: '10px 14px 12px', borderBottom: `1px solid rgba(184,115,51,0.15)`, marginBottom: '6px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: darkMode ? 'rgba(255,248,220,0.9)' : '#1F1408' }}>
                    {user?.full_name || user?.first_name || 'User'}
                  </div>
                  <div style={{ fontSize: '11.5px', color: darkMode ? 'rgba(255,248,220,0.35)' : '#8B7355', marginTop: '2px' }}>
                    {user?.email}
                  </div>
                </div>

                <button className="pf-dropdown-item" onClick={() => { navigate('/company/profile'); setDropdownOpen(false); }}>
                  <div className="pf-dd-icon" style={{ background: 'rgba(212,160,23,0.12)', color: '#B87333' }}>
                    <i className="fa-solid fa-user" />
                  </div>
                  Profile
                </button>
                <button className="pf-dropdown-item" onClick={() => { navigate('/company/settings'); setDropdownOpen(false); }}>
                  <div className="pf-dd-icon" style={{ background: 'rgba(212,160,23,0.12)', color: '#B87333' }}>
                    <i className="fa-solid fa-cog" />
                  </div>
                  Settings
                </button>

                <div className="pf-dropdown-divider" />

                <button className="pf-dropdown-item danger" onClick={() => { logout(); navigate('/'); }}>
                  <div className="pf-dd-icon" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                    <i className="fa-solid fa-sign-out-alt" />
                  </div>
                  Sign Out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default CompanyNavbar;
