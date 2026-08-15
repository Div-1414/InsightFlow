import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';

// ─── Fluid Ambient Network Background (kept from original, recolored to match design system) ──
const FluidNetworkBackground = () => {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    const points = [];
    const pointCount = 30;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.targetX = e.clientX - rect.left;
      mouseRef.current.targetY = e.clientY - rect.top;
    };
    window.addEventListener('mousemove', handleMouseMove);

    for (let i = 0; i < pointCount; i++) {
      points.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 3 + 2,
        speedX: (Math.random() - 0.5) * 0.3,
        speedY: (Math.random() - 0.5) * 0.3,
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.08;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.08;

      const aura = ctx.createRadialGradient(mouseRef.current.x, mouseRef.current.y, 0, mouseRef.current.x, mouseRef.current.y, 200);
      aura.addColorStop(0, 'rgba(212, 160, 23, 0.07)');
      aura.addColorStop(1, 'rgba(255, 252, 249, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      points.forEach((pt, i) => {
        pt.x += pt.speedX;
        pt.y += pt.speedY;

        if (pt.x < 0 || pt.x > canvas.width) pt.speedX *= -1;
        if (pt.y < 0 || pt.y > canvas.height) pt.speedY *= -1;

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(212, 160, 23, 0.22)';
        ctx.fill();

        for (let j = i + 1; j < points.length; j++) {
          const pt2 = points[j];
          const dist = Math.hypot(pt.x - pt2.x, pt.y - pt2.y);
          if (dist < 180) {
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y);
            ctx.lineTo(pt2.x, pt2.y);
            ctx.strokeStyle = `rgba(212, 160, 23, ${0.15 * (1 - dist / 180)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      });

      animationId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }} />;
};

// ─── Scroll Reveal Wrapper — unified with Landing Page's timing/easing ─────
const ScrollReveal = ({ children, delay = 0, direction = 'up', className = '' }) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setVisible(true), delay);
        }
      },
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [delay]);

  const transforms = {
    up: 'translateY(40px)',
    down: 'translateY(-40px)',
    left: 'translateX(40px)',
    right: 'translateX(-40px)',
  };

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate(0, 0)' : transforms[direction],
        transition: `all 0.9s cubic-bezier(0.16, 1, 0.3, 1)`,
        willChange: 'transform, opacity',
      }}
    >
      {children}
    </div>
  );
};

// ─── Main About Page Component ─────────────────────────────────────────
const AboutPage = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 30);
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(h > 0 ? (window.scrollY / h) * 100 : 0);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // ─── Custom Styles — mirrors LandingPage.js design system exactly ───────
  const customStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700;9..144,800&family=JetBrains+Mono:wght@400;500;600&display=swap');

    .about-page-container {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      overflow-x: hidden;
      background: #FFFCF7;
      color: #1F1408;
    }

    .about-page-container .display-serif {
      font-family: 'Fraunces', 'Playfair Display', Georgia, serif;
      font-weight: 500;
      letter-spacing: -0.02em;
    }

    .about-page-container .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }

    .about-page-container .scroll-progress {
      position: fixed;
      top: 0; left: 0;
      height: 2px;
      background: linear-gradient(90deg, #D4A017, #FF8C00, #B87333);
      z-index: 2000;
      transition: width 0.1s linear;
      box-shadow: 0 0 12px rgba(255,140,0,0.6);
    }

    .about-page-container .btn-premium {
      position: relative;
      overflow: hidden;
      transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 1;
    }
    .about-page-container .btn-premium::before {
      content: '';
      position: absolute;
      top: 0; left: -100%;
      width: 100%; height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent);
      transition: left 0.7s ease;
      z-index: -1;
    }
    .about-page-container .btn-premium:hover::before { left: 100%; }
    .about-page-container .btn-premium:hover {
      transform: translateY(-2px);
      box-shadow: 0 14px 34px rgba(210, 140, 50, 0.4);
      color: white;
    }

    .about-page-container .glass-card {
      background: rgba(255, 255, 255, 0.62);
      backdrop-filter: blur(22px);
      -webkit-backdrop-filter: blur(22px);
      border: 1px solid rgba(212, 160, 23, 0.18);
      border-radius: 28px;
      transition: all 0.55s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .about-page-container .glass-card:hover {
      transform: translateY(-8px);
      box-shadow: 0 28px 56px rgba(184, 115, 51, 0.14);
      border-color: rgba(212, 160, 23, 0.42);
    }

    .about-page-container .nav-link-custom {
      position: relative;
      color: #4A3928 !important;
      font-weight: 500;
      font-size: 14.5px;
      padding: 8px 16px !important;
      border-radius: 10px;
      transition: all 0.3s ease;
    }
    .about-page-container .nav-link-custom::after {
      content: '';
      position: absolute;
      left: 16px; right: 16px;
      bottom: 4px;
      height: 2px;
      background: linear-gradient(90deg, #D4A017, #FF8C00);
      transform: scaleX(0);
      transform-origin: left;
      transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
      border-radius: 2px;
    }
    .about-page-container .nav-link-custom:hover {
      color: #B87333 !important;
      background: rgba(255, 183, 77, 0.08);
    }
    .about-page-container .nav-link-custom:hover::after { transform: scaleX(1); }
    .about-page-container .nav-link-custom.active {
      color: #B87333 !important;
    }
    .about-page-container .nav-link-custom.active::after { transform: scaleX(1); }

    .about-page-container .dropdown-item-custom {
      padding: 12px 20px;
      border-radius: 14px;
      margin: 4px 8px;
      transition: all 0.3s ease;
      font-weight: 500;
    }
    .about-page-container .dropdown-item-custom:hover {
      background: linear-gradient(135deg, rgba(255,183,77,0.12), rgba(255,140,0,0.06));
      transform: translateX(4px);
    }

    @keyframes gradient-shift {
      0%, 100% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
    }
    .about-page-container .gradient-text {
      background: linear-gradient(120deg, #B87333 0%, #FF8C00 40%, #D4A017 70%, #B87333 100%);
      background-size: 200% 200%;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: gradient-shift 8s ease-in-out infinite;
    }

    .about-page-container .badge-soft {
      background: rgba(255,183,77,0.13);
      color: #B87333;
      border: 1px solid rgba(184,115,51,0.22);
      border-radius: 999px;
      padding: 8px 16px;
      font-size: 12.5px;
      font-weight: 600;
      letter-spacing: 0.4px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .about-page-container .badge-soft .dot {
      width: 6px; height: 6px; border-radius: 50%;
      background: #FF8C00;
      box-shadow: 0 0 0 4px rgba(255,140,0,0.2);
      animation: pulse 2.4s ease-in-out infinite;
    }
    @keyframes pulse {
      0%,100% { box-shadow: 0 0 0 0 rgba(255,140,0,0.35); }
      50% { box-shadow: 0 0 0 6px rgba(255,140,0,0); }
    }

    .about-page-container .bento-tile {
      position: relative;
      border-radius: 22px;
      padding: 26px;
      overflow: hidden;
      background: linear-gradient(180deg, rgba(255,255,255,0.75), rgba(255,252,245,0.65));
      border: 1px solid rgba(212,160,23,0.18);
      transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
      height: 100%;
    }
    .about-page-container .bento-tile:hover {
      transform: translateY(-6px);
      border-color: rgba(212,160,23,0.45);
      box-shadow: 0 24px 48px rgba(184,115,51,0.12);
    }

    .about-page-container .global-node {
      display: flex;
      align-items: center;
      gap: 10px;
      color: #5C4A3A;
      font-weight: 600;
      font-size: 14.5px;
    }
    .about-page-container .global-node i {
      width: 22px; height: 22px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: rgba(5,150,105,0.1);
      color: #059669;
      font-size: 10px;
    }

    @keyframes pulse-soft {
      0% { box-shadow: 0 0 0 0 rgba(212, 160, 23, 0.5); }
      70% { box-shadow: 0 0 0 12px rgba(212, 160, 23, 0); }
      100% { box-shadow: 0 0 0 0 rgba(212, 160, 23, 0); }
    }
    .about-page-container .live-dot {
      width: 10px; height: 10px;
      background: #FF8C00;
      border-radius: 50%;
      display: inline-block;
      animation: pulse-soft 2s infinite;
    }

    @keyframes float-slow {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-15px); }
    }
    .about-page-container .floating-card-ui {
      animation: float-slow 6s ease-in-out infinite;
    }

    .about-page-container .footer-link {
      color: rgba(255,248,240,0.55);
      text-decoration: none;
      transition: color 0.3s;
    }
    .about-page-container .footer-link:hover { color: #F5C55A; }

    .about-page-container .section-divider {
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(184,115,51,0.22), transparent);
      margin: 0 auto;
      max-width: 240px;
    }
  `;

  return (
    <div className="about-page-container">
      <style>{customStyles}</style>

      {/* Scroll progress */}
      <div className="scroll-progress" style={{ width: `${scrollProgress}%` }} />

      {/* ═══════════════════════════════════════════════════════════
          NAVIGATION — matches Landing Page exactly
         ═══════════════════════════════════════════════════════════ */}
      <nav
        className="navbar navbar-expand-lg sticky-top"
        style={{
          zIndex: 1000,
          background: scrolled ? 'rgba(255, 252, 245, 0.82)' : 'rgba(255, 252, 245, 0.55)',
          backdropFilter: scrolled ? 'blur(22px) saturate(180%)' : 'blur(14px)',
          WebkitBackdropFilter: scrolled ? 'blur(22px) saturate(180%)' : 'blur(14px)',
          borderBottom: scrolled ? '1px solid rgba(184,115,51,0.1)' : '1px solid transparent',
          boxShadow: scrolled ? '0 4px 30px rgba(184,115,51,0.08)' : 'none',
          transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
          padding: scrolled ? '10px 0' : '18px 0',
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
              <span
                aria-hidden
                style={{
                  position: 'absolute',
                  inset: -4,
                  borderRadius: '16px',
                  border: '1px solid rgba(255,140,0,0.35)',
                  animation: 'pulse 2.6s ease-in-out infinite',
                }}
              />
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
                <Link className="nav-link nav-link-custom active" to="/about" onClick={() => setMobileOpen(false)}>About</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link nav-link-custom" to="/pricing" onClick={() => setMobileOpen(false)}>Pricing</Link>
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
                        <div
                          className="d-flex align-items-center justify-content-center rounded-3"
                          style={{ width: '38px', height: '38px', background: 'linear-gradient(135deg, #D4A017, #FF8C00)' }}
                        >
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
                        <div
                          className="d-flex align-items-center justify-content-center rounded-3"
                          style={{ width: '38px', height: '38px', background: 'linear-gradient(135deg, #059669, #10B981)' }}
                        >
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

      {/* ═══════════════════════════════════════════════════════════
          HERO — About the Platform
         ═══════════════════════════════════════════════════════════ */}
      <section className="position-relative overflow-hidden" style={{ padding: '110px 0 90px', background: 'linear-gradient(180deg, #FFFCF5 0%, #FFF7EA 55%, #FFF0DA 100%)' }}>
        <FluidNetworkBackground />
        <div className="container position-relative" style={{ zIndex: 2 }}>
          <div className="row justify-content-center text-center">
            <div className="col-lg-10">
              <ScrollReveal>
                <span className="badge-soft mb-4">
                  <span className="live-dot" />
                  <i className="fa-solid fa-building-columns" style={{ fontSize: 11 }}></i>
                  About InsightFlow
                </span>
              </ScrollReveal>
              <ScrollReveal delay={100}>
                <h1 className="display-serif mb-4" style={{ color: '#1F1408', fontSize: 'clamp(2.5rem, 5.4vw, 4rem)', lineHeight: 1.1, fontWeight: 500 }}>
                  The engine behind<br />
                  <span className="gradient-text" style={{ fontStyle: 'italic' }}>operational intelligence</span>
                </h1>
              </ScrollReveal>
              <ScrollReveal delay={200}>
                <p className="mx-auto" style={{ color: '#6B5236', fontSize: '18px', maxWidth: '720px', lineHeight: 1.7 }}>
                  A closer look at the story, the people, and the architecture behind
                  the InsightFlow platform.
                </p>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FOUNDER BLOCK
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0' }}>
        <div className="container">
          <ScrollReveal>
            <div className="glass-card p-5 position-relative overflow-hidden">
              <div className="position-absolute" style={{ top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #D4A017, #FF8C00)' }}></div>

              <div className="row align-items-center g-5">
                <div className="col-md-3 text-center">
                  <div
                    className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
                    style={{
                      width: 90, height: 90,
                      background: 'linear-gradient(135deg, #D4A017, #FF8C00)',
                      boxShadow: '0 14px 34px rgba(210, 140, 50, 0.32)',
                      fontSize: '36px',
                      color: 'white',
                    }}
                  >
                    <i className="fa-solid fa-crown"></i>
                  </div>
                </div>
                <div className="col-md-9">
                  <span className="text-uppercase fw-bold d-block mb-1" style={{ fontSize: '11px', letterSpacing: '0.2em', color: '#8B7355' }}>Corporate Governance</span>
                  <h3 className="display-serif mb-3" style={{ fontSize: '2rem', color: '#1F1408', fontWeight: 500 }}>Founded by Chitass</h3>
                  <p className="mb-0" style={{ fontSize: '1.05rem', lineHeight: 1.75, color: '#6B5236' }}>
                    InsightFlow stands firmly on the vision, computational standards, and operational models pioneered by its founder, <strong>Chitass</strong>. Driven by the philosophy that complex systems should remain highly accessible, Chitass directed the architecture away from rigid frameworks, establishing a modular paradigm that perfectly matches dynamic database parameters with zero latency.
                  </p>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          GEOGRAPHIC EXPANSION
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0', background: 'linear-gradient(180deg, #FFF0DA 0%, #FFFCF7 100%)' }}>
        <div className="container">
          <div className="row g-5 align-items-center">
            <div className="col-lg-6">
              <ScrollReveal direction="right">
                <span className="badge-soft mb-3">
                  <i className="fa-solid fa-earth-asia" style={{ fontSize: 11 }}></i> Geographic Infrastructure
                </span>
                <h2 className="display-serif mb-4" style={{ fontSize: '2.3rem', lineHeight: 1.2, color: '#1F1408', fontWeight: 500 }}>
                  Engineered in Ahmedabad,<br />Deployed <span className="gradient-text" style={{ fontStyle: 'italic' }}>across the globe</span>
                </h2>
                <p className="mb-4" style={{ lineHeight: 1.75, color: '#6B5236' }}>
                  The foundational codebases, relational entity schemas, and matrix pipelines behind InsightFlow were originally written and refined in <strong>Ahmedabad, Gujarat, India</strong>. Designed to meet the intense logistics needs of local industrial markets, the software handles massive transactions smoothly.
                </p>
                <p className="mb-4" style={{ lineHeight: 1.75, color: '#6B5236' }}>
                  From this specialized tech hub, our platform has expanded its scope dynamically. Today, the isolated API layers securely serve corporate enterprises <strong>all across India</strong>, while stretching effortlessly to manage cross-border inventory and distributed multi-currency reporting systems <strong>world-wide</strong>.
                </p>

                <div className="row g-3 pt-2">
                  <div className="col-sm-6">
                    <div className="global-node"><i className="fa-solid fa-check"></i>Ahmedabad Command Center</div>
                  </div>
                  <div className="col-sm-6">
                    <div className="global-node"><i className="fa-solid fa-check"></i>Pan-India Ingestion Nodes</div>
                  </div>
                  <div className="col-sm-6">
                    <div className="global-node"><i className="fa-solid fa-check"></i>Global Data Multi-Tenancy</div>
                  </div>
                  <div className="col-sm-6">
                    <div className="global-node"><i className="fa-solid fa-check"></i>Real-time Regional Syncing</div>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            <div className="col-lg-6">
              <ScrollReveal direction="left" delay={150}>
                <div className="glass-card p-5 floating-card-ui">
                  <h4 className="display-serif fw-bold mb-4" style={{ color: '#1F1408' }}>
                    <i className="fa-solid fa-compass me-2" style={{ color: '#D4A017' }}></i>Corporate Foundations
                  </h4>

                  <div className="mb-4">
                    <h5 className="fw-bold mb-2" style={{ color: '#1F1408', fontSize: 15 }}>Our Story</h5>
                    <p className="mb-0" style={{ fontSize: 14, lineHeight: 1.7, color: '#6B5236' }}>
                      InsightFlow was built to democratize advanced computational business intelligence for growing companies. We remove technical bottlenecks by putting enterprise-grade database models, analytical matrices, and automated tracking controls into an elegant dashboard accessible from anywhere.
                    </p>
                  </div>

                  <div className="row g-3 pt-2">
                    <div className="col-sm-6">
                      <div className="p-3 rounded-4" style={{ background: 'rgba(255,255,255,0.5)', border: '1px solid rgba(184,115,51,0.14)' }}>
                        <div className="fw-bold mb-1" style={{ fontSize: 14, color: '#1F1408' }}>
                          <i className="fa-solid fa-bullseye me-2" style={{ color: '#DC2626' }}></i>Mission
                        </div>
                        <p className="mb-0" style={{ fontSize: 12.5, color: '#6B5236' }}>To empower firms with high-fidelity, predictive operational workflows that maximize scale.</p>
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="p-3 rounded-4" style={{ background: 'rgba(255,255,255,0.5)', border: '1px solid rgba(184,115,51,0.14)' }}>
                        <div className="fw-bold mb-1" style={{ fontSize: 14, color: '#1F1408' }}>
                          <i className="fa-solid fa-eye me-2" style={{ color: '#0EA5E9' }}></i>Vision
                        </div>
                        <p className="mb-0" style={{ fontSize: 12.5, color: '#6B5236' }}>To scale as the most trusted cloud multi-tenant framework across global networks.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          WHY CHOOSE US
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0' }}>
        <div className="container">
          <ScrollReveal>
            <div className="text-center mb-5">
              <span className="badge-soft mb-3"><i className="fa-solid fa-layer-group" style={{ fontSize: 11 }}></i> Platform Advantages</span>
              <h2 className="display-serif" style={{ color: '#1F1408', fontSize: 'clamp(2rem, 4.5vw, 3rem)', fontWeight: 500 }}>
                System framework <span className="gradient-text" style={{ fontStyle: 'italic' }}>advantages</span>
              </h2>
              <p className="mx-auto mt-3" style={{ color: '#6B5236', maxWidth: 620, fontSize: 17, lineHeight: 1.65 }}>
                Operational capabilities built cleanly into the frontend infrastructure.
              </p>
            </div>
          </ScrollReveal>

          <div className="row justify-content-center">
            <div className="col-lg-9">
              <ScrollReveal>
                <div className="glass-card p-5">
                  {[
                    { label: 'Multi-tenant Architecture with Data Isolation', desc: 'Maintains independent security context configurations across separate commercial workspaces automatically.', icon: 'fa-cubes', color: '#D4A017' },
                    { label: 'AI-Powered Insights and Matrix Forecasting', desc: 'Processes historical array data into crisp demand curves using Pythonic vector models.', icon: 'fa-brain', color: '#7C3AED' },
                    { label: 'White-Label Reporting and Brand Control', desc: 'Allows corporate administrators to configure internal spreadsheets matching their corporate identity.', icon: 'fa-file-invoice-dollar', color: '#0EA5E9' },
                    { label: 'Flexible Subscription Plan Control', desc: 'Enables smooth structural logic adjustment of modular workspace permissions.', icon: 'fa-sliders', color: '#F97316' },
                    { label: 'Enterprise-Grade Connection Security', desc: 'Enforces strict validation handling parameters across all asynchronous API actions.', icon: 'fa-shield-halved', color: '#059669' },
                  ].map((feat, index) => (
                    <div
                      className="d-flex align-items-start gap-3 py-3"
                      key={index}
                      style={{ borderBottom: index < 4 ? '1px solid rgba(212,160,23,0.1)' : 'none' }}
                    >
                      <div
                        className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: 38, height: 38, background: `${feat.color}1a`, color: feat.color }}
                      >
                        <i className={`fa-solid ${feat.icon}`} style={{ fontSize: 14 }}></i>
                      </div>
                      <div>
                        <h5 className="fw-bold mb-1" style={{ fontSize: 15, color: '#1F1408' }}>{feat.label}</h5>
                        <p className="mb-0" style={{ fontSize: 13.5, color: '#6B5236' }}>{feat.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          CORE VALUES — Bento Grid
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0', background: 'linear-gradient(180deg, #FFFCF7 0%, #FFF7EA 100%)' }}>
        <div className="container">
          <ScrollReveal>
            <div className="text-center mb-5">
              <span className="badge-soft mb-3"><i className="fa-solid fa-gem" style={{ fontSize: 11 }}></i> What drives us</span>
              <h2 className="display-serif" style={{ color: '#1F1408', fontSize: 'clamp(2rem, 4.5vw, 3rem)', fontWeight: 500 }}>
                Our core <span className="gradient-text" style={{ fontStyle: 'italic' }}>values</span>
              </h2>
              <p className="mx-auto mt-3" style={{ color: '#6B5236', maxWidth: 560, fontSize: 17, lineHeight: 1.65 }}>
                The foundational parameters directing our daily system iterations.
              </p>
            </div>
          </ScrollReveal>

          <div className="row g-4">
            {[
              { title: 'Innovation', icon: 'fa-lightbulb', color: '#D4A017' },
              { title: 'Integrity', icon: 'fa-shield', color: '#10B981' },
              { title: 'Customer First', icon: 'fa-heart', color: '#EF4444' },
              { title: 'Excellence', icon: 'fa-award', color: '#F59E0B' },
              { title: 'Collaboration', icon: 'fa-users', color: '#3B82F6' },
              { title: 'Transparency', icon: 'fa-eye', color: '#6B7280' },
            ].map((value, i) => (
              <div className="col-lg-4 col-md-6" key={i}>
                <ScrollReveal delay={i * 60} className="h-100">
                  <div className="bento-tile d-flex align-items-center gap-3">
                    <div
                      className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: 48, height: 48, background: `linear-gradient(135deg, ${value.color}, ${value.color}cc)`, boxShadow: `0 10px 24px ${value.color}33` }}
                    >
                      <i className={`fa-solid ${value.icon} text-white`} style={{ fontSize: 17 }}></i>
                    </div>
                    <h5 className="mb-0 fw-bold" style={{ fontSize: 16, color: '#1F1408' }}>{value.title}</h5>
                  </div>
                </ScrollReveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="section-divider"></div>

      {/* ═══════════════════════════════════════════════════════════
          FOOTER — matches Landing Page's warm dark footer
         ═══════════════════════════════════════════════════════════ */}
      <footer style={{ background: 'linear-gradient(180deg, #2D1B0E 0%, #14090A 100%)', padding: '70px 0 30px', position: 'relative', overflow: 'hidden' }}>
        <div
          className="position-absolute"
          style={{
            top: -200, left: '50%', transform: 'translateX(-50%)',
            width: 800, height: 400,
            background: 'radial-gradient(ellipse, rgba(255,140,0,0.15) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        <div className="container position-relative">
          <div className="row g-5 mb-5">
            <div className="col-lg-5 pe-lg-5">
              <Link className="d-flex align-items-center gap-3 mb-4 text-decoration-none" to="/">
                <div
                  className="d-flex align-items-center justify-content-center"
                  style={{ width: 42, height: 42, borderRadius: 12, background: 'linear-gradient(135deg, #D4A017, #FF8C00)', boxShadow: '0 8px 20px rgba(255,140,0,0.35)' }}
                >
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

          <div
            className="pt-4 d-flex flex-wrap justify-content-between align-items-center gap-2"
            style={{ borderTop: '1px solid rgba(255,248,240,0.08)' }}
          >
            <p className="mb-0" style={{ color: 'rgba(255,248,240,0.42)', fontSize: 13 }}>
              © 2026 InsightFlow Platform • Developed by Divy Javiya. All rights operational.
            </p>
            <div className="d-flex gap-3" style={{ fontSize: 13 }}>
              <a
                href="#!"
                onClick={(e) => e.preventDefault()}
                className="d-flex align-items-center justify-content-center"
                style={{
                  width: 36, height: 36,
                  borderRadius: 10,
                  background: 'rgba(255,248,240,0.06)',
                  color: 'rgba(255,248,240,0.7)',
                  border: '1px solid rgba(255,248,240,0.08)',
                  transition: 'all 0.3s ease',
                  textDecoration: 'none',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'linear-gradient(135deg, #D4A017, #FF8C00)';
                  e.currentTarget.style.color = 'white';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255,248,240,0.06)';
                  e.currentTarget.style.color = 'rgba(255,248,240,0.7)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <i className="fa-brands fa-github" style={{ fontSize: 13 }}></i>
              </a>
              <a
                href="#!"
                onClick={(e) => e.preventDefault()}
                className="d-flex align-items-center justify-content-center"
                style={{
                  width: 36, height: 36,
                  borderRadius: 10,
                  background: 'rgba(255,248,240,0.06)',
                  color: 'rgba(255,248,240,0.7)',
                  border: '1px solid rgba(255,248,240,0.08)',
                  transition: 'all 0.3s ease',
                  textDecoration: 'none',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'linear-gradient(135deg, #D4A017, #FF8C00)';
                  e.currentTarget.style.color = 'white';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255,248,240,0.06)';
                  e.currentTarget.style.color = 'rgba(255,248,240,0.7)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <i className="fa-brands fa-linkedin-in" style={{ fontSize: 13 }}></i>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AboutPage;