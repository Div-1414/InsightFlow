import React from 'react';
import StatusRestrictionLayout from '../components/ui/StatusRestrictionLayout';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const CompanySuspended = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const todoItems = [
    "Review the suspension reason to understand what is required.",
    "Complete any required actions, such as subscription renewal if applicable.",
    "Contact Platform Support if you believe this suspension is incorrect.",
    "Log out if you cannot proceed."
  ];

  return (
    <StatusRestrictionLayout
      iconClass="fa-circle-pause"
      title="Account Suspended"
      statusType="Suspended"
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

export default CompanySuspended;
