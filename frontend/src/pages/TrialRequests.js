import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import EmptyState from '../components/EmptyState';

const TrialRequests = () => {
  const { API_URL } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('pending');

  useEffect(() => {
    fetchTrialRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTrialRequests = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/accounts/trial-requests/`);
      setRequests(res.data?.results || res.data || []);
    } catch (err) {
      console.error('Failed to load trial requests:', err);
      toast.error('Failed to load trial requests');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, action) => {
    setProcessingId(id);
    try {
      await axios.post(`${API_URL}/accounts/trial-requests/${id}/${action}/`);
      toast.success(`Trial request successfully ${action}d!`);
      fetchTrialRequests();
    } catch (err) {
      toast.error(`Failed to ${action} request`);
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      approved: 'bg-success text-white',
      rejected: 'bg-danger text-white',
      pending: 'bg-warning text-dark'
    };
    return <span className={`badge px-2 py-1 rounded-pill small ${styles[status] || 'bg-light text-dark'}`}>{status?.toUpperCase()}</span>;
  };

  const filteredRequests = requests.filter(req => {
    if (statusFilter === 'all') return true;
    return req.status === statusFilter;
  });

  return (
    <div className="pb-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Trial Signups & Requests</h2>
          <p className="text-muted-premium mb-0">Review signup requests and approve 14-day evaluation accounts.</p>
        </div>
        <div className="btn-group rounded-pill p-1 bg-light">
          <button 
            className={`btn btn-sm rounded-pill px-3 fw-bold ${statusFilter === 'pending' ? 'btn-primary shadow-sm' : 'btn-light text-muted'}`}
            onClick={() => setStatusFilter('pending')}
          >
            Pending
          </button>
          <button 
            className={`btn btn-sm rounded-pill px-3 fw-bold ${statusFilter === 'approved' ? 'btn-primary shadow-sm' : 'btn-light text-muted'}`}
            onClick={() => setStatusFilter('approved')}
          >
            Approved
          </button>
          <button 
            className={`btn btn-sm rounded-pill px-3 fw-bold ${statusFilter === 'rejected' ? 'btn-primary shadow-sm' : 'btn-light text-muted'}`}
            onClick={() => setStatusFilter('rejected')}
          >
            Rejected
          </button>
          <button 
            className={`btn btn-sm rounded-pill px-3 fw-bold ${statusFilter === 'all' ? 'btn-primary shadow-sm' : 'btn-light text-muted'}`}
            onClick={() => setStatusFilter('all')}
          >
            All
          </button>
        </div>
      </div>

      {/* Grid view */}
      {loading ? (
        <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
      ) : filteredRequests.length === 0 ? (
        <div className="card premium-stat-card border-0" >
          <EmptyState icon="fa-clock" title={`No ${statusFilter === 'all' ? '' : statusFilter} requests`} description="No registration details match this selection." />
        </div>
      ) : (
        <div className="row g-3">
          {filteredRequests.map((req) => (
            <div className="col-12" key={req.id}>
              <div className="card premium-stat-card border-0" >
                <div className="card-body p-4">
                  <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
                    <div>
                      <h5 className="fw-bold mb-1 text-dark">{req.company_name}</h5>
                      
                      <div className="d-flex flex-wrap gap-x-4 gap-y-1 text-muted small mb-2">
                        <div>
                          <i className="fa-solid fa-user me-1"></i>
                          Admin: <span className="fw-semibold text-dark">{req.contact_person}</span>
                        </div>
                        <div>
                          <i className="fa-solid fa-envelope me-1"></i>
                          Email: <span className="fw-semibold text-dark">{req.email}</span>
                        </div>
                        <div>
                          <i className="fa-solid fa-phone me-1"></i>
                          Phone: <span className="fw-semibold text-dark">{req.phone || '-'}</span>
                        </div>
                      </div>
                      
                      <div className="text-muted small">
                        <i className="fa-solid fa-clock me-1"></i>
                        Submitted: {new Date(req.created_at).toLocaleString()}
                      </div>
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

export default TrialRequests;
