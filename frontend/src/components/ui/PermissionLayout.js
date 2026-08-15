import React from 'react';
import { Link } from 'react-router-dom';

const PermissionLayout = ({ 
    iconClass, 
    iconColor = '#F59E0B', 
    iconBg = 'rgba(245,158,11,0.1)', 
    title, 
    subtitle, 
    description,
    primaryAction,
    secondaryAction 
}) => {
    return (
        <div className="d-flex vh-100 align-items-center justify-content-center restriction-page" style={{ position: 'relative', overflow: 'hidden' }}>
            {/* Background Animations */}
            <div className="floating-orb orb-1"></div>
            <div className="floating-orb orb-2"></div>

            <div className="container-fluid" style={{ zIndex: 10 }}>
                <div className="row justify-content-center">
                    <div className="col-11 col-md-8 col-lg-5 text-center">
                        <div className="restriction-card p-5" style={{ animation: 'restrictionCardIn 0.6s cubic-bezier(0.4, 0, 0.2, 1)' }}>
                            <div className="d-inline-flex align-items-center justify-content-center rounded-circle mb-4 restriction-icon-wrapper" style={{ width: '100px', height: '100px', background: iconBg }}>
                                <i className={`fa-solid ${iconClass} fa-3x`} style={{ color: iconColor }}></i>
                            </div>
                            
                            {subtitle && (
                                <div className="mb-2">
                                    <span className="badge px-3 py-2 rounded-pill fw-bold text-uppercase" style={{ background: iconBg, color: iconColor, letterSpacing: '1px' }}>
                                        {subtitle}
                                    </span>
                                </div>
                            )}

                            <h1 className="display-6 fw-bold mb-3 restriction-title text-dark">{title}</h1>
                            
                            <p className="lead restriction-description mb-5" style={{ color: 'rgba(31, 20, 8, 0.7)' }}>
                                {description}
                            </p>

                            <div className="d-flex flex-column flex-sm-row gap-3 justify-content-center align-items-center">
                                {primaryAction && (
                                    primaryAction.to ? (
                                        <Link to={primaryAction.to} className="btn btn-lg btn-primary rounded-pill px-4 fw-bold shadow-sm w-100 w-sm-auto">
                                            {primaryAction.icon && <i className={`fa-solid ${primaryAction.icon} me-2`}></i>}
                                            {primaryAction.label}
                                        </Link>
                                    ) : (
                                        <button onClick={primaryAction.onClick} className="btn btn-lg btn-primary rounded-pill px-4 fw-bold shadow-sm w-100 w-sm-auto">
                                            {primaryAction.icon && <i className={`fa-solid ${primaryAction.icon} me-2`}></i>}
                                            {primaryAction.label}
                                        </button>
                                    )
                                )}
                                
                                {secondaryAction && (
                                    secondaryAction.to ? (
                                        <Link to={secondaryAction.to} className="btn btn-lg btn-light rounded-pill px-4 fw-bold w-100 w-sm-auto">
                                            {secondaryAction.icon && <i className={`fa-solid ${secondaryAction.icon} me-2`}></i>}
                                            {secondaryAction.label}
                                        </Link>
                                    ) : (
                                        <button onClick={secondaryAction.onClick} className="btn btn-lg btn-light rounded-pill px-4 fw-bold w-100 w-sm-auto" style={secondaryAction.style}>
                                            {secondaryAction.icon && <i className={`fa-solid ${secondaryAction.icon} me-2`}></i>}
                                            {secondaryAction.label}
                                        </button>
                                    )
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PermissionLayout;
