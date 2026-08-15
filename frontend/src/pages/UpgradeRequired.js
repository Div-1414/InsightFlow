import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PermissionLayout from '../components/ui/PermissionLayout';

const UpgradeRequired = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const featureName = location.state?.featureName || 'This feature';
  const requiredPlan = location.state?.requiredPlan || 'a higher plan';

  return (
    <PermissionLayout
      iconClass="fa-gem"
      iconColor="#8B5CF6"
      iconBg="rgba(139,92,246,0.1)"
      title="Upgrade Required"
      subtitle={`Requires ${requiredPlan}`}
      description={
        <>
          <span className="d-block mb-3">{featureName} is not available on your current plan.</span>
          <ul className="list-unstyled text-start d-inline-block m-0" style={{ color: 'rgba(31,20,8,0.7)' }}>
             <li className="mb-2"><i className="fa-solid fa-check text-success me-2"></i> Unlock advanced capabilities</li>
             <li className="mb-2"><i className="fa-solid fa-check text-success me-2"></i> Priority support</li>
             <li><i className="fa-solid fa-check text-success me-2"></i> Increased limits</li>
          </ul>
        </>
      }
      primaryAction={{
        label: 'Upgrade Now',
        icon: 'fa-arrow-up',
        to: '/company/subscription'
      }}
      secondaryAction={{
        label: 'Go Back',
        onClick: () => navigate(-1)
      }}
    />
  );
};

export default UpgradeRequired;
