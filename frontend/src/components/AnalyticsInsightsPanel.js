import React from 'react';

// ─── Design tokens (matching InsightFlow amber/gold brand & glassmorphism) ───
const styles = `
  .aip-container {
    margin-top: 32px;
    margin-bottom: 32px;
    animation: aip-fade-in 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  @keyframes aip-fade-in {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0);    }
  }
  .aip-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20px;
    padding-bottom: 12px;
    border-bottom: 1px solid rgba(184,115,51,0.2);
  }
  .aip-title-group {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .aip-icon-badge {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: linear-gradient(135deg, rgba(184,115,51,0.15), rgba(212,160,23,0.15));
    border: 1px solid rgba(184,115,51,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #B87333;
    font-size: 16px;
  }
  .aip-title {
    font-size: 18px;
    font-weight: 800;
    color: #2D241E;
    margin: 0;
    letter-spacing: -0.3px;
  }
  .aip-subtitle {
    font-size: 12px;
    color: #6C757D;
    margin: 2px 0 0 0;
  }
  [data-bs-theme="dark"] .aip-title {
    color: #FFF8DC;
  }
  [data-bs-theme="dark"] .aip-subtitle {
    color: rgba(255,248,220,0.6);
  }
  .aip-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 20px;
  }
  .aip-card {
    background: rgba(255, 255, 255, 0.85);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(184,115,51,0.18);
    border-radius: 16px;
    padding: 20px;
    box-shadow: 0 4px 16px rgba(184,115,51,0.05);
    transition: all 0.25s cubic-bezier(0.16,1,0.3,1);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
  }
  .aip-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 10px 28px rgba(184,115,51,0.14);
    border-color: rgba(184,115,51,0.4);
  }
  [data-bs-theme="dark"] .aip-card {
    background: rgba(24, 14, 2, 0.75);
    border-color: rgba(212,160,23,0.2);
    box-shadow: 0 4px 20px rgba(0,0,0,0.35);
  }
  [data-bs-theme="dark"] .aip-card:hover {
    border-color: rgba(212,160,23,0.5);
    background: rgba(32, 18, 4, 0.85);
  }
  .aip-card-header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 14px;
  }
  .aip-card-icon {
    width: 34px;
    height: 34px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    flex-shrink: 0;
  }
  .aip-type-success .aip-card-icon {
    background: rgba(16, 185, 129, 0.12);
    color: #10B981;
    border: 1px solid rgba(16, 185, 129, 0.25);
  }
  .aip-type-warning .aip-card-icon {
    background: rgba(245, 158, 11, 0.12);
    color: #F59E0B;
    border: 1px solid rgba(245, 158, 11, 0.25);
  }
  .aip-type-critical .aip-card-icon {
    background: rgba(239, 68, 68, 0.12);
    color: #EF4444;
    border: 1px solid rgba(239, 68, 68, 0.25);
  }
  .aip-type-info .aip-card-icon {
    background: rgba(184, 115, 51, 0.12);
    color: #B87333;
    border: 1px solid rgba(184, 115, 51, 0.25);
  }
  .aip-card-title {
    font-size: 15px;
    font-weight: 700;
    color: #2D241E;
    margin: 0;
    line-height: 1.3;
  }
  [data-bs-theme="dark"] .aip-card-title {
    color: #FFF8DC;
  }
  .aip-section {
    margin-bottom: 12px;
    font-size: 12.5px;
    line-height: 1.5;
  }
  .aip-section:last-child {
    margin-bottom: 0;
  }
  .aip-section-label {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #8B7355;
    margin-bottom: 3px;
    display: flex;
    align-items: center;
    gap: 5px;
  }
  [data-bs-theme="dark"] .aip-section-label {
    color: #D4A017;
  }
  .aip-section-text {
    color: #4A3B2C;
    margin: 0;
  }
  [data-bs-theme="dark"] .aip-section-text {
    color: rgba(255,248,220,0.85);
  }
  .aip-next-step {
    background: rgba(184, 115, 51, 0.06);
    border-left: 3px solid #B87333;
    padding: 10px 12px;
    border-radius: 0 8px 8px 0;
    margin-top: 8px;
  }
  [data-bs-theme="dark"] .aip-next-step {
    background: rgba(212, 160, 23, 0.1);
    border-left-color: #D4A017;
  }
`;

const AnalyticsInsightsPanel = ({ insights = [] }) => {
  if (!insights || insights.length === 0) return null;

  return (
    <>
      <style>{styles}</style>
      <div className="aip-container">
        <div className="aip-header">
          <div className="aip-title-group">
            <div className="aip-icon-badge">
              <i className="fa-solid fa-lightbulb" />
            </div>
            <div>
              <h3 className="aip-title">Executive Analytics Insights</h3>
              <p className="aip-subtitle">
                Real-time operational storytelling synthesized from active dashboard metrics
              </p>
            </div>
          </div>
          <span className="badge rounded-pill" style={{ background: 'rgba(184,115,51,0.15)', color: '#B87333', fontWeight: 600, padding: '6px 12px' }}>
            <i className="fa-solid fa-sparkles me-1" /> {insights.length} Observations
          </span>
        </div>

        <div className="aip-grid">
          {insights.map((card, idx) => {
            const typeClass = card.type ? `aip-type-${card.type}` : 'aip-type-info';
            const iconClass = card.icon || 'fa-chart-pie';

            return (
              <div key={idx} className={`aip-card ${typeClass}`}>
                <div>
                  <div className="aip-card-header">
                    <div className="aip-card-icon">
                      <i className={`fa-solid ${iconClass}`} />
                    </div>
                    <div>
                      <h4 className="aip-card-title">{card.title || 'Executive Observation'}</h4>
                    </div>
                  </div>

                  {card.what && (
                    <div className="aip-section">
                      <div className="aip-section-label">
                        <i className="fa-solid fa-circle-info" /> What Happened?
                      </div>
                      <p className="aip-section-text">{card.what}</p>
                    </div>
                  )}

                  {card.why && (
                    <div className="aip-section">
                      <div className="aip-section-label">
                        <i className="fa-solid fa-magnifying-glass-chart" /> Why Did It Happen?
                      </div>
                      <p className="aip-section-text">{card.why}</p>
                    </div>
                  )}
                </div>

                {card.next && (
                  <div className="aip-section aip-next-step">
                    <div className="aip-section-label">
                      <i className="fa-solid fa-arrow-trend-up" /> Recommended Action
                    </div>
                    <p className="aip-section-text" style={{ fontWeight: 600 }}>{card.next}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};

export default AnalyticsInsightsPanel;
