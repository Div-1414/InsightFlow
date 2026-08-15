import React, { useEffect, useRef } from 'react';

// ── Floating Particles ───────────────────────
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
  return <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }} />;
};

// ── Aurora Orbs ──────────────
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
  return <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', filter: 'blur(28px)', zIndex: 0 }} />;
};

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&display=swap');

  .srl-page {
    font-family: 'Inter', system-ui, sans-serif;
    background: linear-gradient(160deg, #120800 0%, #251200 50%, #120700 100%);
    min-height: 100vh;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }

  .srl-grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(212,160,23,0.07) 1px, transparent 1px),
      linear-gradient(90deg, rgba(212,160,23,0.07) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(ellipse at 50% 50%, black 25%, transparent 72%);
    -webkit-mask-image: radial-gradient(ellipse at 50% 50%, black 25%, transparent 72%);
    pointer-events: none;
    z-index: 1;
  }

  .srl-card {
    background: rgba(255,255,255,0.03);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border: 1px solid rgba(212,160,23,0.22);
    border-radius: 28px;
    box-shadow: 0 24px 64px rgba(0,0,0,0.3), 0 4px 20px rgba(212,160,23,0.05);
    padding: 48px 44px;
    width: 100%;
    max-width: 580px;
    transition: box-shadow 0.5s ease;
    z-index: 10;
    color: #FFFDF0;
  }
  .srl-card:hover {
    box-shadow: 0 32px 80px rgba(0,0,0,0.4), 0 4px 24px rgba(212,160,23,0.1);
  }

  .srl-logo-badge {
    width: 68px; height: 68px;
    border-radius: 20px;
    background: linear-gradient(135deg, #D4A017, #FF8C00, #B87333);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 8px 24px rgba(212,160,23,0.4);
    transition: all 0.5s cubic-bezier(0.16,1,0.3,1);
    margin: 0 auto 24px;
  }
  .srl-logo-badge:hover { transform: rotate(4deg) scale(1.08); box-shadow: 0 14px 34px rgba(212,160,23,0.5); }

  .srl-btn-primary {
    width: 100%;
    padding: 14px;
    border-radius: 14px;
    border: none;
    background: linear-gradient(135deg, #D4A017 0%, #FF8C00 55%, #B87333 100%);
    color: white;
    font-family: 'Inter', sans-serif;
    font-size: 14.5px; font-weight: 700;
    letter-spacing: 0.3px;
    cursor: pointer;
    position: relative; overflow: hidden;
    transition: all 0.45s cubic-bezier(0.16,1,0.3,1);
    box-shadow: 0 6px 20px rgba(212,160,23,0.35);
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .srl-btn-primary::before {
    content: '';
    position: absolute; top: 0; left: -100%;
    width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent);
    transition: left 0.7s ease;
  }
  .srl-btn-primary:hover::before { left: 100%; }
  .srl-btn-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 32px rgba(212,160,23,0.45);
    color: white;
  }

  .srl-btn-secondary {
    width: 100%;
    padding: 13px;
    border-radius: 14px;
    background: rgba(255,255,255,0.06);
    border: 1.5px solid rgba(212,160,23,0.25);
    color: #FFB84D;
    font-family: 'Inter', sans-serif;
    font-size: 14.5px; font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .srl-btn-secondary:hover {
    background: rgba(212,160,23,0.1);
    border-color: rgba(212,160,23,0.4);
    color: #FFFDF0;
  }

  .srl-info-block {
    background: rgba(0,0,0,0.25);
    border: 1px solid rgba(212,160,23,0.15);
    border-radius: 16px;
    padding: 20px;
    margin-bottom: 24px;
    text-align: left;
  }

  .srl-info-row {
    display: flex;
    flex-direction: column;
    margin-bottom: 12px;
  }
  .srl-info-row:last-child { margin-bottom: 0; }
  
  .srl-info-label {
    font-size: 11.5px;
    color: rgba(255,248,220,0.5);
    text-transform: uppercase;
    letter-spacing: 1px;
    font-weight: 600;
    margin-bottom: 4px;
  }
  
  .srl-info-value {
    font-size: 14.5px;
    color: #FFF8DC;
    font-weight: 500;
    line-height: 1.5;
  }

  .srl-todo-list {
    text-align: left;
    margin-bottom: 28px;
  }
  .srl-todo-item {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 10px;
    font-size: 14px;
    color: rgba(255,248,220,0.7);
    line-height: 1.6;
  }
  .srl-todo-icon {
    color: #D4A017;
    margin-top: 4px;
    font-size: 12px;
  }

  @keyframes srl-fade-up {
    from { opacity: 0; transform: translateY(28px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .srl-animate-d1 { animation: srl-fade-up 0.8s 0.1s cubic-bezier(0.16,1,0.3,1) both; }
  .srl-animate-d2 { animation: srl-fade-up 0.8s 0.2s cubic-bezier(0.16,1,0.3,1) both; }
  .srl-animate-d3 { animation: srl-fade-up 0.8s 0.35s cubic-bezier(0.16,1,0.3,1) both; }

  @media (max-width: 768px) {
    .srl-card { margin: 20px; padding: 36px 28px; }
  }
`;

const StatusRestrictionLayout = ({
  iconClass,
  title,
  statusType,
  reason,
  updatedBy,
  updatedAt,
  todoItems,
  onPrimaryClick,
  primaryLabel,
  primaryIcon,
  onSecondaryClick,
  secondaryLabel,
  secondaryIcon
}) => {
  return (
    <>
      <style>{styles}</style>
      <div className="srl-page">
        <AuroraOrbs />
        <FloatingParticles />
        <div className="srl-grid" />

        <div className="srl-card">
          <div className="srl-animate-d1 text-center">
            <div className="srl-logo-badge mx-auto">
              <i className={`fa-solid ${iconClass}`} style={{ fontSize: '28px', color: 'white' }} />
            </div>
            <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: '2rem', fontWeight: 600, color: '#FFF8DC', letterSpacing: '-0.02em', marginBottom: '8px' }}>
              {title}
            </h1>
            <p style={{ color: 'rgba(255,248,220,0.52)', fontSize: '14.5px', marginBottom: '24px' }}>
              Your workspace access has been restricted.
            </p>
          </div>

          <div className="srl-animate-d2">
            <div className="srl-info-block">
              <div className="srl-info-row">
                <span className="srl-info-label">Account Status</span>
                <span className="srl-info-value" style={{ color: '#FFB84D', fontWeight: 700 }}>
                  <i className={`fa-solid ${statusType === 'Blocked' ? 'fa-ban' : 'fa-circle-pause'} me-2`} />
                  {statusType}
                </span>
              </div>
              
              {reason && (
                <div className="srl-info-row mt-3">
                  <span className="srl-info-label">Reason</span>
                  <span className="srl-info-value">{reason}</span>
                </div>
              )}

              {(updatedBy || updatedAt) && (
                <div className="row mt-3">
                  {updatedBy && (
                    <div className="col-12 col-sm-6 srl-info-row mb-3 mb-sm-0">
                      <span className="srl-info-label">{statusType} By</span>
                      <span className="srl-info-value">{updatedBy}</span>
                    </div>
                  )}
                  {updatedAt && (
                    <div className="col-12 col-sm-6 srl-info-row">
                      <span className="srl-info-label">Date Applied</span>
                      <span className="srl-info-value">{new Date(updatedAt).toLocaleString()}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="srl-todo-list">
              <h4 style={{ fontSize: '14px', color: '#FFF8DC', fontWeight: 600, marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                What should I do now?
              </h4>
              {todoItems.map((item, idx) => (
                <div key={idx} className="srl-todo-item">
                  <i className="fa-solid fa-arrow-right srl-todo-icon" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="srl-animate-d3 d-flex flex-column flex-sm-row gap-3 mt-4">
            {primaryLabel && (
              <div className="flex-grow-1">
                <button className="srl-btn-primary" onClick={onPrimaryClick}>
                  {primaryIcon && <i className={`fa-solid ${primaryIcon} me-2`} />}
                  {primaryLabel}
                </button>
              </div>
            )}
            {secondaryLabel && (
              <div className="flex-grow-1">
                <button className="srl-btn-secondary" onClick={onSecondaryClick}>
                  {secondaryIcon && <i className={`fa-solid ${secondaryIcon} me-2`} />}
                  {secondaryLabel}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default StatusRestrictionLayout;
