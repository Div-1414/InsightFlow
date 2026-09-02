import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts';
import './BusinessAdvisor.css';

const BusinessAdvisor = () => {
  const { API_URL, getCurrencySymbol } = useAuth();
  const { darkMode } = useTheme();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('briefing');
  const [brief, setBrief] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [healthScore, setHealthScore] = useState(null);
  const [weeklyReport, setWeeklyReport] = useState(null); // Sprint 19.0 dead code still references this; state kept, API call removed
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // What-If state
  const [whatIfParams, setWhatIfParams] = useState({ price_change: 0, marketing_change: 0, sales_change: 0 });
  const [whatIfResult, setWhatIfResult] = useState(null);
  const [whatIfLoading, setWhatIfLoading] = useState(false);

  // Chat state
  const [chatMessages, setChatMessages] = useState([{
    id: 1,
    sender: 'ai',
    text: "Hello! I'm your AI Business Advisor. I have access to your sales, inventory, and forecasting data. How can I help you grow your business today?",
    isGreeting: true
  }]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Sprint 19.2 — Decision Support (lazy loaded on tab click)
  const [decisionData, setDecisionData] = useState(null);
  const [decisionLoading, setDecisionLoading] = useState(false);

  // Sprint 19.2 â€” "Why This Matters" expandable panel (one open at a time)
  const [expandedInsightId, setExpandedInsightId] = useState(null);

  // Sprint 19.3 â€” Chat conversation context for follow-up question resolution
  // Stores context_hint from the most recent AI response. Sent back to the
  // backend on the next question to resolve follow-up references ("it", "them").
  // No DB persistence â€” session-only React state.
  const [conversationContext, setConversationContext] = useState(null);

  // Sprint 19.3 â€” Expandable evidence in chat bubbles (one at a time)
  const [expandedEvidenceId, setExpandedEvidenceId] = useState(null);


  const currency = getCurrencySymbol();

  const handleSendChatMessage = async (presetText = null) => {
    const textToSend = presetText || chatInput;
    if (!textToSend.trim()) return;
    
    const newUserMsg = { id: Date.now(), sender: 'user', text: textToSend };
    setChatMessages(prev => [...prev, newUserMsg]);
    setChatInput('');
    setIsTyping(true);
    
    try {
      // Sprint 19.3: pass conversationContext so backend can resolve follow-up references
      const payload = { question: textToSend };
      if (conversationContext) {
        payload.context = conversationContext;
      }
      const response = await axios.post(`${API_URL}/analytics/advisor/ask_ai/`, payload);
      // Sprint 19.3: store context_hint for the next follow-up question
      if (response.data.context_hint) {
        setConversationContext(response.data.context_hint);
      }
      const newAiMsg = {
        id: Date.now() + 1,
        sender: 'ai',
        data: response.data
      };
      setChatMessages(prev => [...prev, newAiMsg]);
    } catch (err) {
      console.error('Chat error:', err);
      const errorMsg = {
        id: Date.now() + 1,
        sender: 'ai',
        data: {
          short_answer: "I encountered an error connecting to the intelligence engine.",
          explanation: "Please ensure your connection is stable.",
          numbers: [],
          recommendation: "Try refreshing the page.",
          suggested_actions: [],
          source: "System Error",
          confidence: "0%",
          follow_up_suggestions: []
        }
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };


  useEffect(() => {
    fetchData();
  // eslint-disable-next-line
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [briefRes, recsRes, healthRes] = await Promise.all([
        axios.get(`${API_URL}/analytics/advisor/daily_brief/`),
        axios.get(`${API_URL}/analytics/advisor/recommendations/`),
        axios.post(`${API_URL}/analytics/health-scores/calculate/`),
      ]);
      setBrief(briefRes.data);
      setRecommendations(recsRes.data);
      setHealthScore(healthRes.data);
    } catch (err) {
      console.error('Error fetching advisor data:', err);
      setError('Failed to load AI Business Advisor data. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleWhatIf = async () => {
    setWhatIfLoading(true);
    try {
      const res = await axios.post(`${API_URL}/analytics/advisor/what_if_analysis/`, whatIfParams);
      setWhatIfResult(res.data);
    } catch (err) {
      console.error('What-if error:', err);
    } finally {
      setWhatIfLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'whatif' && !whatIfResult) {
      handleWhatIf();
    }
  // eslint-disable-next-line
  }, [activeTab]);

  // Sprint 19.2 — Decision Support ONLY when user clicks the tab.
  // Avoids fetching on initial advisor load. Re-fetches if decisionData is null
  // (first visit) but not on re-visits (result already cached in state).
  const fetchDecisionSupport = async () => {
    if (decisionData !== null || decisionLoading) return; // already loaded or in-flight
    setDecisionLoading(true);
    try {
      const res = await axios.get(`${API_URL}/analytics/advisor/decision_support/`);
      setDecisionData(res.data);
    } catch (err) {
      console.error('Decision Support fetch error:', err);
      setDecisionData({ results: [], has_more: false, has_more_note: null, total_shown: 0 });
    } finally {
      setDecisionLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'decisions') {
      fetchDecisionSupport();
    }
  // eslint-disable-next-line
  }, [activeTab]);

  if (loading) {
    return (
      <div className={`advisor-loading-screen ${darkMode ? 'dark' : ''}`}>
        <div className="spinner-border text-primary" role="status" style={{width: '3rem', height: '3rem'}}></div>
        <h4 className="mt-4 fw-bold">Consulting AI Advisor...</h4>
        <p className="text-muted">Analyzing millions of data points to generate your custom briefing.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`alert ${darkMode ? 'alert-danger' : 'alert-danger'} m-4`} role="alert">
        <i className="fas fa-exclamation-triangle me-2"></i> {error}
      </div>
    );
  }

  // Sprint 19.1 â€” sort by priority_score (descending) when available.
  // Falls back to 0 so pre-existing items without the field still render.
  const sortByPriority = (arr) =>
    [...arr].sort((a, b) => (b.priority_score || 0) - (a.priority_score || 0));

  const risks         = sortByPriority(recommendations.filter(r => r.type === 'risk'));
  const opportunities = sortByPriority(recommendations.filter(r => r.type === 'opportunity'));
  const actions       = sortByPriority(recommendations.filter(r => r.type === 'action'));
  const strengths     = recommendations.filter(r => r.type === 'strength');

  const renderNav = () => (
    <div className={`advisor-nav-panel ${darkMode ? 'dark' : ''}`}>
      <div className="sidebar-header">
        <div className="ai-icon-pulse">
          <i className="fas fa-brain"></i>
        </div>
        <div className="d-flex align-items-center justify-content-between w-100">
          <h5 className="mb-0">Business Advisor</h5>
          <button
            className="advisor-help-link"
            onClick={() => navigate('/company/advisor-guide')}
            title="AI Advisor User Guide"
          >
            <i className="fas fa-question-circle"></i>
          </button>
        </div>
      </div>
      <div className="nav flex-column nav-pills">
        <button className={`nav-link ${activeTab === 'briefing' ? 'active' : ''}`} onClick={() => setActiveTab('briefing')}>
          <i className="fas fa-bolt me-2"></i> Executive Briefing
        </button>
        <button className={`nav-link ${activeTab === 'actions' ? 'active' : ''}`} onClick={() => setActiveTab('actions')}>
          <i className="fas fa-check-circle me-2"></i> Today's Actions
          {actions.length > 0 && <span className="badge bg-danger rounded-pill ms-auto">{actions.length}</span>}
        </button>
        <button className={`nav-link ${activeTab === 'opportunities' ? 'active' : ''}`} onClick={() => setActiveTab('opportunities')}>
          <i className="fas fa-rocket me-2"></i> Growth Opportunities
          {opportunities.length > 0 && <span className="badge bg-success rounded-pill ms-auto">{opportunities.length}</span>}
        </button>
        <button className={`nav-link ${activeTab === 'risks' ? 'active' : ''}`} onClick={() => setActiveTab('risks')}>
          <i className="fas fa-shield-alt me-2"></i> Risk Detection
          {risks.length > 0 && <span className="badge bg-warning rounded-pill ms-auto">{risks.length}</span>}
        </button>
        <button className={`nav-link ${activeTab === 'decisions' ? 'active' : ''}`} onClick={() => setActiveTab('decisions')}>
          <i className="fas fa-balance-scale me-2"></i> Decision Support
          <span className="badge bg-info ms-2" style={{fontSize:'0.65rem'}}>NEW</span>
        </button>
        <button className={`nav-link ${activeTab === 'whatif' ? 'active' : ''}`} onClick={() => setActiveTab('whatif')}>
          <i className="fas fa-sliders-h me-2"></i> What-If Simulator
        </button>
        <button className={`nav-link ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => setActiveTab('chat')}>
          <i className="fas fa-comments me-2"></i> Ask AI <span className="badge bg-primary ms-2" style={{fontSize:'0.65rem'}}>BETA</span>
        </button>
      </div>
    </div>
  );

  const renderBriefing = () => (
    <div className="advisor-section fade-in">
      <h2 className="section-title">Good Morning 👋</h2>
      <div className="glass-card premium-hero mb-4">
        <h4>Today's Business Brief</h4>
        <p className="lead mt-3">{brief?.summary_text}</p>
      </div>
      
      <div className="row g-4">
        <div className="col-md-3">
          <div className="glass-card stat-card">
            <div className="icon-wrapper bg-soft-primary"><i className="fas fa-wallet text-primary"></i></div>
            <div className="stat-value">{currency}{brief?.yesterday_performance?.revenue?.toLocaleString(undefined, {minimumFractionDigits: 2})}</div>
            <div className="stat-label">Yesterday's Revenue</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="glass-card stat-card">
            <div className="icon-wrapper bg-soft-success"><i className="fas fa-chart-line text-success"></i></div>
            <div className="stat-value">{healthScore?.score} / 100</div>
            <div className="stat-label">Health Score ({healthScore?.overall_status})</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="glass-card stat-card">
            <div className="icon-wrapper bg-soft-warning"><i className="fas fa-exclamation-triangle text-warning"></i></div>
            <div className="stat-value">{brief?.risks_count}</div>
            <div className="stat-label">Detected Risks</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="glass-card stat-card">
            <div className="icon-wrapper bg-soft-info"><i className="fas fa-lightbulb text-info"></i></div>
            <div className="stat-value">{brief?.opportunities_count}</div>
            <div className="stat-label">Growth Opportunities</div>
          </div>
        </div>
      </div>

      <h4 className="mt-5 mb-4 fw-bold">Business Timeline</h4>
      <div className="timeline-container">
        <div className="timeline-item">
          <div className="timeline-icon bg-primary"><i className="fas fa-calendar-day text-white"></i></div>
          <div className="timeline-content glass-card">
            <h6>Today</h6>
            <p>Generated {actions.length} action items based on overnight sales data.</p>
          </div>
        </div>
        <div className="timeline-item">
          <div className="timeline-icon bg-success"><i className="fas fa-check text-white"></i></div>
          <div className="timeline-content glass-card">
            <h6>Yesterday</h6>
            <p>Processed {brief?.yesterday_performance?.sales_count} sales transactions.</p>
          </div>
        </div>
        <div className="timeline-item">
          <div className="timeline-icon bg-info"><i className="fas fa-star text-white"></i></div>
          <div className="timeline-content glass-card">
            <h6>This Week</h6>
            <p>Top selling product: <strong>{brief?.weekly_highlights?.top_product}</strong>.</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderHealthScore = () => (
    <div className="advisor-section fade-in">
      <h2 className="section-title">Business Health Score</h2>
      
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="glass-card text-center h-100 d-flex flex-column justify-content-center align-items-center p-5">
            <div className={`health-circle ${healthScore?.overall_status.replace(' ', '-').toLowerCase()}`}>
              <span>{healthScore?.score}</span>
            </div>
            <h3 className="mt-4 fw-bold">{healthScore?.overall_status}</h3>
            <p className="text-muted mb-0">Overall Health</p>
          </div>
        </div>
        <div className="col-lg-8">
          <div className="glass-card h-100 p-4">
            <h5 className="mb-4 fw-bold">Detailed Metrics</h5>
            <div className="health-bar-group">
              <div className="d-flex justify-content-between mb-1">
                <span>Sales Health</span>
                <span className="fw-bold">{healthScore?.sales_health_score}/100</span>
              </div>
              <div className="progress mb-3" style={{height: '10px'}}>
                <div className="progress-bar bg-primary" style={{width: `${healthScore?.sales_health_score}%`}}></div>
              </div>

              <div className="d-flex justify-content-between mb-1">
                <span>Profit Margin</span>
                <span className="fw-bold">{healthScore?.profit_margin_score}/100</span>
              </div>
              <div className="progress mb-3" style={{height: '10px'}}>
                <div className="progress-bar bg-success" style={{width: `${healthScore?.profit_margin_score}%`}}></div>
              </div>

              <div className="d-flex justify-content-between mb-1">
                <span>Inventory Efficiency</span>
                <span className="fw-bold">{healthScore?.inventory_efficiency_score}/100</span>
              </div>
              <div className="progress mb-3" style={{height: '10px'}}>
                <div className="progress-bar bg-info" style={{width: `${healthScore?.inventory_efficiency_score}%`}}></div>
              </div>

              <div className="d-flex justify-content-between mb-1">
                <span>Customer Retention</span>
                <span className="fw-bold">{healthScore?.customer_health_score}/100</span>
              </div>
              <div className="progress mb-3" style={{height: '10px'}}>
                <div className="progress-bar bg-warning" style={{width: `${healthScore?.customer_health_score}%`}}></div>
              </div>
              
              <div className="d-flex justify-content-between mb-1">
                <span>Purchasing Health</span>
                <span className="fw-bold">{healthScore?.purchase_health_score}/100</span>
              </div>
              <div className="progress mb-3" style={{height: '10px'}}>
                <div className="progress-bar bg-secondary" style={{width: `${healthScore?.purchase_health_score}%`}}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderActionCenter = () => (
    <div className="advisor-section fade-in">
      <h2 className="section-title">Today's Action Center</h2>
      <p className="text-muted mb-4">Prioritized tasks generated by AI to optimize your business operations today.</p>
      
      {actions.length === 0 ? (
        <div className="glass-card text-center p-5">
          <i className="fas fa-check-circle text-success" style={{fontSize: '3rem'}}></i>
          <h4 className="mt-3">You're all caught up!</h4>
          <p className="text-muted">No high-priority actions required at this moment.</p>
        </div>
      ) : (
        <div className="action-list">
          {actions.map((act) => (
            <div key={act.id} className="glass-card action-card mb-3 p-4">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <span className={`badge bg-${act.priority === 'critical' ? 'danger' : 'warning'} mb-2`}>{act.priority.toUpperCase()} PRIORITY</span>
                  <h5 className="fw-bold text-dark">{act.title}</h5>
                  <p className="mb-2"><i className="fas fa-info-circle me-2 text-primary"></i><strong>Reason:</strong> {act.why_happened}</p>
                  <p className="mb-2"><i className="fas fa-chart-line me-2 text-success"></i><strong>Impact:</strong> {act.business_impact}</p>
                  <p className="mb-0"><i className="fas fa-bullseye me-2 text-danger"></i><strong>Action:</strong> {act.recommendation}</p>
                </div>
                <div className="text-end">
                  <div className="confidence-badge mb-2">
                    <i className="fas fa-brain me-1"></i> {act.confidence_score}% Match
                  </div>
                  <button className="btn btn-primary btn-sm mt-3"><i className="fas fa-check me-1"></i> Mark Done</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderOpportunities = () => (
    <div className="advisor-section fade-in">
      <h2 className="section-title text-success"><i className="fas fa-rocket me-2"></i>Growth Opportunities</h2>
      
      {opportunities.length === 0 ? (
        <div className="glass-card text-center p-5">
          <p className="text-muted">No new opportunities identified today. Check back tomorrow.</p>
        </div>
      ) : (
        <div className="row g-4">
          {opportunities.map(opp => (
            <div className="col-md-6" key={opp.id}>
              <div className="glass-card opp-card h-100 p-4">
                {/* Header: title left, score badge right â€” no absolute overlap */}
                <div className="d-flex justify-content-between align-items-flex-start gap-2 mb-3">
                  <h5 className="fw-bold mb-0 lh-sm">{opp.title}</h5>
                  <span className="opp-score-badge flex-shrink-0">
                    <i className="fas fa-star me-1" />
                    {opp.opportunity_score}/100
                  </span>
                </div>
                <div className="insight-block">
                  <span className="insight-label">Situation</span>
                  <p className="mb-0">{opp.what_happened}</p>
                </div>
                <div className="insight-block">
                  <span className="insight-label">Financial Impact</span>
                  <p className="text-success fw-semibold mb-0">{opp.financial_impact}</p>
                </div>
                <div className="opp-recommendation mt-3">
                  <span className="insight-label"><i className="fas fa-lightbulb me-1 text-warning" />AI Recommendation</span>
                  <p className="mb-0">{opp.recommendation}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderRisks = () => (
    <div className="advisor-section fade-in">
      <h2 className="section-title text-danger"><i className="fas fa-shield-alt me-2"></i>Risk Detection</h2>
      
      {risks.length === 0 ? (
        <div className="glass-card text-center p-5">
          <i className="fas fa-shield-check text-success" style={{fontSize:'3rem'}}></i>
          <h4 className="mt-3">No Risks Detected</h4>
          <p className="text-muted">Your business operations are running smoothly.</p>
        </div>
      ) : (
        <div className="row g-4">
          {risks.map(risk => {
            const hasEvidence = risk.evidence && risk.evidence.length > 0;
            const isExpanded  = expandedInsightId === risk.id;
            return (
              <div className="col-md-6" key={risk.id}>
                <div className={`glass-card risk-card h-100 p-4 risk-${risk.severity || risk.priority || 'medium'}`}>
                  {/* Header row: title + badges */}
                  <div className="d-flex justify-content-between align-items-flex-start gap-2 mb-3">
                    <h5 className="fw-bold mb-0 lh-sm">{risk.title}</h5>
                    <div className="d-flex align-items-center gap-2 flex-shrink-0">
                      {risk.priority_score !== undefined && (
                        <span className="risk-score-badge" title="Priority Score (0-100)">
                          {risk.priority_score}/100
                        </span>
                      )}
                      <span className={`risk-severity-badge severity-${risk.severity || risk.priority || 'medium'}`}>
                        {(risk.severity || risk.priority || 'medium').toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div className="insight-block">
                    <span className="insight-label">Why it happened</span>
                    <p className="mb-0">{risk.why_happened}</p>
                  </div>
                  <div className="insight-block">
                    <span className="insight-label">Business Impact</span>
                    <p className="risk-impact-text mb-0">{risk.business_impact}</p>
                  </div>
                  <div className="risk-recommendation mt-3">
                    <span className="insight-label">
                      <i className="fas fa-shield-alt me-1" />Recommended Solution
                    </span>
                    <p className="mb-0">{risk.recommendation}</p>
                  </div>

                  {/* Sprint 19.2 â€” "Why This Matters" expandable panel */}
                  {hasEvidence && (
                    <div className="why-panel-wrapper mt-3">
                      <button
                        className="why-toggle-btn"
                        onClick={() => setExpandedInsightId(isExpanded ? null : risk.id)}
                        aria-expanded={isExpanded}
                      >
                        <i className={`fas fa-chevron-${isExpanded ? 'down' : 'right'} me-1`} style={{fontSize:'0.75rem'}}></i>
                        Why This Matters â€” Evidence & Reasoning
                      </button>
                      {isExpanded && (
                        <div className="why-panel">
                          <div className="evidence-grid">
                            {risk.evidence.map((ev, idx) => (
                              <div className="evidence-item" key={idx}>
                                <div className="evidence-value">
                                  {typeof ev.value === 'number' ? ev.value.toLocaleString() : ev.value}
                                </div>
                                {ev.unit && <div className="evidence-unit">{ev.unit}</div>}
                                <div className="evidence-label">{ev.label}</div>
                              </div>
                            ))}
                          </div>
                          {risk.reasoning && (
                            <p className="why-reasoning mt-3 mb-2">{risk.reasoning}</p>
                          )}
                          {risk.confidence_label && (
                            <span className={`confidence-pill confidence-${risk.confidence_label.toLowerCase()}`}>
                              <i className="fas fa-chart-line me-1"></i>
                              Confidence: {risk.confidence_label}
                              {risk.confidence !== undefined && ` (${Math.round(risk.confidence * 100)}%)`}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderWhatIf = () => (
    <div className="advisor-section fade-in">
      <h2 className="section-title">What-If Simulator</h2>
      <p className="text-muted mb-4">Simulate the financial impact of business decisions before making them.</p>
      
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="glass-card p-4 h-100">
            <h5 className="fw-bold mb-4">Adjust Parameters</h5>
            
            <div className="mb-4">
              <label className="form-label d-flex justify-content-between">
                <span>Change Prices (%)</span>
                <span className={whatIfParams.price_change > 0 ? 'text-success' : whatIfParams.price_change < 0 ? 'text-danger' : ''}>
                  {whatIfParams.price_change > 0 ? '+' : ''}{whatIfParams.price_change}%
                </span>
              </label>
              <input type="range" className="form-range" min="-50" max="50" step="5" 
                value={whatIfParams.price_change} 
                onChange={(e) => setWhatIfParams({...whatIfParams, price_change: parseInt(e.target.value)})} 
              />
            </div>

            <div className="mb-4">
              <label className="form-label d-flex justify-content-between">
                <span>Marketing Spend (%)</span>
                <span className={whatIfParams.marketing_change > 0 ? 'text-success' : whatIfParams.marketing_change < 0 ? 'text-danger' : ''}>
                  {whatIfParams.marketing_change > 0 ? '+' : ''}{whatIfParams.marketing_change}%
                </span>
              </label>
              <input type="range" className="form-range" min="-100" max="100" step="10" 
                value={whatIfParams.marketing_change} 
                onChange={(e) => setWhatIfParams({...whatIfParams, marketing_change: parseInt(e.target.value)})} 
              />
            </div>

            <div className="mb-4">
              <label className="form-label d-flex justify-content-between">
                <span>Expected Sales Volume (%)</span>
                <span className={whatIfParams.sales_change > 0 ? 'text-success' : whatIfParams.sales_change < 0 ? 'text-danger' : ''}>
                  {whatIfParams.sales_change > 0 ? '+' : ''}{whatIfParams.sales_change}%
                </span>
              </label>
              <input type="range" className="form-range" min="-50" max="50" step="5" 
                value={whatIfParams.sales_change} 
                onChange={(e) => setWhatIfParams({...whatIfParams, sales_change: parseInt(e.target.value)})} 
              />
            </div>
            
            <button className="btn btn-primary w-100 mt-3 py-2 fw-bold" onClick={handleWhatIf} disabled={whatIfLoading}>
              {whatIfLoading ? 'Simulating...' : 'Run AI Simulation'}
            </button>
          </div>
        </div>
        
        <div className="col-lg-8">
          <div className="glass-card p-4 h-100">
            <h5 className="fw-bold mb-4">Simulated Outcomes (30 Days)</h5>
            {whatIfResult ? (
              <>
                <div className="row mb-4">
                  <div className="col-6">
                    <div className="p-3 border rounded bg-light-subtle">
                      <p className="text-muted mb-1 text-uppercase small fw-bold">Current Expected Revenue</p>
                      <h3 className="mb-0">{currency}{whatIfResult.base_revenue.toLocaleString(undefined, {minimumFractionDigits: 2})}</h3>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className={`p-3 border rounded ${whatIfResult.revenue_difference > 0 ? 'bg-success-soft border-success' : whatIfResult.revenue_difference < 0 ? 'bg-danger-soft border-danger' : 'bg-light-subtle'}`}>
                      <p className={`mb-1 text-uppercase small fw-bold ${whatIfResult.revenue_difference > 0 ? 'text-success' : whatIfResult.revenue_difference < 0 ? 'text-danger' : 'text-muted'}`}>Simulated Revenue</p>
                      <h3 className={`mb-0 ${whatIfResult.revenue_difference > 0 ? 'text-success' : whatIfResult.revenue_difference < 0 ? 'text-danger' : ''}`}>
                        {currency}{whatIfResult.simulated_revenue.toLocaleString(undefined, {minimumFractionDigits: 2})}
                      </h3>
                      <small>
                        {whatIfResult.revenue_difference > 0 ? '+' : ''}{currency}{whatIfResult.revenue_difference.toLocaleString(undefined, {minimumFractionDigits: 2})} diff
                      </small>
                    </div>
                  </div>
                </div>
                
                <div style={{height: '300px', width: '100%'}}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { name: 'Current Baseline', Revenue: whatIfResult.base_revenue },
                      { name: 'Simulated Scenario', Revenue: whatIfResult.simulated_revenue }
                    ]} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="name" />
                      <YAxis tickFormatter={(val) => `${currency}${val/1000}k`} />
                      <RechartsTooltip formatter={(val) => [`${currency}${val.toLocaleString()}`, 'Revenue']} />
                      <Bar dataKey="Revenue" radius={[4, 4, 0, 0]}>
                        {
                          [0,1].map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#6c757d' : (whatIfResult.revenue_difference >= 0 ? '#10b981' : '#ef4444')} />
                          ))
                        }
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <div className="d-flex h-100 justify-content-center align-items-center text-muted">
                Run a simulation to see results here.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderWeeklyReport = () => {
    if (!weeklyReport) return null;
    
    if (weeklyReport.insufficient_data) {
      return (
        <div className="advisor-section fade-in">
          <div className="glass-card p-5 text-center">
            <div className="feature-icon bg-warning bg-opacity-10 text-warning mb-4" style={{width: '80px', height: '80px', fontSize: '2rem'}}>
              <i className="fas fa-hourglass-half"></i>
            </div>
            <h3 className="fw-bold mb-3">Insufficient Data</h3>
            <p className="text-muted max-w-md mx-auto">
              Not enough historical data is available to compare with the previous week. Check back next week for your first Executive Business Report.
            </p>
          </div>
        </div>
      );
    }
    
    return (
      <div className="advisor-section fade-in">
        <div className="d-flex justify-content-between align-items-end mb-4 border-bottom pb-3">
          <div>
            <h2 className="fw-bold mb-1"><i className="fas fa-chart-pie text-primary me-2"></i>Executive Weekly Report</h2>
            <p className="text-muted mb-0">Week ending {weeklyReport.report_date}</p>
          </div>
          <button className="btn btn-outline-secondary rounded-pill btn-sm px-4">
            <i className="fas fa-download me-2"></i>Export PDF
          </button>
        </div>
        
        {/* Executive Summary */}
        <div className="glass-card p-4 mb-4 border-start border-4 border-primary shadow-sm bg-primary bg-opacity-10">
          <div className="d-flex">
            <div className="me-3 mt-1">
              <i className="fas fa-robot text-primary fs-3"></i>
            </div>
            <div>
              <h5 className="fw-bold text-dark mb-2">Executive Summary</h5>
              <p className="mb-0 text-dark" style={{fontSize: '1.05rem', lineHeight: '1.6'}}>{weeklyReport.summary}</p>
            </div>
          </div>
        </div>

        <div className="row g-4 mb-4">
          {/* Weekly Scorecard */}
          <div className="col-lg-4">
            <div className="glass-card p-4 h-100 shadow-sm d-flex flex-column">
              <h5 className="fw-bold mb-4 border-bottom pb-2">Business Scorecard</h5>
              
              <div className="text-center mb-4 pb-2 border-bottom">
                <div className="display-3 fw-bold text-primary mb-1">{weeklyReport.scorecard.overall}</div>
                <div className="text-muted text-uppercase fw-bold" style={{fontSize: '0.75rem', letterSpacing: '1px'}}>Overall Score / 100</div>
              </div>
              
              <div className="flex-grow-1 d-flex flex-column justify-content-between">
                {[
                  { label: "Revenue", score: weeklyReport.scorecard.revenue },
                  { label: "Profit", score: weeklyReport.scorecard.profit },
                  { label: "Sales Vol.", score: weeklyReport.scorecard.sales },
                  { label: "Inventory", score: weeklyReport.scorecard.inventory },
                  { label: "Customers", score: weeklyReport.scorecard.customers }
                ].map((item, idx) => (
                  <div key={idx} className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold text-muted small">{item.label}</span>
                    <div className="text-warning small">
                      {[1,2,3,4,5].map(star => (
                        <i key={star} className={`fa-star ${star <= item.score ? 'fas' : 'far opacity-50'}`}></i>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Trend Comparison */}
          <div className="col-lg-8">
            <div className="glass-card p-4 h-100 shadow-sm">
              <h5 className="fw-bold mb-4 border-bottom pb-2">Trend Comparison</h5>
              <div className="table-responsive">
                <table className="table table-hover table-borderless align-middle mb-0">
                  <thead className="border-bottom">
                    <tr>
                      <th className="text-muted text-uppercase fw-bold small pb-3">Metric</th>
                      <th className="text-muted text-uppercase fw-bold small pb-3 text-end">This Week</th>
                      <th className="text-muted text-uppercase fw-bold small pb-3 text-end">Last Week</th>
                      <th className="text-muted text-uppercase fw-bold small pb-3 text-end">Growth</th>
                      <th className="text-muted text-uppercase fw-bold small pb-3 text-center">Trend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weeklyReport.comparison.map((comp, idx) => (
                      <tr key={idx} className="border-bottom">
                        <td className="fw-bold text-dark py-3">{comp.metric}</td>
                        <td className="text-end fw-bold py-3">
                          {comp.metric.includes('Revenue') || comp.metric.includes('Profit') ? currency : ''}
                          {comp.this_week.toLocaleString()}
                        </td>
                        <td className="text-end text-muted py-3">
                          {comp.metric.includes('Revenue') || comp.metric.includes('Profit') ? currency : ''}
                          {comp.last_week.toLocaleString()}
                        </td>
                        <td className={`text-end fw-bold py-3 ${comp.growth > 0 ? 'text-success' : comp.growth < 0 ? 'text-danger' : 'text-muted'}`}>
                          {comp.growth > 0 ? '+' : ''}{comp.growth}%
                        </td>
                        <td className="text-center py-3">
                          {comp.status === 'improved' && <span className="badge bg-success-soft text-success px-3 py-2 rounded-pill"><i className="fas fa-arrow-up me-1"></i> Improved</span>}
                          {comp.status === 'declined' && <span className="badge bg-danger-soft text-danger px-3 py-2 rounded-pill"><i className="fas fa-arrow-down me-1"></i> Declined</span>}
                          {comp.status === 'stable' && <span className="badge bg-secondary-soft text-secondary px-3 py-2 rounded-pill"><i className="fas fa-minus me-1"></i> Stable</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="row g-4 mb-4">
          {/* Biggest Achievement */}
          <div className="col-md-6">
            <div className="glass-card p-4 h-100 shadow-sm border-top border-4 border-success">
              <div className="d-flex align-items-center mb-3">
                <div className="bg-success text-white rounded-circle d-flex align-items-center justify-content-center me-3 shadow-sm" style={{width: '40px', height: '40px'}}>
                  <i className="fas fa-trophy"></i>
                </div>
                <h5 className="fw-bold mb-0 text-success">Biggest Achievement</h5>
              </div>
              <h6 className="fw-bold text-dark mb-2">{weeklyReport.achievement?.title}</h6>
              <p className="text-muted small mb-3">{weeklyReport.achievement?.what}</p>
              
              <div className="bg-light-subtle rounded p-3 mb-3">
                <p className="mb-1 small"><strong className="text-dark">Why it happened:</strong> {weeklyReport.achievement?.why}</p>
                <p className="mb-0 small"><strong className="text-dark">Business Impact:</strong> {weeklyReport.achievement?.business_impact}</p>
              </div>
              
              <div className="alert alert-success py-2 px-3 mb-0 small border-0 d-flex align-items-center">
                <i className="fas fa-lightbulb me-2"></i>
                <span className="fw-bold me-1">AI Recommendation:</span> {weeklyReport.achievement?.recommendation}
              </div>
            </div>
          </div>

          {/* Biggest Concern */}
          <div className="col-md-6">
            <div className="glass-card p-4 h-100 shadow-sm border-top border-4 border-danger">
              <div className="d-flex align-items-center mb-3">
                <div className="bg-danger text-white rounded-circle d-flex align-items-center justify-content-center me-3 shadow-sm" style={{width: '40px', height: '40px'}}>
                  <i className="fas fa-exclamation-triangle"></i>
                </div>
                <h5 className="fw-bold mb-0 text-danger">Biggest Concern</h5>
              </div>
              <h6 className="fw-bold text-dark mb-2">{weeklyReport.concern?.title}</h6>
              <p className="text-muted small mb-3">{weeklyReport.concern?.problem}</p>
              
              <div className="bg-light-subtle rounded p-3 mb-3">
                <p className="mb-1 small"><strong className="text-dark">Root Cause:</strong> {weeklyReport.concern?.root_cause}</p>
                <p className="mb-0 small"><strong className="text-dark">Risk Level:</strong> <span className={`badge ${weeklyReport.concern?.risk_level === 'High' ? 'bg-danger' : weeklyReport.concern?.risk_level === 'Medium' ? 'bg-warning' : 'bg-info'}`}>{weeklyReport.concern?.risk_level}</span></p>
              </div>
              
              <div className="alert alert-danger py-2 px-3 mb-0 small border-0 d-flex align-items-center">
                <i className="fas fa-shield-alt me-2"></i>
                <span className="fw-bold me-1">AI Action Required:</span> {weeklyReport.concern?.recommendation}
              </div>
            </div>
          </div>
        </div>

        <div className="row g-4">
          {/* Business Insights */}
          <div className="col-md-6">
            <div className="glass-card p-4 h-100 shadow-sm">
              <h5 className="fw-bold mb-4"><i className="fas fa-brain text-primary me-2"></i>AI Business Insights</h5>
              <ul className="list-group list-group-flush">
                {weeklyReport.insights?.map((insight, idx) => (
                  <li key={idx} className="list-group-item bg-transparent px-0 py-3 border-bottom border-light">
                    <div className="d-flex">
                      <i className="fas fa-check-circle text-success mt-1 me-3"></i>
                      <span className="text-dark">{insight}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Next Week Focus */}
          <div className="col-md-6">
            <div className="glass-card p-4 h-100 shadow-sm">
              <h5 className="fw-bold mb-4"><i className="fas fa-bullseye text-primary me-2"></i>Next Week Focus</h5>
              <div className="d-flex flex-column gap-3">
                {weeklyReport.focus_areas?.map((focus, idx) => (
                  <div key={idx} className="d-flex align-items-center p-3 bg-light-subtle rounded border-start border-4 shadow-sm" style={{borderColor: focus.priority === 'High' ? 'var(--bs-danger)' : focus.priority === 'Medium' ? 'var(--bs-warning)' : 'var(--bs-info)'}}>
                    <div className="me-3">
                      {focus.priority === 'High' && <span className="badge bg-danger rounded-pill px-2">High</span>}
                      {focus.priority === 'Medium' && <span className="badge bg-warning text-dark rounded-pill px-2">Med</span>}
                      {focus.priority === 'Low' && <span className="badge bg-info text-dark rounded-pill px-2">Low</span>}
                    </div>
                    <span className="fw-bold text-dark small">{focus.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>
    );
  };

  const renderChat = () => {
    const handleActionClick = (action) => {
      if (['briefing', 'health', 'opportunities', 'risks', 'whatif', 'weekly', 'decisions'].includes(action)) {
        setActiveTab(action);
      }
    };

    const REASONING_TYPE_LABELS = {
      factual:       { label: 'Factual',       cls: 'reasoning-tag-factual' },
      comparative:   { label: 'Comparative',   cls: 'reasoning-tag-comparative' },
      investigative: { label: 'Investigative', cls: 'reasoning-tag-investigative' },
    };

    return (
      <div className="advisor-section fade-in h-100 d-flex flex-column">
        <div className="d-flex justify-content-between align-items-end mb-4 border-bottom pb-3">
          <div>
            <h2 className="fw-bold mb-1"><i className="fas fa-comment-dots text-primary me-2"></i>Ask AI</h2>
            <p className="text-muted mb-0">Ask a question and I will investigate your real business data.</p>
          </div>
          {/* Sprint 19.3 â€” User Guide link */}
          <button
            className="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1 shadow-sm"
            onClick={() => navigate('/company/advisor-guide')}
            title="Open AI Advisor User Guide"
          >
            <i className="fas fa-book-open me-1"></i> Guide
          </button>
        </div>
        
        <div className="glass-card flex-grow-1 d-flex flex-column shadow-sm overflow-hidden" style={{ minHeight: '650px' }}>
          
          {/* Chat History */}
          <div className="chat-history flex-grow-1 p-4 overflow-auto bg-light bg-opacity-50" style={{ maxHeight: '600px' }}>
            {chatMessages.map((msg) => (
              <div key={msg.id} className={`chat-message mb-4 ${msg.sender === 'user' ? 'text-end' : ''}`}>
                <div className={`d-inline-block text-start ${msg.sender === 'user' ? 'ms-auto max-w-75' : 'max-w-100'}`} style={{ maxWidth: msg.sender === 'user' ? '70%' : '100%' }}>
                  
                  {msg.sender === 'user' ? (
                    <div className="bg-primary text-white p-3 rounded-4 shadow-sm" style={{ borderTopRightRadius: '4px' }}>
                      <p className="mb-0 fs-6">{msg.text}</p>
                    </div>
                  ) : (
                    <div className="d-flex align-items-start gap-3">
                      <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center shadow-sm flex-shrink-0" style={{width: '45px', height: '45px'}}>
                        <i className="fas fa-robot fs-5"></i>
                      </div>
                      <div className="bg-white p-4 rounded-4 shadow-sm border" style={{ borderTopLeftRadius: '4px', flexGrow: 1 }}>
                        
                        {msg.isGreeting ? (
                          <p className="mb-0 fs-5 text-dark">{msg.text}</p>
                        ) : (
                          <>
                            {/* Reasoning type tag + short answer */}
                            <div className="d-flex align-items-start gap-2 mb-3 pb-2 border-bottom flex-wrap">
                              <h5 className="fw-bold text-dark mb-0 flex-grow-1">{msg.data.short_answer}</h5>
                              {msg.data.reasoning_type && REASONING_TYPE_LABELS[msg.data.reasoning_type] && (
                                <span className={`reasoning-tag ${REASONING_TYPE_LABELS[msg.data.reasoning_type].cls}`}>
                                  {REASONING_TYPE_LABELS[msg.data.reasoning_type].label}
                                </span>
                              )}
                            </div>
                            <p className="text-muted mb-4" style={{lineHeight: '1.6'}}>{msg.data.explanation}</p>
                            
                            {/* Numbers / Badges */}
                            {msg.data.numbers && msg.data.numbers.length > 0 && (
                              <div className="d-flex flex-wrap gap-3 mb-4">
                                {msg.data.numbers.map((num, i) => (
                                  <div key={i} className="bg-light-subtle border rounded p-3 text-center flex-grow-1 shadow-sm" style={{ minWidth: '120px' }}>
                                    <div className="text-muted text-uppercase fw-bold mb-1" style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>{num.label}</div>
                                    <div className="fw-bold fs-4 text-primary">{num.value}</div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Sprint 19.3 â€” Evidence expandable section */}
                            {msg.data.evidence && msg.data.evidence.length > 0 && (
                              <div className="chat-evidence-wrapper mb-4">
                                <button
                                  className="chat-evidence-toggle"
                                  onClick={() => setExpandedEvidenceId(expandedEvidenceId === msg.id ? null : msg.id)}
                                >
                                  <i className={`fas fa-chevron-${expandedEvidenceId === msg.id ? 'up' : 'down'} me-2`}></i>
                                  {expandedEvidenceId === msg.id ? 'Hide' : 'Show'} Data Evidence ({msg.data.evidence.length} item{msg.data.evidence.length !== 1 ? 's' : ''})
                                </button>
                                {expandedEvidenceId === msg.id && (
                                  <div className="chat-evidence-list">
                                    {msg.data.evidence.map((ev, i) => (
                                      <div key={i} className="chat-evidence-item">
                                        <div className="cev-label">{ev.label}</div>
                                        <div className="cev-value">{ev.value}</div>
                                        {ev.detail && <div className="cev-detail">{ev.detail}</div>}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                            
                            {/* Recommendation */}
                            {msg.data.recommendation && (
                              <div className="alert alert-info py-3 px-4 mb-4 border-0 border-start border-4 border-info shadow-sm bg-info bg-opacity-10">
                                <h6 className="fw-bold text-info mb-1"><i className="fas fa-lightbulb me-2"></i>Recommendation</h6>
                                <p className="mb-0 text-dark small">{msg.data.recommendation}</p>
                              </div>
                            )}

                            {/* Suggested Actions */}
                            {msg.data.suggested_actions && msg.data.suggested_actions.length > 0 && (
                              <div className="mb-4">
                                <p className="text-muted fw-bold small text-uppercase mb-2">Actions:</p>
                                <div className="d-flex gap-2 flex-wrap">
                                  {msg.data.suggested_actions.map((act, i) => (
                                    <button 
                                      key={i} 
                                      className="btn btn-sm btn-outline-primary rounded-pill px-3"
                                      onClick={() => handleActionClick(act.action)}
                                    >
                                      {act.label} <i className="fas fa-arrow-right ms-1 small"></i>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                            
                            {/* Meta Badges */}
                            <div className="d-flex justify-content-between align-items-center pt-3 border-top mt-2">
                              <span className="badge bg-secondary bg-opacity-10 text-secondary border px-2 py-1"><i className="fas fa-database me-1"></i>Source: {msg.data.source}</span>
                              <span className="badge bg-success bg-opacity-10 text-success border px-2 py-1"><i className="fas fa-check-circle me-1"></i>Confidence: {msg.data.confidence}</span>
                            </div>
                            
                            {/* Follow-ups */}
                            {msg.data.follow_up_suggestions && msg.data.follow_up_suggestions.length > 0 && (
                              <div className="mt-4 pt-3">
                                <p className="text-muted small mb-2"><i className="fas fa-magic me-1 text-warning"></i> Follow-up questions:</p>
                                <div className="d-flex flex-wrap gap-2">
                                  {msg.data.follow_up_suggestions.map((followUp, i) => (
                                    <button 
                                      key={i} 
                                      onClick={() => handleSendChatMessage(followUp)}
                                      className="btn btn-sm bg-light text-primary border rounded-pill px-3 py-1 shadow-sm hover-primary"
                                      style={{ transition: 'all 0.2s' }}
                                    >
                                      {followUp}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        )}
                        
                      </div>
                    </div>
                  )}
                  
                </div>
              </div>
            ))}
            
            {/* Typing Indicator */}
            {isTyping && (
              <div className="chat-message mb-4">
                <div className="d-flex align-items-start gap-3">
                  <div className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center shadow-sm" style={{width: '45px', height: '45px'}}>
                    <i className="fas fa-robot fs-5"></i>
                  </div>
                  <div className="bg-white p-3 rounded-4 shadow-sm border d-flex align-items-center gap-2" style={{ borderTopLeftRadius: '4px' }}>
                    <div className="spinner-grow spinner-grow-sm text-primary" role="status"></div>
                    <div className="spinner-grow spinner-grow-sm text-primary" style={{ animationDelay: '0.2s' }} role="status"></div>
                    <div className="spinner-grow spinner-grow-sm text-primary" style={{ animationDelay: '0.4s' }} role="status"></div>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {/* Chat Input Area */}
          <div className="chat-input-area p-4 border-top bg-white">
            {/* Sprint 19.3 â€” Updated suggested prompts (removed "Growth Opportunities" â†’ investigation questions) */}
            {chatMessages.length <= 1 && (
              <div className="suggested-prompts mb-3 d-flex gap-2 overflow-auto pb-2">
                <button onClick={() => handleSendChatMessage("Why did sales change?")} className="btn btn-sm btn-outline-secondary rounded-pill shadow-sm bg-white text-nowrap">Why did sales change?</button>
                <button onClick={() => handleSendChatMessage("Show today's sales")} className="btn btn-sm btn-outline-secondary rounded-pill shadow-sm bg-white text-nowrap">Today's Sales</button>
                <button onClick={() => handleSendChatMessage("Which products generate the most revenue?")} className="btn btn-sm btn-outline-secondary rounded-pill shadow-sm bg-white text-nowrap">Top Products</button>
                <button onClick={() => handleSendChatMessage("Which customers generate the most revenue?")} className="btn btn-sm btn-outline-secondary rounded-pill shadow-sm bg-white text-nowrap">Top Customers</button>
                <button onClick={() => handleSendChatMessage("Which products are overstocked?")} className="btn btn-sm btn-outline-secondary rounded-pill shadow-sm bg-white text-nowrap">Overstocked?</button>
                <button onClick={() => handleSendChatMessage("Which suppliers have pending POs?")} className="btn btn-sm btn-outline-secondary rounded-pill shadow-sm bg-white text-nowrap">Pending POs</button>
              </div>
            )}
            <div className="input-group shadow-sm rounded-pill overflow-hidden border">
              <input 
                type="text" 
                className="form-control py-3 px-4 border-0 shadow-none" 
                placeholder="Ask a question about your business data..." 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendChatMessage()}
              />
              <button 
                className="btn btn-primary px-4 py-3 border-0 d-flex align-items-center gap-2 fw-bold"
                onClick={() => handleSendChatMessage()}
                disabled={!chatInput.trim() || isTyping}
              >
                Send <i className="fas fa-paper-plane"></i>
              </button>
            </div>
            <p className="text-center text-muted small mt-2 mb-0">Ask AI uses your live InsightFlow data. It does not use external AI models.</p>
          </div>
        </div>
      </div>
    );
  };

  // ---------------------------------------------------------------------------
  // Sprint 19.2 — Decision Support — Reorder Advisor
  // ---------------------------------------------------------------------------
  const decisionBadgeClass = {
    reorder:          'decision-badge-reorder',

    review_po:        'decision-badge-review',
    po_covers:        'decision-badge-covered',
    insufficient_data:'decision-badge-insufficient',
    no_action:        'decision-badge-ok',
  };

  const renderDecisionSupport = () => {
    if (decisionLoading) {
      return (
        <div className="advisor-section fade-in text-center py-5">
          <div className="spinner-border text-primary" role="status" style={{width:'2.5rem', height:'2.5rem'}}></div>
          <p className="mt-3 text-muted">Analysing inventory and purchase ordersâ€¦</p>
        </div>
      );
    }

    const results     = decisionData?.results || [];
    const hasMore     = decisionData?.has_more || false;
    const hasMoreNote = decisionData?.has_more_note || null;

    return (
      <div className="advisor-section fade-in">
        <h2 className="section-title">
          <i className="fas fa-balance-scale me-2"></i>Decision Support — Reorder Advisor
        </h2>
        <p className="text-muted mb-4" style={{maxWidth:'700px'}}>
          Deterministic reorder recommendations based on current stock, observed demand, and pending
          Purchase Orders.{' '}
          <strong>Note:</strong> Lead-time data is unavailable in this system. Reorder points use your
          configured reorder level as the trigger.
        </p>

        {results.length === 0 ? (
          <div className="glass-card text-center p-5">
            <i className="fas fa-check-circle text-success" style={{fontSize:'3rem'}}></i>
            <h4 className="mt-3">All Clear</h4>
            <p className="text-muted">
              {decisionData === null
                ? 'Loading Decision Support data…'
                : 'All products appear to be in a healthy position. No immediate reorder action required.'}
            </p>
          </div>
        ) : (
          <>
            {hasMore && hasMoreNote && (
              <div className="alert alert-info py-2 px-3 mb-3" style={{fontSize:'0.88rem'}}>
                <i className="fas fa-info-circle me-2"></i>{hasMoreNote}
              </div>
            )}
            <div className="row g-3">
              {results.map((item) => {
                const badgeClass = decisionBadgeClass[item.decision] || 'decision-badge-ok';
                const isExp = expandedInsightId === `ds_${item.product_id}`;
                const hasEv = item.evidence && item.evidence.length > 0;
                return (
                  <div className="col-lg-6" key={item.product_id}>
                    <div className={`glass-card decision-card p-4 h-100 decision-${item.decision}`}>
                      {/* Header */}
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                        <div>
                          <h5 className="fw-bold mb-0">{item.product_name}</h5>
                          {item.sku && <small className="text-muted">{item.sku}</small>}
                        </div>
                        <span className={`decision-badge ${badgeClass}`}>
                          {item.decision_label}
                        </span>
                      </div>

                      {/* Key metrics row */}
                      <div className="decision-metrics-row">
                        <div className="decision-metric">
                          <span className="dm-value">{item.current_stock ?? 'â€”'}</span>
                          <span className="dm-label">Current Stock</span>
                        </div>
                        <div className="decision-metric">
                          <span className="dm-value">
                            {item.avg_daily_demand != null ? item.avg_daily_demand : 'â€”'}
                          </span>
                          <span className="dm-label">Daily Demand</span>
                        </div>
                        <div className="decision-metric">
                          <span className="dm-value">
                            {item.days_of_stock != null ? Math.round(item.days_of_stock) : 'âˆž'}
                          </span>
                          <span className="dm-label">Days of Stock</span>
                        </div>
                        {item.pending_po_qty != null && (
                          <div className="decision-metric">
                            <span className="dm-value">{item.pending_po_qty}</span>
                            <span className="dm-label">Pending PO</span>
                          </div>
                        )}
                      </div>

                      {/* Reason */}
                      <p className="decision-reason mt-3 mb-2">{item.decision_reason}</p>

                      {/* PO expected date info */}
                      {item.pending_po_expected_date && (
                        <div className="decision-po-note">
                          <i className="fas fa-calendar-check me-1"></i>
                          PO Expected:{' '}
                          <strong>
                            {item.pending_po_expected_date === 'Delivery date unconfirmed'
                              ? <span className="text-warning">{item.pending_po_expected_date}</span>
                              : item.pending_po_expected_date}
                          </strong>
                        </div>
                      )}

                      {/* Suggested qty */}
                      {item.suggested_reorder_qty != null && (
                        <div className="decision-suggested mt-2">
                          <i className="fas fa-plus-circle me-1 text-primary"></i>
                          Suggested Reorder: <strong>{item.suggested_reorder_qty} units</strong>
                          {item.max_stock_level_note && (
                            <small className="text-muted d-block mt-1">âš  {item.max_stock_level_note}</small>
                          )}
                        </div>
                      )}

                      {/* Lead time note */}
                      <div className="decision-lead-note mt-2">
                        <i className="fas fa-exclamation-triangle me-1 text-muted"></i>
                        <small className="text-muted">{item.reorder_point_note}</small>
                      </div>

                      {/* Evidence toggle */}
                      {hasEv && (
                        <div className="why-panel-wrapper mt-3">
                          <button
                            className="why-toggle-btn"
                            onClick={() => setExpandedInsightId(isExp ? null : `ds_${item.product_id}`)}
                            aria-expanded={isExp}
                          >
                            <i className={`fas fa-chevron-${isExp ? 'down' : 'right'} me-1`} style={{fontSize:'0.75rem'}}></i>
                            View Supporting Data
                          </button>
                          {isExp && (
                            <div className="why-panel">
                              <div className="evidence-grid">
                                {item.evidence.map((ev, idx) => (
                                  <div className="evidence-item" key={idx}>
                                    <div className="evidence-value">
                                      {typeof ev.value === 'number' ? ev.value.toLocaleString() : ev.value}
                                    </div>
                                    {ev.unit && <div className="evidence-unit">{ev.unit}</div>}
                                    <div className="evidence-label">{ev.label}</div>
                                  </div>
                                ))}
                              </div>
                              {item.confidence_label && (
                                <span className={`confidence-pill confidence-${item.confidence_label.toLowerCase()} mt-3`}>
                                  <i className="fas fa-chart-line me-1"></i>
                                  Confidence: {item.confidence_label}
                                  {item.confidence !== undefined && ` (${Math.round(item.confidence * 100)}%)`}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'briefing':   return renderBriefing();
      case 'actions':    return renderActionCenter();
      case 'opportunities': return renderOpportunities();
      case 'risks':      return renderRisks();
      case 'decisions':  return renderDecisionSupport();
      case 'whatif':     return renderWhatIf();
      case 'chat':       return renderChat();
      default:           return renderBriefing();
    }
  };

  return (
    <div className={`advisor-workspace ${darkMode ? 'dark-mode' : 'light-mode'}`}>
      {renderNav()}
      <div className="advisor-content-panel">
        {renderContent()}
      </div>
    </div>
  );
};

export default BusinessAdvisor;
