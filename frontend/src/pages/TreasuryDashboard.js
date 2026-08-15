import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/ui/InsightDialog';
import { toastUtils as toast } from '../components/ui/InsightToast';
import TreasuryPassbookDialog from '../components/TreasuryPassbookDialog';

const TreasuryDashboard = () => {
  const { API_URL } = useAuth();
  const { showDanger } = useDialog();
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Modal State
  const [showModal,    setShowModal]    = useState(false);
  const [showPassbook, setShowPassbook] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    category: 'manual_deposit',
    amount: '',
    remarks: '',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchTreasuryData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryFilter, typeFilter]);

  const fetchTreasuryData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Summary
      const summaryRes = await axios.get(`${API_URL}/accounts/treasury/summary/`);
      setSummary(summaryRes.data);

      // 2. Fetch Transactions with filters
      let url = `${API_URL}/accounts/treasury/?`;
      if (categoryFilter) url += `category=${categoryFilter}&`;
      if (typeFilter) url += `transaction_type=${typeFilter}&`;
      
      const txRes = await axios.get(url);
      const txData = txRes.data?.results || txRes.data || [];
      setTransactions(txData);
    } catch (error) {
      console.error('Failed to fetch treasury data:', error);
      toast.error('Failed to load Business Treasury data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTransaction = async (e) => {
    e.preventDefault();
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('Please enter a valid positive amount');
      return;
    }

    setSubmitting(true);
    try {
      let txType = 'in';
      if (formData.category === 'manual_withdrawal') {
        txType = 'out';
      }

      await axios.post(`${API_URL}/accounts/treasury/`, {
        category: formData.category,
        transaction_type: txType,
        amount: parseFloat(formData.amount),
        remarks: formData.remarks,
        date: formData.date
      });
      toast.success('Treasury transaction recorded successfully!');
      setShowModal(false);
      setFormData({
        category: 'manual_deposit',
        amount: '',
        remarks: '',
        date: new Date().toISOString().split('T')[0]
      });
      fetchTreasuryData();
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

  const handleDeleteTransaction = async (tx) => {
    if (tx.reference_type !== 'manual') {
      toast.error('Automatic system transactions cannot be deleted manually.');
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
      await axios.delete(`${API_URL}/accounts/treasury/${tx.id}/`);
      toast.success('Transaction deleted successfully!');
      fetchTreasuryData();
    } catch (error) {
      const msg = error.response?.data?.error || 'Failed to delete transaction';
      toast.error(msg);
    }
  };

  const formatCurrency = (val) => {
    const num = parseFloat(val || 0);
    return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Filter list locally by search query if needed
  const filteredTransactions = transactions.filter(tx => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const source = (tx.transaction_source || '').toLowerCase();
    const remarks = (tx.remarks || '').toLowerCase();
    const cat = (tx.category_display || '').toLowerCase();
    return source.includes(q) || remarks.includes(q) || cat.includes(q);
  });

  const kpis = [
    { 
      title: 'Current Treasury Balance', 
      value: formatCurrency(summary?.current_balance), 
      icon: 'fa-vault', 
      color: '#0284C7', 
      desc: 'Available company funds',
      highlight: true
    },
    { 
      title: 'Total Cash In', 
      value: formatCurrency(summary?.total_cash_in), 
      icon: 'fa-arrow-trend-up', 
      color: '#10B981', 
      desc: `${summary?.total_credits_count || 0} inflow events` 
    },
    { 
      title: 'Total Cash Out', 
      value: formatCurrency(summary?.total_cash_out), 
      icon: 'fa-arrow-trend-down', 
      color: '#EF4444', 
      desc: `${summary?.total_debits_count || 0} outflow events` 
    },
    { 
      title: 'Net Cash Movement', 
      value: formatCurrency(summary?.net_movement), 
      icon: 'fa-scale-balanced', 
      color: '#8B5CF6', 
      desc: 'Inflows minus Outflows' 
    },
  ];

  const getCategoryBadge = (category, display) => {
    const styles = {
      opening_balance: { bg: '#E0F2FE', color: '#0369A1', icon: 'fa-flag-checkered' },
      sale_income: { bg: '#DCFCE7', color: '#15803D', icon: 'fa-cart-shopping' },
      manual_deposit: { bg: '#D1FAE5', color: '#047857', icon: 'fa-circle-plus' },
      purchase_expense: { bg: '#FEE2E2', color: '#B91C1C', icon: 'fa-truck-ramp-box' },
      manual_withdrawal: { bg: '#FFEDD5', color: '#C2410C', icon: 'fa-circle-minus' },
    };
    const s = styles[category] || { bg: '#F3F4F6', color: '#4B5563', icon: 'fa-tag' };
    return (
      <span className="badge d-inline-flex align-items-center px-2 py-1" style={{ backgroundColor: s.bg, color: s.color, fontWeight: '500', fontSize: '12px' }}>
        <i className={`fa-solid ${s.icon} me-1`}></i>
        {display || category}
      </span>
    );
  };

  return (
    <div className="pb-5">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <div className="d-flex align-items-center gap-2">
            <h2 className="fw-bold mb-0 text-dark">Business Treasury</h2>
            <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 px-2 py-1">
              InsightFlow Core
            </span>
          </div>
          <p className="text-muted mb-0 mt-1">
            Company's internal cash ledger for tracking available funds, operational inflows, and expenses.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button
            id="treasury-passbook-btn"
            className="btn btn-outline-primary d-flex align-items-center gap-2 fw-semibold"
            onClick={() => setShowPassbook(true)}
            style={{ borderRadius: '8px', padding: '8px 16px' }}
            title="Download Treasury Passbook PDF"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                    stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <polyline points="14,2 14,8 20,8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Passbook
          </button>
          <button
            className="btn btn-primary px-4 py-2 d-flex align-items-center gap-2 shadow-sm fw-semibold"
            onClick={() => setShowModal(true)}
            style={{ borderRadius: '8px' }}
          >
            <i className="fa-solid fa-plus"></i> Record Transaction
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="row g-3 mb-4">
        {kpis.map((kpi, index) => (
          <div className="col-xl-3 col-lg-6 col-md-6" key={index}>
            <div className={`card border-0 h-100 ${kpi.highlight ? 'shadow-sm' : ''}`} style={{ borderRadius: '12px', background: kpi.highlight ? 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)' : '#FFFFFF', border: kpi.highlight ? '1px solid #BAE6FD' : '1px solid #E5E7EB' }}>
              <div className="card-body p-3 d-flex flex-column justify-content-between">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="text-muted fw-bold text-uppercase" style={{ fontSize: '11px', letterSpacing: '0.5px' }}>{kpi.title}</span>
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px', backgroundColor: kpi.color + '15', color: kpi.color }}>
                    <i className={`fa-solid ${kpi.icon} fa-lg`}></i>
                  </div>
                </div>
                <div>
                  <h3 className="fw-bold mb-1" style={{ color: kpi.highlight ? '#0369A1' : '#1F2937', fontSize: kpi.highlight ? '24px' : '22px' }}>
                    {kpi.value}
                  </h3>
                  <span className="text-muted" style={{ fontSize: '12px' }}>{kpi.desc}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Equation Box & Summary Statistics */}
      <div className="card border-0 mb-4 shadow-sm" style={{ borderRadius: '12px', background: 'linear-gradient(90deg, #1E293B 0%, #0F172A 100%)', color: '#FFFFFF' }}>
        <div className="card-body p-4">
          <div className="row align-items-center g-3">
            <div className="col-lg-8">
              <h6 className="text-uppercase text-info mb-2 fw-semibold" style={{ fontSize: '11px', letterSpacing: '1px' }}>
                <i className="fa-solid fa-calculator me-2"></i> Treasury Audit Equation
              </h6>
              <div className="d-flex flex-wrap align-items-center gap-2 fs-6 fw-medium">
                <span className="badge bg-dark border border-secondary px-3 py-2">
                  Opening Balance: {formatCurrency(summary?.opening_balance)}
                </span>
                <span className="text-success fw-bold">+</span>
                <span className="badge bg-dark border border-secondary px-3 py-2 text-success">
                  Total Cash In: {formatCurrency(summary?.total_cash_in)}
                </span>
                <span className="text-danger fw-bold">-</span>
                <span className="badge bg-dark border border-secondary px-3 py-2 text-danger">
                  Total Cash Out: {formatCurrency(summary?.total_cash_out)}
                </span>
                <span className="text-info fw-bold">=</span>
                <span className="badge bg-primary px-3 py-2 text-white fw-bold">
                  Current Balance: {formatCurrency(summary?.current_balance)}
                </span>
              </div>
            </div>
            <div className="col-lg-4 text-lg-end border-lg-start border-secondary pt-3 pt-lg-0">
              <div className="d-flex justify-content-lg-end gap-3 text-start text-lg-end">
                <div>
                  <div className="text-muted small">Total Transactions</div>
                  <div className="fs-5 fw-bold text-white">{summary?.total_transactions_count || 0}</div>
                </div>
                <div className="border-end border-secondary"></div>
                <div>
                  <div className="text-muted small">Last Activity</div>
                  <div className="fs-5 fw-bold text-white">{summary?.last_transaction_date || 'N/A'}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card border-0 mb-4 shadow-sm" style={{ borderRadius: '12px' }}>
        <div className="card-body p-3">
          <div className="row g-2 align-items-center">
            <div className="col-md-4">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="fa-solid fa-magnifying-glass"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 bg-light"
                  placeholder="Search reference, remarks, source..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="col-md-3">
              <select 
                className="form-select bg-light"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">All Categories</option>
                <option value="opening_balance">Opening Balance</option>
                <option value="sale_income">Sale Income (Auto)</option>
                <option value="manual_deposit">Manual Deposit</option>
                <option value="purchase_expense">Purchase Expense (Auto)</option>
                <option value="manual_withdrawal">Manual Withdrawal</option>
              </select>
            </div>
            <div className="col-md-3">
              <select 
                className="form-select bg-light"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="">All Transaction Types</option>
                <option value="in">Cash In (+)</option>
                <option value="out">Cash Out (-)</option>
              </select>
            </div>
            <div className="col-md-2 text-end">
              <button 
                className="btn btn-outline-secondary w-100 d-flex align-items-center justify-content-center gap-2"
                onClick={() => { setSearchQuery(''); setCategoryFilter(''); setTypeFilter(''); }}
              >
                <i className="fa-solid fa-rotate-right"></i> Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="card border-0 shadow-sm" style={{ borderRadius: '12px' }}>
        <div className="card-header bg-white p-4 border-bottom d-flex justify-content-between align-items-center">
          <h5 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-table-list me-2 text-primary"></i> Treasury Ledger
          </h5>
          <span className="text-muted small">
            Showing {filteredTransactions.length} transaction{filteredTransactions.length !== 1 ? 's' : ''} (sorted newest first)
          </span>
        </div>
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status"></div>
              <p className="text-muted mt-2 mb-0">Loading ledger entries...</p>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="text-center py-5">
              <div className="text-muted mb-2">
                <i className="fa-solid fa-folder-open fa-3x"></i>
              </div>
              <h6 className="fw-bold text-dark">No transactions found</h6>
              <p className="text-muted small mb-3">No treasury ledger entries match your filter criteria.</p>
              <button className="btn btn-sm btn-outline-primary" onClick={() => setShowModal(true)}>
                + Record First Transaction
              </button>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-uppercase text-muted" style={{ fontSize: '11px', letterSpacing: '0.5px' }}>
                  <tr>
                    <th className="ps-4 py-3">Date</th>
                    <th className="py-3">Category</th>
                    <th className="py-3">Source / Reference</th>
                    <th className="py-3">Remarks</th>
                    <th className="py-3 text-end">Amount</th>
                    <th className="py-3 text-end">Running Balance</th>
                    <th className="py-3">Created By</th>
                    <th className="pe-4 py-3 text-center" style={{ width: '80px' }}>Action</th>
                  </tr>
                </thead>
                <tbody className="border-top-0" style={{ fontSize: '13px' }}>
                  {filteredTransactions.map((tx) => {
                    const isIn = tx.transaction_type === 'in';
                    const isManual = tx.reference_type === 'manual';
                    return (
                      <tr key={tx.id}>
                        <td className="ps-4 fw-medium text-dark">{tx.date}</td>
                        <td>{getCategoryBadge(tx.category, tx.category_display)}</td>
                        <td>
                          <div className="fw-semibold text-dark">{tx.transaction_source}</div>
                          {tx.reference_id && (
                            <span className="text-muted" style={{ fontSize: '11px' }}>
                              Ref: {tx.reference_type_display}
                            </span>
                          )}
                        </td>
                        <td className="text-muted" style={{ maxWidth: '250px' }}>
                          <div className="text-truncate" title={tx.remarks || '-'}>
                            {tx.remarks || <span className="text-muted fst-italic">No remarks</span>}
                          </div>
                        </td>
                        <td className="text-end fw-bold" style={{ color: isIn ? '#10B981' : '#EF4444' }}>
                          {isIn ? '+' : '-'}{formatCurrency(tx.amount)}
                        </td>
                        <td className="text-end fw-bold text-dark">
                          {formatCurrency(tx.running_balance)}
                        </td>
                        <td>
                          <span className="badge bg-secondary bg-opacity-10 text-secondary border px-2 py-1">
                            <i className="fa-solid fa-user me-1"></i> {tx.created_by_name}
                          </span>
                        </td>
                        <td className="pe-4 text-center">
                          {isManual ? (
                            <button 
                              className="btn btn-sm btn-outline-danger border-0 p-1"
                              title="Delete transaction"
                              onClick={() => handleDeleteTransaction(tx)}
                            >
                              <i className="fa-solid fa-trash-can"></i>
                            </button>
                          ) : (
                            <span 
                              className="text-muted p-1 d-inline-block"
                              title="System automatic transaction (Read-only)"
                              style={{ cursor: 'not-allowed' }}
                            >
                              <i className="fa-solid fa-lock text-secondary opacity-50"></i>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* New Transaction Modal */}
      {showModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow" style={{ borderRadius: '12px' }}>
              <div className="modal-header border-bottom p-4">
                <h5 className="modal-title fw-bold text-dark">
                  <i className="fa-solid fa-circle-plus text-primary me-2"></i> Record Treasury Transaction
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleCreateTransaction}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-semibold small text-muted">Transaction Category <span className="text-danger">*</span></label>
                    <select 
                      className="form-select"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      required
                    >
                      <option value="manual_deposit">Manual Deposit (Cash In +)</option>
                      <option value="manual_withdrawal">Manual Withdrawal (Cash Out -)</option>
                      <option value="opening_balance">Opening Balance (Initial Capital +)</option>
                    </select>
                    <div className="form-text small text-muted">
                      {formData.category === 'opening_balance' && "Note: Opening balance can only be configured once per company."}
                      {formData.category === 'manual_deposit' && "Records external cash injection, partner capital, or sundry income."}
                      {formData.category === 'manual_withdrawal' && "Records operational expenses, overheads, rent, or sundry deductions."}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold small text-muted">Amount (₹) <span className="text-danger">*</span></label>
                    <div className="input-group">
                      <span className="input-group-text bg-light fw-bold">₹</span>
                      <input 
                        type="number" 
                        step="0.01" 
                        min="0.01" 
                        className="form-control fw-semibold"
                        placeholder="0.00"
                        value={formData.amount}
                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold small text-muted">Date <span className="text-danger">*</span></label>
                    <input 
                      type="date" 
                      className="form-control"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                    />
                  </div>

                  <div className="mb-0">
                    <label className="form-label fw-semibold small text-muted">Remarks / Description</label>
                    <textarea 
                      className="form-control" 
                      rows="3"
                      placeholder="Enter reference note, purpose, or voucher details..."
                      value={formData.remarks}
                      onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer border-top p-3 bg-light" style={{ borderBottomLeftRadius: '12px', borderBottomRightRadius: '12px' }}>
                  <button type="button" className="btn btn-outline-secondary px-4" onClick={() => setShowModal(false)} disabled={submitting}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary px-4 fw-semibold" disabled={submitting}>
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span> Saving...
                      </>
                    ) : (
                      'Save Transaction'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Treasury Passbook Dialog */}
      <TreasuryPassbookDialog
        isOpen={showPassbook}
        onClose={() => setShowPassbook(false)}
        apiEndpoint="/accounts/treasury/passbook/"
        treasuryType="inventory"
        categoryChoices={[
          { value: 'opening_balance',   label: 'Opening Balance' },
          { value: 'sale_income',       label: 'Sale Income' },
          { value: 'manual_deposit',    label: 'Manual Deposit' },
          { value: 'purchase_expense',  label: 'Purchase Expense' },
          { value: 'manual_withdrawal', label: 'Manual Withdrawal' },
        ]}
      />
    </div>
  );
};

export default TreasuryDashboard;

