import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';

// ═══════════════════════════════════════════════════════════════════════════
//  ANIMATED COUNTER HOOK
// ═══════════════════════════════════════════════════════════════════════════
const useCountUp = (end, duration = 2000, startOnView = true) => {
  const [count, setCount] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!startOnView) {
      setHasStarted(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasStarted) {
          setHasStarted(true);
        }
      },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [hasStarted, startOnView]);

  useEffect(() => {
    if (!hasStarted) return;
    let startTime;
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(easeOut * end));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [hasStarted, end, duration]);

  return { count, ref };
};

// ═══════════════════════════════════════════════════════════════════════════
//  AURORA / MESH BACKGROUND (Canvas — soft warm orbs drifting)
// ═══════════════════════════════════════════════════════════════════════════
const AuroraBackground = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const orbs = [
      { x: 0.2, y: 0.25, r: 320, dx: 0.00025, dy: 0.0002, color: 'rgba(255, 183, 77, 0.35)' },
      { x: 0.8, y: 0.35, r: 380, dx: -0.0002, dy: 0.00028, color: 'rgba(255, 140, 0, 0.22)' },
      { x: 0.55, y: 0.75, r: 300, dx: 0.00018, dy: -0.00022, color: 'rgba(212, 160, 23, 0.28)' },
      { x: 0.15, y: 0.8, r: 260, dx: -0.00015, dy: -0.00018, color: 'rgba(251, 191, 36, 0.22)' },
    ];

    let t = 0;
    const animate = () => {
      t += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      orbs.forEach((o) => {
        o.x += Math.sin(t * o.dx) * 0.0015;
        o.y += Math.cos(t * o.dy) * 0.0015;
        const cx = o.x * canvas.width;
        const cy = o.y * canvas.height;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, o.r);
        grad.addColorStop(0, o.color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, o.r, 0, Math.PI * 2);
        ctx.fill();
      });
      animationId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, []);
  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0, filter: 'blur(24px)' }}
    />
  );
};

// ═══════════════════════════════════════════════════════════════════════════
//  FLOATING PARTICLES BACKGROUND (Canvas)
// ═══════════════════════════════════════════════════════════════════════════
const FloatingParticles = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    const particles = [];
    const particleCount = 55;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 2.2 + 0.4,
        speedX: (Math.random() - 0.5) * 0.25,
        speedY: (Math.random() - 0.5) * 0.25,
        opacity: Math.random() * 0.5 + 0.15,
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(212, 160, 23, ${p.opacity})`;
        ctx.fill();
      });
      animationId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, []);
  return <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }} />;
};

// ═══════════════════════════════════════════════════════════════════════════
//  SCROLL REVEAL WRAPPER
// ═══════════════════════════════════════════════════════════════════════════
const ScrollReveal = ({ children, delay = 0, direction = 'up' }) => {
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

// ═══════════════════════════════════════════════════════════════════════════
//  ANIMATED STAT CARD
// ═══════════════════════════════════════════════════════════════════════════
const StatCard = ({ end, suffix, label, icon }) => {
  const { count, ref } = useCountUp(end, 2000);
  return (
    <div
      ref={ref}
      style={{
        textAlign: 'left',
        padding: '20px 22px',
        borderRadius: '20px',
        background: 'rgba(255,255,255,0.55)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        border: '1px solid rgba(212,160,23,0.18)',
        transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        cursor: 'default',
        flex: 1,
        minWidth: '150px',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-6px)';
        e.currentTarget.style.boxShadow = '0 22px 44px rgba(184,115,51,0.14)';
        e.currentTarget.style.borderColor = 'rgba(212,160,23,0.35)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
        e.currentTarget.style.borderColor = 'rgba(212,160,23,0.18)';
      }}
    >
      <div style={{ fontSize: '22px', marginBottom: '8px' }}>{icon}</div>
      <div className="fw-bold" style={{ color: '#1F1408', fontSize: '1.9rem', letterSpacing: '-1px', fontFamily: "'Fraunces', serif" }}>
        {count.toLocaleString()}{suffix}
      </div>
      <div style={{ color: '#8B7355', fontSize: '13px', fontWeight: 500, marginTop: '2px', letterSpacing: '0.2px' }}>{label}</div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
//  FAQ ACCORDION ITEM (new — matches existing glass/bento design language)
// ═══════════════════════════════════════════════════════════════════════════
const FaqItem = ({ q, a, isOpen, onToggle }) => {
  return (
    <div
      className="glass-card"
      style={{
        borderRadius: 18,
        marginBottom: 14,
        overflow: 'hidden',
        cursor: 'pointer',
      }}
      onClick={onToggle}
    >
      <div className="d-flex justify-content-between align-items-center p-4">
        <h6 className="fw-bold mb-0" style={{ color: '#1F1408', fontSize: 15.5, paddingRight: 16 }}>{q}</h6>
        <div
          className="d-flex align-items-center justify-content-center flex-shrink-0"
          style={{
            width: 32, height: 32,
            borderRadius: '50%',
            background: isOpen ? 'linear-gradient(135deg, #D4A017, #FF8C00)' : 'rgba(212,160,23,0.12)',
            color: isOpen ? 'white' : '#B87333',
            transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
        >
          <i className="fa-solid fa-chevron-down" style={{ fontSize: 12 }}></i>
        </div>
      </div>
      <div
        style={{
          maxHeight: isOpen ? '220px' : '0px',
          opacity: isOpen ? 1 : 0,
          overflow: 'hidden',
          transition: 'all 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <p className="px-4 pb-4 mb-0" style={{ color: '#6B5236', fontSize: 14.5, lineHeight: 1.7 }}>{a}</p>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
//  MAIN LANDING PAGE
// ═══════════════════════════════════════════════════════════════════════════
const LandingPage = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const heroRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 30);
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(h > 0 ? (window.scrollY / h) * 100 : 0);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Mouse spotlight for hero
  const handleHeroMouseMove = useCallback((e) => {
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    heroRef.current.style.setProperty('--mx', `${x}%`);
    heroRef.current.style.setProperty('--my', `${y}%`);
  }, []);

  const faqs = [
    {
      q: 'Can I subscribe to just one module?',
      a: 'Yes. Inventory Management and Business Intelligence are billed independently, so you only pay for what your team actually uses. You can upgrade to the full Business Suite at any time from your company dashboard.',
    },
    {
      q: 'How does the AI forecasting actually work?',
      a: 'Our ML pipeline (Pandas, NumPy, Scikit-learn, SciPy) trains on your historical sales and stock movement to predict demand, flag anomalies, and suggest reorder points — all recalculated automatically as new data arrives.',
    },
    {
      q: 'Is my company data isolated from other tenants?',
      a: 'Every company workspace is fully isolated at the data layer, with role-based access control for owners, managers, and employees, so teams only see what they are permitted to.',
    },
    {
      q: 'Can I export reports for my leadership team?',
      a: 'Yes — scheduled and on-demand PDF and Excel exports are available from the Reports module, ready to share with stakeholders or board members.',
    },
    {
      q: 'What happens if I exceed my plan limits?',
      a: "We'll notify your platform admin before any limits are reached, and you can upgrade your subscription instantly without any disruption to your existing data or workflows.",
    },
  ];

  // ─── Custom Styles ────────────────────────────────────────────────────
  const customStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700;9..144,800&family=JetBrains+Mono:wght@400;500;600&display=swap');

    .landing-page {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      overflow-x: hidden;
      background: #FFFCF7;
      color: #1F1408;
    }

    .landing-page .display-serif {
      font-family: 'Fraunces', 'Playfair Display', Georgia, serif;
      font-weight: 500;
      letter-spacing: -0.02em;
    }

    .landing-page .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }

    /* Scroll progress bar */
    .landing-page .scroll-progress {
      position: fixed;
      top: 0; left: 0;
      height: 2px;
      background: linear-gradient(90deg, #D4A017, #FF8C00, #B87333);
      z-index: 2000;
      transition: width 0.1s linear;
      box-shadow: 0 0 12px rgba(255,140,0,0.6);
    }

    /* Buttons */
    .landing-page .btn-premium {
      position: relative;
      overflow: hidden;
      transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 1;
    }
    .landing-page .btn-premium::before {
      content: '';
      position: absolute;
      top: 0; left: -100%;
      width: 100%; height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent);
      transition: left 0.7s ease;
      z-index: -1;
    }
    .landing-page .btn-premium:hover::before { left: 100%; }
    .landing-page .btn-premium:hover {
      transform: translateY(-2px);
      box-shadow: 0 14px 34px rgba(210, 140, 50, 0.4);
    }

    /* Glass card */
    .landing-page .glass-card {
      background: rgba(255, 255, 255, 0.62);
      backdrop-filter: blur(22px);
      -webkit-backdrop-filter: blur(22px);
      border: 1px solid rgba(212, 160, 23, 0.18);
      transition: all 0.55s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .landing-page .glass-card:hover {
      transform: translateY(-8px);
      box-shadow: 0 28px 56px rgba(184, 115, 51, 0.14);
      border-color: rgba(212, 160, 23, 0.42);
    }

    /* Nav links */
    .landing-page .nav-link-custom {
      position: relative;
      color: #4A3928 !important;
      font-weight: 500;
      font-size: 14.5px;
      padding: 8px 16px !important;
      border-radius: 10px;
      transition: all 0.3s ease;
    }
    .landing-page .nav-link-custom::after {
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
    .landing-page .nav-link-custom:hover {
      color: #B87333 !important;
      background: rgba(255, 183, 77, 0.08);
    }
    .landing-page .nav-link-custom:hover::after { transform: scaleX(1); }

    .landing-page .dropdown-item-custom {
      padding: 12px 20px;
      border-radius: 14px;
      margin: 4px 8px;
      transition: all 0.3s ease;
      font-weight: 500;
    }
    .landing-page .dropdown-item-custom:hover {
      background: linear-gradient(135deg, rgba(255,183,77,0.12), rgba(255,140,0,0.06));
      transform: translateX(4px);
    }

    .landing-page .feature-check {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 9px 0;
      color: #5C4A3A;
      font-size: 14.5px;
      font-weight: 500;
    }
    .landing-page .feature-check i {
      width: 22px;
      height: 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      font-size: 10px;
      flex-shrink: 0;
    }

    /* Hero background with mouse spotlight */
    .landing-page .hero-wrap {
      --mx: 50%;
      --my: 30%;
      position: relative;
      background:
        radial-gradient(600px circle at var(--mx) var(--my), rgba(255,183,77,0.18), transparent 55%),
        linear-gradient(180deg, #FFFCF5 0%, #FFF7EA 55%, #FFF0DA 100%);
      overflow: hidden;
    }
    .landing-page .hero-grid {
      position: absolute; inset: 0;
      background-image:
        linear-gradient(rgba(184,115,51,0.06) 1px, transparent 1px),
        linear-gradient(90deg, rgba(184,115,51,0.06) 1px, transparent 1px);
      background-size: 60px 60px;
      mask-image: radial-gradient(ellipse at center, black 30%, transparent 75%);
      -webkit-mask-image: radial-gradient(ellipse at center, black 30%, transparent 75%);
      pointer-events: none;
      z-index: 1;
    }

    .landing-page .section-divider {
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(184,115,51,0.22), transparent);
      margin: 0 auto;
      max-width: 240px;
    }

    .landing-page .floating-shape {
      position: absolute;
      border-radius: 50%;
      filter: blur(60px);
      pointer-events: none;
      animation: float 9s ease-in-out infinite;
    }
    @keyframes float {
      0%, 100% { transform: translateY(0) rotate(0deg); }
      50% { transform: translateY(-24px) rotate(6deg); }
    }

    @keyframes gradient-shift {
      0%, 100% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
    }
    .landing-page .gradient-text {
      background: linear-gradient(120deg, #B87333 0%, #FF8C00 40%, #D4A017 70%, #B87333 100%);
      background-size: 200% 200%;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: gradient-shift 8s ease-in-out infinite;
    }

    /* Marquee logo strip */
    .landing-page .marquee {
      display: flex;
      overflow: hidden;
      -webkit-mask-image: linear-gradient(90deg, transparent, black 12%, black 88%, transparent);
      mask-image: linear-gradient(90deg, transparent, black 12%, black 88%, transparent);
    }
    .landing-page .marquee-track {
      display: flex;
      gap: 48px;
      animation: marquee 34s linear infinite;
      flex-shrink: 0;
      padding-right: 48px;
    }
    @keyframes marquee {
      from { transform: translateX(0); }
      to { transform: translateX(-100%); }
    }
    .landing-page .logo-chip {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 10px 20px;
      background: rgba(255,255,255,0.6);
      border: 1px solid rgba(212,160,23,0.18);
      border-radius: 999px;
      color: #6B5236;
      font-weight: 600;
      font-size: 14px;
      letter-spacing: 0.3px;
      white-space: nowrap;
      backdrop-filter: blur(10px);
    }
    .landing-page .logo-chip i { color: #B87333; font-size: 15px; }

    /* Bento grid tile */
    .landing-page .bento-tile {
      position: relative;
      border-radius: 24px;
      padding: 28px;
      overflow: hidden;
      background: linear-gradient(180deg, rgba(255,255,255,0.75), rgba(255,252,245,0.65));
      border: 1px solid rgba(212,160,23,0.18);
      transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
      height: 100%;
    }
    .landing-page .bento-tile::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 24px;
      pointer-events: none;
      background: radial-gradient(400px circle at var(--tx,50%) var(--ty,0%), rgba(255,183,77,0.16), transparent 60%);
      opacity: 0;
      transition: opacity 0.4s ease;
    }
    .landing-page .bento-tile:hover { transform: translateY(-6px); border-color: rgba(212,160,23,0.45); box-shadow: 0 24px 48px rgba(184,115,51,0.12); }
    .landing-page .bento-tile:hover::after { opacity: 1; }

    .landing-page .badge-soft {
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
    .landing-page .badge-soft .dot {
      width: 6px; height: 6px; border-radius: 50%;
      background: #FF8C00;
      box-shadow: 0 0 0 4px rgba(255,140,0,0.2);
      animation: pulse 2.4s ease-in-out infinite;
    }
    @keyframes pulse {
      0%,100% { box-shadow: 0 0 0 0 rgba(255,140,0,0.35); }
      50% { box-shadow: 0 0 0 6px rgba(255,140,0,0); }
    }

    /* Step / timeline */
    .landing-page .step-num {
      font-family: 'Fraunces', serif;
      font-size: 44px;
      font-weight: 500;
      line-height: 1;
      background: linear-gradient(135deg, #D4A017, #FF8C00);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      letter-spacing: -2px;
    }

    /* Testimonial card */
    .landing-page .quote-mark {
      font-family: 'Fraunces', serif;
      font-size: 96px;
      line-height: 0.7;
      color: rgba(212,160,23,0.28);
    }

    /* Footer link */
    .landing-page .footer-link {
      color: rgba(255,248,240,0.55);
      text-decoration: none;
      transition: color 0.3s;
      display: inline-flex; align-items: center; gap: 8px;
    }
    .landing-page .footer-link:hover { color: #F5C55A; }

    /* Underline reveal for tiles */
    .landing-page .tile-arrow {
      display: inline-flex; align-items: center; gap: 8px;
      color: #B87333; font-weight: 600; font-size: 14px;
      transition: gap 0.3s ease;
    }
    .landing-page .bento-tile:hover .tile-arrow { gap: 14px; }

    /* Trust/security badge chip (new) */
    .landing-page .trust-chip {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 18px 20px;
      border-radius: 18px;
      background: rgba(255,255,255,0.55);
      border: 1px solid rgba(212,160,23,0.18);
      backdrop-filter: blur(14px);
      transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      height: 100%;
    }
    .landing-page .trust-chip:hover {
      transform: translateY(-5px);
      border-color: rgba(212,160,23,0.4);
      box-shadow: 0 18px 40px rgba(184,115,51,0.12);
    }

    @media (max-width: 991px) {
      .landing-page .hero-stats { flex-direction: column; gap: 12px !important; }
      .landing-page .hero-stats > div { width: 100%; }
    }
  `;

  return (
    <div className="landing-page">
      <style>{customStyles}</style>

      {/* Scroll progress */}
      <div className="scroll-progress" style={{ width: `${scrollProgress}%` }} />

      {/* ═══════════════════════════════════════════════════════════
          NAVIGATION — Premium Glass Sticky Header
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

          <div className={`collapse navbar-collapse ${mobileOpen ? 'show' : ''}`} id="navbarNav">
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
                    <Link
                      className="dropdown-item dropdown-item-custom"
                      to="/platform/login"
                      style={{ color: '#1F1408' }}
                    >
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
                    <Link
                      className="dropdown-item dropdown-item-custom"
                      to="/company/login"
                      style={{ color: '#1F1408' }}
                    >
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
          HERO SECTION — Aurora + Grid + Mouse Spotlight
         ═══════════════════════════════════════════════════════════ */}
      <section
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        className="hero-wrap"
        style={{ padding: '110px 0 150px' }}
      >
        <AuroraBackground />
        <div className="hero-grid" />
        <FloatingParticles />

        <div className="floating-shape" style={{ top: '10%', right: '10%', width: '320px', height: '320px', background: 'rgba(255,183,77,0.10)', animationDelay: '0s' }}></div>
        <div className="floating-shape" style={{ bottom: '18%', left: '6%', width: '220px', height: '220px', background: 'rgba(255,140,0,0.08)', animationDelay: '2s' }}></div>

        <div className="container position-relative" style={{ zIndex: 3 }}>
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <ScrollReveal>
                <span className="badge-soft mb-4">
                  <span className="dot" />
                  <i className="fa-solid fa-sparkles" style={{ fontSize: '11px' }}></i>
                  AI-Powered Business Intelligence · India
                </span>
              </ScrollReveal>

              <ScrollReveal delay={100}>
                <h1
                  className="display-serif mb-4"
                  style={{
                    color: '#1F1408',
                    lineHeight: 1.02,
                    fontSize: 'clamp(2.6rem, 5.4vw, 4.4rem)',
                    fontWeight: 500,
                  }}
                >
                  Smart inventory<br />
                  &amp; <span className="gradient-text" style={{ fontStyle: 'italic', fontWeight: 500 }}>analytics</span> for<br />
                  ambitious teams.
                </h1>
              </ScrollReveal>

              <ScrollReveal delay={200}>
                <p
                  className="lead mb-5"
                  style={{
                    color: '#6B5236',
                    fontSize: '18px',
                    lineHeight: 1.7,
                    maxWidth: '540px',
                    fontWeight: 400,
                  }}
                >
                  Two powerful modules. One elegant platform. Subscribe to Inventory,
                  Business Intelligence, or the complete Suite — powered by ML forecasting,
                  anomaly detection, and real-time insights.
                </p>
              </ScrollReveal>

              <ScrollReveal delay={300}>
                <div className="d-flex flex-wrap gap-3 mb-5">
                  <Link
                    to="/company/login"
                    className="btn btn-lg fw-bold rounded-pill px-5 py-3 btn-premium d-inline-flex align-items-center gap-2"
                    style={{
                      background: 'linear-gradient(135deg, #D4A017, #FF8C00)',
                      color: 'white',
                      border: 'none',
                      fontSize: '15px',
                      letterSpacing: '0.3px',
                      boxShadow: '0 10px 32px rgba(210, 140, 50, 0.4)',
                    }}
                  >
                    <i className="fa-solid fa-play" style={{ fontSize: '12px' }}></i> Start Free Trial
                    <i className="fa-solid fa-arrow-right ms-1" style={{ fontSize: '12px' }}></i>
                  </Link>
                  <Link
                    to="/contact"
                    className="btn btn-lg fw-bold rounded-pill px-5 py-3 d-inline-flex align-items-center gap-2"
                    style={{
                      background: 'rgba(255,255,255,0.6)',
                      color: '#B87333',
                      border: '1.5px solid rgba(184,115,51,0.28)',
                      fontSize: '15px',
                      letterSpacing: '0.3px',
                      backdropFilter: 'blur(10px)',
                      transition: 'all 0.4s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(255,183,77,0.12)';
                      e.currentTarget.style.borderColor = 'rgba(184,115,51,0.5)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.6)';
                      e.currentTarget.style.borderColor = 'rgba(184,115,51,0.28)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <i className="fa-solid fa-calendar-check" style={{ fontSize: '12px' }}></i> Request Demo
                  </Link>
                </div>
              </ScrollReveal>

              <ScrollReveal delay={400}>
                <div className="d-flex gap-3 hero-stats flex-wrap">
                  <StatCard end={500} suffix="+" label="Businesses" icon="🏢" />
                  <StatCard end={50000} suffix="+" label="Products Managed" icon="📦" />
                  <StatCard end={99} suffix=".9%" label="Uptime SLA" icon="⚡" />
                </div>
              </ScrollReveal>
            </div>

            {/* Dashboard Preview Card */}
            <div className="col-lg-6">
              <ScrollReveal delay={200} direction="right">
                <div
                  className="position-relative"
                  style={{
                    borderRadius: '28px',
                    background: 'rgba(255, 255, 255, 0.55)',
                    backdropFilter: 'blur(28px)',
                    WebkitBackdropFilter: 'blur(28px)',
                    border: '1px solid rgba(212, 160, 23, 0.28)',
                    boxShadow: '0 40px 80px rgba(184, 115, 51, 0.14), 0 0 0 1px rgba(255,255,255,0.55) inset',
                    padding: '8px',
                    overflow: 'hidden',
                  }}
                >
                  {/* Glow */}
                  <div
                    className="position-absolute"
                    style={{
                      top: '-40%',
                      right: '-25%',
                      width: '420px',
                      height: '420px',
                      background: 'radial-gradient(circle, rgba(255,183,77,0.22) 0%, transparent 70%)',
                      borderRadius: '50%',
                      pointerEvents: 'none',
                    }}
                  ></div>

                  {/* Window chrome */}
                  <div className="d-flex align-items-center gap-2 px-3 pt-2 pb-1" style={{ position: 'relative', zIndex: 1 }}>
                    <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#F87171' }} />
                    <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#FBBF24' }} />
                    <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#34D399' }} />
                    <div className="ms-3 mono" style={{ color: '#8B7355', fontSize: '11.5px' }}>
                      insightflow.app<span style={{ opacity: 0.5 }}>/dashboard</span>
                    </div>
                  </div>

                  <div className="p-4" style={{ position: 'relative', zIndex: 1 }}>
                    <div className="d-flex justify-content-between align-items-center mb-4">
                      <div className="d-flex align-items-center gap-3">
                        <div
                          className="d-flex align-items-center justify-content-center rounded-3"
                          style={{ width: '40px', height: '40px', background: 'linear-gradient(135deg, #D4A017, #FF8C00)' }}
                        >
                          <i className="fa-solid fa-chart-line text-white" style={{ fontSize: '16px' }}></i>
                        </div>
                        <div>
                          <h5 className="fw-bold mb-0" style={{ color: '#1F1408', fontSize: '17px' }}>Overview</h5>
                          <span style={{ color: '#8B7355', fontSize: '11.5px' }}>Updated a moment ago</span>
                        </div>
                      </div>
                      <span
                        className="badge d-flex align-items-center gap-2"
                        style={{
                          background: 'linear-gradient(135deg, #059669, #10B981)',
                          color: 'white',
                          padding: '7px 14px',
                          borderRadius: '50px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          letterSpacing: '0.4px',
                        }}
                      >
                        <span className="d-inline-block rounded-circle bg-white" style={{ width: '6px', height: '6px', boxShadow: '0 0 0 3px rgba(255,255,255,0.35)' }}></span> LIVE
                      </span>
                    </div>

                    <div className="row g-3">
                      {[
                        { label: 'Total Products', value: '12,450', change: '+12%', color: '#D4A017', bg: 'rgba(212,160,23,0.10)', icon: 'fa-box' },
                        { label: 'Stock Value', value: '₹8.2M', change: '+5%', color: '#059669', bg: 'rgba(5,150,105,0.10)', icon: 'fa-indian-rupee-sign' },
                        { label: 'Low Stock', value: '23', change: 'Alert', color: '#DC2626', bg: 'rgba(220,38,38,0.08)', icon: 'fa-triangle-exclamation', alert: true },
                        { label: 'AI Insights', value: '8', change: 'New', color: '#7C3AED', bg: 'rgba(124,58,237,0.08)', icon: 'fa-brain' },
                      ].map((metric, idx) => (
                        <div className="col-6" key={idx}>
                          <div
                            className="p-3 rounded-4 h-100 position-relative overflow-hidden"
                            style={{
                              background: metric.bg,
                              border: `1px solid ${metric.color}22`,
                              transition: 'all 0.4s ease',
                              cursor: 'default',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'translateY(-4px)';
                              e.currentTarget.style.boxShadow = `0 12px 24px ${metric.color}22`;
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'translateY(0)';
                              e.currentTarget.style.boxShadow = 'none';
                            }}
                          >
                            <div className="d-flex justify-content-between align-items-start mb-2">
                              <div style={{ color: '#8B7355', fontSize: '11.5px', fontWeight: 600, letterSpacing: '0.3px', textTransform: 'uppercase' }}>{metric.label}</div>
                              <i className={`fa-solid ${metric.icon}`} style={{ color: metric.color, fontSize: '13px', opacity: 0.75 }}></i>
                            </div>
                            <div className="fw-bold display-serif" style={{ color: '#1F1408', fontSize: '24px', letterSpacing: '-0.5px', marginBottom: '4px' }}>{metric.value}</div>
                            <div
                              style={{
                                color: metric.alert ? '#DC2626' : metric.color,
                                fontSize: '11.5px',
                                fontWeight: 700,
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <i className={`fa-solid ${metric.alert ? 'fa-triangle-exclamation' : 'fa-arrow-up'}`} style={{ fontSize: '10px' }}></i>
                              {metric.change}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Mini chart */}
                    <div className="mt-3 p-3 rounded-4" style={{ background: 'rgba(255,255,255,0.5)', border: '1px solid rgba(184,115,51,0.12)' }}>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <div>
                          <span style={{ color: '#1F1408', fontSize: '13px', fontWeight: 700 }}>Revenue Trend</span>
                          <span className="ms-2" style={{ color: '#8B7355', fontSize: '11px' }}>Last 12 weeks</span>
                        </div>
                        <span style={{ color: '#059669', fontSize: '12.5px', fontWeight: 700 }}>
                          <i className="fa-solid fa-arrow-trend-up me-1" style={{ fontSize: '10px' }}></i>+24.5%
                        </span>
                      </div>
                      <div className="d-flex align-items-end gap-1" style={{ height: '54px' }}>
                        {[35, 45, 30, 55, 40, 60, 50, 70, 65, 80, 75, 92].map((h, i) => (
                          <div
                            key={i}
                            style={{
                              flex: 1,
                              height: `${h}%`,
                              background: `linear-gradient(180deg, #FF8C00, #D4A017)`,
                              borderRadius: '3px 3px 0 0',
                              opacity: 0.55 + (i * 0.035),
                              transition: 'all 0.3s ease',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.opacity = '1';
                              e.currentTarget.style.transform = 'scaleY(1.08)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.opacity = `${0.55 + (i * 0.035)}`;
                              e.currentTarget.style.transform = 'scaleY(1)';
                            }}
                          ></div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating micro-card behind */}
                <div
                  className="position-absolute d-none d-lg-flex align-items-center gap-3"
                  style={{
                    left: '-30px',
                    bottom: '-30px',
                    background: 'rgba(255,255,255,0.9)',
                    backdropFilter: 'blur(18px)',
                    padding: '14px 18px',
                    borderRadius: '18px',
                    border: '1px solid rgba(212,160,23,0.25)',
                    boxShadow: '0 20px 40px rgba(184,115,51,0.12)',
                    animation: 'float 6s ease-in-out infinite',
                  }}
                >
                  <div
                    className="d-flex align-items-center justify-content-center rounded-3"
                    style={{ width: 40, height: 40, background: 'linear-gradient(135deg, #7C3AED, #A78BFA)' }}
                  >
                    <i className="fa-solid fa-brain text-white" style={{ fontSize: 15 }}></i>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: '#8B7355', fontWeight: 600 }}>ML Forecast</div>
                    <div style={{ fontSize: 14, color: '#1F1408', fontWeight: 700 }}>Reorder in 6 days</div>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          TRUST BAR — Marquee of industry chips
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '40px 0 20px', background: 'linear-gradient(180deg, #FFF0DA 0%, #FFFCF7 100%)' }}>
        <div className="container mb-3">
          <div className="text-center" style={{ color: '#8B7355', fontSize: '12.5px', fontWeight: 600, letterSpacing: '2.4px', textTransform: 'uppercase' }}>
            Trusted by teams across
          </div>
        </div>
        <div className="marquee">
          {[0, 1].map((k) => (
            <div className="marquee-track" key={k} aria-hidden={k === 1}>
              {[
                { i: 'fa-store', t: 'Retail Chains' },
                { i: 'fa-warehouse', t: 'Warehousing' },
                { i: 'fa-industry', t: 'Manufacturing' },
                { i: 'fa-truck-fast', t: 'Distribution' },
                { i: 'fa-pills', t: 'Pharma' },
                { i: 'fa-cart-shopping', t: 'E-commerce' },
                { i: 'fa-utensils', t: 'F&B' },
                { i: 'fa-gem', t: 'Jewelry' },
                { i: 'fa-shirt', t: 'Apparel' },
                { i: 'fa-microchip', t: 'Electronics' },
              ].map((c, i) => (
                <span className="logo-chip" key={i}><i className={`fa-solid ${c.i}`}></i>{c.t}</span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          PRODUCT CARDS — Inventory & BI Solutions
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0 60px', position: 'relative', zIndex: 10 }}>
        <div className="container">
          <ScrollReveal>
            <div className="text-center mb-5">
              <span className="badge-soft mb-3"><i className="fa-solid fa-cubes" style={{ fontSize: 11 }}></i> Two modules, one platform</span>
              <h2 className="display-serif" style={{ color: '#1F1408', fontSize: 'clamp(2rem, 4.5vw, 3rem)', fontWeight: 500 }}>
                Subscribe to <span className="gradient-text" style={{ fontStyle: 'italic' }}>exactly</span> what you need
              </h2>
              <p className="mx-auto mt-3" style={{ color: '#6B5236', maxWidth: 620, fontSize: 17, lineHeight: 1.65 }}>
                Start with a single module or unlock the full Business Suite. Every plan includes
                real-time sync, role-based access, and enterprise-grade security.
              </p>
            </div>
          </ScrollReveal>

          <div className="row g-4">
            {/* Inventory Management Card */}
            <div className="col-md-6">
              <ScrollReveal delay={0}>
                <div
                  className="card h-100 border-0 p-4 glass-card"
                  style={{ borderRadius: '24px', overflow: 'hidden', position: 'relative' }}
                >
                  <div
                    className="position-absolute"
                    style={{
                      top: '-60px',
                      right: '-60px',
                      width: '220px',
                      height: '220px',
                      background: 'radial-gradient(circle, rgba(5,150,105,0.12) 0%, transparent 70%)',
                      borderRadius: '50%',
                    }}
                  ></div>

                  <div className="d-flex align-items-center gap-4 mb-4" style={{ position: 'relative', zIndex: 1 }}>
                    <div
                      className="d-flex align-items-center justify-content-center rounded-3"
                      style={{
                        width: '60px',
                        height: '60px',
                        background: 'linear-gradient(135deg, #059669, #10B981)',
                        boxShadow: '0 12px 28px rgba(5,150,105,0.3)',
                        transition: 'all 0.4s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.transform = 'rotate(-6deg) scale(1.08)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.transform = 'rotate(0) scale(1)'; }}
                    >
                      <i className="fa-solid fa-boxes-stacked fa-lg text-white"></i>
                    </div>
                    <div className="flex-grow-1">
                      <div className="d-flex justify-content-between align-items-center gap-2">
                        <h5 className="fw-bold mb-1" style={{ color: '#1F1408', fontSize: '20px' }}>Inventory Management</h5>
                      </div>
                      <div className="d-flex align-items-baseline gap-2">
                        <span className="display-serif" style={{ color: '#059669', fontSize: '22px', fontWeight: 600 }}></span>
                        <span style={{ color: '#8B7355', fontSize: '13px' }}></span>
                      </div>
                    </div>
                  </div>

                  <p className="mb-4" style={{ color: '#6B5236', fontSize: '15px', lineHeight: 1.7, position: 'relative', zIndex: 1 }}>
                    Complete inventory control for retail, warehouses, and manufacturing. Track stock,
                    manage suppliers, and never run out of products.
                  </p>

                  <ul className="list-unstyled mb-4" style={{ position: 'relative', zIndex: 1 }}>
                    {[
                      'Real-time stock tracking across locations',
                      'Supplier & purchase order management',
                      'Low stock & expiry alerts',
                      'Barcode & SKU workflows',
                    ].map((t, i) => (
                      <li key={i} className="feature-check">
                        <i className="fa-solid fa-check" style={{ background: 'rgba(5,150,105,0.12)', color: '#059669' }}></i>
                        {t}
                      </li>
                    ))}
                  </ul>

                  <Link
                    to="/pricing"
                    className="tile-arrow mt-auto"
                    style={{ position: 'relative', zIndex: 1, textDecoration: 'none' }}
                  >
                    Explore Inventory <i className="fa-solid fa-arrow-right" style={{ fontSize: 12 }}></i>
                  </Link>
                </div>
              </ScrollReveal>
            </div>

            {/* Business Intelligence Card */}
            <div className="col-md-6">
              <ScrollReveal delay={150}>
                <div
                  className="card h-100 border-0 p-4 glass-card"
                  style={{ borderRadius: '24px', overflow: 'hidden', position: 'relative' }}
                >
                  <div
                    className="position-absolute"
                    style={{
                      top: '-60px',
                      right: '-60px',
                      width: '220px',
                      height: '220px',
                      background: 'radial-gradient(circle, rgba(212,160,23,0.14) 0%, transparent 70%)',
                      borderRadius: '50%',
                    }}
                  ></div>

                  <div className="d-flex align-items-center gap-4 mb-4" style={{ position: 'relative', zIndex: 1 }}>
                    <div
                      className="d-flex align-items-center justify-content-center rounded-3"
                      style={{
                        width: '60px',
                        height: '60px',
                        background: 'linear-gradient(135deg, #D4A017, #FF8C00)',
                        boxShadow: '0 12px 28px rgba(210, 140, 50, 0.3)',
                        transition: 'all 0.4s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.transform = 'rotate(6deg) scale(1.08)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.transform = 'rotate(0) scale(1)'; }}
                    >
                      <i className="fa-solid fa-chart-pie fa-lg text-white"></i>
                    </div>
                    <div className="flex-grow-1">
                      <h5 className="fw-bold mb-1" style={{ color: '#1F1408', fontSize: '20px' }}>Business Intelligence</h5>
                      <div className="d-flex align-items-baseline gap-2">
                        <span className="display-serif" style={{ color: '#B87333', fontSize: '22px', fontWeight: 600 }}></span>
                        <span style={{ color: '#8B7355', fontSize: '13px' }}></span>
                      </div>
                    </div>
                  </div>

                  <p className="mb-4" style={{ color: '#6B5236', fontSize: '15px', lineHeight: 1.7, position: 'relative', zIndex: 1 }}>
                    AI-powered analytics, forecasting, and anomaly detection. Turn your operational
                    data into actionable insights with interactive dashboards.
                  </p>

                  <ul className="list-unstyled mb-4" style={{ position: 'relative', zIndex: 1 }}>
                    {[
                      'Interactive executive dashboards',
                      'ML-driven business insights',
                      'Demand forecasting (Scikit-learn)',
                      'Anomaly & outlier detection',
                    ].map((t, i) => (
                      <li key={i} className="feature-check">
                        <i className="fa-solid fa-check" style={{ background: 'rgba(212,160,23,0.14)', color: '#B87333' }}></i>
                        {t}
                      </li>
                    ))}
                  </ul>

                  <Link
                    to="/pricing"
                    className="tile-arrow mt-auto"
                    style={{ position: 'relative', zIndex: 1, textDecoration: 'none' }}
                  >
                    Explore BI <i className="fa-solid fa-arrow-right" style={{ fontSize: 12 }}></i>
                  </Link>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FEATURES BENTO GRID — Everything you need
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0' }}>
        <div className="container">
          <ScrollReveal>
            <div className="text-center mb-5">
              <span className="badge-soft mb-3"><i className="fa-solid fa-layer-group" style={{ fontSize: 11 }}></i> Platform Modules</span>
              <h2 className="display-serif" style={{ color: '#1F1408', fontSize: 'clamp(2rem, 4.5vw, 3rem)', fontWeight: 500 }}>
                Built for <span className="gradient-text" style={{ fontStyle: 'italic' }}>modern</span> operations
              </h2>
              <p className="mx-auto mt-3" style={{ color: '#6B5236', maxWidth: 620, fontSize: 17, lineHeight: 1.65 }}>
                From single-store retailers to multi-warehouse enterprises — every module speaks the same language.
              </p>
              <div className="mt-4"><Link to="/services" className="btn btn-outline-dark rounded-pill px-4 py-2 fw-semibold" style={{ border: '1.5px solid #1F1408' }}>Explore All Services <i className="fa-solid fa-arrow-right ms-2"></i></Link></div>
            </div>
          </ScrollReveal>

          <div className="row g-4">
            {[
              { i: 'fa-boxes-stacked', c: '#059669', t: 'Inventory Management', d: 'Multi-location stock, batch & expiry tracking, reorder points.', tag: 'Core' },
              { i: 'fa-chart-line', c: '#D4A017', t: 'Advanced Analytics', d: 'Interactive charts, drill-downs, custom KPIs and cohorts.', tag: 'BI' },
              { i: 'fa-brain', c: '#7C3AED', t: 'AI & Machine Learning', d: 'Forecasting, anomaly detection & recommendations powered by Scikit-learn.', tag: 'AI' },
              { i: 'fa-file-invoice', c: '#0EA5E9', t: 'Reports', d: 'Scheduled PDF & Excel exports, board-ready summaries.', tag: 'Reports' },
              { i: 'fa-users', c: '#F97316', t: 'Team & Roles', d: 'Employee dashboard with granular role-based permissions.', tag: 'RBAC' },
              { i: 'fa-credit-card', c: '#EC4899', t: 'Payments & Subscriptions', d: 'Automated billing, invoicing & subscription lifecycle.', tag: 'Billing' },
            ].map((f, idx) => (
              <div className={`col-md-6 col-lg-4`} key={idx}>
                <ScrollReveal delay={idx * 60}>
                  <div
                    className="bento-tile"
                    onMouseMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      e.currentTarget.style.setProperty('--tx', `${((e.clientX - r.left) / r.width) * 100}%`);
                      e.currentTarget.style.setProperty('--ty', `${((e.clientY - r.top) / r.height) * 100}%`);
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <div
                        className="d-flex align-items-center justify-content-center rounded-3"
                        style={{
                          width: 48, height: 48,
                          background: `linear-gradient(135deg, ${f.c}, ${f.c}cc)`,
                          boxShadow: `0 10px 24px ${f.c}33`,
                        }}
                      >
                        <i className={`fa-solid ${f.i} text-white`} style={{ fontSize: 17 }}></i>
                      </div>
                      <span
                        className="mono"
                        style={{
                          fontSize: 11, color: '#8B7355', fontWeight: 600,
                          padding: '4px 10px', borderRadius: 999,
                          border: '1px solid rgba(184,115,51,0.18)',
                          background: 'rgba(255,255,255,0.5)',
                        }}
                      >
                        {f.tag}
                      </span>
                    </div>
                    <h5 className="fw-bold mb-2" style={{ color: '#1F1408', fontSize: 18 }}>{f.t}</h5>
                    <p className="mb-0" style={{ color: '#6B5236', fontSize: 14.5, lineHeight: 1.6 }}>{f.d}</p>
                  </div>
                </ScrollReveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          AI / ML SHOWCASE
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0', position: 'relative', overflow: 'hidden' }}>
        <div
          className="position-absolute"
          style={{
            top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
            width: 900, height: 900,
            background: 'radial-gradient(circle, rgba(255,183,77,0.12) 0%, transparent 70%)',
            borderRadius: '50%',
            pointerEvents: 'none',
          }}
        />
        <div className="container position-relative">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <ScrollReveal>
                <span className="badge-soft mb-3"><i className="fa-solid fa-microchip" style={{ fontSize: 11 }}></i> AI & Machine Learning</span>
                <h2 className="display-serif mb-4" style={{ color: '#1F1408', fontSize: 'clamp(2rem, 4.5vw, 2.8rem)', fontWeight: 500, lineHeight: 1.1 }}>
                  Data-science baked into <span className="gradient-text" style={{ fontStyle: 'italic' }}>every</span> screen.
                </h2>
                <p className="mb-4" style={{ color: '#6B5236', fontSize: 17, lineHeight: 1.7 }}>
                  Powered by Pandas, NumPy, Scikit-learn and SciPy on the backend — InsightFlow
                  surfaces predictions, alerts and next-best-actions right where you work.
                </p>
                <div className="row g-3">
                  {[
                    { i: 'fa-arrow-trend-up', t: 'Demand Forecasting', d: '30/60/90 day horizons' },
                    { i: 'fa-magnifying-glass-chart', t: 'Anomaly Detection', d: 'Statistical outlier alerts' },
                    { i: 'fa-lightbulb', t: 'Smart Recommendations', d: 'Reorder & pricing hints' },
                    { i: 'fa-shield-halved', t: 'Fraud Signals', d: 'Behavioural analytics' },
                  ].map((f, i) => (
                    <div className="col-sm-6" key={i}>
                      <div className="d-flex gap-3 align-items-start">
                        <div
                          className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                          style={{ width: 40, height: 40, background: 'rgba(212,160,23,0.14)', color: '#B87333' }}
                        >
                          <i className={`fa-solid ${f.i}`} style={{ fontSize: 15 }}></i>
                        </div>
                        <div>
                          <div className="fw-bold" style={{ color: '#1F1408', fontSize: 14.5 }}>{f.t}</div>
                          <div style={{ color: '#8B7355', fontSize: 13 }}>{f.d}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollReveal>
            </div>
            <div className="col-lg-6">
              <ScrollReveal direction="right" delay={150}>
                <div
                  className="position-relative p-4"
                  style={{
                    borderRadius: 28,
                    background: 'linear-gradient(180deg, rgba(31,20,8,0.98), rgba(45,27,14,0.98))',
                    border: '1px solid rgba(212,160,23,0.3)',
                    boxShadow: '0 40px 80px rgba(31,20,8,0.35)',
                    color: '#FFF8F0',
                    overflow: 'hidden',
                  }}
                >
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#F87171' }} />
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#FBBF24' }} />
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#34D399' }} />
                    <span className="mono ms-2" style={{ fontSize: 11, color: 'rgba(255,248,240,0.5)' }}>forecast.py</span>
                  </div>
                  <pre className="mono mb-3" style={{ color: '#FFF8F0', fontSize: 12.5, lineHeight: 1.75, background: 'transparent', whiteSpace: 'pre-wrap', margin: 0 }}>
{`from sklearn.ensemble import GradientBoostingRegressor
import pandas as pd

sales = pd.read_sql("SELECT * FROM sales", conn)
model = `}<span style={{ color: '#F5C55A' }}>GradientBoostingRegressor</span>{`()
model.fit(sales[features], sales.units)

forecast = model.predict(next_30_days)
`}<span style={{ color: '#8B7355' }}>{`# → reorder in 6 days · confidence 94%`}</span>
                  </pre>
                  <div
                    className="d-flex justify-content-between align-items-center p-3 rounded-3"
                    style={{ background: 'rgba(212,160,23,0.12)', border: '1px solid rgba(212,160,23,0.25)' }}
                  >
                    <div className="d-flex align-items-center gap-3">
                      <div
                        className="d-flex align-items-center justify-content-center rounded-3"
                        style={{ width: 40, height: 40, background: 'linear-gradient(135deg, #D4A017, #FF8C00)' }}
                      >
                        <i className="fa-solid fa-brain text-white" style={{ fontSize: 14 }}></i>
                      </div>
                      <div>
                        <div style={{ fontSize: 12.5, color: 'rgba(255,248,240,0.6)', fontWeight: 600 }}>ML Insight</div>
                        <div style={{ fontSize: 14.5, fontWeight: 700 }}>Reorder SKU-1042 in 6 days</div>
                      </div>
                    </div>
                    <span
                      style={{
                        background: 'linear-gradient(135deg, #059669, #10B981)',
                        color: 'white',
                        padding: '5px 12px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 700,
                      }}
                    >
                      94% conf.
                    </span>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          SECURITY & RELIABILITY  (NEW SECTION)
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0', background: 'linear-gradient(180deg, #FFFCF7 0%, #FFF7EA 100%)' }}>
        <div className="container">
          <ScrollReveal>
            <div className="text-center mb-5">
              <span className="badge-soft mb-3"><i className="fa-solid fa-shield-halved" style={{ fontSize: 11 }}></i> Security & Reliability</span>
              <h2 className="display-serif" style={{ color: '#1F1408', fontSize: 'clamp(2rem, 4.5vw, 3rem)', fontWeight: 500 }}>
                Enterprise-grade <span className="gradient-text" style={{ fontStyle: 'italic' }}>trust</span>, built in
              </h2>
              <p className="mx-auto mt-3" style={{ color: '#6B5236', maxWidth: 620, fontSize: 17, lineHeight: 1.65 }}>
                Your inventory, sales and analytics data deserve the same rigor as your business
                itself. Security isn't a feature here — it's the foundation.
              </p>
            </div>
          </ScrollReveal>

          <div className="row g-4">
            {[
              { i: 'fa-lock', c: '#D4A017', t: 'Encrypted Data', d: 'Data encrypted in transit and at rest across every module.' },
              { i: 'fa-user-shield', c: '#059669', t: 'Role-Based Access', d: 'Granular permissions for owners, managers and employees.' },
              { i: 'fa-database', c: '#0EA5E9', t: 'Isolated Workspaces', d: 'Each company\u2019s data is fully separated at the tenant level.' },
              { i: 'fa-clock-rotate-left', c: '#7C3AED', t: 'Automated Backups', d: 'Scheduled backups so operational history is never lost.' },
              { i: 'fa-server', c: '#F97316', t: '99.9% Uptime SLA', d: 'Monitored infrastructure built for always-on operations.' },
              { i: 'fa-file-shield', c: '#EC4899', t: 'Audit Trails', d: 'Every critical action is logged for accountability and review.' },
            ].map((s, i) => (
              <div className="col-md-6 col-lg-4" key={i}>
                <ScrollReveal delay={i * 60}>
                  <div className="trust-chip">
                    <div
                      className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                      style={{
                        width: 48, height: 48,
                        background: `linear-gradient(135deg, ${s.c}, ${s.c}cc)`,
                        boxShadow: `0 10px 24px ${s.c}33`,
                      }}
                    >
                      <i className={`fa-solid ${s.i} text-white`} style={{ fontSize: 17 }}></i>
                    </div>
                    <div>
                      <div className="fw-bold mb-1" style={{ color: '#1F1408', fontSize: 15.5 }}>{s.t}</div>
                      <div style={{ color: '#6B5236', fontSize: 13.5, lineHeight: 1.5 }}>{s.d}</div>
                    </div>
                  </div>
                </ScrollReveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          HOW IT WORKS — Timeline
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0' }}>
        <div className="container">
          <ScrollReveal>
            <div className="text-center mb-5">
              <span className="badge-soft mb-3"><i className="fa-solid fa-route" style={{ fontSize: 11 }}></i> How it works</span>
              <h2 className="display-serif" style={{ color: '#1F1408', fontSize: 'clamp(2rem, 4.5vw, 3rem)', fontWeight: 500 }}>
                From <span className="gradient-text" style={{ fontStyle: 'italic' }}>signup</span> to insight in minutes
              </h2>
            </div>
          </ScrollReveal>

          <div className="row g-4">
            {[
              { n: '01', i: 'fa-user-plus', t: 'Sign up your company', d: 'Create a company workspace and invite your team in seconds.' },
              { n: '02', i: 'fa-upload', t: 'Import your data', d: 'Bring in products, suppliers and past sales via CSV or API.' },
              { n: '03', i: 'fa-wand-magic-sparkles', t: 'Let AI go to work', d: 'Forecasts, anomaly alerts and insights appear automatically.' },
              { n: '04', i: 'fa-chart-simple', t: 'Decide & grow', d: 'Act from dashboards, share reports, watch revenue climb.' },
            ].map((s, i) => (
              <div className="col-md-6 col-lg-3" key={i}>
                <ScrollReveal delay={i * 100}>
                  <div
                    className="glass-card h-100 p-4"
                    style={{ borderRadius: 22, position: 'relative' }}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="step-num">{s.n}</span>
                      <div
                        className="d-flex align-items-center justify-content-center rounded-3"
                        style={{
                          width: 44, height: 44,
                          background: 'rgba(212,160,23,0.14)',
                          color: '#B87333',
                        }}
                      >
                        <i className={`fa-solid ${s.i}`} style={{ fontSize: 16 }}></i>
                      </div>
                    </div>
                    <h5 className="fw-bold" style={{ color: '#1F1408', fontSize: 17 }}>{s.t}</h5>
                    <p className="mb-0" style={{ color: '#6B5236', fontSize: 14, lineHeight: 1.6 }}>{s.d}</p>
                  </div>
                </ScrollReveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          TESTIMONIAL / SOCIAL PROOF
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0' }}>
        <div className="container">
          <ScrollReveal>
            <div
              className="mx-auto text-center p-5"
              style={{
                maxWidth: 880,
                borderRadius: 28,
                background: 'rgba(255,255,255,0.6)',
                backdropFilter: 'blur(22px)',
                border: '1px solid rgba(212,160,23,0.22)',
                boxShadow: '0 24px 60px rgba(184,115,51,0.10)',
                position: 'relative',
              }}
            >
              <div className="quote-mark mb-2">"</div>
              <p className="display-serif" style={{ color: '#1F1408', fontSize: 'clamp(1.3rem, 2.6vw, 1.9rem)', lineHeight: 1.35, fontWeight: 500, letterSpacing: '-0.02em' }}>
                InsightFlow replaced three spreadsheets, two dashboards and a whole lot
                of guesswork. Our stock-outs dropped 62% in the first quarter.
              </p>
              <div className="d-flex align-items-center justify-content-center gap-3 mt-4">
                <div
                  className="d-flex align-items-center justify-content-center rounded-circle"
                  style={{
                    width: 52, height: 52,
                    background: 'linear-gradient(135deg, #D4A017, #FF8C00)',
                    color: 'white',
                    fontWeight: 700,
                    fontFamily: "'Fraunces', serif",
                    fontSize: 20,
                    boxShadow: '0 8px 20px rgba(210,140,50,0.3)',
                  }}
                >
                  RM
                </div>
                <div className="text-start">
                  <div style={{ color: '#1F1408', fontWeight: 700, fontSize: 15 }}>Rohan Mehta</div>
                  <div style={{ color: '#8B7355', fontSize: 13 }}>Operations Head · Meridian Retail</div>
                </div>
                <div className="ms-3 d-none d-md-flex" style={{ color: '#D4A017' }}>
                  {[0, 1, 2, 3, 4].map((s) => <i key={s} className="fa-solid fa-star ms-1" style={{ fontSize: 13 }}></i>)}
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FAQ  (NEW SECTION)
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '20px 0 80px' }}>
        <div className="container">
          <ScrollReveal>
            <div className="text-center mb-5">
              <span className="badge-soft mb-3"><i className="fa-solid fa-circle-question" style={{ fontSize: 11 }}></i> FAQ</span>
              <h2 className="display-serif" style={{ color: '#1F1408', fontSize: 'clamp(2rem, 4.5vw, 3rem)', fontWeight: 500 }}>
                Frequently asked <span className="gradient-text" style={{ fontStyle: 'italic' }}>questions</span>
              </h2>
            </div>
          </ScrollReveal>

          <div className="row justify-content-center">
            <div className="col-lg-8">
              <ScrollReveal delay={100}>
                {faqs.map((f, i) => (
                  <FaqItem
                    key={i}
                    q={f.q}
                    a={f.a}
                    isOpen={openFaq === i}
                    onToggle={() => setOpenFaq(openFaq === i ? -1 : i)}
                  />
                ))}
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          PRICING CTA SECTION
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '40px 0 100px' }}>
        <div className="container">
          <ScrollReveal>
            <div
              className="card border-0 p-5 text-center position-relative overflow-hidden"
              style={{
                borderRadius: '32px',
                background: 'linear-gradient(135deg, rgba(255,248,240,0.85), rgba(255,240,224,0.7))',
                backdropFilter: 'blur(22px)',
                border: '1px solid rgba(255,183,77,0.25)',
                boxShadow: '0 30px 60px rgba(184,115,51,0.10)',
              }}
            >
              <div
                className="position-absolute"
                style={{
                  top: '-100px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: '500px',
                  height: '500px',
                  background: 'radial-gradient(circle, rgba(255,183,77,0.14) 0%, transparent 70%)',
                  borderRadius: '50%',
                  pointerEvents: 'none',
                }}
              ></div>

              <div style={{ position: 'relative', zIndex: 1 }}>
                <span className="badge-soft mb-4">
                  <i className="fa-solid fa-tags" style={{ fontSize: '11px' }}></i> Transparent Pricing
                </span>

                <h2
                  className="display-serif mb-3"
                  style={{ color: '#1F1408', fontSize: 'clamp(2rem, 4.5vw, 2.8rem)', fontWeight: 500 }}
                >
                  Simple, <span className="gradient-text" style={{ fontStyle: 'italic' }}>honest</span> pricing
                </h2>

                <p
                  className="mb-5 mx-auto"
                  style={{
                    color: '#6B5236',
                    fontSize: '17px',
                    lineHeight: 1.7,
                    maxWidth: '620px',
                  }}
                >
                  Subscribe to Inventory Management, Business Intelligence, or the complete Business Suite.
                  All prices are managed by our team and always up to date.
                </p>

                <div className="d-flex justify-content-center gap-3 flex-wrap">
                  <Link
                    to="/pricing"
                    className="btn fw-bold rounded-pill px-5 py-3 btn-premium d-inline-flex align-items-center gap-2"
                    style={{
                      background: 'linear-gradient(135deg, #D4A017, #FF8C00)',
                      color: 'white',
                      border: 'none',
                      fontSize: '15px',
                      letterSpacing: '0.3px',
                      boxShadow: '0 10px 32px rgba(210, 140, 50, 0.4)',
                    }}
                  >
                    View Pricing <i className="fa-solid fa-arrow-right" style={{ fontSize: '12px' }}></i>
                  </Link>
                  <Link
                    to="/contact"
                    className="btn fw-bold rounded-pill px-5 py-3 d-inline-flex align-items-center gap-2"
                    style={{
                      background: 'rgba(255,255,255,0.7)',
                      color: '#B87333',
                      border: '1.5px solid rgba(184,115,51,0.28)',
                      fontSize: '15px',
                      letterSpacing: '0.3px',
                    }}
                  >
                    <i className="fa-solid fa-headset" style={{ fontSize: '12px' }}></i> Talk to sales
                  </Link>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <div className="section-divider"></div>

      {/* ═══════════════════════════════════════════════════════════
          LOGIN PORTALS SECTION
         ═══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '100px 0' }}>
        <div className="container">
          <ScrollReveal>
            <div className="text-center mb-5">
              <span className="badge-soft mb-3">
                <i className="fa-solid fa-door-open" style={{ fontSize: '11px' }}></i> Get Started
              </span>
              <h2
                className="display-serif"
                style={{ color: '#1F1408', fontSize: 'clamp(2rem, 4.5vw, 3rem)', fontWeight: 500 }}
              >
                Ready to <span className="gradient-text" style={{ fontStyle: 'italic' }}>transform</span> your business?
              </h2>
              <p className="mx-auto mt-3" style={{ color: '#6B5236', fontSize: '17px', maxWidth: '520px' }}>
                Choose your login portal and get started today.
              </p>
            </div>
          </ScrollReveal>

          <div className="row g-4 justify-content-center">
            {/* Platform Owner Card */}
            <div className="col-md-5">
              <ScrollReveal delay={0}>
                <div
                  className="card h-100 border-0 p-5 text-center glass-card"
                  style={{ borderRadius: '26px', position: 'relative', overflow: 'hidden' }}
                >
                  <div
                    className="position-absolute"
                    style={{
                      top: '-50px',
                      right: '-50px',
                      width: '180px',
                      height: '180px',
                      background: 'radial-gradient(circle, rgba(212,160,23,0.14) 0%, transparent 70%)',
                      borderRadius: '50%',
                    }}
                  ></div>

                  <div
                    className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-4 position-relative"
                    style={{
                      width: '78px',
                      height: '78px',
                      background: 'linear-gradient(135deg, #D4A017, #FF8C00)',
                      boxShadow: '0 14px 34px rgba(210, 140, 50, 0.32)',
                      transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.1) rotate(-6deg)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1) rotate(0)'; }}
                  >
                    <i className="fa-solid fa-user-shield fa-lg text-white"></i>
                  </div>

                  <h5 className="fw-bold mb-2" style={{ color: '#1F1408', fontSize: '20px' }}>Platform Owner</h5>
                  <p className="mb-4" style={{ color: '#6B5236', fontSize: '15px', lineHeight: 1.6 }}>
                    Manage your SaaS platform, companies, subscriptions and payments.
                  </p>

                  <Link
                    to="/platform/login"
                    className="btn fw-bold rounded-pill px-4 py-2 btn-premium mx-auto d-inline-flex align-items-center gap-2"
                    style={{
                      background: 'linear-gradient(135deg, #D4A017, #FF8C00)',
                      color: 'white',
                      border: 'none',
                      fontSize: '14px',
                      boxShadow: '0 8px 22px rgba(210, 140, 50, 0.32)',
                    }}
                  >
                    Platform Owner Login <i className="fa-solid fa-arrow-right" style={{ fontSize: 11 }}></i>
                  </Link>
                </div>
              </ScrollReveal>
            </div>

            {/* Company Login Card */}
            <div className="col-md-5">
              <ScrollReveal delay={150}>
                <div
                  className="card h-100 border-0 p-5 text-center glass-card"
                  style={{ borderRadius: '26px', position: 'relative', overflow: 'hidden' }}
                >
                  <div
                    className="position-absolute"
                    style={{
                      top: '-50px',
                      right: '-50px',
                      width: '180px',
                      height: '180px',
                      background: 'radial-gradient(circle, rgba(5,150,105,0.14) 0%, transparent 70%)',
                      borderRadius: '50%',
                    }}
                  ></div>

                  <div
                    className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-4 position-relative"
                    style={{
                      width: '78px',
                      height: '78px',
                      background: 'linear-gradient(135deg, #059669, #10B981)',
                      boxShadow: '0 14px 34px rgba(5, 150, 105, 0.32)',
                      transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.1) rotate(6deg)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1) rotate(0)'; }}
                  >
                    <i className="fa-solid fa-building fa-lg text-white"></i>
                  </div>

                  <h5 className="fw-bold mb-2" style={{ color: '#1F1408', fontSize: '20px' }}>Company Login</h5>
                  <p className="mb-4" style={{ color: '#6B5236', fontSize: '15px', lineHeight: 1.6 }}>
                    Access your inventory, analytics, reports and company settings.
                  </p>

                  <Link
                    to="/company/login"
                    className="btn fw-bold rounded-pill px-4 py-2 btn-premium mx-auto d-inline-flex align-items-center gap-2"
                    style={{
                      background: 'linear-gradient(135deg, #059669, #10B981)',
                      color: 'white',
                      border: 'none',
                      fontSize: '14px',
                      boxShadow: '0 8px 22px rgba(5, 150, 105, 0.32)',
                    }}
                  >
                    Company Login <i className="fa-solid fa-arrow-right" style={{ fontSize: 11 }}></i>
                  </Link>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          FOOTER — Premium Warm Footer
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
          <div className="row g-4 mb-5">
            <div className="col-lg-4">
              <div className="d-flex align-items-center gap-3 mb-3">
                <div
                  className="d-flex align-items-center justify-content-center"
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: 12,
                    background: 'linear-gradient(135deg, #D4A017, #FF8C00)',
                    boxShadow: '0 8px 20px rgba(255,140,0,0.35)',
                  }}
                >
                  <i className="fa-solid fa-bolt text-white" style={{ fontSize: '16px' }}></i>
                </div>
                <span className="fs-4 fw-bold" style={{ color: '#FFF8F0', letterSpacing: '-0.5px' }}>InsightFlow</span>
              </div>
              <p style={{ color: 'rgba(255,248,240,0.55)', fontSize: '14px', lineHeight: 1.7, maxWidth: '340px' }}>
                AI-powered Business Intelligence &amp; Inventory Management platform built
                for modern Indian businesses.
              </p>
              <div className="d-flex gap-2 mt-3">
                {['fa-twitter', 'fa-linkedin-in', 'fa-github', 'fa-youtube'].map((ic) => (
                  
                  <a
                  
                    key={ic}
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
                    <i className={`fa-brands ${ic}`} style={{ fontSize: 13 }}></i>
                  </a>
                ))}
              </div>
            </div>
            <div className="col-lg-2 col-6">
              <h6 className="fw-bold mb-3" style={{ color: '#F5C55A', fontSize: '12px', letterSpacing: '1.6px', textTransform: 'uppercase' }}>Product</h6>
              <ul className="list-unstyled" style={{ fontSize: '14px' }}>
                <li className="mb-2"><Link to="/pricing" className="footer-link">Pricing</Link></li>
                <li className="mb-2"><Link to="/about" className="footer-link">About</Link></li>
                <li className="mb-2"><Link to="/contact" className="footer-link">Contact</Link></li>
              </ul>
            </div>
            <div className="col-lg-2 col-6">
              <h6 className="fw-bold mb-3" style={{ color: '#F5C55A', fontSize: '12px', letterSpacing: '1.6px', textTransform: 'uppercase' }}>Login</h6>
              <ul className="list-unstyled" style={{ fontSize: '14px' }}>
                <li className="mb-2"><Link to="/platform/login" className="footer-link">Platform Owner</Link></li>
                <li className="mb-2"><Link to="/company/login" className="footer-link">Company</Link></li>
              </ul>
            </div>
            <div className="col-lg-4">
              <h6 className="fw-bold mb-3" style={{ color: '#F5C55A', fontSize: '12px', letterSpacing: '1.6px', textTransform: 'uppercase' }}>Stay Updated</h6>
              <p style={{ color: 'rgba(255,248,240,0.5)', fontSize: 13, marginBottom: 12 }}>
                Product updates, ML insights and release notes — once a month.
              </p>
              <div className="d-flex gap-2">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="form-control border-0"
                  style={{
                    background: 'rgba(255,248,240,0.08)',
                    color: '#FFF8F0',
                    borderRadius: '12px',
                    padding: '11px 16px',
                    fontSize: '14px',
                  }}
                />
                <button
                  className="btn btn-premium px-4"
                  style={{
                    background: 'linear-gradient(135deg, #D4A017, #FF8C00)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    fontWeight: 600,
                    fontSize: '14px',
                  }}
                >
                  <i className="fa-solid fa-paper-plane" style={{ fontSize: '12px' }}></i>
                </button>
              </div>
            </div>
          </div>

          <div
            className="pt-4 d-flex flex-wrap justify-content-between align-items-center gap-2"
            style={{ borderTop: '1px solid rgba(255,248,240,0.08)' }}
          >
            <p className="mb-0" style={{ color: 'rgba(255,248,240,0.42)', fontSize: '13px' }}>
              © 2024 InsightFlow Technologies. All rights reserved.
            </p>
            <div className="d-flex gap-3" style={{ fontSize: 13 }}>
              <a href="#!" onClick={(e) => e.preventDefault()} className="footer-link">Privacy</a>
              <a href="#!" onClick={(e) => e.preventDefault()} className="footer-link">Terms</a>
              <a href="#!" onClick={(e) => e.preventDefault()} className="footer-link">Security</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;