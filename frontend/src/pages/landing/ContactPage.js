import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

// ─── Multi-Layer Interactive Fluid Network Background ──────────────────────────
const FluidNetworkBackground = () => {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    const points = [];
    const pointCount = 35;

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
        radius: Math.random() * 2 + 1.5,
        speedX: (Math.random() - 0.5) * 0.3,
        speedY: (Math.random() - 0.5) * 0.3,
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.08;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.08;

      const interactiveGlow = ctx.createRadialGradient(
        mouseRef.current.x, mouseRef.current.y, 0,
        mouseRef.current.x, mouseRef.current.y, 350
      );
      interactiveGlow.addColorStop(0, 'rgba(212, 160, 23, 0.08)');
      interactiveGlow.addColorStop(0.5, 'rgba(255, 140, 0, 0.03)');
      interactiveGlow.addColorStop(1, 'rgba(255, 252, 249, 0)');
      ctx.fillStyle = interactiveGlow;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      points.forEach((pt, i) => {
        pt.x += pt.speedX;
        pt.y += pt.speedY;

        if (pt.x < 0 || pt.x > canvas.width) pt.speedX *= -1;
        if (pt.y < 0 || pt.y > canvas.height) pt.speedY *= -1;

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(212, 160, 23, 0.3)';
        ctx.fill();

        for (let j = i + 1; j < points.length; j++) {
          const pt2 = points[j];
          const dist = Math.hypot(pt.x - pt2.x, pt.y - pt2.y);
          if (dist < 180) {
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y);
            ctx.lineTo(pt2.x, pt2.y);
            ctx.strokeStyle = `rgba(212, 160, 23, ${0.18 * (1 - dist / 180)})`;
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

// ─── Scroll Reveal Wrapper ─────────────────────────────────────────────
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
      { threshold: 0.05, rootMargin: '0px 0px -40px 0px' }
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

// ─── Main Contact Page Component ───────────────────────────────────────
const ContactPage = () => {
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:8000/api/website/inquiries/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        toast.success('Message sent successfully! We will get back to you soon.');
        setFormData({ name: '', email: '', subject: '', message: '' });
      } else {
        toast.error('Failed to send message. Please try again.');
      }
    } catch (err) {
      toast.error('An error occurred. Please try again later.');
    }
  };

  const customStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700;9..144,800&family=JetBrains+Mono:wght@400;500;600&display=swap');

    .contact-page-container {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      overflow-x: hidden;
      background: #FFFCF7;
      color: #1F1408;
    }

    .contact-page-container .display-serif {
      font-family: 'Fraunces', 'Playfair Display', Georgia, serif;
      font-weight: 500;
      letter-spacing: -0.02em;
    }

    .contact-page-container .scroll-progress {
      position: fixed;
      top: 0; left: 0;
      height: 2px;
      background: linear-gradient(90deg, #D4A017, #FF8C00, #B87333);
      z-index: 2000;
      transition: width 0.1s linear;
      box-shadow: 0 0 12px rgba(255,140,0,0.6);
    }

    .contact-page-container .btn-premium {
      position: relative;
      overflow: hidden;
      transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 1;
      background: linear-gradient(135deg, #D4A017, #FF8C00);
      color: white;
      border: none;
      box-shadow: 0 10px 32px rgba(210, 140, 50, 0.4);
    }
    .contact-page-container .btn-premium::before {
      content: '';
      position: absolute;
      top: 0; left: -100%;
      width: 100%; height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent);
      transition: left 0.7s ease;
      z-index: -1;
    }
    .contact-page-container .btn-premium:hover::before { left: 100%; }
    .contact-page-container .btn-premium:hover {
      transform: translateY(-2px);
      box-shadow: 0 14px 34px rgba(210, 140, 50, 0.4);
      color: white;
    }

    .contact-page-container .glass-card {
      background: rgba(255, 255, 255, 0.62);
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      border: 1px solid rgba(212, 160, 23, 0.18);
      border-radius: 28px;
      transition: all 0.55s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .contact-page-container .glass-card:hover {
      transform: translateY(-8px);
      box-shadow: 0 28px 56px rgba(184, 115, 51, 0.14);
      border-color: rgba(212, 160, 23, 0.42);
    }

    .contact-page-container .nav-link-custom {
      position: relative;
      color: #4A3928 !important;
      font-weight: 500;
      font-size: 14.5px;
      padding: 8px 16px !important;
      border-radius: 10px;
      transition: all 0.3s ease;
    }
    .contact-page-container .nav-link-custom::after {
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
    .contact-page-container .nav-link-custom:hover {
      color: #B87333 !important;
      background: rgba(255, 183, 77, 0.08);
    }
    .contact-page-container .nav-link-custom:hover::after { transform: scaleX(1); }
    .contact-page-container .nav-link-custom.active { color: #B87333 !important; }
    .contact-page-container .nav-link-custom.active::after { transform: scaleX(1); }

    .contact-page-container .dropdown-item-custom {
      padding: 12px 20px;
      border-radius: 14px;
      margin: 4px 8px;
      transition: all 0.3s ease;
      font-weight: 500;
    }
    .contact-page-container .dropdown-item-custom:hover {
      background: linear-gradient(135deg, rgba(255,183,77,0.12), rgba(255,140,0,0.06));
      transform: translateX(4px);
    }

    @keyframes gradient-shift {
      0%, 100% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
    }
    .contact-page-container .gradient-text {
      background: linear-gradient(120deg, #B87333 0%, #FF8C00 40%, #D4A017 70%, #B87333 100%);
      background-size: 200% 200%;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: gradient-shift 8s ease-in-out infinite;
    }

    .contact-page-container .badge-soft {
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

    @keyframes pulse {
      0%,100% { box-shadow: 0 0 0 0 rgba(255,140,0,0.35); }
      50% { box-shadow: 0 0 0 6px rgba(255,140,0,0); }
    }
    @keyframes pulse-soft {
      0% { box-shadow: 0 0 0 0 rgba(212, 160, 23, 0.6); }
      70% { box-shadow: 0 0 0 16px rgba(212, 160, 23, 0); }
      100% { box-shadow: 0 0 0 0 rgba(212, 160, 23, 0); }
    }
    .contact-page-container .live-badge {
      animation: pulse-soft 2.2s infinite;
      width: 8px; height: 8px; background: #FF8C00; border-radius: 50%; display: inline-block;
    }

    @keyframes float-slow {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-12px); }
    }
    .contact-page-container .animate-float-element {
      animation: float-slow 7s ease-in-out infinite;
    }

    .contact-page-container .form-control-premium {
      background: rgba(255, 255, 255, 0.7);
      border: 1px solid rgba(212, 160, 23, 0.18);
      border-radius: 14px;
      padding: 14px 18px;
      color: #1F1408;
      transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .contact-page-container .form-control-premium:focus {
      background: #FFFFFF;
      border-color: #D4A017;
      box-shadow: 0 0 0 4px rgba(212, 160, 23, 0.12);
      outline: none;
    }

    .contact-page-container .info-link-item {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 16px;
      border-radius: 18px;
      background: rgba(255, 255, 255, 0.5);
      border: 1px solid rgba(212, 160, 23, 0.1);
      transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      text-decoration: none;
      color: inherit;
    }
    .contact-page-container .info-link-item:hover {
      transform: translateX(6px);
      background: #FFFFFF;
      border-color: #D4A017;
      box-shadow: 0 10px 24px rgba(212, 160, 23, 0.1);
      color: inherit;
    }

    .contact-page-container .support-pill {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 16px 20px;
      border-radius: 16px;
      background: #FFFFFF;
      border: 1px solid rgba(212, 160, 23, 0.18);
      font-weight: 600;
      transition: all 0.4s ease;
    }
    .contact-page-container .support-pill:hover {
      transform: translateY(-3px);
      border-color: #FF8C00;
      box-shadow: 0 12px 24px rgba(255, 140, 0, 0.08);
    }

    .contact-page-container .footer-link {
      color: rgba(255,248,240,0.55);
      text-decoration: none;
      transition: color 0.3s;
    }
    .contact-page-container .footer-link:hover { color: #F5C55A; }
  `;

  return (
    <div className="contact-page-container">
      <style>{customStyles}</style>

      {/* Scroll progress */}
      <div className="scroll-progress" style={{ width: `${scrollProgress}%` }} />

      {/* ═══════════════════════════════════════════════════════════
          NAVIGATION — unified with Landing/About/Pricing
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
                <Link className="nav-link nav-link-custom" to="/about" onClick={() => setMobileOpen(false)}>About</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link nav-link-custom" to="/pricing" onClick={() => setMobileOpen(false)}>Pricing</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link nav-link-custom active" to="/contact" onClick={() => setMobileOpen(false)}>Contact</Link>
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
          HERO COVER
         ═══════════════════════════════════════════════════════════ */}
      <section className="position-relative overflow-hidden" style={{ padding: '110px 0 90px', background: 'linear-gradient(180deg, #FFFCF5 0%, #FFF7EA 55%, #FFF0DA 100%)' }}>
        <FluidNetworkBackground />
        <div className="container position-relative text-center" style={{ zIndex: 2 }}>
          <ScrollReveal>
            <span className="badge-soft mb-4">
              <span className="live-badge"></span>
              Global Communication Grid
            </span>
          </ScrollReveal>

          <ScrollReveal delay={100}>
            <h1 className="display-serif mb-3" style={{ color: '#1F1408', fontSize: 'clamp(2.5rem, 5vw, 4rem)', lineHeight: 1.1, fontWeight: 500 }}>
              Connect with our <span className="gradient-text" style={{ fontStyle: 'italic' }}>team</span>
            </h1>
          </ScrollReveal>

          <ScrollReveal delay={200}>
            <p className="mx-auto mb-0" style={{ color: '#6B5236', maxWidth: 620, fontSize: '18px', lineHeight: 1.7 }}>
              Have questions about inventory management, business intelligence, or getting your workspace set up? Send our team a message.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          MAIN CONTACT INTERACTION SECTION
         ═══════════════════════════════════════════════════════════ */}
      <section className="py-5 position-relative" style={{ marginTop: -30, zIndex: 10 }}>
        <div className="container">
          <div className="row g-5 align-items-stretch">

            {/* Left Column: Company Information */}
            <div className="col-lg-6 d-flex flex-column justify-content-between">
              <ScrollReveal direction="right" className="h-100 d-flex flex-column justify-content-between">
                <div>
                  <span className="badge-soft mb-3"><i className="fa-solid fa-address-card" style={{ fontSize: 11 }}></i> Get in touch</span>
                  <h3 className="display-serif fw-bold mb-4" style={{ color: '#1F1408', letterSpacing: '-0.02em' }}>Company Information</h3>

                  <div className="d-flex flex-column gap-3 mb-5">
                    <a href="mailto:insightflow.platform@gmail.com" className="info-link-item">
                      <div className="rounded-3 d-flex align-items-center justify-content-center" style={{ width: 40, height: 40, background: 'rgba(212,160,23,0.12)', color: '#D4A017', fontSize: 16 }}>
                        <i className="fa-solid fa-envelope" />
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: '#8B7355', fontWeight: 600 }}>Email</div>
                        <div className="fw-semibold" style={{ fontSize: '14.5px', color: '#1F1408' }}>insightflow.platform@gmail.com</div>
                      </div>
                    </a>

                    <a href="tel:+917383141484" className="info-link-item">
                      <div className="rounded-3 d-flex align-items-center justify-content-center" style={{ width: 40, height: 40, background: 'rgba(5,150,105,0.12)', color: '#059669', fontSize: 16 }}>
                        <i className="fa-solid fa-phone" />
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: '#8B7355', fontWeight: 600 }}>Phone</div>
                        <div className="fw-semibold" style={{ fontSize: '14.5px', color: '#1F1408' }}>+91 7383141484</div>
                      </div>
                    </a>

                    <div className="info-link-item">
                      <div className="rounded-3 d-flex align-items-center justify-content-center" style={{ width: 40, height: 40, background: 'rgba(220,38,38,0.1)', color: '#DC2626', fontSize: 16 }}>
                        <i className="fa-solid fa-map-marker-alt" />
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: '#8B7355', fontWeight: 600 }}>Office</div>
                        <div className="fw-semibold" style={{ fontSize: '14.5px', color: '#1F1408' }}>Nikol,Ahemdabad</div>
                      </div>
                    </div>

                    <a href="http://localhost:3000/" target="_blank" rel="noopener noreferrer" className="info-link-item">
                      <div className="rounded-3 d-flex align-items-center justify-content-center" style={{ width: 40, height: 40, background: 'rgba(59,130,246,0.1)', color: '#3B82F6', fontSize: 16 }}>
                        <i className="fa-solid fa-globe" />
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: '#8B7355', fontWeight: 600 }}>Website</div>
                        <div className="fw-semibold" style={{ fontSize: '14.5px', color: '#1F1408' }}>www.insightflow.com</div>
                      </div>
                    </a>
                  </div>
                </div>

                {/* Support Categories Section */}
                <div>
                  <span className="badge-soft mb-3"><i className="fa-solid fa-headset" style={{ fontSize: 11 }}></i> Routing</span>
                  <h4 className="display-serif fw-bold mb-3" style={{ fontSize: '1.4rem', color: '#1F1408', letterSpacing: '-0.02em' }}>Support Categories</h4>
                  <div className="row g-3">
                    {[
                      { name: 'General Inquiries', icon: 'fa-question-circle', color: '#D4A017', bg: 'rgba(212,160,23,0.1)' },
                      { name: 'Technical Support', icon: 'fa-headset', color: '#FF8C00', bg: 'rgba(255,140,0,0.1)' },
                      { name: 'Sales & Billing', icon: 'fa-dollar-sign', color: '#10B981', bg: 'rgba(16,185,129,0.1)' },
                      { name: 'Partnerships', icon: 'fa-handshake', color: '#3B82F6', bg: 'rgba(59,130,246,0.1)' },
                    ].map((cat, idx) => (
                      <div className="col-sm-6" key={idx}>
                        <div className="support-pill">
                          <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 28, height: 28, background: cat.bg, color: cat.color, fontSize: '13px' }}>
                            <i className={`fa-solid ${cat.icon}`} />
                          </div>
                          <span style={{ fontSize: '14px', color: '#1F1408' }}>{cat.name}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Right Column: Message Form */}
            <div className="col-lg-6">
              <ScrollReveal direction="left" delay={200} className="h-100">
                <div className="card h-100 border-0 glass-card p-4 p-sm-5 animate-float-element">
                  <div className="mb-4">
                    <h4 className="display-serif fw-bold mb-1" style={{ color: '#1F1408', letterSpacing: '-0.02em' }}>Send us a message</h4>
                    <p className="small" style={{ color: '#6B5236' }}>We typically respond within one business day.</p>
                  </div>

                  <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
                    <div>
                      <label className="form-label small fw-bold" style={{ color: '#4A3928' }}>Full Name</label>
                      <input className="form-control form-control-premium" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required placeholder="Enter your full name" />
                    </div>

                    <div>
                      <label className="form-label small fw-bold" style={{ color: '#4A3928' }}>Email Address</label>
                      <input type="email" className="form-control form-control-premium" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required placeholder="name@company.com" />
                    </div>

                    <div>
                      <label className="form-label small fw-bold" style={{ color: '#4A3928' }}>Subject</label>
                      <input className="form-control form-control-premium" value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} required placeholder="What's this about?" />
                    </div>

                    <div>
                      <label className="form-label small fw-bold" style={{ color: '#4A3928' }}>Message</label>
                      <textarea className="form-control form-control-premium" rows="4" value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} required placeholder="Tell us more about what you need..."></textarea>
                    </div>

                    <button type="submit" className="btn btn-premium w-100 rounded-pill py-3 fw-bold mt-2 border-0">
                      <i className="fa-solid fa-paper-plane me-2" /> Send Message
                    </button>
                  </form>
                </div>
              </ScrollReveal>
            </div>

          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FOOTER — matches Landing/About/Pricing warm dark footer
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
                  <i className="fa-solid fa-bolt text-white" style={{ fontSize: 16 }} />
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

export default ContactPage;