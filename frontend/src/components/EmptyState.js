import React from 'react';
import { Link } from 'react-router-dom';

const EmptyState = ({ icon, title, description, actionLabel, actionRoute, onAction, noCard = false, iconColor = '#D4A017', iconBg = 'rgba(212,160,23,0.1)' }) => {
  const content = (
    <div className={`p-5 text-center d-flex flex-column align-items-center justify-content-center ${noCard ? 'h-100' : 'card-body'}`} style={{ minHeight: noCard ? '400px' : 'auto', animation: 'ifFadeIn 0.5s ease-out' }}>
      <div className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-4 empty-state-icon" style={{ width: '88px', height: '88px', background: iconBg, boxShadow: `0 8px 24px ${iconBg.replace('0.1)', '0.2)')}` }}>
        <i className={`fa-solid ${icon} fa-3x`} style={{ color: iconColor }}></i>
      </div>
      <h4 className="fw-bold mb-2 text-dark">{title}</h4>
      <p className="mb-4 text-muted mx-auto" style={{ maxWidth: '420px', fontSize: '1.05rem' }}>{description}</p>
      {actionLabel && (
        actionRoute ? (
          <Link to={actionRoute} className="btn rounded-pill fw-bold px-4 py-2 shadow-sm" style={{ background: '#1F1408', color: '#fff', transition: 'all 0.2s' }}>
            <i className="fa-solid fa-plus me-2"></i> {actionLabel}
          </Link>
        ) : onAction ? (
          <button className="btn rounded-pill fw-bold px-4 py-2 shadow-sm" onClick={onAction} style={{ background: '#1F1408', color: '#fff', transition: 'all 0.2s' }}>
            <i className="fa-solid fa-plus me-2"></i> {actionLabel}
          </button>
        ) : null
      )}
    </div>
  );

  if (noCard) {
    return content;
  }

  return (
    <div className="card border-0 shadow-sm empty-state-card" style={{ borderRadius: '24px', overflow: 'hidden' }}>
      {content}
    </div>
  );
};

export default EmptyState;
