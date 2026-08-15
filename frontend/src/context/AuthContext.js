import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

// ── Global Axios Request Interceptor ──────────────────────────────────────────
// Ensures every single request automatically carries the current access token
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token && !config.headers['Authorization']) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Global Axios Response Interceptor ─────────────────────────────────────────
  // Handles token expiration (401) globally across all components
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        const isAuthEndpoint = originalRequest?.url?.includes('/auth/');

        if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
          originalRequest._retry = true;
          const refreshed = await refreshToken();
          if (refreshed) {
            const newToken = localStorage.getItem('access_token');
            originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
            return axios(originalRequest);
          }
          logout();
          window.location.href = '/login';
          return new Promise(() => {}); // Prevent uncaught promise rejection overlay
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      try {
        const decoded = jwtDecode(token);
        if (decoded.exp * 1000 > Date.now()) {
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          fetchUser();
        } else {
          // Try to refresh
          refreshToken().then(refreshed => {
            if (!refreshed) {
              logout();
            }
          });
        }
      } catch (e) {
        logout();
      }
    } else {
      setLoading(false);
    }
  }, []);

  const refreshToken = async () => {
    const refresh = localStorage.getItem('refresh_token');
    if (!refresh) return false;
    try {
      const response = await axios.post(`${API_URL}/auth/refresh/`, { refresh });
      const { access } = response.data;
      localStorage.setItem('access_token', access);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access}`;
      await fetchUser();
      return true;
    } catch (error) {
      return false;
    }
  };

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API_URL}/accounts/users/me/`);
      setUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password, loginType = 'company') => {
    try {
      const response = await axios.post(`${API_URL}/auth/login/`, {
        email,
        password,
        login_type: loginType
      });
      const { access, refresh, user: userData } = response.data;
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access}`;
      setUser(userData);
      return { success: true, user: userData };
    } catch (error) {
      const detail = error.response?.data?.detail || 'Login failed';
      return { success: false, error: detail };
    }
  };

  const logout = async () => {
    const refresh = localStorage.getItem('refresh_token');
    if (refresh) {
      try {
        await axios.post(`${API_URL}/auth/logout/`, { refresh }, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('access_token')}`
          }
        });
      } catch (e) {
        // Ignore logout errors
      }
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
    setLoading(false);
  };

  // Role helpers
  const isPlatformOwner = () => user?.role === 'platform_owner';
  const isCompanyAdmin = () => user?.role === 'company_admin';
  const isCompanyEmployee = () => user?.role === 'company_employee';
  const isCompanyUser = () => isCompanyAdmin() || isCompanyEmployee();

  // Permission helpers
  const hasPermission = (permission) => {
    if (!user) return false;
    if (isPlatformOwner()) return true;
    if (isCompanyAdmin()) return true;
    
    if (isCompanyEmployee()) {
        const role = user.employee_role || 'staff';
        const rolePermissions = {
            'staff': [],
            'manager': ['view_inventory', 'manage_inventory', 'view_analytics', 'manage_analytics', 'view_reports', 'view_sales', 'manage_sales', 'view_customers', 'manage_customers'],
            'inventory_manager': ['view_inventory', 'manage_inventory', 'view_suppliers', 'manage_suppliers', 'view_purchases', 'manage_purchases'],
            'sales_manager': ['view_sales', 'manage_sales', 'view_customers', 'manage_customers', 'view_reports'],
            'analytics_manager': ['view_analytics', 'manage_analytics', 'view_forecasts', 'view_reports'],
        };
        const perms = rolePermissions[role] || [];
        return perms.includes(permission);
    }
    return false;
  };

  const canAccessInventory = () => user?.can_access_inventory || false;
  const canAccessAnalytics = () => user?.can_access_analytics || false;
  const canAccessBusinessAdvisor = () => user?.can_access_business_advisor || false;

  const getCurrencySymbol = () => {
    const currency = user?.company_currency || 'USD';
    const symbols = { USD: '$', EUR: '€', GBP: '£', INR: '₹' };
    return symbols[currency] || '$';
  };

  // Determine redirect path based on role
  const getRedirectPath = () => {
    if (!user) return '/';
    if (isPlatformOwner()) return '/platform/dashboard';
    if (isCompanyUser()) return '/company/dashboard';
    return '/';
  };

  return (
    <AuthContext.Provider value={{
      user, setUser, login, logout, loading, hasPermission,
      isPlatformOwner, isCompanyAdmin, isCompanyEmployee, isCompanyUser,
      canAccessInventory, canAccessAnalytics, canAccessBusinessAdvisor, getCurrencySymbol, getRedirectPath, refreshToken, fetchUser, API_URL
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
