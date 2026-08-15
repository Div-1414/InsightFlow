import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppFooter from '../../components/AppFooter';
 // Or maybe copy the inline navbar from LandingPage... wait, LandingPage has its own navbar. Let's see if we should create a unified one or just reuse the LandingPage style.

// For now, I'll build it similarly to AboutPage.js
const OurServices = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Inline navbar logic matching LandingPage/AboutPage
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = React.useState(false);

  return (
    <div className="landing-page" style={{ background: '#FFFCF5', minHeight: '100vh', color: '#1F1408' }}>
      {/* NAVBAR */}
      <nav className="navbar navbar-expand-lg sticky-top" style={{ zIndex: 1000, background: 'rgba(255, 252, 245, 0.85)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(107, 82, 54, 0.1)' }}>
        <div className="container">
          <Link className="navbar-brand fw-bold d-flex align-items-center gap-3" to="/" style={{ transition: 'transform 0.3s ease' }}>
            <div className="d-flex align-items-center justify-content-center position-relative" style={{ width: '42px', height: '42px', background: 'linear-gradient(135deg, #1F1408 0%, #3a2818 100%)', borderRadius: '12px', boxShadow: '0 4px 12px rgba(31, 20, 8, 0.15)' }}>
              <i className="fa-solid fa-bolt text-white" style={{ fontSize: '17px' }}></i>
            </div>
            <span className="fs-4 fw-bold" style={{ color: '#1F1408', letterSpacing: '-0.6px' }}>InsightFlow</span>
          </Link>
          <button className="navbar-toggler border-0" type="button" onClick={() => setMobileOpen(!mobileOpen)}>
            <span className="navbar-toggler-icon" style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3e%3cpath stroke='rgba(31,20,8,0.85)' stroke-linecap='round' stroke-miterlimit='10' stroke-width='2' d='M4 7h22M4 15h22M4 23h22'/%3e%3c/svg%3e")` }}></span>
          </button>
          <div className={`collapse navbar-collapse ${mobileOpen ? 'show' : ''}`}>
            <ul className="navbar-nav ms-auto align-items-center gap-1">
              <li className="nav-item"><Link className="nav-link nav-link-custom" to="/" onClick={() => setMobileOpen(false)}>Home</Link></li>
              <li className="nav-item"><Link className="nav-link nav-link-custom active" to="/services" onClick={() => setMobileOpen(false)}>Services</Link></li>
              <li className="nav-item"><Link className="nav-link nav-link-custom" to="/about" onClick={() => setMobileOpen(false)}>About</Link></li>
              <li className="nav-item"><Link className="nav-link nav-link-custom" to="/pricing" onClick={() => setMobileOpen(false)}>Pricing</Link></li>
              <li className="nav-item"><Link className="nav-link nav-link-custom" to="/contact" onClick={() => setMobileOpen(false)}>Contact</Link></li>
              <li className="nav-item dropdown ms-lg-2">
                <button className="btn dropdown-toggle fw-semibold px-4 rounded-pill btn-premium" onClick={() => setLoginMenuOpen(!loginMenuOpen)} style={{ background: 'linear-gradient(135deg, #D4A017, #FF8C00)', border: 'none', color: 'white', boxShadow: '0 8px 22px rgba(210, 140, 50, 0.35)', fontSize: '14px', letterSpacing: '0.3px', padding: '10px 22px' }}>
                  <i className="fa-solid fa-user me-2" style={{ fontSize: '12px' }}></i>Sign In
                </button>
                <ul className={`dropdown-menu dropdown-menu-end border-0 ${loginMenuOpen ? 'show' : ''}`} style={{ borderRadius: '22px', boxShadow: '0 24px 60px rgba(184,115,51,0.18)', background: 'rgba(255, 252, 245, 0.96)', backdropFilter: 'blur(22px)', padding: '12px', minWidth: '260px', marginTop: '14px' }}>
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
      <section className="position-relative py-5 overflow-hidden">
        <div className="container position-relative z-1 mt-5">
          <div className="text-center max-w-3xl mx-auto mb-5 pb-4">
            <span className="badge-soft mb-3"><span className="dot"></span> <i className="fa-solid fa-layer-group me-1"></i> Our Services</span>
            <h1 className="display-4 fw-bold mb-4" style={{ fontFamily: "'Fraunces', serif", color: '#1F1408', letterSpacing: '-1px' }}>
              Everything you need to <span style={{ color: '#D97706' }}>run your business</span>
            </h1>
            <p className="lead" style={{ color: '#6B5236', fontSize: '1.15rem' }}>
              InsightFlow offers a comprehensive suite of enterprise-grade modules designed to streamline operations, enhance intelligence, and manage your company flawlessly.
            </p>
          </div>
        </div>
      </section>

      {/* SERVICES CONTENT */}
      <section className="py-5" style={{ background: '#F8FAFC' }}>
        <div className="container py-5">
          
          {/* Business Operations */}
          <div className="mb-5 pb-5">
            <div className="d-flex align-items-center gap-3 mb-4">
              <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48, background: 'rgba(217, 119, 6, 0.1)', color: '#D97706' }}>
                <i className="fa-solid fa-boxes-stacked fa-lg"></i>
              </div>
              <h2 className="fw-bold mb-0" style={{ fontFamily: "'Fraunces', serif" }}>Business Operations</h2>
            </div>
            <div className="row g-4">
              {[
                { title: "Inventory Management", icon: "fa-cubes", desc: "Track stock levels across multiple warehouses, set low stock alerts, and monitor valuations in real-time." },
                { title: "Product Management", icon: "fa-tags", desc: "Manage detailed product catalogs with categories, SKUs, barcode support, and pricing tiers." },
                { title: "Supplier Management", icon: "fa-truck-field", desc: "Maintain supplier directories, track order histories, and manage vendor relationships centrally." },
                { title: "Purchase Management", icon: "fa-cart-shopping", desc: "Create and track purchase orders, manage receiving flows, and automatically update inventory stock." },
                { title: "Sales Management", icon: "fa-file-invoice-dollar", desc: "Generate professional invoices, track sales lifecycle from quote to cash, and monitor revenue streams." },
                { title: "Customer Management", icon: "fa-users", desc: "Maintain a complete CRM of your clients, their purchase history, and interaction logs." }
              ].map((svc, i) => (
                <div className="col-md-4" key={i}>
                  <div className="card h-100 border-0 shadow-sm service-card" style={{ borderRadius: '16px', transition: 'transform 0.2s, box-shadow 0.2s' }}>
                    <div className="card-body p-4">
                      <div className="mb-4 text-primary" style={{ fontSize: '28px' }}>
                        <i className={`fa-solid ${svc.icon}`}></i>
                      </div>
                      <h5 className="fw-bold mb-3">{svc.title}</h5>
                      <p className="text-muted mb-0">{svc.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Business Intelligence */}
          <div className="mb-5 pb-5">
            <div className="d-flex align-items-center gap-3 mb-4">
              <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48, background: 'rgba(16, 185, 129, 0.1)', color: '#10B981' }}>
                <i className="fa-solid fa-chart-line fa-lg"></i>
              </div>
              <h2 className="fw-bold mb-0" style={{ fontFamily: "'Fraunces', serif" }}>Business Intelligence</h2>
            </div>
            <div className="row g-4">
              {[
                { title: "Advanced Analytics", icon: "fa-chart-pie text-success", desc: "Beautiful, interactive dashboards breaking down sales performance, inventory turnover, and profitability." },
                { title: "Custom Reports", icon: "fa-file-contract text-success", desc: "Export detailed CSV/PDF reports tailored to your specific date ranges and operational metrics." },
                { title: "Smart Forecasting", icon: "fa-arrow-trend-up text-success", desc: "Leverage historical data to predict future stock requirements and revenue projections." },
                { title: "AI Business Advisor", icon: "fa-brain text-success", desc: "Get actionable, AI-driven insights on pricing strategies, stock optimizations, and cost-cutting opportunities." }
              ].map((svc, i) => (
                <div className="col-md-6" key={i}>
                   <div className="card h-100 border-0 shadow-sm" style={{ borderRadius: '16px' }}>
                    <div className="card-body p-4">
                      <div className="mb-4" style={{ fontSize: '28px' }}>
                        <i className={`fa-solid ${svc.icon}`}></i>
                      </div>
                      <h5 className="fw-bold mb-3">{svc.title}</h5>
                      <p className="text-muted mb-0">{svc.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Company Management */}
          <div className="mb-5 pb-5">
            <div className="d-flex align-items-center gap-3 mb-4">
              <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48, background: 'rgba(139, 92, 246, 0.1)', color: '#8B5CF6' }}>
                <i className="fa-solid fa-building fa-lg"></i>
              </div>
              <h2 className="fw-bold mb-0" style={{ fontFamily: "'Fraunces', serif" }}>Company Management</h2>
            </div>
            <div className="row g-4">
              {[
                { title: "Employee Management (RBAC)", icon: "fa-user-tie text-purple", desc: "Granular Role-Based Access Control. Assign Admins, Managers, and Staff to specific modules safely." },
                { title: "Subscription Management", icon: "fa-credit-card text-purple", desc: "Self-serve portal for upgrading plans, requesting trial extensions, and viewing billing history." },
                { title: "Support Ticket System", icon: "fa-headset text-purple", desc: "Enterprise help desk for direct communication with the Platform Owner for rapid assistance." },
                { title: "Company Branding", icon: "fa-palette text-purple", desc: "Customize invoices and your internal dashboard with your unique company logo and aesthetic." }
              ].map((svc, i) => (
                <div className="col-md-6" key={i}>
                   <div className="card h-100 border-0 shadow-sm" style={{ borderRadius: '16px' }}>
                    <div className="card-body p-4">
                      <div className="mb-4" style={{ fontSize: '28px', color: '#8B5CF6' }}>
                        <i className={`fa-solid ${svc.icon}`}></i>
                      </div>
                      <h5 className="fw-bold mb-3">{svc.title}</h5>
                      <p className="text-muted mb-0">{svc.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Platform Features */}
          <div>
            <div className="d-flex align-items-center gap-3 mb-4">
              <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48, background: 'rgba(59, 130, 246, 0.1)', color: '#3B82F6' }}>
                <i className="fa-solid fa-server fa-lg"></i>
              </div>
              <h2 className="fw-bold mb-0" style={{ fontFamily: "'Fraunces', serif" }}>Enterprise Infrastructure</h2>
            </div>
            <div className="row g-4">
              {[
                { title: "Real-Time WebSockets", icon: "fa-network-wired text-info", desc: "Powered by Django Channels & Redis for instant UI updates without page refreshes." },
                { title: "Notification Center", icon: "fa-bell text-info", desc: "Centralized inbox for systemic alerts, ticket updates, and subscription lifecycle events." },
                { title: "Audit & Activity Logs", icon: "fa-clipboard-list text-info", desc: "Immutable tracking of every critical action taken by employees for full accountability." },
                { title: "Email Automation", icon: "fa-envelope text-info", desc: "Integrated automated emails for invites, invoices, ticket replies, and subscriptions." }
              ].map((svc, i) => (
                <div className="col-md-3" key={i}>
                   <div className="card h-100 border-0 shadow-sm" style={{ borderRadius: '16px' }}>
                    <div className="card-body p-4 text-center">
                      <div className="mb-4" style={{ fontSize: '28px' }}>
                        <i className={`fa-solid ${svc.icon}`}></i>
                      </div>
                      <h6 className="fw-bold mb-3">{svc.title}</h6>
                      <p className="text-muted small mb-0">{svc.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>
      
      <AppFooter />
    </div>
  );
};

export default OurServices;
