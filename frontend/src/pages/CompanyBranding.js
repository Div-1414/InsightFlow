import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const CompanyBranding = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Migration: Redirect to the consolidated Company Profile page
    navigate('/company/profile');
  }, [navigate]);

  return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
      <div className="text-center">
        <div className="spinner-border text-primary mb-3" role="status"></div>
        <p className="text-muted-premium">Redirecting to consolidated Profile...</p>
      </div>
    </div>
  );
};

export default CompanyBranding;
