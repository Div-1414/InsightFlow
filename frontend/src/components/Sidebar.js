import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Sidebar = () => {
  const { user, logout, hasPermission, isPlatformOwner, isCompanyAdmin, isCompanyEmployee, canAccessInventory, canAccessAnalytics, canAccessBusinessAdvisor } = useAuth();
  const { darkMode } = useTheme();
  const navigate = useNavigate();

  const basePath = isPlatformOwner() ? '/platform' : '/company';

  const navItems = [
    { path: `${basePath}/dashboard`, icon: 'fa-chart-line', label: 'Dashboard', visible: true },
    { path: `${basePath}/companies`, icon: 'fa-building', label: 'Companies', visible: isPlatformOwner() },
    { path: `${basePath}/users`, icon: 'fa-users', label: 'Users', visible: isPlatformOwner() || isCompanyAdmin() },
    { path: `${basePath}/subscriptions`, icon: 'fa-credit-card', label: 'Subscriptions', visible: isPlatformOwner() },
    { path: `${basePath}/payments`, icon: 'fa-money-bill', label: 'Payments', visible: isPlatformOwner() },
    { path: `${basePath}/inquiries`, icon: 'fa-envelope-open-text', label: 'Inquiries', visible: isPlatformOwner() },
    { path: `${basePath}/inventory`, icon: 'fa-boxes', label: 'Inventory', visible: (isPlatformOwner() || canAccessInventory()) && !isPlatformOwner() },
    { path: `${basePath}/products`, icon: 'fa-box', label: 'Products', visible: (isPlatformOwner() || canAccessInventory()) && !isPlatformOwner() },
    { path: `${basePath}/suppliers`, icon: 'fa-truck', label: 'Suppliers', visible: (isPlatformOwner() || canAccessInventory()) && !isPlatformOwner() },
    { path: `${basePath}/purchases`, icon: 'fa-shopping-cart', label: 'Purchases', visible: (isPlatformOwner() || canAccessInventory()) && !isPlatformOwner() },
    { path: `${basePath}/stock-movements`, icon: 'fa-exchange-alt', label: 'Stock Movements', visible: (isPlatformOwner() || canAccessInventory()) && !isPlatformOwner() },
    { path: `${basePath}/sales-dashboard`, icon: 'fa-chart-bar', label: 'Sales Dashboard', visible: (isPlatformOwner() || canAccessInventory()) && !isPlatformOwner() },
    { path: `${basePath}/customers`, icon: 'fa-user-tie', label: 'Customers', visible: (isPlatformOwner() || canAccessInventory()) && !isPlatformOwner() },
    { path: `${basePath}/sales`, icon: 'fa-receipt', label: 'Sales', visible: (isPlatformOwner() || canAccessInventory()) && !isPlatformOwner() },
    { path: `${basePath}/advisor`, icon: 'fa-lightbulb', label: 'Business Advisor', visible: (isPlatformOwner() || canAccessBusinessAdvisor()) && !isPlatformOwner() },
    { path: `${basePath}/analytics`, icon: 'fa-chart-pie', label: 'Analytics', visible: (isPlatformOwner() || canAccessAnalytics()) && !isPlatformOwner() },
    { path: `${basePath}/datasets`, icon: 'fa-database', label: 'Datasets', visible: (isPlatformOwner() || canAccessAnalytics()) && !isPlatformOwner() },
    { path: `${basePath}/forecasts`, icon: 'fa-chart-bar', label: 'Forecasts', visible: (isPlatformOwner() || canAccessAnalytics()) && !isPlatformOwner() },
    { path: `${basePath}/reports`, icon: 'fa-file-alt', label: 'Reports', visible: isPlatformOwner() || canAccessInventory() || canAccessAnalytics() },
    { path: `${basePath}/notifications`, icon: 'fa-bell', label: 'Notifications', visible: true },
    { path: `${basePath}/settings`, icon: 'fa-cog', label: 'Settings', visible: true },
  ];

  return (
    <div className={`sidebar d-flex flex-column p-3 ${darkMode ? 'bg-dark text-white' : 'bg-white text-dark'}`} style={{ width: '260px', minWidth: '260px', borderRight: '1px solid #dee2e6' }}>
      <div className="d-flex align-items-center mb-4 px-2">
        <div className="d-flex align-items-center justify-content-center rounded-circle me-2" style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, #3B82F6, #1E40AF)' }}>
          <i className="fa-solid fa-bolt text-white"></i>
        </div>
        <h4 className="m-0 fw-bold" style={{ color: '#1E40AF' }}>InsightFlow</h4>
      </div>

      {user && (
        <div className="px-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <div className="d-flex align-items-center justify-content-center rounded-circle fw-bold text-white" style={{ width: '36px', height: '36px', fontSize: '14px', background: 'linear-gradient(135deg, #3B82F6, #1E40AF)' }}>
              {user.first_name?.[0]}{user.last_name?.[0]}
            </div>
            <div>
              <div className="fw-bold small">{user.full_name || user.first_name}</div>
              <div className="text-muted small">{user.role === 'platform_owner' ? 'Platform Owner' : user.role === 'company_admin' ? 'Company Admin' : 'Employee'}</div>
            </div>
          </div>
        </div>
      )}

      <nav className="nav flex-column flex-grow-1">
        {navItems.filter(item => item.visible).map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `nav-link d-flex align-items-center py-2 px-3 rounded mb-1 ${isActive ? 'active bg-primary text-white' : darkMode ? 'text-light' : 'text-dark'}`}
          >
            <i className={`fa-solid ${item.icon} me-3`} style={{ width: '20px' }}></i>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto pt-3 border-top">
        <button className="btn btn-outline-danger w-100" onClick={() => { logout(); navigate('/'); }}>
          <i className="fa-solid fa-sign-out-alt me-2"></i> Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
