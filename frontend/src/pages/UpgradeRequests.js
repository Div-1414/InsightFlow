import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import EmptyState from '../components/EmptyState';

const UpgradeRequests = () => {
  const { API_URL } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('pending');

  useEffect(() => {
    fetchUpgradeRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchUpgradeRequests = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/accounts/upgrade-requests/`);
      setRequests(response.data?.results || response.data || []);
    } catch (error) {
      console.error('Failed to load upgrade requests:', error);
      toast.error('Failed to load upgrade requests');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, action) => {
    setProcessingId(id);
    try {
      await axios.post(`${API_URL}/accounts/upgrade-requests/${id}/${action}/`);
      toast.success(`Upgrade request successfully ${action}d!`);
      fetchUpgradeRequests();
    } catch (error) {
      toast.error(error.response?.data?.detail || `Failed to ${action} request`);
    } finally {
      setProcessingId(null);
    }
  };

  const filteredRequests = requests.filter(req => {
    if (statusFilter === 'all') return true;
    return req.status === statusFilter;
  });

  const getStatusBadge = (status) => {
    const styles = {
      approved: 'bg-success text-white',
      rejected: 'bg-danger text-white',
      pending: 'bg-warning text-dark',
    };
    return <span className={`badge px-3 py-2 rounded-pill small ${styles[status] || 'bg-light text-dark'}`}>{status?.toUpperCase()}</span>;
  };

  return (
    <div className="pb-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Upgrade Requests</h2>
          <p className="text-muted-premium mb-0">Review and manage company subscription upgrade requests.</p>
        </div>
        <div className="btn-group rounded-pill p-1 bg-light">
          <button 
            className={`btn btn-sm rounded-pill px-3 ${statusFilter === 'pending' ? 'btn-primary shadow-sm' : 'btn-light text-muted'}`}
            onClick={() => setStatusFilter('pending')}
          >
            Pending
          </button>
          <button 
            className={`btn btn-sm rounded-pill px-3 ${statusFilter === 'approved' ? 'btn-primary shadow-sm' : 'btn-light text-muted'}`}
            onClick={() => setStatusFilter('approved')}
          >
            Approved
          </button>
          <button 
            className={`btn btn-sm rounded-pill px-3 ${statusFilter === 'rejected' ? 'btn-primary shadow-sm' : 'btn-light text-muted'}`}
            onClick={() => setStatusFilter('rejected')}
          >
            Rejected
          </button>
          <button 
            className={`btn btn-sm rounded-pill px-3 ${statusFilter === 'all' ? 'btn-primary shadow-sm' : 'btn-light text-muted'}`}
            onClick={() => setStatusFilter('all')}
          >
            All
          </button>
        </div>
      </div>

      {/* Main Request Grid/List */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading requests...</span>
          </div>
          <p className="mt-2 text-muted">Retrieving pending requests...</p>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="card premium-stat-card border-0" >
          <EmptyState 
            icon="fa-envelope-open" 
            title={`No ${statusFilter === 'all' ? '' : statusFilter} requests`} 
            description={`There are currently no upgrade requests matching the "${statusFilter}" state.`} 
          />
        </div>
      ) : (
        <div className="row g-3">
          {filteredRequests.map((req) => (
            <div className="col-12" key={req.id}>
              <div className="card premium-stat-card border-0" >
                <div className="card-body p-4">
                  <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
                    <div>
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <h5 className="fw-bold mb-0 text-dark">{req.company_name || 'Customer Company'}</h5>
                        <span className="text-muted small">• ID: {req.company?.substring(0, 8)}...</span>
                      </div>
                      
                      <div className="d-flex flex-wrap gap-x-4 gap-y-1 text-muted small mb-3">
                        <div className="me-3">
                          <i className="fa-solid fa-arrow-up text-success me-1"></i>
                          Requested: <span className="fw-semibold text-dark">{req.requested_plan_name || 'Pricing Plan'}</span>
                        </div>
                        <div>
                          <i className="fa-solid fa-clock me-1"></i>
                          Submitted: {new Date(req.created_at).toLocaleString()}
                        </div>
                      </div>

                      {req.reason && (
                        <div className="p-3 bg-light rounded-3 small text-muted border-start border-primary border-3" style={{ maxWidth: '600px' }}>
                          <strong>Notes: </strong>"{req.reason}"
                        </div>
                      )}
                    </div>

                    <div className="d-flex align-items-center gap-2 ms-md-auto">
                      {req.status === 'pending' ? (
                        <>
                          <button 
                            className="btn btn-success rounded-pill fw-bold px-4" 
                            disabled={processingId !== null}
                            onClick={() => handleAction(req.id, 'approve')}
                          >
                            {processingId === req.id ? (
                              <span className="spinner-border spinner-border-sm me-1" role="status"></span>
                            ) : (
                              <i className="fa-solid fa-check me-2"></i>
                            )}
                            Approve
                          </button>
                          <button 
                            className="btn btn-outline-danger rounded-pill fw-bold px-4" 
                            disabled={processingId !== null}
                            onClick={() => handleAction(req.id, 'reject')}
                          >
                            <i className="fa-solid fa-xmark me-2"></i> Reject
                          </button>
                        </>
                      ) : (
                        getStatusBadge(req.status)
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UpgradeRequests;
