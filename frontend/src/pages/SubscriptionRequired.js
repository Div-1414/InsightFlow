import React from 'react';
import { useLocation } from 'react-router-dom';
import PermissionLayout from '../components/ui/PermissionLayout';

const SubscriptionRequired = () => {
  const location = useLocation();
  const featureName = location.state?.featureName || 'This feature';
  
  return (
    <PermissionLayout
      iconClass="fa-crown"
      iconColor="#D4A017"
      iconBg="rgba(212,160,23,0.1)"
      title="Subscription Required"
      description={`${featureName} requires an active subscription. Upgrade your plan to unlock premium capabilities.`}
      primaryAction={{
        label: 'View Plans',
        icon: 'fa-arrow-up-right-dots',
        to: '/company/subscription'
      }}
      secondaryAction={{
        label: 'Back',
        to: -1 // go back
      }}
    />
  );
};

export default SubscriptionRequired;
