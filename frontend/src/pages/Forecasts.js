import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import DataTable from '../components/DataTable';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

// Business interpretation utilities
const getBusinessModelName = (modelType) => {
  switch (modelType) {
    case 'linear_regression': return 'Standard Forecast';
    case 'random_forest': return 'Advanced Business Forecast';
    case 'arima': return 'Trend Analysis';
    default: return 'Business Forecast';
  }
};

const getConfidenceLevel = (r2Score) => {
  if (r2Score == null) return { label: 'Evaluating', color: 'text-secondary', bg: 'bg-secondary' };
  if (r2Score > 0.75) return { label: 'High Reliability', color: 'text-success', bg: 'bg-success' };
  if (r2Score > 0.4) return { label: 'Moderate Reliability', color: 'text-warning', bg: 'bg-warning' };
  return { label: 'Low Reliability', color: 'text-danger', bg: 'bg-danger' };
};

const generateBusinessInsights = (forecast) => {
  const insights = [];
  const actuals = forecast.chart_data?.actual?.filter(v => v != null) || [];
  const predicted = forecast.chart_data?.predicted?.filter(v => v != null) || [];
  
  if (actuals.length > 0 && predicted.length > 0) {
    const lastActual = actuals[actuals.length - 1];
    const avgPredicted = predicted.reduce((a,b) => a+b, 0) / predicted.length;
    const ratio = lastActual > 0 ? (avgPredicted / lastActual) : 1;
    
    if (ratio > 1.1) {
      insights.push({ text: 'Demand is expected to increase next month.', icon: 'fa-arrow-trend-up', color: 'text-success' });
      insights.push({ text: 'Revenue growth appears healthy.', icon: 'fa-chart-pie', color: 'text-success' });
    } else if (ratio < 0.9) {
      insights.push({ text: 'Customer demand is decreasing.', icon: 'fa-arrow-trend-down', color: 'text-danger' });
      insights.push({ text: 'Sales appear to be slowing.', icon: 'fa-triangle-exclamation', color: 'text-warning' });
    } else {
      insights.push({ text: 'Sales are expected to remain stable over the next week.', icon: 'fa-scale-balanced', color: 'text-primary' });
      insights.push({ text: 'Current purchasing levels appear sufficient.', icon: 'fa-check-circle', color: 'text-success' });
    }
  } else {
    insights.push({ text: 'Insufficient data to generate detailed trend insights.', icon: 'fa-info-circle', color: 'text-secondary' });
  }
  
  return insights;
};

const generateRecommendations = (forecast) => {
  const recommendations = [];
  const actuals = forecast.chart_data?.actual?.filter(v => v != null) || [];
  const predicted = forecast.chart_data?.predicted?.filter(v => v != null) || [];
  
  if (actuals.length > 0 && predicted.length > 0) {
    const lastActual = actuals[actuals.length - 1];
    const avgPredicted = predicted.reduce((a,b) => a+b, 0) / predicted.length;
    const ratio = lastActual > 0 ? (avgPredicted / lastActual) : 1;
    
    if (ratio > 1.1) {
      recommendations.push('Plan additional purchasing to meet upcoming demand.');
      recommendations.push('Consider increasing inventory for high-demand products.');
    } else if (ratio < 0.9) {
      recommendations.push('Review slow-moving inventory.');
      recommendations.push('Reduce excess stock and delay new purchases.');
      recommendations.push('Consider increasing marketing to stimulate demand.');
    } else {
      recommendations.push('Maintain current inventory levels.');
      recommendations.push('Monitor customer demand closely for unexpected changes.');
    }
  } else {
    recommendations.push('Continue gathering data to improve forecast accuracy.');
  }
  
  return recommendations;
};

const getBusinessRisk = (forecast) => {
  const actuals = forecast.chart_data?.actual?.filter(v => v != null) || [];
  const predicted = forecast.chart_data?.predicted?.filter(v => v != null) || [];
  
  if (actuals.length > 0 && predicted.length > 0) {
    const lastActual = actuals[actuals.length - 1];
    const avgPredicted = predicted.reduce((a,b) => a+b, 0) / predicted.length;
    const ratio = lastActual > 0 ? (avgPredicted / lastActual) : 1;
    
    let inventoryRisk = 'Low';
    let demandTrend = 'Stable';
    let revenueTrend = 'Stable';
    
    if (ratio > 1.2) { inventoryRisk = 'High (Stockout Risk)'; demandTrend = 'Increasing'; revenueTrend = 'Growing'; }
    else if (ratio > 1.05) { inventoryRisk = 'Medium'; demandTrend = 'Increasing'; revenueTrend = 'Growing'; }
    else if (ratio < 0.8) { inventoryRisk = 'High (Overstock Risk)'; demandTrend = 'Decreasing'; revenueTrend = 'Declining'; }
    else if (ratio < 0.95) { inventoryRisk = 'Medium'; demandTrend = 'Decreasing'; revenueTrend = 'Declining'; }
    
    return { inventoryRisk, demandTrend, revenueTrend };
  }
  return { inventoryRisk: 'Unknown', demandTrend: 'Unknown', revenueTrend: 'Unknown' };
};

const Forecasts = () => {
  const { API_URL } = useAuth();
  const [forecasts, setForecasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ forecast_type: 'sales', model_type: 'linear_regression', period_start: '', period_end: '' });
  const [selectedForecast, setSelectedForecast] = useState(null);

  useEffect(() => {
    fetchForecasts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchForecasts = async () => {
    try {
      const response = await axios.get(`${API_URL}/analytics/forecasts/`);
      setForecasts(response.data.results || response.data);
    } catch (error) {
      toast.error('Failed to fetch forecasts');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/analytics/forecasts/`, formData);
      toast.success('Forecast created successfully');
      setShowModal(false);
      fetchForecasts();
    } catch (error) {
      toast.error('Failed to create forecast');
    }
  };

  const columns = [
    { key: 'forecast_type', label: 'Business Focus', render: (row) => row.forecast_type.charAt(0).toUpperCase() + row.forecast_type.slice(1) },
    { key: 'model_type', label: 'Analysis Method', render: (row) => getBusinessModelName(row.model_type) },
    { key: 'period_start', label: 'From' },
    { key: 'period_end', label: 'To' },
    { key: 'accuracy', label: 'Reliability', render: (row) => {
      const conf = getConfidenceLevel(row.accuracy_metrics?.r2_score);
      return <span className={`badge ${conf.bg}`}>{conf.label}</span>;
    }},
    { key: 'created_at', label: 'Generated On', render: (row) => new Date(row.created_at).toLocaleDateString() },
    { key: 'actions', label: 'Actions', render: (row) => (
      <button className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold" onClick={() => setSelectedForecast(row)}>
        <i className="fa-solid fa-lightbulb me-1"></i> View Insights
      </button>
    )}
  ];

  return (
    <div className="pb-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Business Forecasts</h2>
          <p className="text-muted-premium mb-0">Plan for the future with intelligent business projections.</p>
        </div>
        <button className="btn btn-primary rounded-pill px-4 fw-bold shadow-sm" onClick={() => setShowModal(true)}>
          <i className="fa-solid fa-plus me-2"></i> New Forecast
        </button>
      </div>
      
      {!selectedForecast ? (
        <div className="card premium-stat-card border-0" style={{ borderRadius: '16px' }}>
          <div className="card-body p-4">
            <DataTable columns={columns} data={forecasts} loading={loading} />
          </div>
        </div>
      ) : (
        <div className="mt-2">
          <button className="btn btn-light mb-4 rounded-pill fw-bold" onClick={() => setSelectedForecast(null)}>
            <i className="fa-solid fa-arrow-left me-2"></i> Back to All Forecasts
          </button>
          
          <div className="row g-4">
            {/* KPI Cards / Summary Card */}
            <div className="col-12">
              <div className="card premium-stat-card border-0" style={{ borderRadius: '16px', background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)' }}>
                <div className="card-body p-4">
                  <div className="row">
                    <div className="col-md-3 border-end">
                      <p className="text-muted fw-bold mb-1" style={{ fontSize: '0.8rem', textTransform: 'uppercase' }}>Analysis Focus</p>
                      <h5 className="fw-bold text-dark mb-0">
                        {selectedForecast.forecast_type.charAt(0).toUpperCase() + selectedForecast.forecast_type.slice(1)} Outlook
                      </h5>
                    </div>
                    <div className="col-md-3 border-end">
                      <p className="text-muted fw-bold mb-1" style={{ fontSize: '0.8rem', textTransform: 'uppercase' }}>Business Trend</p>
                      <h5 className="fw-bold mb-0">
                        <i className={`fa-solid ${getBusinessRisk(selectedForecast).demandTrend === 'Increasing' ? 'fa-arrow-up text-success' : getBusinessRisk(selectedForecast).demandTrend === 'Decreasing' ? 'fa-arrow-down text-danger' : 'fa-minus text-primary'} me-2`}></i>
                        {getBusinessRisk(selectedForecast).demandTrend}
                      </h5>
                    </div>
                    <div className="col-md-3 border-end">
                      <p className="text-muted fw-bold mb-1" style={{ fontSize: '0.8rem', textTransform: 'uppercase' }}>Inventory Risk</p>
                      <h5 className="fw-bold mb-0">
                        <i className={`fa-solid fa-shield-halved me-2 ${getBusinessRisk(selectedForecast).inventoryRisk.includes('High') ? 'text-danger' : 'text-success'}`}></i>
                        {getBusinessRisk(selectedForecast).inventoryRisk}
                      </h5>
                    </div>
                    <div className="col-md-3">
                      <p className="text-muted fw-bold mb-1" style={{ fontSize: '0.8rem', textTransform: 'uppercase' }}>Forecast Confidence</p>
                      <h5 className="fw-bold mb-0 d-flex align-items-center">
                        <span className={`badge rounded-pill ${getConfidenceLevel(selectedForecast.accuracy_metrics?.r2_score).bg} bg-opacity-25 ${getConfidenceLevel(selectedForecast.accuracy_metrics?.r2_score).color} px-3 py-2`}>
                          <i className="fa-solid fa-check-circle me-1"></i> {getConfidenceLevel(selectedForecast.accuracy_metrics?.r2_score).label}
                        </span>
                      </h5>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Chart */}
            <div className="col-lg-8">
              <div className="card premium-stat-card border-0" style={{ borderRadius: '16px' }}>
                <div className="card-header bg-white border-0 pt-4 pb-0 px-4">
                  <h5 className="fw-bold mb-0">Projected Timeline</h5>
                  <p className="text-muted small">Historical data vs Future expectations</p>
                </div>
                <div className="card-body p-4">
                  {selectedForecast.chart_data && selectedForecast.chart_data.labels ? (
                    <ResponsiveContainer width="100%" height={350}>
                      <AreaChart data={selectedForecast.chart_data.labels.map((label, i) => ({
                        name: label,
                        Actual: selectedForecast.chart_data.actual?.[i],
                        Expected: selectedForecast.chart_data.predicted?.[i]
                      }))}>
                        <defs>
                          <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#94a3b8" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorExpected" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#D4A017" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#D4A017" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dx={-10} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                        />
                        <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                        <Area type="monotone" dataKey="Actual" stroke="#94a3b8" strokeWidth={3} fillOpacity={1} fill="url(#colorActual)" />
                        <Area type="monotone" dataKey="Expected" stroke="#D4A017" strokeWidth={3} fillOpacity={1} fill="url(#colorExpected)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center py-5 text-muted">
                      <i className="fa-solid fa-chart-line fs-1 mb-3 opacity-50"></i>
                      <p>Insufficient data to generate timeline.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Insights & Recommendations */}
            <div className="col-lg-4">
              <div className="d-flex flex-column gap-4 h-100">
                {/* Business Insights */}
                <div className="card premium-stat-card border-0" style={{ borderRadius: '16px' }}>
                  <div className="card-header bg-white border-0 pt-4 pb-2 px-4">
                    <h6 className="fw-bold mb-0 text-uppercase" style={{ color: '#6366f1', fontSize: '0.85rem' }}>
                      <i className="fa-solid fa-bolt me-2"></i>Key Insights
                    </h6>
                  </div>
                  <div className="card-body px-4 pb-4 pt-2">
                    {generateBusinessInsights(selectedForecast).map((insight, idx) => (
                      <div key={idx} className="d-flex align-items-start mb-3 bg-light p-3 rounded-4">
                        <i className={`fa-solid ${insight.icon} ${insight.color} mt-1 me-3 fs-5`}></i>
                        <span className="fw-semibold text-dark" style={{ fontSize: '0.95rem' }}>{insight.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommended Actions */}
                <div className="card premium-stat-card border-0" style={{ borderRadius: '16px' }}>
                  <div className="card-header bg-white border-0 pt-4 pb-2 px-4">
                    <h6 className="fw-bold mb-0 text-uppercase" style={{ color: '#10b981', fontSize: '0.85rem' }}>
                      <i className="fa-solid fa-list-check me-2"></i>Action Plan
                    </h6>
                  </div>
                  <div className="card-body px-4 pb-4 pt-2">
                    <ul className="list-unstyled mb-0">
                      {generateRecommendations(selectedForecast).map((rec, idx) => (
                        <li key={idx} className="mb-3 d-flex align-items-start">
                          <span className="bg-success bg-opacity-10 text-success rounded-circle d-flex justify-content-center align-items-center me-3 mt-1" style={{ width: '24px', height: '24px', minWidth: '24px' }}>
                            <i className="fa-solid fa-check" style={{ fontSize: '0.7rem' }}></i>
                          </span>
                          <span className="text-secondary fw-medium">{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Forecast Modal */}
      {showModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" >
              <div className="modal-header border-0 p-4 pb-2">
                <div>
                  <h5 className="modal-title fw-bold">Request Business Forecast</h5>
                  <p className="text-muted mb-0 small">Generate expected future trends based on your history.</p>
                </div>
                <button className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4 pt-2">
                  <div className="mb-3">
                    <label className="form-label fw-bold small text-muted text-uppercase">What would you like to project?</label>
                    <select className="form-select form-select-lg"  value={formData.forecast_type} onChange={e => setFormData({...formData, forecast_type: e.target.value})}>
                      <option value="sales">Sales & Unit Volume</option>
                      <option value="revenue">Overall Revenue</option>
                      <option value="inventory">Inventory Demand</option>
                    </select>
                  </div>
                  <div className="mb-4">
                    <label className="form-label fw-bold small text-muted text-uppercase">Analysis Method</label>
                    <select className="form-select form-select-lg"  value={formData.model_type} onChange={e => setFormData({...formData, model_type: e.target.value})}>
                      <option value="linear_regression">Standard Forecast (Trend-based)</option>
                      <option value="random_forest">Advanced Business Forecast (Pattern-based)</option>
                    </select>
                  </div>
                  <div className="row g-3">
                    <div className="col-6">
                      <label className="form-label fw-bold small text-muted text-uppercase">Historical Data Start</label>
                      <input type="date" className="form-control"  value={formData.period_start} onChange={e => setFormData({...formData, period_start: e.target.value})} required />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold small text-muted text-uppercase">Historical Data End</label>
                      <input type="date" className="form-control"  value={formData.period_end} onChange={e => setFormData({...formData, period_end: e.target.value})} required />
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-0 p-4 pt-0">
                  <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-pill px-4 fw-bold shadow-sm">Generate Forecast</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Forecasts;
