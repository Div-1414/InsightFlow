import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

// ── Floating Particles (matches LandingPage) ──────────────────────────────
const FloatingParticles = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    const particles = [];
    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; };
    resize();
    window.addEventListener('resize', resize);
    for (let i = 0; i < 40; i++) {
      particles.push({
        x: Math.random() * canvas.width, y: Math.random() * canvas.height,
        r: Math.random() * 1.8 + 0.3, sx: (Math.random() - 0.5) * 0.2, sy: (Math.random() - 0.5) * 0.2,
        o: Math.random() * 0.4 + 0.1,
      });
    }
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.sx; p.y += p.sy;
        if (p.x < 0) p.x = canvas.width; if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height; if (p.y > canvas.height) p.y = 0;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(212,160,23,${p.o})`; ctx.fill();
      });
      animId = requestAnimationFrame(animate);
    };
    animate();
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />;
};

// ── Aurora Orbs (matches LandingPage background) ──────────────────────────
const AuroraOrbs = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; };
    resize();
    window.addEventListener('resize', resize);
    const orbs = [
      { x: 0.15, y: 0.2, r: 280, dx: 0.00022, dy: 0.00018, color: 'rgba(255,183,77,0.30)' },
      { x: 0.85, y: 0.4, r: 320, dx: -0.00018, dy: 0.00024, color: 'rgba(255,140,0,0.18)' },
      { x: 0.5,  y: 0.8, r: 260, dx: 0.00016, dy: -0.0002,  color: 'rgba(212,160,23,0.22)' },
    ];
    let t = 0;
    const animate = () => {
      t++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      orbs.forEach(o => {
        o.x += Math.sin(t * o.dx) * 0.001; o.y += Math.cos(t * o.dy) * 0.001;
        const cx = o.x * canvas.width, cy = o.y * canvas.height;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, o.r);
        g.addColorStop(0, o.color); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, o.r, 0, Math.PI * 2); ctx.fill();
      });
      animId = requestAnimationFrame(animate);
    };
    animate();
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', filter: 'blur(30px)' }} />;
};

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&display=swap');

  .platform-login-page {
    font-family: 'Inter', system-ui, sans-serif;
    background: #FFFCF5;
    min-height: 100vh;
    overflow: hidden;
  }

  /* Left panel — dark rich panel */
  .pf-login-panel-left {
    background: linear-gradient(160deg, #1A1000 0%, #2D1A00 50%, #1A0E00 100%);
    position: relative;
    overflow: hidden;
  }

  /* Gold grid overlay */
  .pf-login-grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(212,160,23,0.07) 1px, transparent 1px),
      linear-gradient(90deg, rgba(212,160,23,0.07) 1px, transparent 1px);
    background-size: 50px 50px;
    mask-image: radial-gradient(ellipse at center, black 20%, transparent 70%);
    -webkit-mask-image: radial-gradient(ellipse at center, black 20%, transparent 70%);
    pointer-events: none;
  }

  /* Feature item */
  .pf-feature-item {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px 20px;
    border-radius: 16px;
    background: rgba(255,255,255,0.05);
    border: 1px solid rgba(212,160,23,0.15);
    backdrop-filter: blur(10px);
    transition: all 0.5s cubic-bezier(0.16,1,0.3,1);
    cursor: default;
  }
  .pf-feature-item:hover {
    background: rgba(255,255,255,0.09);
    border-color: rgba(212,160,23,0.35);
    transform: translateX(6px);
  }

  /* Right panel form card */
  .pf-login-card {
    background: rgba(255,255,255,0.75);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border: 1px solid rgba(212,160,23,0.2);
    border-radius: 28px;
    box-shadow: 0 24px 64px rgba(184,115,51,0.12), 0 4px 20px rgba(0,0,0,0.06);
    padding: 48px 44px;
    transition: box-shadow 0.5s ease;
    width: 100%;
    max-width: 460px;
  }
  .pf-login-card:hover {
    box-shadow: 0 32px 80px rgba(184,115,51,0.18), 0 4px 24px rgba(0,0,0,0.08);
  }

  /* Logo badge */
  .pf-logo-badge {
    width: 60px; height: 60px;
    border-radius: 18px;
    background: linear-gradient(135deg, #D4A017, #FF8C00, #B87333);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 8px 24px rgba(212,160,23,0.4);
    transition: all 0.5s cubic-bezier(0.16,1,0.3,1);
  }
  .pf-logo-badge:hover { transform: rotate(-4deg) scale(1.08); box-shadow: 0 14px 34px rgba(212,160,23,0.5); }

  /* Input fields */
  .pf-input-group {
    position: relative;
    margin-bottom: 20px;
  }
  .pf-input-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: #4A3928;
    margin-bottom: 8px;
    letter-spacing: 0.2px;
  }
  .pf-input-wrap {
    position: relative;
  }
  .pf-input-icon {
    position: absolute;
    left: 16px; top: 50%;
    transform: translateY(-50%);
    color: #B87333;
    font-size: 14px;
    z-index: 2;
    pointer-events: none;
  }
  .pf-input {
    width: 100%;
    padding: 14px 16px 14px 44px;
    border-radius: 14px;
    border: 1.5px solid rgba(212,160,23,0.25);
    background: rgba(255,252,245,0.8);
    font-family: 'Inter', sans-serif;
    font-size: 14.5px;
    color: #1F1408;
    transition: all 0.35s cubic-bezier(0.16,1,0.3,1);
    outline: none;
  }
  .pf-input::placeholder { color: #B8A080; }
  .pf-input:focus {
    border-color: rgba(212,160,23,0.65);
    background: #FFFDF7;
    box-shadow: 0 0 0 4px rgba(212,160,23,0.12);
  }
  .pf-password-toggle {
    position: absolute; right: 14px; top: 50%;
    transform: translateY(-50%);
    background: none; border: none; cursor: pointer;
    color: #B8A080; padding: 4px; z-index: 2;
    transition: color 0.2s;
  }
  .pf-password-toggle:hover { color: #B87333; }

  /* Submit button */
  .pf-btn-submit {
    width: 100%;
    padding: 15px;
    border-radius: 14px;
    border: none;
    background: linear-gradient(135deg, #D4A017 0%, #FF8C00 55%, #B87333 100%);
    background-size: 200% 200%;
    color: white;
    font-family: 'Inter', sans-serif;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.3px;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: all 0.45s cubic-bezier(0.16,1,0.3,1);
    box-shadow: 0 6px 20px rgba(212,160,23,0.35);
  }
  .pf-btn-submit::before {
    content: '';
    position: absolute; top: 0; left: -100%;
    width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent);
    transition: left 0.7s ease;
  }
  .pf-btn-submit:hover:not(:disabled)::before { left: 100%; }
  .pf-btn-submit:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 12px 32px rgba(212,160,23,0.45);
  }
  .pf-btn-submit:active:not(:disabled) { transform: translateY(0px); }
  .pf-btn-submit:disabled { opacity: 0.7; cursor: not-allowed; }

  /* Ghost button */
  .pf-btn-ghost {
    background: none; border: none; cursor: pointer;
    color: #B87333; font-family: 'Inter', sans-serif;
    font-size: 13.5px; font-weight: 600;
    padding: 0; transition: color 0.25s;
    text-decoration: none;
  }
  .pf-btn-ghost:hover { color: #D4A017; }

  /* Divider */
  .pf-divider {
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(184,115,51,0.2), transparent);
    margin: 6px 0;
  }

  /* Security badge */
  .pf-security-badge {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 8px 14px;
    border-radius: 999px;
    background: rgba(212,160,23,0.1);
    border: 1px solid rgba(212,160,23,0.2);
    font-size: 12px; font-weight: 600;
    color: #8B6914;
    letter-spacing: 0.3px;
  }
  .pf-security-dot {
    width: 6px; height: 6px; border-radius: 50%;
    background: #D4A017;
    animation: pfpulse 2s ease-in-out infinite;
    box-shadow: 0 0 0 0 rgba(212,160,23,0.5);
  }
  @keyframes pfpulse {
    0%,100% { box-shadow: 0 0 0 0 rgba(212,160,23,0.4); }
    50%      { box-shadow: 0 0 0 6px rgba(212,160,23,0); }
  }

  /* Page enter animation */
  @keyframes pf-fade-up {
    from { opacity: 0; transform: translateY(28px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .pf-animate-in { animation: pf-fade-up 0.8s cubic-bezier(0.16,1,0.3,1) forwards; }
  .pf-animate-in-delay-1 { animation: pf-fade-up 0.8s 0.1s cubic-bezier(0.16,1,0.3,1) both; }
  .pf-animate-in-delay-2 { animation: pf-fade-up 0.8s 0.2s cubic-bezier(0.16,1,0.3,1) both; }
  .pf-animate-in-delay-3 { animation: pf-fade-up 0.8s 0.35s cubic-bezier(0.16,1,0.3,1) both; }

  @media (max-width: 991px) {
    .pf-login-card { padding: 36px 28px; border-radius: 24px; max-width: 100%; }
    .pf-login-panel-left { display: none !important; }
  }
`;

const PlatformLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const { login, API_URL } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await login(email, password, 'platform');
    setLoading(false);
    if (result.success) {
      toast.success('Welcome to the Platform Owner Portal!');
      navigate('/platform/dashboard');
    } else {
      toast.error(result.error);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setForgotLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/password-reset/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      });
      const data = await response.json();
      if (response.ok) {
        toast.success(data.detail || 'Password reset link sent!');
        setShowForgot(false);
      } else {
        toast.error(data.detail || 'Failed to send reset link');
      }
    } catch {
      toast.error('Network error. Please try again.');
    }
    setForgotLoading(false);
  };

  const features = [
    { icon: 'fa-building', label: 'Company Management', desc: 'Full lifecycle control across all tenants' },
    { icon: 'fa-credit-card', label: 'Subscription Oversight', desc: 'Monitor, renew and upgrade plans in real-time' },
    { icon: 'fa-shield-halved', label: 'Security & Audit', desc: 'Complete access logs and security events' },
    { icon: 'fa-chart-bar', label: 'Revenue Analytics', desc: 'Live financial dashboards and forecasts' },
  ];

  return (
    <div className="platform-login-page d-flex vh-100 overflow-hidden">
      <style>{styles}</style>

      {/* ── Left Panel ─────────────────────────────────────────── */}
      <div className="pf-login-panel-left d-none d-lg-flex col-lg-5 col-xl-5 flex-column justify-content-between p-5">
        <AuroraOrbs />
        <FloatingParticles />
        <div className="pf-login-grid" />

        {/* Brand */}
        <div className="position-relative" style={{ zIndex: 2 }}>
          <div className="d-flex align-items-center gap-3 mb-2">
            <div className="pf-logo-badge">
              <i className="fa-solid fa-bolt fa-lg text-white" />
            </div>
            <div>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: '1.5rem', fontWeight: 700, color: '#FFFDF0', letterSpacing: '-0.02em' }}>
                InsightFlow
              </div>
              <div style={{ fontSize: '12px', color: 'rgba(255,253,240,0.5)', fontWeight: 500, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                Platform Owner Portal
              </div>
            </div>
          </div>
        </div>

        {/* Headline + features */}
        <div className="position-relative" style={{ zIndex: 2 }}>
          <p style={{ fontSize: '13px', color: 'rgba(255,248,220,0.5)', fontWeight: 600, letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '12px' }}>
            ADMIN CONTROL CENTER
          </p>
          <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: '2.4rem', fontWeight: 600, color: '#FFF8DC', lineHeight: 1.15, letterSpacing: '-0.02em', marginBottom: '12px' }}>
            Manage your entire{' '}
            <span style={{ background: 'linear-gradient(120deg, #D4A017, #FF8C00)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              SaaS platform
            </span>
          </h2>
          <p style={{ color: 'rgba(255,248,220,0.55)', fontSize: '15px', lineHeight: 1.7, marginBottom: '36px' }}>
            One powerful dashboard to oversee companies, subscriptions, revenue and security — in real time.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {features.map((f, i) => (
              <div key={i} className="pf-feature-item" style={{ animationDelay: `${i * 0.1}s` }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'linear-gradient(135deg, rgba(212,160,23,0.3), rgba(255,140,0,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <i className={`fa-solid ${f.icon}`} style={{ color: '#FFB84D', fontSize: '15px' }} />
                </div>
                <div>
                  <div style={{ color: '#FFF8DC', fontWeight: 600, fontSize: '14px' }}>{f.label}</div>
                  <div style={{ color: 'rgba(255,248,220,0.45)', fontSize: '12.5px', marginTop: '1px' }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="position-relative" style={{ zIndex: 2 }}>
          <div className="pf-divider" style={{ background: 'linear-gradient(90deg, transparent, rgba(212,160,23,0.25), transparent)', marginBottom: '16px' }} />
          <div style={{ color: 'rgba(255,248,220,0.35)', fontSize: '12px' }}>
            © {new Date().getFullYear()} InsightFlow Technologies · Secure Enterprise Platform
          </div>
        </div>
      </div>

      {/* ── Right Panel ─────────────────────────────────────────── */}
      <div className="col-12 col-lg-7 col-xl-7 d-flex align-items-center justify-content-center p-4 position-relative" style={{ background: '#FFFCF5' }}>
        {/* Subtle background grid */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(184,115,51,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(184,115,51,0.04) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          pointerEvents: 'none',
        }} />

        <div className="pf-login-card pf-animate-in" style={{ position: 'relative' }}>
          {!showForgot ? (
            <>
              {/* Header */}
              <div className="text-center mb-5 pf-animate-in-delay-1">
                <div className="pf-logo-badge mx-auto mb-4" style={{ width: '68px', height: '68px', borderRadius: '20px' }}>
                  <i className="fa-solid fa-user-shield" style={{ fontSize: '26px', color: 'white' }} />
                </div>
                <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: '1.75rem', fontWeight: 600, color: '#1F1408', letterSpacing: '-0.02em', marginBottom: '6px' }}>
                  Platform Owner Portal
                </h2>
                <p style={{ color: '#8B7355', fontSize: '14.5px', marginBottom: '16px' }}>
                  Secure access for platform administrators
                </p>
                <div className="pf-security-badge mx-auto" style={{ width: 'fit-content' }}>
                  <span className="pf-security-dot" />
                  256-bit SSL Encrypted
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="pf-animate-in-delay-2">
                {/* Email */}
                <div className="pf-input-group">
                  <label className="pf-input-label" htmlFor="platform-email">Email Address</label>
                  <div className="pf-input-wrap">
                    <i className="fa-solid fa-envelope pf-input-icon" />
                    <input
                      id="platform-email"
                      type="email"
                      className="pf-input"
                      placeholder="admin@insightflow.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="pf-input-group">
                  <label className="pf-input-label" htmlFor="platform-password">Password</label>
                  <div className="pf-input-wrap">
                    <i className="fa-solid fa-lock pf-input-icon" />
                    <input
                      id="platform-password"
                      type={showPass ? 'text' : 'password'}
                      className="pf-input"
                      placeholder="Enter your password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                    />
                    <button type="button" className="pf-password-toggle" onClick={() => setShowPass(v => !v)} aria-label="Toggle password visibility">
                      <i className={`fa-solid ${showPass ? 'fa-eye-slash' : 'fa-eye'}`} />
                    </button>
                  </div>
                </div>

                {/* Remember + Forgot */}
                <div className="d-flex justify-content-between align-items-center mb-5" style={{ marginTop: '-4px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13.5px', color: '#6B5236', fontWeight: 500 }}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                      id="rememberMe"
                      style={{ accentColor: '#D4A017', width: '15px', height: '15px', cursor: 'pointer' }}
                    />
                    Remember me
                  </label>
                  <button type="button" className="pf-btn-ghost" onClick={() => setShowForgot(true)}>
                    Forgot password?
                  </button>
                </div>

                <button type="submit" className="pf-btn-submit" disabled={loading}>
                  {loading ? (
                    <><span className="spinner-border spinner-border-sm me-2" role="status" /><span>Signing in…</span></>
                  ) : (
                    <><i className="fa-solid fa-shield-halved me-2" />Secure Sign In</>
                  )}
                </button>
              </form>

              {/* Footer links */}
              <div className="pf-animate-in-delay-3">
                <div className="pf-divider" style={{ margin: '28px 0' }} />
                <div className="text-center" style={{ fontSize: '13.5px', color: '#8B7355' }}>
                  Not a platform admin?{' '}
                  <Link to="/company/login" style={{ color: '#B87333', fontWeight: 600, textDecoration: 'none' }}
                    onMouseEnter={e => e.target.style.color = '#D4A017'}
                    onMouseLeave={e => e.target.style.color = '#B87333'}
                  >
                    Company Login
                  </Link>
                </div>
                <div className="text-center mt-3">
                  <Link to="/" style={{ color: '#B8A080', fontSize: '13px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px', transition: 'color 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.color = '#B87333'}
                    onMouseLeave={e => e.currentTarget.style.color = '#B8A080'}
                  >
                    <i className="fa-solid fa-arrow-left" style={{ fontSize: '11px' }} />
                    Back to InsightFlow
                  </Link>
                </div>
              </div>
            </>
          ) : (
            /* Forgot Password View */
            <>
              <div className="text-center mb-5 pf-animate-in">
                <div style={{ width: '68px', height: '68px', borderRadius: '20px', background: 'linear-gradient(135deg, rgba(212,160,23,0.18), rgba(255,140,0,0.12))', border: '1.5px solid rgba(212,160,23,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                  <i className="fa-solid fa-key" style={{ fontSize: '26px', color: '#B87333' }} />
                </div>
                <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: '1.75rem', fontWeight: 600, color: '#1F1408', marginBottom: '6px' }}>
                  Reset Password
                </h2>
                <p style={{ color: '#8B7355', fontSize: '14.5px' }}>
                  Enter your email to receive a secure reset link
                </p>
              </div>

              <form onSubmit={handleForgotPassword}>
                <div className="pf-input-group">
                  <label className="pf-input-label" htmlFor="forgot-email">Email Address</label>
                  <div className="pf-input-wrap">
                    <i className="fa-solid fa-envelope pf-input-icon" />
                    <input
                      id="forgot-email"
                      type="email"
                      className="pf-input"
                      placeholder="Enter your registered email"
                      value={forgotEmail}
                      onChange={e => setForgotEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <button type="submit" className="pf-btn-submit" disabled={forgotLoading} style={{ marginTop: '8px' }}>
                  {forgotLoading ? (
                    <><span className="spinner-border spinner-border-sm me-2" role="status" /><span>Sending link…</span></>
                  ) : (
                    <><i className="fa-solid fa-paper-plane me-2" />Send Reset Link</>
                  )}
                </button>
              </form>

              <div className="text-center mt-4">
                <button className="pf-btn-ghost d-inline-flex align-items-center gap-2" onClick={() => setShowForgot(false)}>
                  <i className="fa-solid fa-arrow-left" style={{ fontSize: '12px' }} />
                  Back to Login
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlatformLogin;
