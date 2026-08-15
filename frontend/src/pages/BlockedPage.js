import React from 'react';
import StatusRestrictionLayout from '../components/ui/StatusRestrictionLayout';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const BlockedPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const todoItems = [
    "Review the reason above to understand the restriction.",
    "Contact Platform Support for further assistance.",
    "Wait until the issue has been resolved by an administrator.",
    "Log out if you cannot proceed."
  ];

  return (
    <StatusRestrictionLayout
      iconClass="fa-ban"
      title="Account Blocked"
      statusType="Blocked"
      reason={user?.company_status_reason}
      updatedBy={user?.company_status_updated_by_name}
      updatedAt={user?.company_status_updated_at}
      todoItems={todoItems}
      primaryLabel="Contact Support"
      primaryIcon="fa-envelope"
      onPrimaryClick={() => window.location.href = 'mailto:support@insightflow.com'}
      secondaryLabel="Log Out"
      secondaryIcon="fa-arrow-right-from-bracket"
      onSecondaryClick={handleLogout}
    />
  );
};

export default BlockedPage;
