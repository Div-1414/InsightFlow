import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import StatCard from '../components/StatCard';
import { useDialog } from '../components/ui/InsightDialog';

const CompanySubscription = () => {
  const { API_URL } = useAuth();
  const { showWarning } = useDialog();
  const [subscription, setSubscription] = useState(null);
  const [plans, setPlans] = useState([]);
  const [upgradeRequests, setUpgradeRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetchSubscriptionData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSubscriptionData = async () => {
    try {
      const [subRes, plansRes, reqsRes] = await Promise.all([
        axios.get(`${API_URL}/accounts/subscriptions/me/`).catch(() => axios.get(`${API_URL}/accounts/subscriptions/`)),
        axios.get(`${API_URL}/accounts/pricing-plans/`),
        axios.get(`${API_URL}/accounts/upgrade-requests/`),
      ]);

      // Handle both list and single object responses for subscription
      const subData = Array.isArray(subRes.data) ? subRes.data[0] : (subRes.data?.results?.[0] || subRes.data);
      setSubscription(subData);
      setPlans(plansRes.data?.results || plansRes.data || []);
      setUpgradeRequests(reqsRes.data?.results || reqsRes.data || []);
      
      if (plansRes.data?.results?.length > 0 || plansRes.data?.length > 0) {
        const availablePlans = plansRes.data?.results || plansRes.data;
        const currentPlanId = subData?.plan;
        // Default select to the first plan that is NOT the current plan
        const nextPlan = availablePlans.find(p => p.id !== currentPlanId);
        if (nextPlan) {
          setSelectedPlan(nextPlan.id);
        }
      }
    } catch (error) {
      console.error('Failed to fetch subscription data:', error);
      toast.error('Failed to load subscription details');
    } finally {
      setLoading(false);
    }
  };

  const handleUpgradeSubmit = async (e) => {
    e.preventDefault();
    
    // Prevent duplicate requests
    const hasPending = upgradeRequests.some(r => r.status === 'pending' || r.status === 'under_review');
    if (hasPending) {
      showWarning({
        title: "Upgrade Request Already Submitted",
        description: "Your company already has a pending upgrade request.\n\nPlease wait until it has been reviewed by the Platform Owner before submitting another request.",
      });
      return;
    }
    
    if (!selectedPlan) {
      toast.error('Please select a pricing plan');
      return;
    }
    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/accounts/upgrade-requests/`, {
        requested_plan: selectedPlan,
        reason: notes,
      });
      toast.success('Upgrade request submitted successfully!');
      setNotes('');
      fetchSubscriptionData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit upgrade request');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-success text-white',
      trial: 'bg-warning text-dark',
      expired: 'bg-danger text-white',
      suspended: 'bg-secondary text-white',
    };
    return <span className={`badge px-3 py-2 rounded-pill ${styles[status] || 'bg-light text-dark'}`}>{status?.toUpperCase() || 'UNKNOWN'}</span>;
  };

  

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3 text-muted">Retrieving subscription status...</p>
      </div>
    );
  }

  const currentPlanObj = plans.find(p => p.id === subscription?.plan);
  const isHighestPlan = currentPlanObj?.slug === 'business_suite' && !subscription?.is_trial;

  return (
    <div className="pb-5">
      {/* Header */}
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Subscription & Billing</h2>
        <p className="text-muted-premium">Monitor your pricing plan, verify active capabilities, and request upgrades.</p>
      </div>

      {/* Overview Cards */}
      <div className="row g-3 mb-5">
        <div className="col-md-3">
          <div className="card premium-stat-card border-0" >
            <div className="card-body d-flex flex-column justify-content-between">
              <div>
                <span className="text-muted small fw-bold uppercase">CURRENT PLAN</span>
                <h3 className="fw-bold mt-2 mb-0" style={{ color: '#1e293b' }}>
                  {subscription?.plan_name || 'No Active Plan'}
                </h3>
              </div>
              <div className="mt-3">
                {getStatusBadge(subscription?.status)}
              </div>
            </div>
          </div>
        </div>

        <StatCard
          title="Monthly Cost"
          value={subscription?.final_amount ? `₹${subscription.final_amount}` : '₹0'}
          icon="fa-indian-rupee-sign"
          color="#10B981"
          bgColor="#D1FAE5"
        />

        <div className="col-md-3">
          <div className="card premium-stat-card border-0" >
            <div className="card-body">
              <span className="text-muted small fw-bold uppercase">EXPIRATION DATE</span>
              <h4 className="fw-bold mt-2" style={{ color: '#ef4444' }}>
                {subscription?.end_date ? new Date(subscription.end_date).toLocaleDateString() : 'Never'}
              </h4>
              <span className="text-muted small">
                {subscription?.billing_cycle ? `${subscription.billing_cycle} billing cycle` : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card premium-stat-card border-0" >
            <div className="card-body">
              <span className="text-muted small fw-bold uppercase">FEATURES UNLOCKED</span>
              <div className="d-flex flex-column gap-1 mt-2">
                <div className="d-flex align-items-center gap-2 small">
                  <i className={`fa-solid ${subscription?.can_access_inventory ? 'fa-circle-check text-success' : 'fa-circle-xmark text-muted'}`}></i>
                  <span>Inventory Management</span>
                </div>
                <div className="d-flex align-items-center gap-2 small">
                  <i className={`fa-solid ${subscription?.can_access_analytics ? 'fa-circle-check text-success' : 'fa-circle-xmark text-muted'}`}></i>
                  <span>Analytics & AI Insights</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Request Upgrade Form */}
        <div className="col-lg-5">
          {isHighestPlan ? (
            <div className="card border-0" style={{ borderRadius: "16px", background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)", boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)" }}>
              <div className="card-body p-5 text-center">
                <div className="mb-4 d-inline-flex align-items-center justify-content-center" style={{ width: "64px", height: "64px", borderRadius: "50%", background: "#FEF3C7", color: "#D97706" }}>
                  <i className="fa-solid fa-trophy fs-3"></i>
                </div>
                <h4 className="fw-bold mb-3" style={{ color: "#1e293b" }}>Already Using the Highest Plan</h4>
                <p className="text-muted mb-0" style={{ fontSize: "0.95rem", lineHeight: "1.6" }}>
                  Your company is currently subscribed to InsightFlow Business Suite, which includes every premium feature available. No further upgrades are currently available.
                </p>
              </div>
            </div>
          ) : (
          <div className="card premium-stat-card border-0" >
            <div className="card-header bg-white border-0 py-3" style={{ borderRadius: '20px 20px 0 0' }}>
              <h5 className="fw-bold mb-0"><i className="fa-solid fa-arrow-up-from-bracket me-2 text-primary"></i>Request Plan Upgrade</h5>
            </div>
            <div className="card-body p-4">
              <form onSubmit={handleUpgradeSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Select Target Plan</label>
                  <select 
                    className="form-select" 
                    value={selectedPlan}
                    onChange={(e) => setSelectedPlan(e.target.value)}
                    required
                  >
                    <option value="">-- Choose pricing plan --</option>
                    {plans.filter(p => p.id !== subscription?.plan).map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} (₹{plan.price_monthly}/mo)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Upgrade Notes / Reason</label>
                  <textarea 
                    className="form-control" 
                    rows="3" 
                    placeholder="Provide any context or promo codes for this upgrade request..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  ></textarea>
                </div>
                <button 
                  type="submit" 
                  className="btn btn-primary w-100 rounded-pill fw-bold"
                  disabled={submitting || !selectedPlan}
                >
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-paper-plane me-2"></i>Submit Request
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
          )}
        </div>

        {/* Upgrade Requests History */}
        <div className="col-lg-7">
          <div className="card premium-stat-card border-0" >
            <div className="card-header bg-white border-0 py-3" style={{ borderRadius: '20px 20px 0 0' }}>
              <h5 className="fw-bold mb-0"><i className="fa-solid fa-history me-2 text-primary"></i>Upgrade Requests Log</h5>
            </div>
            <div className="card-body p-4">
              {upgradeRequests.length === 0 ? (
                <div className="text-center py-4 text-muted">
                  <i className="fa-solid fa-folder-open fs-2 mb-2 text-light"></i>
                  <p className="small mb-0">No past upgrade requests submitted.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Requested Plan</th>
                        <th>Notes</th>
                        <th>Status</th>
                        <th>Submitted At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {upgradeRequests.map((req) => (
                        <tr key={req.id}>
                          <td><span className="fw-semibold">{req.requested_plan_name || 'Pricing Plan'}</span></td>
                          <td>
                            <div className="text-muted small text-truncate" style={{ maxWidth: '180px' }} title={req.reason}>
                              {req.reason || '-'}
                            </div>
                          </td>
                          <td>
                            <span className={`badge px-2 py-1 rounded-pill ${
                              req.status === 'approved' ? 'bg-success-subtle text-success' :
                              req.status === 'rejected' ? 'bg-danger-subtle text-danger' :
                              'bg-warning-subtle text-warning'
                            }`}>
                              {req.status?.toUpperCase()}
                            </span>
                          </td>
                          <td><span className="text-muted small">{new Date(req.created_at).toLocaleDateString()}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanySubscription;
