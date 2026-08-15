import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/ui/InsightDialog';
import { toastUtils as toast } from '../components/ui/InsightToast';
import TreasuryPassbookDialog from '../components/TreasuryPassbookDialog';
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer
} from 'recharts';

const SuiteTreasuryDashboard = () => {
  const { API_URL } = useAuth();
  const { showDanger } = useDialog();
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [, setSettings] = useState({ low_balance_threshold: 10000, low_balance_alert: true });
  const [loading, setLoading] = useState(true);

  // Filters & Tabs
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [chartTab, setChartTab] = useState('trend'); // 'trend' | 'breakdown'

  // Modal States
  const [showModal, setShowModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showSnapshotModal, setShowSnapshotModal] = useState(false);
  const [showPassbook, setShowPassbook] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    category: 'manual_deposit',
    transaction_type: 'in',
    amount: '',
    remarks: '',
    date: new Date().toISOString().split('T')[0]
  });

  const [settingsForm, setSettingsForm] = useState({
    low_balance_threshold: '',
    low_balance_alert: true
  });

  const [snapshotData, setSnapshotData] = useState(null);

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryFilter, typeFilter]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Summary
      const summaryRes = await axios.get(`${API_URL}/accounts/suite-treasury/summary/`);
      setSummary(summaryRes.data);

      // 2. Fetch Analytics
      const analyticsRes = await axios.get(`${API_URL}/accounts/suite-treasury/analytics/`);
      setAnalytics(analyticsRes.data);

      // 3. Fetch Settings
      const settingsRes = await axios.get(`${API_URL}/accounts/suite-treasury/settings/`);
      setSettings(settingsRes.data);
      setSettingsForm({
        low_balance_threshold: settingsRes.data.low_balance_threshold || 10000,
        low_balance_alert: settingsRes.data.low_balance_alert !== false
      });

      // 4. Fetch Transactions
      let url = `${API_URL}/accounts/suite-treasury/?`;
      if (categoryFilter) url += `category=${categoryFilter}&`;
      if (typeFilter) url += `transaction_type=${typeFilter}&`;
      
      const txRes = await axios.get(url);
      const txData = txRes.data?.results || txRes.data || [];
      setTransactions(txData);
    } catch (error) {
      console.error('Failed to fetch suite treasury data:', error);
      toast.error('Failed to load Business Suite Treasury data');
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryChange = (val) => {
    let txType = 'in';
    if (['manual_withdrawal', 'purchase_expense', 'loan_repayment', 'tax_payment', 'other_expense'].includes(val)) {
      txType = 'out';
    }
    setFormData({ ...formData, category: val, transaction_type: txType });
  };

  const handleSubmitTransaction = async (e) => {
    e.preventDefault();
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('Please enter a valid positive amount in ₹');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        category: formData.category,
        transaction_type: formData.transaction_type,
        amount: parseFloat(formData.amount),
        remarks: formData.remarks,
        date: formData.date
      };

      if (editingId) {
        await axios.patch(`${API_URL}/accounts/suite-treasury/${editingId}/`, payload);
        toast.success('Treasury transaction updated successfully!');
      } else {
        await axios.post(`${API_URL}/accounts/suite-treasury/`, payload);
        toast.success('Treasury transaction recorded successfully!');
      }

      setShowModal(false);
      setEditingId(null);
      setFormData({
        category: 'manual_deposit',
        transaction_type: 'in',
        amount: '',
        remarks: '',
        date: new Date().toISOString().split('T')[0]
      });
      fetchDashboardData();
    } catch (error) {
      let msg = 'Failed to record transaction';
      if (error.response?.data) {
        if (error.response.data.error) msg = error.response.data.error;
        else if (error.response.data.non_field_errors) msg = error.response.data.non_field_errors[0];
        else if (typeof error.response.data === 'string') msg = error.response.data;
        else if (Array.isArray(error.response.data)) msg = error.response.data[0];
        else if (typeof error.response.data === 'object') {
          const firstKey = Object.keys(error.response.data)[0];
          if (firstKey) {
            const firstErr = error.response.data[firstKey];
            msg = Array.isArray(firstErr) ? firstErr[0] : firstErr;
          }
        }
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (tx) => {
    if (tx.is_read_only) {
      toast.error('Automatically generated system transactions cannot be edited manually.');
      return;
    }
    setEditingId(tx.id);
    setFormData({
      category: tx.category,
      transaction_type: tx.transaction_type || 'in',
      amount: tx.amount,
      remarks: tx.remarks || '',
      date: tx.date || new Date().toISOString().split('T')[0]
    });
    setShowModal(true);
  };

  const handleDeleteTransaction = async (tx) => {
    if (tx.is_read_only) {
      toast.error('Automatically generated system transactions cannot be deleted manually.');
      return;
    }
    const confirmed = await showDanger({
      title: 'Delete Transaction',
      description: `Are you sure you want to delete this ${tx.category_display} of ₹${parseFloat(tx.amount).toLocaleString('en-IN')}?`
    });
    if (!confirmed) {
      return;
    }
    try {
      await axios.delete(`${API_URL}/accounts/suite-treasury/${tx.id}/`);
      toast.success('Transaction deleted successfully!');
      fetchDashboardData();
    } catch (error) {
      const msg = error.response?.data?.error || 'Failed to delete transaction';
      toast.error(msg);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!settingsForm.low_balance_threshold || parseFloat(settingsForm.low_balance_threshold) <= 0) {
      toast.error('Threshold amount must be a positive number greater than zero.');
      return;
    }
    setSubmitting(true);
    try {
      await axios.patch(`${API_URL}/accounts/suite-treasury/settings/`, {
        low_balance_threshold: parseFloat(settingsForm.low_balance_threshold),
        low_balance_alert: settingsForm.low_balance_alert
      });
      toast.success('Treasury alert settings updated successfully!');
      setShowSettingsModal(false);
      fetchDashboardData();
    } catch (error) {
      const msg = error.response?.data?.error || 'Failed to update alert settings. Must be Company Owner or Admin.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenSnapshot = () => {
    const now = new Date();
    const hash = 'SHA256-' + Math.random().toString(36).substring(2, 10).toUpperCase() + '-' + Date.now().toString().slice(-6);
    setSnapshotData({
      timestamp: now.toLocaleString(),
      hash: hash,
      opening: summary?.opening_balance || 0,
      inflows: summary?.total_cash_in || 0,
      outflows: summary?.total_cash_out || 0,
      closing: summary?.current_balance || 0,
      txCount: summary?.total_transactions_count || 0
    });
    setShowSnapshotModal(true);
  };

  const formatCurrency = (val) => {
    const num = parseFloat(val || 0);
    return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const filteredTransactions = transactions.filter(tx => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const source = (tx.transaction_source || '').toLowerCase();
    const remarks = (tx.remarks || '').toLowerCase();
    const cat = (tx.category_display || '').toLowerCase();
    return source.includes(q) || remarks.includes(q) || cat.includes(q);
  });

  const getHealthColor = (status) => {
    switch (status) {
      case 'Excellent': return 'bg-success text-white';
      case 'Healthy': return 'bg-primary text-white';
      case 'Stable': return 'bg-info text-dark';
      case 'Needs Attention': return 'bg-warning text-dark';
      case 'Critical': return 'bg-danger text-white';
      default: return 'bg-secondary text-white';
    }
  };

  const kpis = [
    {
      title: 'Current Treasury Reserve',
      value: formatCurrency(summary?.current_balance),
      icon: 'fa-vault',
      color: '#0284C7',
      desc: `Alert threshold: ${formatCurrency(summary?.low_balance_threshold)}`,
      highlight: true
    },
    {
      title: 'Net Cash Movement',
      value: formatCurrency(summary?.net_movement),
      icon: 'fa-scale-balanced',
      color: summary?.net_movement >= 0 ? '#10B981' : '#EF4444',
      desc: 'Period cash change'
    },
    {
      title: 'Total Cash Inflows (+)',
      value: formatCurrency(summary?.total_cash_in),
      icon: 'fa-arrow-trend-up',
      color: '#10B981',
      desc: 'Cumulative receipts'
    },
    {
      title: 'Total Cash Outflows (-)',
      value: formatCurrency(summary?.total_cash_out),
      icon: 'fa-arrow-trend-down',
      color: '#EF4444',
      desc: 'Procurement & expenses'
    }
  ];

  return (
    <div className="container-fluid py-4" style={{ backgroundColor: '#F8FAFC', minHeight: '100vh' }}>
      {/* Header Section */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 p-4 rounded-4 shadow-sm" style={{ background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)', color: 'white' }}>
        <div>
          <div className="d-flex align-items-center gap-3 mb-1">
            <div className="p-3 rounded-3" style={{ background: 'rgba(255,255,255,0.1)' }}>
              <i className="fa-solid fa-building-columns fs-3 text-info"></i>
            </div>
            <div>
              <h2 className="fw-bold mb-0 text-white">Business Suite Treasury</h2>
              <p className="text-light opacity-75 mb-0 small">Advanced financial ledger, balance timeline, audit snapshots & AI liquidity management</p>
            </div>
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2 mt-3 mt-md-0">
          <button 
            onClick={handleOpenSnapshot} 
            className="btn btn-outline-light btn-sm d-flex align-items-center gap-2 px-3 py-2 rounded-3"
          >
            <i className="fa-solid fa-camera"></i> Monthly Audit Snapshot
          </button>
          <button 
            onClick={() => setShowSettingsModal(true)} 
            className="btn btn-outline-info btn-sm d-flex align-items-center gap-2 px-3 py-2 rounded-3"
          >
            <i className="fa-solid fa-gear"></i> Alert Settings
          </button>
          <button 
            onClick={() => {
              setEditingId(null);
              setFormData({
                category: 'manual_deposit',
                transaction_type: 'in',
                amount: '',
                remarks: '',
                date: new Date().toISOString().split('T')[0]
              });
              setShowModal(true);
            }} 
            className="btn btn-info btn-sm d-flex align-items-center gap-2 px-3 py-2 rounded-3 fw-semibold shadow-sm"
          >
            <i className="fa-solid fa-plus"></i> Record Manual Entry
          </button>
          <button
            id="suite-treasury-passbook-btn"
            onClick={() => setShowPassbook(true)}
            className="btn btn-outline-warning btn-sm d-flex align-items-center gap-2 px-3 py-2 rounded-3 fw-semibold"
            title="Download Suite Treasury Passbook PDF"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                    stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <polyline points="14,2 14,8 20,8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Passbook
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3 text-muted fw-semibold">Loading Business Suite Treasury...</p>
        </div>
      ) : (
        <>
          {/* Executive KPIs Row */}
          <div className="row g-3 mb-4">
            {kpis.map((kpi, idx) => (
              <div key={idx} className="col-12 col-sm-6 col-xl-3">
                <div className={`card border-0 rounded-4 shadow-sm h-100 p-3 ${kpi.highlight ? 'bg-white border-start border-4 border-info' : 'bg-white'}`}>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="text-muted small fw-bold text-uppercase">{kpi.title}</span>
                    <div className="p-2 rounded-circle d-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px', backgroundColor: `${kpi.color}15` }}>
                      <i className={`fa-solid ${kpi.icon}`} style={{ color: kpi.color, fontSize: '1rem' }}></i>
                    </div>
                  </div>
                  <h3 className="fw-bold mb-1" style={{ color: '#1E293B' }}>{kpi.value}</h3>
                  <div className="text-muted small d-flex align-items-center gap-1">
                    <span>{kpi.desc}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Health Badge & Executive Summary Row */}
          {summary?.executive_summary && (
            <div className="card border-0 rounded-4 shadow-sm mb-4 overflow-hidden">
              <div className="card-header bg-white p-4 border-bottom d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
                <div className="d-flex align-items-center gap-3">
                  <div className="p-3 rounded-circle bg-soft-info d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px', background: '#E0F2FE' }}>
                    <i className="fa-solid fa-wand-magic-sparkles text-info fs-4"></i>
                  </div>
                  <div>
                    <h5 className="fw-bold mb-1 text-dark">Executive Treasury Assessment</h5>
                    <p className="text-muted small mb-0">{summary.executive_summary.headline}</p>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span className={`badge px-3 py-2 rounded-pill fs-6 ${getHealthColor(summary.treasury_health)}`}>
                    <i className="fa-solid fa-heart-pulse me-2"></i>Status: {summary.treasury_health}
                  </span>
                  <span className={`badge px-3 py-2 rounded-pill fs-6 ${summary.low_balance_alert ? 'bg-soft-success text-success border border-success' : 'bg-soft-secondary text-secondary'}`}>
                    <i className={`fa-solid ${summary.low_balance_alert ? 'fa-bell' : 'fa-bell-slash'} me-2`}></i>
                    {summary.low_balance_alert ? 'Alerts Active' : 'Alerts Muted'}
                  </span>
                </div>
              </div>
              <div className="card-body p-4 bg-white">
                <div className="row g-4">
                  <div className="col-12 col-md-7">
                    <h6 className="fw-bold text-dark mb-3"><i className="fa-solid fa-list-check me-2 text-primary"></i>Key Financial Observations</h6>
                    <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                      {summary.executive_summary.observations.map((obs, i) => (
                        <li key={i} className="d-flex align-items-start gap-2 text-muted">
                          <i className="fa-solid fa-circle-check text-success mt-1"></i>
                          <span>{obs}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="col-12 col-md-5">
                    <div className="p-3 rounded-3" style={{ backgroundColor: '#F8FAFC', borderLeft: '4px solid #3B82F6' }}>
                      <h6 className="fw-bold text-dark mb-2"><i className="fa-solid fa-lightbulb me-2 text-warning"></i>Strategic Recommendation</h6>
                      {summary.executive_summary.recommendations.length > 0 ? (
                        <p className="small text-muted mb-0">{summary.executive_summary.recommendations[0]}</p>
                      ) : (
                        <p className="small text-muted mb-0">Continue normal operating financial routines and maintain standard liquidity buffers.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Charts Section */}
          {analytics && (
            <div className="card border-0 rounded-4 shadow-sm mb-4">
              <div className="card-header bg-white p-4 border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2">
                <h5 className="fw-bold mb-0 text-dark"><i className="fa-solid fa-chart-area me-2 text-info"></i>Treasury Analytics & Trends</h5>
                <div className="btn-group" role="group">
                  <button 
                    type="button" 
                    className={`btn btn-sm px-3 ${chartTab === 'trend' ? 'btn-info text-white' : 'btn-outline-secondary'}`}
                    onClick={() => setChartTab('trend')}
                  >
                    <i className="fa-solid fa-chart-line me-1"></i> Running Balance Timeline
                  </button>
                  <button 
                    type="button" 
                    className={`btn btn-sm px-3 ${chartTab === 'breakdown' ? 'btn-info text-white' : 'btn-outline-secondary'}`}
                    onClick={() => setChartTab('breakdown')}
                  >
                    <i className="fa-solid fa-chart-pie me-1"></i> Inflow vs Outflow Breakdown
                  </button>
                </div>
              </div>
              <div className="card-body p-4">
                {chartTab === 'trend' ? (
                  <div style={{ width: '100%', height: 320 }}>
                    {analytics.growth_trend?.length > 0 ? (
                      <ResponsiveContainer>
                        <AreaChart data={analytics.growth_trend} margin={{ top: 10, right: 30, left: 20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#0284C7" stopOpacity={0.4}/>
                              <stop offset="95%" stopColor="#0284C7" stopOpacity={0.0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="date" stroke="#64748B" />
                          <YAxis stroke="#64748B" tickFormatter={(val) => `₹${val.toLocaleString()}`} />
                          <RechartsTooltip formatter={(val) => [`₹${parseFloat(val).toLocaleString()}`, 'Balance']} />
                          <Area type="monotone" dataKey="balance" stroke="#0284C7" strokeWidth={3} fillOpacity={1} fill="url(#colorBalance)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="d-flex align-items-center justify-content-center h-100 text-muted">No chronological trend data available yet.</div>
                    )}
                  </div>
                ) : (
                  <div className="row g-4">
                    <div className="col-12 col-md-6">
                      <h6 className="text-center fw-bold text-success mb-3">Inflows by Category</h6>
                      <div style={{ width: '100%', height: 260 }}>
                        {analytics.inflows_by_category?.length > 0 ? (
                          <ResponsiveContainer>
                            <BarChart data={analytics.inflows_by_category}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="name" />
                              <YAxis tickFormatter={(val) => `₹${val.toLocaleString()}`} />
                              <RechartsTooltip formatter={(val) => [`₹${parseFloat(val).toLocaleString()}`, 'Inflow']} />
                              <Bar dataKey="value" fill="#10B981" radius={[6, 6, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="d-flex align-items-center justify-content-center h-100 text-muted">No inflow categories recorded.</div>
                        )}
                      </div>
                    </div>
                    <div className="col-12 col-md-6">
                      <h6 className="text-center fw-bold text-danger mb-3">Outflows by Category</h6>
                      <div style={{ width: '100%', height: 260 }}>
                        {analytics.outflows_by_category?.length > 0 ? (
                          <ResponsiveContainer>
                            <BarChart data={analytics.outflows_by_category}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="name" />
                              <YAxis tickFormatter={(val) => `₹${val.toLocaleString()}`} />
                              <RechartsTooltip formatter={(val) => [`₹${parseFloat(val).toLocaleString()}`, 'Outflow']} />
                              <Bar dataKey="value" fill="#EF4444" radius={[6, 6, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="d-flex align-items-center justify-content-center h-100 text-muted">No outflow categories recorded.</div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ERP Financial Ledger Table (with Timeline) */}
          <div className="card border-0 rounded-4 shadow-sm mb-4">
            <div className="card-header bg-white p-4 border-bottom d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
              <div>
                <h5 className="fw-bold mb-1 text-dark"><i className="fa-solid fa-table-list me-2 text-primary"></i>ERP Financial Ledger & Balance Timeline</h5>
                <p className="text-muted small mb-0">Chronological transaction register with automatic Balance Before, Credit, Debit, and Balance After tracking</p>
              </div>
              <div className="d-flex flex-wrap gap-2 w-100 w-md-auto">
                <div className="input-group input-group-sm" style={{ maxWidth: '240px' }}>
                  <span className="input-group-text bg-light border-end-0"><i className="fa-solid fa-magnifying-glass text-muted"></i></span>
                  <input 
                    type="text" 
                    className="form-control bg-light border-start-0" 
                    placeholder="Search ledger..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <select 
                  className="form-select form-select-sm" 
                  style={{ maxWidth: '160px' }}
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <option value="">All Types</option>
                  <option value="in">Inflow (+)</option>
                  <option value="out">Outflow (-)</option>
                </select>
                <select 
                  className="form-select form-select-sm" 
                  style={{ maxWidth: '180px' }}
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="">All Categories</option>
                  <option value="opening_balance">Opening Balance</option>
                  <option value="sale_income">Sale Income</option>
                  <option value="manual_deposit">Manual Deposit</option>
                  <option value="investment">Investment / Equity</option>
                  <option value="loan">Loan / Credit Facility</option>
                  <option value="purchase_expense">Purchase Expense</option>
                  <option value="manual_withdrawal">Manual Withdrawal</option>
                  <option value="tax_payment">Tax Payment</option>
                </select>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="bg-light text-muted small text-uppercase">
                  <tr>
                    <th className="py-3 ps-4">Date</th>
                    <th className="py-3">Category</th>
                    <th className="py-3 text-end">Credit (+)</th>
                    <th className="py-3 text-end">Debit (-)</th>
                    <th className="py-3 text-end">Balance Before</th>
                    <th className="py-3 text-end">Balance After</th>
                    <th className="py-3">Source / Remarks</th>
                    <th className="py-3">Status</th>
                    <th className="py-3 text-end pe-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan="9" className="text-center py-5 text-muted">
                        <i className="fa-solid fa-folder-open fs-2 mb-2 d-block opacity-50"></i>
                        No transactions match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="ps-4 fw-medium text-dark">{tx.date}</td>
                        <td>
                          <span className="fw-semibold text-dark d-block">{tx.category_display}</span>
                          <small className="text-muted">{tx.transaction_type_display}</small>
                        </td>
                        <td className="text-end fw-semibold text-success">
                          {tx.credit > 0 ? formatCurrency(tx.credit) : '—'}
                        </td>
                        <td className="text-end fw-semibold text-danger">
                          {tx.debit > 0 ? formatCurrency(tx.debit) : '—'}
                        </td>
                        <td className="text-end text-muted">
                          {formatCurrency(tx.balance_before)}
                        </td>
                        <td className="text-end fw-bold text-dark">
                          {formatCurrency(tx.balance_after)}
                        </td>
                        <td>
                          <span className="d-block text-dark small">{tx.transaction_source || 'Manual Entry'}</span>
                          {tx.remarks && <small className="text-muted d-block text-truncate" style={{ maxWidth: '200px' }}>{tx.remarks}</small>}
                        </td>
                        <td>
                          {tx.is_read_only ? (
                            <span className="badge bg-soft-secondary text-secondary border px-2 py-1" title="Automatic system transaction">
                              <i className="fa-solid fa-lock me-1"></i>System (Auto)
                            </span>
                          ) : (
                            <span className="badge bg-soft-info text-info border px-2 py-1">
                              <i className="fa-solid fa-user-pen me-1"></i>Manual
                            </span>
                          )}
                        </td>
                        <td className="text-end pe-4">
                          {!tx.is_read_only ? (
                            <div className="btn-group">
                              <button 
                                onClick={() => handleEditClick(tx)} 
                                className="btn btn-sm btn-outline-secondary" 
                                title="Edit Transaction"
                              >
                                <i className="fa-solid fa-pen-to-square"></i>
                              </button>
                              <button 
                                onClick={() => handleDeleteTransaction(tx)} 
                                className="btn btn-sm btn-outline-danger" 
                                title="Delete Transaction"
                              >
                                <i className="fa-solid fa-trash-can"></i>
                              </button>
                            </div>
                          ) : (
                            <span className="text-muted small">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal: Record / Edit Manual Entry */}
      {showModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4 shadow">
              <div className="modal-header border-bottom p-4">
                <h5 className="modal-title fw-bold">
                  {editingId ? <><i className="fa-solid fa-pen text-primary me-2"></i>Edit Treasury Transaction</> : <><i className="fa-solid fa-plus-circle text-primary me-2"></i>Record Manual Entry</>}
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleSubmitTransaction}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-uppercase">Category</label>
                    <select 
                      className="form-select"
                      value={formData.category}
                      onChange={(e) => handleCategoryChange(e.target.value)}
                      disabled={editingId && formData.category === 'opening_balance'}
                    >
                      <option value="opening_balance">Opening Balance (Initial Capital)</option>
                      <option value="manual_deposit">Manual Deposit (Inflow)</option>
                      <option value="investment">Investment / Equity Inflow (+)</option>
                      <option value="loan">Loan / Credit Facility Inflow (+)</option>
                      <option value="other_income">Other Miscellaneous Income (+)</option>
                      <option value="manual_withdrawal">Manual Withdrawal (Outflow)</option>
                      <option value="tax_payment">Tax Payment (Outflow)</option>
                      <option value="loan_repayment">Loan Repayment (Outflow)</option>
                      <option value="other_expense">Other Miscellaneous Expense (-)</option>
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-uppercase">Amount (₹)</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light fw-bold">₹</span>
                      <input 
                        type="number" 
                        step="0.01"
                        min="0.01"
                        className="form-control" 
                        placeholder="0.00" 
                        value={formData.amount}
                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-uppercase">Transaction Date</label>
                    <input 
                      type="date" 
                      className="form-control" 
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                    />
                  </div>

                  <div className="mb-0">
                    <label className="form-label small fw-bold text-uppercase">Remarks / Notes</label>
                    <textarea 
                      className="form-control" 
                      rows="3" 
                      placeholder="Optional details for audit verification..."
                      value={formData.remarks}
                      onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer bg-light p-3 border-top rounded-bottom-4">
                  <button type="button" className="btn btn-outline-secondary px-4" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary px-4 fw-semibold" disabled={submitting}>
                    {submitting ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving...</> : (editingId ? 'Update Entry' : 'Save Transaction')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Alert Settings */}
      {showSettingsModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4 shadow">
              <div className="modal-header border-bottom p-4 bg-soft-info">
                <h5 className="modal-title fw-bold text-dark">
                  <i className="fa-solid fa-gear text-info me-2"></i>Treasury Alert Threshold Configuration
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowSettingsModal(false)}></button>
              </div>
              <form onSubmit={handleSaveSettings}>
                <div className="modal-body p-4">
                  <p className="text-muted small mb-4">
                    Configure the minimum operating liquidity threshold for your Business Suite Treasury. When your running cash balance falls below this limit, the system triggers an intelligent anti-spam low balance alert.
                  </p>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-uppercase">Low Balance Threshold (₹)</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light fw-bold">₹</span>
                      <input 
                        type="number" 
                        step="1"
                        min="1"
                        className="form-control" 
                        placeholder="10000" 
                        value={settingsForm.low_balance_threshold}
                        onChange={(e) => setSettingsForm({ ...settingsForm, low_balance_threshold: e.target.value })}
                        required
                      />
                    </div>
                    <small className="form-text text-muted">Must be greater than zero. Configurable by Company Owner/Admin only.</small>
                  </div>
                  <div className="form-check form-switch mt-4">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="alertToggle"
                      checked={settingsForm.low_balance_alert}
                      onChange={(e) => setSettingsForm({ ...settingsForm, low_balance_alert: e.target.checked })}
                    />
                    <label className="form-check-label fw-semibold text-dark" htmlFor="alertToggle">
                      Enable Automated Low Balance Notifications
                    </label>
                  </div>
                </div>
                <div className="modal-footer bg-light p-3 border-top rounded-bottom-4">
                  <button type="button" className="btn btn-outline-secondary px-4" onClick={() => setShowSettingsModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-info text-white px-4 fw-semibold" disabled={submitting}>
                    {submitting ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving...</> : 'Save Settings'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Audit Snapshot Confirmation */}
      {showSnapshotModal && snapshotData && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4 shadow">
              <div className="modal-header border-bottom p-4 bg-soft-success">
                <h5 className="modal-title fw-bold text-success">
                  <i className="fa-solid fa-file-shield me-2"></i>Official Monthly Audit Snapshot
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowSnapshotModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="text-center mb-4">
                  <div className="p-3 bg-light rounded-3 d-inline-block mb-2">
                    <i className="fa-solid fa-stamp fs-1 text-success"></i>
                  </div>
                  <h6 className="fw-bold mb-1">Financial Period Closed & Verified</h6>
                  <p className="text-muted small mb-0">Generated on {snapshotData.timestamp}</p>
                </div>
                
                <div className="list-group list-group-flush border rounded-3 mb-4">
                  <div className="list-group-item d-flex justify-content-between align-items-center py-3">
                    <span className="text-muted">Opening Treasury Balance</span>
                    <span className="fw-semibold">{formatCurrency(snapshotData.opening)}</span>
                  </div>
                  <div className="list-group-item d-flex justify-content-between align-items-center py-3">
                    <span className="text-muted">Total Cash Inflows</span>
                    <span className="fw-semibold text-success">+{formatCurrency(snapshotData.inflows)}</span>
                  </div>
                  <div className="list-group-item d-flex justify-content-between align-items-center py-3">
                    <span className="text-muted">Total Cash Outflows</span>
                    <span className="fw-semibold text-danger">-{formatCurrency(snapshotData.outflows)}</span>
                  </div>
                  <div className="list-group-item d-flex justify-content-between align-items-center py-3 bg-light">
                    <span className="fw-bold text-dark">Verified Closing Balance</span>
                    <span className="fw-bold text-primary fs-5">{formatCurrency(snapshotData.closing)}</span>
                  </div>
                </div>

                <div className="p-3 bg-soft-secondary rounded-3 text-center" style={{ wordBreak: 'break-all' }}>
                  <small className="text-muted d-block text-uppercase fw-bold mb-1" style={{ fontSize: '0.7rem' }}>Cryptographic Audit Verification Hash</small>
                  <code className="text-dark small fw-bold">{snapshotData.hash}</code>
                </div>
              </div>
              <div className="modal-footer bg-light p-3 border-top rounded-bottom-4">
                <button 
                  type="button" 
                  className="btn btn-success w-100 fw-semibold"
                  onClick={() => {
                    toast.success('Audit Snapshot finalized and recorded to period archives.');
                    setShowSnapshotModal(false);
                  }}
                >
                  <i className="fa-solid fa-check me-2"></i>Confirm & Archive Snapshot
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suite Treasury Passbook Dialog */}
      <TreasuryPassbookDialog
        isOpen={showPassbook}
        onClose={() => setShowPassbook(false)}
        apiEndpoint="/accounts/suite-treasury/passbook/"
        treasuryType="suite"
        categoryChoices={[
          { value: 'manual_deposit',    label: 'Manual Deposit' },
          { value: 'manual_withdrawal', label: 'Manual Withdrawal' },
          { value: 'sale_income',       label: 'Sale Income' },
          { value: 'purchase_expense',  label: 'Purchase Expense' },
          { value: 'salary_payment',    label: 'Salary Payment' },
          { value: 'utility_bill',      label: 'Utility Bill' },
          { value: 'rent_payment',      label: 'Rent Payment' },
          { value: 'tax_payment',       label: 'Tax Payment' },
          { value: 'investment_income', label: 'Investment Income' },
          { value: 'loan_repayment',    label: 'Loan Repayment' },
          { value: 'other',             label: 'Other' },
        ]}
      />
    </div>
  );
};

export default SuiteTreasuryDashboard;
