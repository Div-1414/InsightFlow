import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const FeatureRoute = ({ children, requiredFeature }) => {
  const { user, canAccessInventory, canAccessAnalytics, canAccessBusinessAdvisor, loading } = useAuth();

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  // If not authenticated, let ProtectedRoute handle it
  if (!user) {
    return children || <Outlet />;
  }

  // Platform owners have full access, bypass feature checks
  if (user.role === 'platform_owner') {
    return children || <Outlet />;
  }

  const checkAccess = () => {
    switch (requiredFeature) {
      case 'inventory':
        return { hasAccess: canAccessInventory(), plan: user.company_plan_name || 'Active Plan', name: 'Inventory Management' };
      case 'inventory_treasury':
        return { hasAccess: canAccessInventory() && !canAccessBusinessAdvisor(), plan: user.company_plan_name || 'Active Plan', name: 'Basic Business Treasury (InsightFlow Core Only)' };
      case 'analytics':
        return { hasAccess: canAccessAnalytics(), plan: user.company_plan_name || 'Active Plan', name: 'Analytics & AI Insights' };
      case 'business_advisor':
        return { hasAccess: canAccessBusinessAdvisor(), plan: user.company_plan_name || 'Active Plan', name: 'AI Business Advisor' };
      case 'suite_treasury':
        return { hasAccess: canAccessBusinessAdvisor(), plan: user.company_plan_name || 'Active Plan', name: 'Business Suite Treasury' };
      case 'reports':
        return { hasAccess: canAccessInventory() || canAccessAnalytics(), plan: user.company_plan_name || 'Active Plan', name: 'Reports' };
      default:
        return { hasAccess: true, plan: '', name: '' };
    }
  };

  const { hasAccess, plan, name } = checkAccess();

  if (!hasAccess) {
    return <Navigate to="/upgrade-required" state={{ featureName: name, currentPlan: plan }} replace />;
  }

  return children || <Outlet />;
};

export default FeatureRoute;

