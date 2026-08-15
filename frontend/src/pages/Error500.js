import React from 'react';
import PermissionLayout from '../components/ui/PermissionLayout';

const Error500 = () => {
  return (
    <PermissionLayout
      iconClass="fa-server"
      iconColor="#EF4444"
      iconBg="rgba(239,68,68,0.1)"
      title="Something went wrong"
      subtitle="500 Internal Error"
      description="We're experiencing an internal server issue. Our team has been notified and is working to fix it."
      primaryAction={{
        label: 'Refresh Page',
        icon: 'fa-rotate-right',
        onClick: () => window.location.reload()
      }}
      secondaryAction={{
        label: 'Back to Home',
        icon: 'fa-home',
        to: '/'
      }}
    />
  );
};

export default Error500;
