import React from 'react';
import { Link } from 'react-router-dom';

const LockedCard = ({ module, icon, description, price, planName, route }) => {
  return (
    <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '20px', background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)', border: '2px dashed #e2e8f0' }}>
      <div className="card-body p-4 text-center d-flex flex-column">
        <div className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-3" style={{ width: '64px', height: '64px', background: '#f1f5f9' }}>
          <i className={`fa-solid ${icon} fa-2x text-muted`}></i>
        </div>
        <div className="mb-2">
          <i className="fa-solid fa-lock text-muted me-2"></i>
          <span className="badge bg-secondary">{module} Locked</span>
        </div>
        <h5 className="fw-bold text-muted mb-2">{module}</h5>
        <p className="text-muted small mb-3">{description}</p>
        <div className="mt-auto">
          <p className="text-muted mb-2">Upgrade to <strong>{planName}</strong> for {price}</p>
          <Link to={route} className="btn btn-outline-primary rounded-pill fw-bold px-4">
            <i className="fa-solid fa-arrow-up me-2"></i> Upgrade Now
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LockedCard;
