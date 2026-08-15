import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100" style={{ background: '#f8fafc' }}>
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" role="status" style={{ width: '3rem', height: '3rem' }}>
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="text-muted">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  // Check role restrictions
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'platform_owner') {
      return <Navigate to="/platform/dashboard" replace />;
    }
    return <Navigate to="/forbidden" replace />;
  }

  // Check if company is blocked, suspended, or expired
  if (user.role !== 'platform_owner' && user.company) {
    if (user.company_status === 'blocked') {
      return <Navigate to="/blocked" replace />;
    }
    if (user.company_status === 'suspended') {
      return <Navigate to="/company-suspended" replace />;
    }
    if (user.company_status === 'expired') {
      return <Navigate to="/upgrade-required" state={{ featureName: 'your account', currentPlan: 'Expired Plan' }} replace />;
    }
  }

  return children || <Outlet />;
};

export default ProtectedRoute;
