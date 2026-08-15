import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const CompanySubscriptionManagement = () => {
    const { API_URL, user } = useAuth();
    const [subscription, setSubscription] = useState(null);
    const [history, setHistory] = useState([]);
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);

    const [showUpgradeModal, setShowUpgradeModal] = useState(false);
    const [showTrialModal, setShowTrialModal] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState('');
    const [reason, setReason] = useState('');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [subRes, histRes, planRes] = await Promise.all([
                axios.get(`${API_URL}/accounts/subscriptions/me/`),
                axios.get(`${API_URL}/accounts/subscription-history/`),
                axios.get(`${API_URL}/accounts/pricing-plans/`)
            ]);
            setSubscription(subRes.data);
            setHistory(histRes.data.results || histRes.data);
            setPlans(planRes.data.results || planRes.data);
            setLoading(false);
        } catch (error) {
            console.error(error);
            toast.error("Failed to load subscription data");
            setLoading(false);
        }
    };

    const handleUpgrade = async (e) => {
        e.preventDefault();
        try {
            await axios.post(`${API_URL}/accounts/upgrade-requests/`, {
                requested_plan: selectedPlan,
                reason
            });
            toast.success("Upgrade request submitted successfully");
            setShowUpgradeModal(false);
            fetchData();
        } catch (err) {
            toast.error("Failed to submit request");
        }
    };

    const handleTrial = async (e) => {
        e.preventDefault();
        try {
            await axios.post(`${API_URL}/accounts/trial-extensions/`, {
                reason,
                extension_days_requested: 14
            });
            toast.success("Trial extension request submitted");
            setShowTrialModal(false);
            fetchData();
        } catch (err) {
            toast.error("Failed to submit request");
        }
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div className="container-fluid py-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h1 className="h3 mb-0 text-gray-800">My Subscription</h1>
                <div>
                    {subscription?.is_trial && (
                        <button className="btn btn-outline-primary me-2" onClick={() => setShowTrialModal(true)}>
                            Request Trial Extension
                        </button>
                    )}
                    <button className="btn btn-primary" onClick={() => setShowUpgradeModal(true)}>
                        Upgrade Plan
                    </button>
                </div>
            </div>

            <div className="card shadow-sm mb-4">
                <div className="card-body">
                    <h5 className="card-title">Current Plan: {subscription?.plan?.name || 'None'}</h5>
                    <p className="mb-1"><strong>Status:</strong> {subscription?.status.toUpperCase()}</p>
                    <p className="mb-1"><strong>End Date:</strong> {new Date(subscription?.end_date).toLocaleDateString()}</p>
                    {subscription?.is_trial && <p className="text-warning fw-bold">You are currently on a trial.</p>}
                </div>
            </div>

            <h4 className="mb-3">Subscription History</h4>
            <ul className="list-group">
                {history.map(item => (
                    <li key={item.id} className="list-group-item d-flex justify-content-between">
                        <span>{item.action_display || item.action}</span>
                        <span className="text-muted-premium">{new Date(item.created_at).toLocaleDateString()}</span>
                    </li>
                ))}
            </ul>

            {/* Modals for Upgrade and Trial would go here (omitted for brevity, assume simple forms) */}
            {showUpgradeModal && (
                <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Request Upgrade</h5>
                                <button type="button" className="btn-close" onClick={() => setShowUpgradeModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                <form onSubmit={handleUpgrade}>
                                    <select className="form-select mb-3" required onChange={e => setSelectedPlan(e.target.value)}>
                                        <option value="">Select Plan</option>
                                        {plans.map(p => (
                                            <option key={p.id} value={p.id}>{p.name} - ${p.monthly_price}/mo</option>
                                        ))}
                                    </select>
                                    <textarea className="form-control mb-3" placeholder="Business Reason" required onChange={e => setReason(e.target.value)} />
                                    <button type="submit" className="btn btn-primary w-100">Submit Request</button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showTrialModal && (
                <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Request Trial Extension</h5>
                                <button type="button" className="btn-close" onClick={() => setShowTrialModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                <form onSubmit={handleTrial}>
                                    <textarea className="form-control mb-3" placeholder="Reason for extension" required onChange={e => setReason(e.target.value)} />
                                    <button type="submit" className="btn btn-primary w-100">Submit Request</button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CompanySubscriptionManagement;
