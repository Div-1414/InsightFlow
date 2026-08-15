import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const PlatformSubscriptionApproval = () => {
    const { API_URL } = useAuth();
    const [upgrades, setUpgrades] = useState([]);
    const [trials, setTrials] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [upgRes, triRes] = await Promise.all([
                axios.get(`${API_URL}/accounts/upgrade-requests/?status=pending`),
                axios.get(`${API_URL}/accounts/trial-extensions/?status=pending`)
            ]);
            setUpgrades(upgRes.data.results || upgRes.data);
            setTrials(triRes.data.results || triRes.data);
            setLoading(false);
        } catch (error) {
            toast.error("Failed to load requests");
            setLoading(false);
        }
    };

    const handleAction = async (type, id, action) => {
        try {
            const endpoint = type === 'upgrade' ? 'upgrade-requests' : 'trial-extensions';
            await axios.post(`${API_URL}/accounts/${endpoint}/${id}/${action}/`, { internal_notes: 'Approved via dashboard' });
            toast.success(`Request ${action}d successfully`);
            fetchData();
        } catch (err) {
            toast.error(`Failed to ${action} request`);
        }
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div className="container-fluid py-4">
            <h1 className="h3 mb-4 text-gray-800">Subscription Approvals</h1>

            <div className="row">
                <div className="col-12 mb-4">
                    <div className="card premium-stat-card border-0">
                        <div className="card-header bg-white"><h5 className="mb-0">Pending Upgrade Requests</h5></div>
                        <div className="list-group list-group-flush">
                            {upgrades.length === 0 && <div className="p-3 text-muted">No pending upgrade requests.</div>}
                            {upgrades.map(req => (
                                <div key={req.id} className="list-group-item d-flex justify-content-between align-items-center">
                                    <div>
                                        <strong>{req.company_name}</strong> requests upgrade to {req.requested_plan_name}
                                        <br/><small className="text-muted-premium">Reason: {req.reason}</small>
                                    </div>
                                    <div>
                                        <button className="btn btn-sm btn-success me-2" onClick={() => handleAction('upgrade', req.id, 'approve')}>Approve</button>
                                        <button className="btn btn-sm btn-danger" onClick={() => handleAction('upgrade', req.id, 'reject')}>Reject</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="col-12 mb-4">
                    <div className="card premium-stat-card border-0">
                        <div className="card-header bg-white"><h5 className="mb-0">Pending Trial Extensions</h5></div>
                        <div className="list-group list-group-flush">
                            {trials.length === 0 && <div className="p-3 text-muted">No pending trial extensions.</div>}
                            {trials.map(req => (
                                <div key={req.id} className="list-group-item d-flex justify-content-between align-items-center">
                                    <div>
                                        <strong>{req.company_name}</strong> requests {req.extension_days_requested} days extension
                                        <br/><small className="text-muted-premium">Reason: {req.reason}</small>
                                    </div>
                                    <div>
                                        <button className="btn btn-sm btn-success me-2" onClick={() => handleAction('trial', req.id, 'approve')}>Approve</button>
                                        <button className="btn btn-sm btn-danger" onClick={() => handleAction('trial', req.id, 'reject')}>Reject</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PlatformSubscriptionApproval;
