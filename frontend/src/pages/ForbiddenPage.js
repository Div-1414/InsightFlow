import React from 'react';
import PermissionLayout from '../components/ui/PermissionLayout';

const ForbiddenPage = () => {
  return (
    <PermissionLayout
      iconClass="fa-lock"
      iconColor="#F59E0B"
      iconBg="rgba(245,158,11,0.1)"
      title="Access Forbidden"
      description={
        <>
          You don't have permission to access this page.<br/>
          Please contact your administrator if you believe this is an error.
        </>
      }
      primaryAction={{
        label: 'Back to Home',
        icon: 'fa-home',
        to: '/'
      }}
    />
  );
};

export default ForbiddenPage;
