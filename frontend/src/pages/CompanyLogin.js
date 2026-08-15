import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

// ── Floating Particles (warm amber — matches brand) ───────────────────────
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
    for (let i = 0; i < 45; i++) {
      particles.push({
        x: Math.random() * canvas.width, y: Math.random() * canvas.height,
        r: Math.random() * 1.6 + 0.3, sx: (Math.random() - 0.5) * 0.22, sy: (Math.random() - 0.5) * 0.22,
        o: Math.random() * 0.35 + 0.08,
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

// ── Aurora Orbs (slightly different positioning for variety) ──────────────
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
      { x: 0.25, y: 0.15, r: 300, dx: 0.00020, dy: 0.00022, color: 'rgba(255,183,77,0.28)' },
      { x: 0.75, y: 0.55, r: 340, dx: -0.00022, dy: 0.00016, color: 'rgba(255,140,0,0.17)' },
      { x: 0.45, y: 0.85, r: 240, dx: 0.00014, dy: -0.00019, color: 'rgba(212,160,23,0.20)' },
    ];
    let t = 0;
    const animate = () => {
      t++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      orbs.forEach(o => {
        o.x += Math.sin(t * o.dx) * 0.0012; o.y += Math.cos(t * o.dy) * 0.0012;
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
  return <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', filter: 'blur(28px)' }} />;
};

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&display=swap');

  .company-login-page {
    font-family: 'Inter', system-ui, sans-serif;
    background: #FFFCF5;
    min-height: 100vh;
    overflow: hidden;
  }

  /* Right panel — elegant dark with warm tones */
  .cl-panel-right {
    background: linear-gradient(160deg, #120800 0%, #251200 50%, #120700 100%);
    position: relative;
    overflow: hidden;
  }

  .cl-grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(212,160,23,0.07) 1px, transparent 1px),
      linear-gradient(90deg, rgba(212,160,23,0.07) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(ellipse at 60% 50%, black 25%, transparent 72%);
    -webkit-mask-image: radial-gradient(ellipse at 60% 50%, black 25%, transparent 72%);
    pointer-events: none;
  }

  .cl-feature-item {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 15px 18px;
    border-radius: 15px;
    background: rgba(255,255,255,0.05);
    border: 1px solid rgba(212,160,23,0.12);
    transition: all 0.5s cubic-bezier(0.16,1,0.3,1);
    cursor: default;
  }
  .cl-feature-item:hover {
    background: rgba(255,255,255,0.09);
    border-color: rgba(212,160,23,0.32);
    transform: translateX(6px);
  }

  /* Form card */
  .cl-login-card {
    background: rgba(255,255,255,0.78);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border: 1px solid rgba(212,160,23,0.22);
    border-radius: 28px;
    box-shadow: 0 24px 64px rgba(184,115,51,0.12), 0 4px 20px rgba(0,0,0,0.06);
    padding: 48px 44px;
    width: 100%;
    max-width: 460px;
    transition: box-shadow 0.5s ease;
  }
  .cl-login-card:hover {
    box-shadow: 0 32px 80px rgba(184,115,51,0.18), 0 4px 24px rgba(0,0,0,0.08);
  }

  .cl-logo-badge {
    width: 60px; height: 60px;
    border-radius: 18px;
    background: linear-gradient(135deg, #D4A017, #FF8C00, #B87333);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 8px 24px rgba(212,160,23,0.4);
    transition: all 0.5s cubic-bezier(0.16,1,0.3,1);
  }
  .cl-logo-badge:hover { transform: rotate(4deg) scale(1.08); box-shadow: 0 14px 34px rgba(212,160,23,0.5); }

  .cl-input-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: #4A3928;
    margin-bottom: 8px;
    letter-spacing: 0.2px;
  }
  .cl-input-wrap { position: relative; margin-bottom: 20px; }
  .cl-input-icon {
    position: absolute; left: 16px; top: 50%;
    transform: translateY(-50%);
    color: #B87333; font-size: 14px; z-index: 2; pointer-events: none;
  }
  .cl-input {
    width: 100%;
    padding: 14px 16px 14px 44px;
    border-radius: 14px;
    border: 1.5px solid rgba(212,160,23,0.25);
    background: rgba(255,252,245,0.85);
    font-family: 'Inter', sans-serif;
    font-size: 14.5px;
    color: #1F1408;
    transition: all 0.35s cubic-bezier(0.16,1,0.3,1);
    outline: none;
    box-sizing: border-box;
  }
  .cl-input::placeholder { color: #B8A080; }
  .cl-input:focus {
    border-color: rgba(212,160,23,0.65);
    background: #FFFDF7;
    box-shadow: 0 0 0 4px rgba(212,160,23,0.12);
  }
  .cl-password-toggle {
    position: absolute; right: 14px; top: 50%;
    transform: translateY(-50%);
    background: none; border: none; cursor: pointer;
    color: #B8A080; padding: 4px; z-index: 2;
    transition: color 0.2s;
  }
  .cl-password-toggle:hover { color: #B87333; }

  .cl-btn-submit {
    width: 100%;
    padding: 15px;
    border-radius: 14px;
    border: none;
    background: linear-gradient(135deg, #D4A017 0%, #FF8C00 55%, #B87333 100%);
    color: white;
    font-family: 'Inter', sans-serif;
    font-size: 15px; font-weight: 700;
    letter-spacing: 0.3px;
    cursor: pointer;
    position: relative; overflow: hidden;
    transition: all 0.45s cubic-bezier(0.16,1,0.3,1);
    box-shadow: 0 6px 20px rgba(212,160,23,0.35);
  }
  .cl-btn-submit::before {
    content: '';
    position: absolute; top: 0; left: -100%;
    width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent);
    transition: left 0.7s ease;
  }
  .cl-btn-submit:hover:not(:disabled)::before { left: 100%; }
  .cl-btn-submit:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 12px 32px rgba(212,160,23,0.45);
  }
  .cl-btn-submit:disabled { opacity: 0.7; cursor: not-allowed; }

  .cl-btn-ghost {
    background: none; border: none; cursor: pointer;
    color: #B87333; font-family: 'Inter', sans-serif;
    font-size: 13.5px; font-weight: 600;
    padding: 0; transition: color 0.25s; text-decoration: none;
  }
  .cl-btn-ghost:hover { color: #D4A017; }

  .cl-divider {
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(184,115,51,0.2), transparent);
  }

  .cl-trust-badge {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 7px 14px; border-radius: 999px;
    background: rgba(212,160,23,0.09);
    border: 1px solid rgba(212,160,23,0.18);
    font-size: 12px; font-weight: 600; color: #8B6914;
  }
  .cl-trust-dot {
    width: 6px; height: 6px; border-radius: 50%;
    background: #D4A017;
    animation: clpulse 2s ease-in-out infinite;
  }
  @keyframes clpulse {
    0%,100% { box-shadow: 0 0 0 0 rgba(212,160,23,0.45); }
    50%      { box-shadow: 0 0 0 6px rgba(212,160,23,0); }
  }

  @keyframes cl-fade-up {
    from { opacity: 0; transform: translateY(28px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .cl-animate-in   { animation: cl-fade-up 0.8s cubic-bezier(0.16,1,0.3,1) forwards; }
  .cl-animate-d1   { animation: cl-fade-up 0.8s 0.1s cubic-bezier(0.16,1,0.3,1) both; }
  .cl-animate-d2   { animation: cl-fade-up 0.8s 0.2s cubic-bezier(0.16,1,0.3,1) both; }
  .cl-animate-d3   { animation: cl-fade-up 0.8s 0.35s cubic-bezier(0.16,1,0.3,1) both; }

  @media (max-width: 991px) {
    .cl-login-card { padding: 36px 28px; border-radius: 24px; max-width: 100%; }
    .cl-panel-right { display: none !important; }
  }
`;

const CompanyLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotSuccessMessage, setForgotSuccessMessage] = useState('');
  const { login, API_URL } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await login(email, password, 'company');
    setLoading(false);
    if (result.success) {
      if (result.user?.company_status === 'blocked') {
        navigate('/blocked');
      } else if (result.user?.company_status === 'suspended') {
        navigate('/company-suspended');
      } else {
        toast.success('Welcome to your company dashboard!');
        navigate('/company/dashboard');
      }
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
      if (response.ok && data.success) {
        // Show the full success message as a dedicated success panel
        setForgotSuccessMessage(data.detail);
        setForgotSuccess(true);
      } else if (response.status === 404) {
        // Email not found in system
        toast.error(data.detail || 'This email address is not registered with InsightFlow.');
      } else if (response.status === 403) {
        // Account exists but is not a company admin
        toast.error(data.detail || 'Password recovery is not available for this account.');
      } else {
        toast.error(data.detail || 'An error occurred. Please try again.');
      }
    } catch {
      toast.error('Network error. Please try again.');
    }
    setForgotLoading(false);
  };

  const handleForgotReset = () => {
    setShowForgot(false);
    setForgotSuccess(false);
    setForgotSuccessMessage('');
    setForgotEmail('');
  };

  const features = [
    { icon: 'fa-boxes-stacked', label: 'Inventory Management', desc: 'Track stock, suppliers and purchase orders' },
    { icon: 'fa-chart-area', label: 'Business Analytics', desc: 'AI-driven insights and demand forecasting' },
    { icon: 'fa-file-lines', label: 'White-Label Reports', desc: 'PDF & Excel exports ready for stakeholders' },
    { icon: 'fa-users', label: 'Team Collaboration', desc: 'Role-based access for your entire team' },
  ];

  return (
    <div className="company-login-page d-flex vh-100 overflow-hidden">
      <style>{styles}</style>

      {/* ── Left Panel — Form ──────────────────────────────────── */}
      <div className="col-12 col-lg-7 col-xl-7 d-flex align-items-center justify-content-center p-4 position-relative" style={{ background: '#FFFCF5' }}>
        {/* Subtle grid */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(184,115,51,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(184,115,51,0.04) 1px, transparent 1px)',
          backgroundSize: '40px 40px', pointerEvents: 'none',
        }} />

        <div className="cl-login-card cl-animate-in" style={{ position: 'relative' }}>
          {!showForgot ? (
            <>
              {/* Header */}
              <div className="text-center mb-5 cl-animate-d1">
                <div className="cl-logo-badge mx-auto mb-4" style={{ width: '68px', height: '68px', borderRadius: '20px' }}>
                  <i className="fa-solid fa-building" style={{ fontSize: '26px', color: 'white' }} />
                </div>
                <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: '1.75rem', fontWeight: 600, color: '#1F1408', letterSpacing: '-0.02em', marginBottom: '6px' }}>
                  Company Login
                </h2>
                <p style={{ color: '#8B7355', fontSize: '14.5px', marginBottom: '16px' }}>
                  Sign in to manage your business operations
                </p>
                <div className="cl-trust-badge mx-auto" style={{ width: 'fit-content' }}>
                  <span className="cl-trust-dot" />
                  Secure Tenant Portal
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="cl-animate-d2">
                {/* Email */}
                <div>
                  <label className="cl-input-label" htmlFor="company-email">Email Address</label>
                  <div className="cl-input-wrap">
                    <i className="fa-solid fa-envelope cl-input-icon" />
                    <input
                      id="company-email"
                      type="email"
                      className="cl-input"
                      placeholder="you@yourcompany.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="cl-input-label" htmlFor="company-password">Password</label>
                  <div className="cl-input-wrap">
                    <i className="fa-solid fa-lock cl-input-icon" />
                    <input
                      id="company-password"
                      type={showPass ? 'text' : 'password'}
                      className="cl-input"
                      placeholder="Enter your password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                    />
                    <button type="button" className="cl-password-toggle" onClick={() => setShowPass(v => !v)} aria-label="Toggle password">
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
                      id="rememberMeCompany"
                      style={{ accentColor: '#D4A017', width: '15px', height: '15px', cursor: 'pointer' }}
                    />
                    Remember me
                  </label>
                  <button type="button" className="cl-btn-ghost" onClick={() => setShowForgot(true)}>
                    Forgot password?
                  </button>
                </div>

                <button type="submit" className="cl-btn-submit" disabled={loading}>
                  {loading ? (
                    <><span className="spinner-border spinner-border-sm me-2" role="status" /><span>Signing in…</span></>
                  ) : (
                    <><i className="fa-solid fa-right-to-bracket me-2" />Sign In to Dashboard</>
                  )}
                </button>
              </form>

              {/* Footer */}
              <div className="cl-animate-d3">
                <div className="cl-divider" style={{ margin: '28px 0' }} />
                <div className="text-center" style={{ fontSize: '13.5px', color: '#8B7355' }}>
                  Platform administrator?{' '}
                  <Link to="/platform/login" style={{ color: '#B87333', fontWeight: 600, textDecoration: 'none' }}
                    onMouseEnter={e => e.target.style.color = '#D4A017'}
                    onMouseLeave={e => e.target.style.color = '#B87333'}
                  >
                    Platform Login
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
          ) : forgotSuccess ? (
            /* Success State */
            <div className="text-center cl-animate-in">
              <div style={{ width: '72px', height: '72px', borderRadius: '20px', background: 'linear-gradient(135deg, rgba(22,163,74,0.12), rgba(74,222,128,0.08))', border: '1.5px solid rgba(22,163,74,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
                <i className="fa-solid fa-circle-check" style={{ fontSize: '28px', color: '#16a34a' }} />
              </div>
              <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: '1.6rem', fontWeight: 600, color: '#1F1408', marginBottom: '16px', letterSpacing: '-0.02em' }}>
                Email Verified
              </h2>
              <div style={{ background: 'rgba(22,163,74,0.06)', border: '1px solid rgba(22,163,74,0.18)', borderRadius: '14px', padding: '20px 22px', marginBottom: '28px', textAlign: 'left' }}>
                <p style={{ color: '#1F5C2E', fontSize: '14px', lineHeight: 1.7, margin: 0 }}>
                  {forgotSuccessMessage}
                </p>
              </div>
              <button className="cl-btn-submit" onClick={handleForgotReset}>
                <i className="fa-solid fa-right-to-bracket me-2" />Back to Login
              </button>
            </div>
          ) : (
            /* Forgot Password Form */
            <>
              <div className="text-center mb-5 cl-animate-in">
                <div style={{ width: '68px', height: '68px', borderRadius: '20px', background: 'linear-gradient(135deg, rgba(212,160,23,0.15), rgba(255,140,0,0.1))', border: '1.5px solid rgba(212,160,23,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                  <i className="fa-solid fa-key" style={{ fontSize: '26px', color: '#B87333' }} />
                </div>
                <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: '1.75rem', fontWeight: 600, color: '#1F1408', marginBottom: '6px' }}>
                  Forgot Password
                </h2>
                <p style={{ color: '#8B7355', fontSize: '14px', lineHeight: 1.6 }}>
                  Enter your registered email address.<br />
                  A secure temporary password will be sent to you.
                </p>
              </div>

              <form onSubmit={handleForgotPassword}>
                <div>
                  <label className="cl-input-label" htmlFor="company-forgot-email">Registered Email Address</label>
                  <div className="cl-input-wrap">
                    <i className="fa-solid fa-envelope cl-input-icon" />
                    <input
                      id="company-forgot-email"
                      type="email"
                      className="cl-input"
                      placeholder="Enter your registered email"
                      value={forgotEmail}
                      onChange={e => setForgotEmail(e.target.value)}
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>
                <button type="submit" className="cl-btn-submit" disabled={forgotLoading} style={{ marginTop: '8px' }}>
                  {forgotLoading ? (
                    <><span className="spinner-border spinner-border-sm me-2" role="status" /><span>Sending password…</span></>
                  ) : (
                    <><i className="fa-solid fa-paper-plane me-2" />Send Temporary Password</>
                  )}
                </button>
              </form>
              <div className="text-center mt-4">
                <button className="cl-btn-ghost d-inline-flex align-items-center gap-2" onClick={() => setShowForgot(false)}>
                  <i className="fa-solid fa-arrow-left" style={{ fontSize: '12px' }} />
                  Back to Login
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Right Panel ─────────────────────────────────────────── */}
      <div className="cl-panel-right d-none d-lg-flex col-lg-5 col-xl-5 flex-column justify-content-between p-5">
        <AuroraOrbs />
        <FloatingParticles />
        <div className="cl-grid" />

        {/* Brand */}
        <div className="position-relative" style={{ zIndex: 2 }}>
          <div className="d-flex align-items-center gap-3">
            <div style={{ width: '44px', height: '44px', borderRadius: '14px', background: 'linear-gradient(135deg, #D4A017, #FF8C00)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 18px rgba(212,160,23,0.4)' }}>
              <i className="fa-solid fa-bolt text-white" />
            </div>
            <div>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: '1.4rem', fontWeight: 700, color: '#FFFDF0', letterSpacing: '-0.02em' }}>
                InsightFlow
              </div>
              <div style={{ fontSize: '11px', color: 'rgba(255,253,240,0.45)', fontWeight: 500, letterSpacing: '0.6px', textTransform: 'uppercase' }}>
                Business Suite
              </div>
            </div>
          </div>
        </div>

        {/* Headline + features */}
        <div className="position-relative" style={{ zIndex: 2 }}>
          <p style={{ fontSize: '12px', color: 'rgba(255,248,220,0.45)', fontWeight: 600, letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '12px' }}>
            YOUR WORKSPACE
          </p>
          <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: '2.2rem', fontWeight: 600, color: '#FFF8DC', lineHeight: 1.18, letterSpacing: '-0.02em', marginBottom: '12px' }}>
            Run your business{' '}
            <span style={{ background: 'linear-gradient(120deg, #D4A017, #FF8C00)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              smarter
            </span>
          </h2>
          <p style={{ color: 'rgba(255,248,220,0.52)', fontSize: '14.5px', lineHeight: 1.7, marginBottom: '32px' }}>
            AI-powered inventory, analytics, and forecasting — tailored to your company's needs.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
            {features.map((f, i) => (
              <div key={i} className="cl-feature-item">
                <div style={{ width: '38px', height: '38px', borderRadius: '11px', background: 'linear-gradient(135deg, rgba(212,160,23,0.28), rgba(255,140,0,0.18))', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <i className={`fa-solid ${f.icon}`} style={{ color: '#FFB84D', fontSize: '14px' }} />
                </div>
                <div>
                  <div style={{ color: '#FFF8DC', fontWeight: 600, fontSize: '13.5px' }}>{f.label}</div>
                  <div style={{ color: 'rgba(255,248,220,0.4)', fontSize: '12px', marginTop: '1px' }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="position-relative" style={{ zIndex: 2 }}>
          <div style={{ height: '1px', background: 'linear-gradient(90deg, transparent, rgba(212,160,23,0.22), transparent)', marginBottom: '16px' }} />
          <div style={{ color: 'rgba(255,248,220,0.32)', fontSize: '12px' }}>
            © {new Date().getFullYear()} InsightFlow Technologies · Trusted by businesses worldwide
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyLogin;
