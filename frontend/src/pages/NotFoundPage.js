import React from 'react';
import PermissionLayout from '../components/ui/PermissionLayout';

const NotFoundPage = () => {
  return (
    <PermissionLayout
      iconClass="fa-compass"
      iconColor="#3B82F6"
      iconBg="rgba(59,130,246,0.1)"
      title="Page Not Found"
      subtitle="404"
      description="The page you're looking for doesn't exist or has been moved."
      primaryAction={{
        label: 'Back to Home',
        icon: 'fa-home',
        to: '/'
      }}
    />
  );
};

export default NotFoundPage;
