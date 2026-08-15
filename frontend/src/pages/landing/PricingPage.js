import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

// SCROLL REVEAL COMPONENT
const ScrollReveal = ({ children, delay = 0, direction = 'up', className = '' }) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setVisible(true), delay);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [delay]);

  let transform = 'translateY(0)';
  if (!visible) {
    if (direction === 'up') transform = 'translateY(40px)';
    if (direction === 'down') transform = 'translateY(-40px)';
    if (direction === 'left') transform = 'translateX(-40px)';
    if (direction === 'right') transform = 'translateX(40px)';
  }

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: transform,
        transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {children}
    </div>
  );
};

// FAQ ITEM COMPONENT
const FAQItem = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="mb-3">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-100 d-flex justify-content-between align-items-center text-start p-4 bg-white border-0"
        style={{
          borderRadius: isOpen ? '16px 16px 0 0' : '16px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
          transition: 'all 0.3s ease',
          border: '1px solid rgba(0,0,0,0.04)'
        }}
      >
        <span className="fw-bold" style={{ color: '#1F1408', fontSize: '1.05rem' }}>{question}</span>
        <i className={`fa-solid fa-chevron-${isOpen ? 'up' : 'down'}`} style={{ color: '#D4A017' }}></i>
      </button>
      <div
        className="bg-white px-4 overflow-hidden"
        style={{
          maxHeight: isOpen ? '200px' : '0',
          opacity: isOpen ? 1 : 0,
          transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
          borderRadius: '0 0 16px 16px',
          border: isOpen ? '1px solid rgba(0,0,0,0.04)' : 'none',
          borderTop: 'none',
          boxShadow: isOpen ? '0 10px 20px rgba(0,0,0,0.02)' : 'none'
        }}
      >
        <p className="pt-2 pb-4 mb-0" style={{ color: '#6B5236', lineHeight: 1.7 }}>
          {answer}
        </p>
      </div>
    </div>
  );
};

// PRICING PAGE COMPONENT
const PricingPage = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isYearly, setIsYearly] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);

  useEffect(() => {
    const fetchPricing = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_URL}/accounts/pricing-plans/public/`);
        const data = res.data?.results || res.data || [];
        setPlans(data);
        setError(null);
      } catch (err) {
        console.error('Could not load pricing plans.', err);
        setError('Failed to load pricing information. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetchPricing();
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const getPrice = (plan) => {
    if (!plan) return { amount: 0, display: 0, period: '/mo', saving: 0, currency: '$' };
    
    let currencySymbol = '$';
    if (plan.currency === 'INR') currencySymbol = '₹';
    if (plan.currency === 'EUR') currencySymbol = '€';
    if (plan.currency === 'GBP') currencySymbol = '£';

    if (isYearly) {
      const yearly = parseFloat(plan.price_yearly) || 0;
      const saving = parseFloat(plan.yearly_savings) || 0;
      return { 
        amount: (yearly / 12).toFixed(0), 
        display: yearly, 
        period: '/mo, billed annually', 
        saving: saving,
        currency: currencySymbol
      };
    }
    
    return { 
      amount: parseFloat(plan.price_monthly) || 0, 
      display: parseFloat(plan.price_monthly) || 0, 
      period: '/mo', 
      saving: 0,
      currency: currencySymbol
    };
  };

  const corePlan = plans.find(p => p.slug === 'inventory');
  const suitePlan = plans.find(p => p.slug === 'business_suite');

  const customStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700;9..144,800&family=JetBrains+Mono:wght@400;500;600&display=swap');

    .page-wrapper { font-family: 'Inter', system-ui, -apple-system, sans-serif; overflow-x: hidden; background: #FFFCF7; color: #1F1408; }
    .display-serif { font-family: 'Fraunces', 'Playfair Display', Georgia, serif; letter-spacing: -0.02em; }
    .gradient-text { background: linear-gradient(135deg, #D4A017, #FF8C00); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    
    /* Buttons */
    .btn-premium { background: linear-gradient(135deg, #D4A017, #FF8C00); color: white; border: none; box-shadow: 0 8px 22px rgba(210, 140, 50, 0.35); transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
    .btn-premium:hover { transform: translateY(-2px); box-shadow: 0 14px 34px rgba(210, 140, 50, 0.4); color: white; }
    .btn-outline-premium { background: transparent; color: #1F1408; border: 1px solid rgba(0,0,0,0.1); box-shadow: 0 4px 12px rgba(0,0,0,0.03); transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
    .btn-outline-premium:hover { border-color: #D4A017; color: #D4A017; box-shadow: 0 8px 24px rgba(210, 140, 50, 0.1); transform: translateY(-2px); }

    /* Nav */
    .nav-link-custom { color: #6B5236 !important; font-weight: 500; font-size: 14.5px; padding: 8px 16px !important; transition: all 0.3s; border-radius: 8px; }
    .nav-link-custom:hover { color: #1F1408 !important; background: rgba(0,0,0,0.03); }
    .nav-link-custom.active { color: #1F1408 !important; font-weight: 600; }
    .dropdown-item-custom { padding: 12px 16px; border-radius: 12px; transition: all 0.2s; }
    .dropdown-item-custom:hover { background: rgba(212,160,23,0.08); transform: translateX(4px); }

    /* Toggle */
    .toggle-wrapper { background: #F8F5F0; padding: 6px; border-radius: 100px; display: inline-flex; position: relative; border: 1px solid rgba(0,0,0,0.04); box-shadow: inset 0 2px 4px rgba(0,0,0,0.02); }
    .toggle-btn { padding: 10px 24px; border-radius: 100px; font-weight: 600; font-size: 14px; cursor: pointer; transition: all 0.3s ease; position: relative; z-index: 2; border: none; background: transparent; }
    .toggle-btn.active { color: #1F1408; }
    .toggle-btn:not(.active) { color: #8A7A68; }
    .toggle-slider { position: absolute; top: 6px; bottom: 6px; width: 50%; background: white; border-radius: 100px; box-shadow: 0 4px 12px rgba(0,0,0,0.08); transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1); z-index: 1; }

    /* Pricing Cards */
    .pricing-card { background: white; border-radius: 24px; padding: 40px; border: 1px solid rgba(0,0,0,0.05); box-shadow: 0 20px 40px rgba(0,0,0,0.03); transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1); position: relative; height: 100%; display: flex; flex-direction: column; }
    .pricing-card:hover { transform: translateY(-8px); box-shadow: 0 32px 64px rgba(0,0,0,0.06); }
    .pricing-card.premium { border: 1px solid transparent; background: linear-gradient(white, white) padding-box, linear-gradient(135deg, #D4A017, #FF8C00) border-box; box-shadow: 0 24px 48px rgba(210, 140, 50, 0.12); }
    .pricing-card.premium:hover { box-shadow: 0 32px 64px rgba(210, 140, 50, 0.2); }
    
    .badge-soft { display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 100px; background: rgba(212,160,23,0.1); color: #B87333; font-weight: 700; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; border: 1px solid rgba(212,160,23,0.15); }
    .badge-status { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 100px; font-weight: 600; font-size: 10px; letter-spacing: 0.05em; text-transform: uppercase; }

    /* Features List */
    .feature-item { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 16px; color: #3A2A18; font-size: 15px; }
    .feature-icon { color: #10B981; font-size: 14px; margin-top: 4px; flex-shrink: 0; }
    .feature-icon.premium { color: #D4A017; }

    /* Comparison Table */
    .compare-container { background: white; border-radius: 24px; border: 1px solid rgba(0,0,0,0.05); box-shadow: 0 24px 64px rgba(0,0,0,0.04); overflow: hidden; }
    .compare-table { width: 100%; border-collapse: collapse; }
    .compare-table th { padding: 24px 20px; font-weight: 600; text-align: center; background: #F8F5F0; border-bottom: 2px solid #EBE4D8; position: sticky; top: 0; z-index: 10; }
    .compare-table td { padding: 20px; border-bottom: 1px solid #F0ECE4; text-align: center; vertical-align: middle; transition: background 0.3s; }
    .compare-table tbody tr:hover td { background: #FAF8F5; }
    .compare-table td:first-child { text-align: left; font-weight: 500; color: #3A2A18; width: 40%; }
    .compare-table .category-row td { background: #FAF8F5; font-weight: 700; color: #1F1408; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.08em; padding: 16px 20px; text-align: left; }
    
    .footer-link { color: rgba(255,248,240,0.55); text-decoration: none; transition: color 0.2s; }
    .footer-link:hover { color: #F5C55A; }
    
    /* Skeleton Loading */
    @keyframes shimmer {
      0% { background-position: -1000px 0; }
      100% { background-position: 1000px 0; }
    }
    .skeleton {
      background: #f6f7f8;
      background-image: linear-gradient(to right, #f6f7f8 0%, #edeef1 20%, #f6f7f8 40%, #f6f7f8 100%);
      background-repeat: no-repeat;
      background-size: 1000px 100%;
      display: inline-block;
      position: relative;
      animation-duration: 2s;
      animation-fill-mode: forwards;
      animation-iteration-count: infinite;
      animation-name: shimmer;
      animation-timing-function: linear;
      border-radius: 8px;
    }
  `;

  const cPrice = getPrice(corePlan);
  const sPrice = getPrice(suitePlan);

  // We maintain a fallback comparison matrix if the user hasn't created a dynamic one in backend.
  // We use this only to ensure the UI remains beautiful if backend doesn't strictly provide categorized feature flags.
  const compareCategories = [
    {
      name: 'Operations & Inventory',
      features: [
        { name: 'Core Inventory Management', core: true, suite: true },
        { name: 'Stock Alerts & Replenishment', core: true, suite: true },
        { name: 'Supplier & Purchase Orders', core: true, suite: true },
        { name: 'Multi-Warehouse Tracking', core: false, suite: true },
        { name: 'Automated Demand Forecasting', core: false, suite: true },
      ]
    },
    {
      name: 'Analytics & Reporting',
      features: [
        { name: 'Basic Export Reports', core: true, suite: true },
        { name: 'Visual Dashboard', core: true, suite: true },
        { name: 'Cost & Margin Analysis', core: false, suite: true },
        { name: 'Executive Business Intelligence', core: false, suite: true },
        { name: 'Custom KPI Tracking', core: false, suite: true },
      ]
    },
    {
      name: 'Advanced & AI',
      features: [
        { name: 'Role-Based Access Control', core: true, suite: true },
        { name: 'Multi-Currency Support', core: false, suite: true },
        { name: 'API Access & Webhooks', core: false, suite: true },
        { name: 'AI Business Advisor (Beta)', core: false, suite: true },
      ]
    },
    {
      name: 'Support',
      features: [
        { name: 'Standard Email Support', core: true, suite: true },
        { name: 'Priority 24/7 Support', core: false, suite: true },
        { name: 'Dedicated Account Manager', core: false, suite: true },
      ]
    }
  ];

  return (
    <div className="page-wrapper position-relative">
      <style dangerouslySetInnerHTML={{ __html: customStyles }} />
      
      {/* HEADER / NAVBAR */}
      <nav
        className="navbar navbar-expand-lg sticky-top"
        style={{
          zIndex: 1000,
          background: scrolled ? 'rgba(255, 252, 245, 0.82)' : 'transparent',
          backdropFilter: scrolled ? 'blur(22px) saturate(180%)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(22px) saturate(180%)' : 'none',
          borderBottom: scrolled ? '1px solid rgba(184,115,51,0.1)' : '1px solid transparent',
          boxShadow: scrolled ? '0 4px 30px rgba(184,115,51,0.08)' : 'none',
          transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
          padding: scrolled ? '10px 0' : '24px 0',
        }}
      >
        <div className="container">
          <Link
            className="navbar-brand fw-bold d-flex align-items-center gap-3"
            to="/"
            style={{ transition: 'transform 0.3s ease' }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.02)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <div
              className="d-flex align-items-center justify-content-center position-relative"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #D4A017, #FF8C00)',
                boxShadow: '0 8px 22px rgba(210, 140, 50, 0.35), inset 0 1px 0 rgba(255,255,255,0.4)',
              }}
            >
              <i className="fa-solid fa-bolt text-white" style={{ fontSize: '17px' }}></i>
            </div>
            <span className="fs-4 fw-bold" style={{ color: '#1F1408', letterSpacing: '-0.6px' }}>
              InsightFlow
            </span>
          </Link>

          <button
            className="navbar-toggler border-0"
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            style={{ padding: '8px' }}
          >
            <span
              className="navbar-toggler-icon"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3e%3cpath stroke='rgba(31,20,8,0.85)' stroke-linecap='round' stroke-miterlimit='10' stroke-width='2' d='M4 7h22M4 15h22M4 23h22'/%3e%3c/svg%3e")`,
              }}
            ></span>
          </button>

          <div className={`collapse navbar-collapse ${mobileOpen ? 'show' : ''}`}>
            <ul className="navbar-nav ms-auto align-items-center gap-1">
              <li className="nav-item">
                <Link className="nav-link nav-link-custom" to="/" onClick={() => setMobileOpen(false)}>Home</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link nav-link-custom" to="/services" onClick={() => setMobileOpen(false)}>Services</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link nav-link-custom" to="/about" onClick={() => setMobileOpen(false)}>About</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link nav-link-custom active" to="/pricing" onClick={() => setMobileOpen(false)}>Pricing</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link nav-link-custom" to="/contact" onClick={() => setMobileOpen(false)}>Contact</Link>
              </li>
              <li className="nav-item dropdown ms-lg-2">
                <button
                  className="btn dropdown-toggle fw-semibold px-4 rounded-pill btn-premium" onClick={() => setLoginMenuOpen(!loginMenuOpen)}
                  style={{
                    background: 'linear-gradient(135deg, #D4A017, #FF8C00)',
                    border: 'none',
                    color: 'white',
                    boxShadow: '0 8px 22px rgba(210, 140, 50, 0.35)',
                    fontSize: '14px',
                    letterSpacing: '0.3px',
                    padding: '10px 22px',
                  }}
                >
                  <i className="fa-solid fa-user me-2" style={{ fontSize: '12px' }}></i>Sign In
                </button>
                <ul
                  className={`dropdown-menu dropdown-menu-end border-0 ${loginMenuOpen ? 'show' : ''}`}
                  style={{
                    borderRadius: '22px',
                    boxShadow: '0 24px 60px rgba(184,115,51,0.18)',
                    background: 'rgba(255, 252, 245, 0.96)',
                    backdropFilter: 'blur(22px)',
                    padding: '12px',
                    minWidth: '260px',
                    marginTop: '14px',
                  }}
                >
                  <li>
                    <Link className="dropdown-item dropdown-item-custom" to="/platform/login" style={{ color: '#1F1408' }}>
                      <div className="d-flex align-items-center gap-3">
                        <div className="d-flex align-items-center justify-content-center rounded-3" style={{ width: '38px', height: '38px', background: 'linear-gradient(135deg, #D4A017, #FF8C00)' }}>
                          <i className="fa-solid fa-user-shield text-white" style={{ fontSize: '13px' }}></i>
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14px', color: '#1F1408' }}>Platform Owner</div>
                          <div style={{ fontSize: '12px', color: '#A89080' }}>Manage your SaaS platform</div>
                        </div>
                      </div>
                    </Link>
                  </li>
                  <li><hr className="dropdown-divider" style={{ margin: '8px 16px', opacity: 0.15 }} /></li>
                  <li>
                    <Link className="dropdown-item dropdown-item-custom" to="/company/login" style={{ color: '#1F1408' }}>
                      <div className="d-flex align-items-center gap-3">
                        <div className="d-flex align-items-center justify-content-center rounded-3" style={{ width: '38px', height: '38px', background: 'linear-gradient(135deg, #059669, #10B981)' }}>
                          <i className="fa-solid fa-building text-white" style={{ fontSize: '13px' }}></i>
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14px', color: '#1F1408' }}>Company Login</div>
                          <div style={{ fontSize: '12px', color: '#A89080' }}>Access your dashboard</div>
                        </div>
                      </div>
                    </Link>
                  </li>
                </ul>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="position-relative overflow-hidden" style={{ padding: '80px 0 60px', background: 'radial-gradient(ellipse at top, #FFF0DA 0%, #FFFCF7 70%)' }}>
        <div className="container position-relative text-center" style={{ zIndex: 2 }}>
          <ScrollReveal>
            <span className="badge-soft mb-4">
              <i className="fa-solid fa-tag" style={{ fontSize: 11 }}></i> Simple & Transparent
            </span>
          </ScrollReveal>
          <ScrollReveal delay={100}>
            <h1 className="display-serif mb-4" style={{ color: '#1F1408', fontSize: 'clamp(2.5rem, 5vw, 4rem)', lineHeight: 1.15, fontWeight: 600 }}>
              Invest in your <span className="gradient-text" style={{ fontStyle: 'italic' }}>operational scale</span>
            </h1>
          </ScrollReveal>
          <ScrollReveal delay={200}>
            <p className="mx-auto mb-5" style={{ color: '#6B5236', fontSize: '18px', maxWidth: '640px', lineHeight: 1.7 }}>
              Start with the core logistics framework, or upgrade to Business Suite for AI advisory and advanced financial intelligence.
            </p>
          </ScrollReveal>
          
          <ScrollReveal delay={300}>
            {!loading && !error && (
              <div className="toggle-wrapper mb-4">
                <div
                  className="toggle-slider"
                  style={{ transform: isYearly ? 'translateX(100%)' : 'translateX(0)' }}
                ></div>
                <button className={`toggle-btn ${!isYearly ? 'active' : ''}`} onClick={() => setIsYearly(false)}>
                  Monthly billing
                </button>
                <button className={`toggle-btn ${isYearly ? 'active' : ''}`} onClick={() => setIsYearly(true)}>
                  Annual billing <span className="ms-1" style={{ color: '#10B981', fontSize: '12px' }}>(-20%)</span>
                </button>
              </div>
            )}
            {loading && (
              <div className="skeleton mb-4" style={{ width: '280px', height: '48px', borderRadius: '100px', margin: '0 auto' }}></div>
            )}
            
            <div className="d-flex flex-wrap justify-content-center gap-4 mt-3 opacity-75">
              <span style={{ fontSize: 13, color: '#8A7A68', fontWeight: 500 }}><i className="fa-solid fa-check text-success me-1"></i> No Hidden Fees</span>
              <span style={{ fontSize: 13, color: '#8A7A68', fontWeight: 500 }}><i className="fa-solid fa-check text-success me-1"></i> Cancel Anytime</span>
              <span style={{ fontSize: 13, color: '#8A7A68', fontWeight: 500 }}><i className="fa-solid fa-check text-success me-1"></i> Bank-Level Security</span>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ERROR STATE */}
      {error && !loading && (
        <section style={{ padding: '20px 0 60px' }}>
          <div className="container">
            <div className="alert alert-danger text-center shadow-sm" style={{ borderRadius: '16px', background: '#FFF5F5', border: '1px solid #FFE3E3', color: '#C92A2A' }}>
              <i className="fa-solid fa-triangle-exclamation me-2"></i> {error}
            </div>
          </div>
        </section>
      )}

      {/* PRICING CARDS */}
      {(!error || loading) && (
      <section style={{ padding: '40px 0 80px' }}>
        <div className="container">
          <div className="row justify-content-center g-4">
            
            {/* Core Plan */}
            <div className="col-lg-5 col-md-6">
              <ScrollReveal delay={100} className="h-100">
                <div className="pricing-card">
                  {loading ? (
                    <div>
                      <div className="skeleton mb-3" style={{ height: '36px', width: '60%' }}></div>
                      <div className="skeleton mb-4" style={{ height: '24px', width: '90%' }}></div>
                      <div className="skeleton mb-4 mt-4" style={{ height: '60px', width: '40%' }}></div>
                      <div className="skeleton mb-5" style={{ height: '50px', width: '100%', borderRadius: '100px' }}></div>
                      <div className="skeleton mb-3" style={{ height: '16px', width: '40%' }}></div>
                      {[1,2,3,4,5].map(i => <div key={i} className="skeleton mb-3" style={{ height: '20px', width: '80%' }}></div>)}
                    </div>
                  ) : (
                  <>
                  <div>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h3 className="display-serif fw-bold mb-0" style={{ color: '#1F1408', fontSize: '1.8rem' }}>
                        {corePlan?.plan_type_display || corePlan?.name || 'InsightFlow Core'}
                      </h3>
                      {corePlan?.status_display && (
                        <span className="badge-status" style={{ background: corePlan?.is_active ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: corePlan?.is_active ? '#059669' : '#DC2626' }}>
                          {corePlan.status_display}
                        </span>
                      )}
                    </div>
                    <p style={{ color: '#6B5236', fontSize: '15px', lineHeight: 1.6, minHeight: '50px' }}>
                      {corePlan?.description || 'Everything you need to modernize your local inventory operations.'}
                    </p>
                    
                    <div className="d-flex align-items-baseline mb-4 mt-4">
                      <span className="fw-bold" style={{ fontSize: '3.5rem', color: '#1F1408', lineHeight: 1 }}>
                        {cPrice.currency}{isYearly ? cPrice.amount : cPrice.display}
                      </span>
                      <span className="ms-2" style={{ color: '#8A7A68', fontSize: '15px', fontWeight: 500 }}>{cPrice.period}</span>
                    </div>
                    {isYearly && cPrice.saving > 0 ? (
                      <div className="mb-4" style={{ color: '#10B981', fontSize: '14px', fontWeight: 600 }}>
                        Billed {cPrice.currency}{cPrice.display} yearly. Save {cPrice.currency}{cPrice.saving}.
                      </div>
                    ) : (
                      <div className="mb-4" style={{ height: '21px' }}></div>
                    )}
                    
                    <Link to="/company/login" className="btn btn-outline-premium w-100 rounded-pill py-3 fw-bold mb-5" style={{ fontSize: '15px' }}>
                      {corePlan?.free_trial_available ? `Start Free ${corePlan.trial_duration_days}-Day Trial` : 'Get Started with Core'}
                    </Link>
                  </div>
                  
                  <div className="mt-auto">
                    <h6 className="fw-bold mb-4 text-uppercase" style={{ fontSize: '12px', letterSpacing: '0.1em', color: '#8A7A68' }}>Included features:</h6>
                    
                    {corePlan?.features?.length > 0 ? (
                      corePlan.features.map(feature => (
                        <div className="feature-item" key={feature.id || feature.name}>
                          <i className="fa-solid fa-circle-check feature-icon"></i>
                          <span className={feature.is_highlighted ? "fw-semibold" : ""}>{feature.name}</span>
                        </div>
                      ))
                    ) : (
                      <>
                        <div className="feature-item">
                          <i className="fa-solid fa-circle-check feature-icon"></i>
                          <span>Unlimited product SKUs & categories</span>
                        </div>
                        <div className="feature-item">
                          <i className="fa-solid fa-circle-check feature-icon"></i>
                          <span>Real-time stock tracking & alerts</span>
                        </div>
                        <div className="feature-item">
                          <i className="fa-solid fa-circle-check feature-icon"></i>
                          <span>Supplier & purchase order management</span>
                        </div>
                      </>
                    )}
                  </div>
                  </>
                  )}
                </div>
              </ScrollReveal>
            </div>

            {/* Business Suite Plan */}
            <div className="col-lg-5 col-md-6">
              <ScrollReveal delay={200} className="h-100">
                <div className="pricing-card premium">
                  {loading ? (
                    <div>
                      <div className="skeleton mb-3" style={{ height: '36px', width: '60%' }}></div>
                      <div className="skeleton mb-4" style={{ height: '24px', width: '90%' }}></div>
                      <div className="skeleton mb-4 mt-4" style={{ height: '60px', width: '40%' }}></div>
                      <div className="skeleton mb-5" style={{ height: '50px', width: '100%', borderRadius: '100px' }}></div>
                      <div className="skeleton mb-3" style={{ height: '16px', width: '40%' }}></div>
                      {[1,2,3,4,5].map(i => <div key={i} className="skeleton mb-3" style={{ height: '20px', width: '80%' }}></div>)}
                    </div>
                  ) : (
                  <>
                  <div className="position-absolute" style={{ top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #D4A017, #FF8C00)' }}></div>
                  <div className="position-absolute badge bg-dark text-white rounded-pill px-3 py-1 fw-bold" style={{ top: '24px', right: '32px', fontSize: '11px', letterSpacing: '0.05em' }}>
                    RECOMMENDED
                  </div>
                  
                  <div>
                    <div className="d-flex justify-content-between align-items-start mb-2 pe-5">
                      <h3 className="display-serif fw-bold mb-0" style={{ color: '#1F1408', fontSize: '1.8rem' }}>
                        {suitePlan?.plan_type_display || suitePlan?.name || 'Business Suite'}
                      </h3>
                      {suitePlan?.status_display && (
                        <span className="badge-status" style={{ background: suitePlan?.is_active ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: suitePlan?.is_active ? '#059669' : '#DC2626' }}>
                          {suitePlan.status_display}
                        </span>
                      )}
                    </div>
                    <p style={{ color: '#6B5236', fontSize: '15px', lineHeight: 1.6, minHeight: '50px' }}>
                      {suitePlan?.description || 'Advanced analytics, AI advisory, and full business intelligence.'}
                    </p>
                    
                    <div className="d-flex align-items-baseline mb-4 mt-4">
                      <span className="fw-bold" style={{ fontSize: '3.5rem', color: '#1F1408', lineHeight: 1 }}>
                        {sPrice.currency}{isYearly ? sPrice.amount : sPrice.display}
                      </span>
                      <span className="ms-2" style={{ color: '#8A7A68', fontSize: '15px', fontWeight: 500 }}>{sPrice.period}</span>
                    </div>
                    {isYearly && sPrice.saving > 0 ? (
                      <div className="mb-4" style={{ color: '#10B981', fontSize: '14px', fontWeight: 600 }}>
                        Billed {sPrice.currency}{sPrice.display} yearly. Save {sPrice.currency}{sPrice.saving}.
                      </div>
                    ) : (
                      <div className="mb-4" style={{ height: '21px' }}></div>
                    )}
                    
                    <Link to="/company/login" className="btn btn-premium w-100 rounded-pill py-3 fw-bold mb-5" style={{ fontSize: '15px' }}>
                      {suitePlan?.free_trial_available ? `Start Free ${suitePlan.trial_duration_days}-Day Trial` : 'Get Started with Suite'}
                    </Link>
                  </div>
                  
                  <div className="mt-auto">
                    <h6 className="fw-bold mb-4 text-uppercase" style={{ fontSize: '12px', letterSpacing: '0.1em', color: '#1F1408' }}>Everything in Core, plus:</h6>
                    
                    {suitePlan?.features?.length > 0 ? (
                      suitePlan.features.map(feature => (
                        <div className="feature-item" key={feature.id || feature.name}>
                          <i className="fa-solid fa-circle-check feature-icon premium"></i>
                          <span className={feature.is_highlighted ? "fw-semibold" : ""}>{feature.name}</span>
                        </div>
                      ))
                    ) : (
                      <>
                        <div className="feature-item">
                          <i className="fa-solid fa-circle-check feature-icon premium"></i>
                          <span className="fw-semibold">AI Business Advisor (Beta)</span>
                        </div>
                        <div className="feature-item">
                          <i className="fa-solid fa-circle-check feature-icon premium"></i>
                          <span>Executive financial reports & margins</span>
                        </div>
                        <div className="feature-item">
                          <i className="fa-solid fa-circle-check feature-icon premium"></i>
                          <span>Demand forecasting algorithms</span>
                        </div>
                      </>
                    )}
                  </div>
                  </>
                  )}
                </div>
              </ScrollReveal>
            </div>
            
          </div>
        </div>
      </section>
      )}

      {/* COMPARISON TABLE */}
      {(!error || loading) && (
      <section style={{ padding: '60px 0' }}>
        <div className="container">
          <ScrollReveal>
            <div className="text-center mb-5">
              <h2 className="display-serif mb-3" style={{ color: '#1F1408', fontSize: '2.5rem', fontWeight: 500 }}>
                Compare <span className="gradient-text" style={{ fontStyle: 'italic' }}>features</span>
              </h2>
              <p style={{ color: '#6B5236', fontSize: '17px' }}>A detailed breakdown of system capabilities.</p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={100}>
            <div className="row justify-content-center">
              <div className="col-lg-10">
                <div className="compare-container table-responsive">
                  <table className="compare-table">
                    <thead>
                      <tr>
                        <th style={{ width: '40%', textAlign: 'left', paddingLeft: '32px' }}>Capabilities</th>
                        <th style={{ width: '30%', color: '#6B5236', fontWeight: 600 }}>{corePlan?.plan_type_display || 'InsightFlow Core'}</th>
                        <th style={{ width: '30%', color: '#1F1408', fontWeight: 700 }}>
                          {suitePlan?.plan_type_display || 'Business Suite'}
                          <div style={{ fontSize: '11px', color: '#D4A017', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Recommended</div>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {compareCategories.map((cat, i) => (
                        <React.Fragment key={i}>
                          <tr className="category-row">
                            <td colSpan="3" style={{ paddingLeft: '32px' }}>{cat.name}</td>
                          </tr>
                          {cat.features.map((feat, j) => (
                            <tr key={`${i}-${j}`}>
                              <td style={{ paddingLeft: '32px', color: '#4A3B2C' }}>{feat.name}</td>
                              <td>
                                {feat.core ? (
                                  <i className="fa-solid fa-check" style={{ color: '#10B981', fontSize: '18px' }}></i>
                                ) : (
                                  <i className="fa-solid fa-minus" style={{ color: '#D4C8BC', fontSize: '16px' }}></i>
                                )}
                              </td>
                              <td>
                                {feat.suite ? (
                                  <i className="fa-solid fa-check" style={{ color: '#D4A017', fontSize: '18px' }}></i>
                                ) : (
                                  <i className="fa-solid fa-minus" style={{ color: '#D4C8BC', fontSize: '16px' }}></i>
                                )}
                              </td>
                            </tr>
                          ))}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
      )}

      {/* FAQ SECTION */}
      <section style={{ padding: '60px 0 80px' }}>
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <ScrollReveal>
                <div className="text-center mb-5">
                  <h2 className="display-serif mb-3" style={{ color: '#1F1408', fontSize: '2.5rem', fontWeight: 500 }}>
                    Frequently asked <span className="gradient-text" style={{ fontStyle: 'italic' }}>questions</span>
                  </h2>
                </div>
              </ScrollReveal>
              
              <ScrollReveal delay={150}>
                <FAQItem 
                  question="Which plan is best for my business?"
                  answer="If you are just starting and need robust inventory tracking, Core is perfect. If you want actionable AI insights, financial forecasting, and margin tracking, we highly recommend upgrading to the Business Suite."
                />
                <FAQItem 
                  question="Can I upgrade or downgrade later?"
                  answer="Yes. You can switch between plans at any time from your tenant console. Prorated charges will be applied automatically based on your billing cycle."
                />
                <FAQItem 
                  question="What happens after the Business Suite trial?"
                  answer="After your trial period, you will be prompted to select a paid plan. If you choose not to subscribe, your account will be paused, but no data will be lost."
                />
                <FAQItem 
                  question="How do payments work?"
                  answer="We securely process all payments via Stripe. You can choose to be billed monthly or annually. Invoices are automatically generated and stored in your dashboard."
                />
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section style={{ padding: '80px 0 100px' }}>
        <div className="container">
          <ScrollReveal>
            <div className="text-center p-5 position-relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1F1408, #3A2A18)', borderRadius: '32px', boxShadow: '0 32px 64px rgba(31,20,8,0.2)' }}>
              <div className="position-absolute" style={{ top: '-50%', left: '-10%', width: '50%', height: '200%', background: 'radial-gradient(ellipse, rgba(255,140,0,0.15) 0%, transparent 70%)', pointerEvents: 'none', transform: 'rotate(15deg)' }}></div>
              <div className="position-absolute" style={{ top: '-20%', right: '-10%', width: '40%', height: '150%', background: 'radial-gradient(ellipse, rgba(212,160,23,0.15) 0%, transparent 70%)', pointerEvents: 'none', transform: 'rotate(-15deg)' }}></div>
              
              <div className="position-relative" style={{ zIndex: 2 }}>
                <h2 className="display-serif mb-3 text-white" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)' }}>Ready to transform your business?</h2>
                <p className="mx-auto mb-5" style={{ color: 'rgba(255,255,255,0.7)', fontSize: '18px', maxWidth: '600px', lineHeight: 1.6 }}>
                  Join top-tier companies managing their operations through InsightFlow. Start your free Business Suite trial today.
                </p>
                
                <div className="d-flex flex-column flex-sm-row justify-content-center gap-3">
                  <Link to="/company/login" className="btn btn-premium rounded-pill py-3 px-5 fw-bold" style={{ fontSize: '15px' }}>
                    Start Free Trial
                  </Link>
                  <Link to="/contact" className="btn rounded-pill py-3 px-5 fw-bold" style={{ background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.15)', fontSize: '15px', transition: 'all 0.3s' }} onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.15)'; e.currentTarget.style.transform = 'translateY(-2px)' }} onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.transform = 'translateY(0)' }}>
                    Contact Sales
                  </Link>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ background: 'linear-gradient(180deg, #2D1B0E 0%, #14090A 100%)', padding: '70px 0 30px', position: 'relative', overflow: 'hidden' }}>
        <div className="position-absolute" style={{ top: -200, left: '50%', transform: 'translateX(-50%)', width: 800, height: 400, background: 'radial-gradient(ellipse, rgba(255,140,0,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div className="container position-relative">
          <div className="row g-5 mb-5">
            <div className="col-lg-5 pe-lg-5">
              <Link className="d-flex align-items-center gap-3 mb-4 text-decoration-none" to="/">
                <div className="d-flex align-items-center justify-content-center" style={{ width: 42, height: 42, borderRadius: 12, background: 'linear-gradient(135deg, #D4A017, #FF8C00)', boxShadow: '0 8px 20px rgba(255,140,0,0.35)' }}>
                  <i className="fa-solid fa-bolt text-white" style={{ fontSize: 16 }}></i>
                </div>
                <span className="fs-4 fw-bold" style={{ color: '#FFF8F0', letterSpacing: '-0.5px' }}>InsightFlow</span>
              </Link>
              <p style={{ color: 'rgba(255,248,240,0.55)', fontSize: '14px', lineHeight: 1.7, marginBottom: 24 }}>
                An advanced multi-tenant SaaS integration environment coupling core business logic layers with algorithmic regression modeling frameworks. Crafted for absolute precision.
              </p>
              <div className="p-3 rounded-4 d-inline-flex flex-column" style={{ background: 'rgba(255,248,240,0.06)', border: '1px solid rgba(255,248,240,0.08)' }}>
                <span style={{ fontSize: 11, textTransform: 'uppercase', color: '#F5C55A', fontWeight: 700, letterSpacing: '0.1em' }}>Core Architectural Engineering</span>
                <span className="fw-bold fs-6 mt-1" style={{ color: '#FFF8F0', letterSpacing: '-0.02em' }}>Divy Javiya</span>
                <span style={{ fontSize: 12, color: 'rgba(255,248,240,0.45)', marginTop: 2 }}>Information Technology Major Project Platform</span>
              </div>
            </div>

            <div className="col-lg-3 col-6 ms-auto">
              <h6 className="fw-bold mb-3" style={{ color: '#F5C55A', fontSize: '12px', letterSpacing: '1.6px', textTransform: 'uppercase' }}>System Modules</h6>
              <ul className="list-unstyled" style={{ fontSize: 14 }}>
                <li className="mb-2"><Link to="/about" className="footer-link">Project Overview</Link></li>
                <li className="mb-2"><Link to="/pricing" className="footer-link">System Subscription Tiers</Link></li>
                <li className="mb-2"><Link to="/contact" className="footer-link">Technical Support</Link></li>
              </ul>
            </div>

            <div className="col-lg-3 col-6">
              <h6 className="fw-bold mb-3" style={{ color: '#F5C55A', fontSize: '12px', letterSpacing: '1.6px', textTransform: 'uppercase' }}>Gateways</h6>
              <ul className="list-unstyled" style={{ fontSize: 14 }}>
                <li className="mb-2"><Link to="/company/login" className="footer-link">Tenant Console</Link></li>
                <li className="mb-2"><Link to="/platform/login" className="footer-link">Global Administrator</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-4 d-flex flex-wrap justify-content-between align-items-center gap-2" style={{ borderTop: '1px solid rgba(255,248,240,0.08)' }}>
            <p className="mb-0" style={{ color: 'rgba(255,248,240,0.42)', fontSize: 13 }}>
              © 2026 InsightFlow Platform • Developed by Divy Javiya. All rights operational.
            </p>
            <div className="d-flex gap-3" style={{ fontSize: 13 }}>
              <a href="#!" onClick={(e) => e.preventDefault()} className="d-flex align-items-center justify-content-center" style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,248,240,0.06)', color: 'rgba(255,248,240,0.7)', border: '1px solid rgba(255,248,240,0.08)', transition: 'all 0.3s ease', textDecoration: 'none' }} onMouseEnter={(e) => { e.currentTarget.style.background = 'linear-gradient(135deg, #D4A017, #FF8C00)'; e.currentTarget.style.color = 'white'; e.currentTarget.style.transform = 'translateY(-2px)'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,248,240,0.06)'; e.currentTarget.style.color = 'rgba(255,248,240,0.7)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
                <i className="fa-brands fa-github" style={{ fontSize: 13 }}></i>
              </a>
              <a href="#!" onClick={(e) => e.preventDefault()} className="d-flex align-items-center justify-content-center" style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,248,240,0.06)', color: 'rgba(255,248,240,0.7)', border: '1px solid rgba(255,248,240,0.08)', transition: 'all 0.3s ease', textDecoration: 'none' }} onMouseEnter={(e) => { e.currentTarget.style.background = 'linear-gradient(135deg, #D4A017, #FF8C00)'; e.currentTarget.style.color = 'white'; e.currentTarget.style.transform = 'translateY(-2px)'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,248,240,0.06)'; e.currentTarget.style.color = 'rgba(255,248,240,0.7)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
                <i className="fa-brands fa-linkedin-in" style={{ fontSize: 13 }}></i>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PricingPage;
