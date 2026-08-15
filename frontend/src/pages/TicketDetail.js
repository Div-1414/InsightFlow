import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/ui/InsightDialog';
import { toastUtils as toast } from '../components/ui/InsightToast';

const TicketDetail = () => {
  const { id } = useParams();
  const { API_URL, user } = useAuth();
  const { showPrompt } = useDialog();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [newMessage, setNewMessage] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [newStatus, setNewStatus] = useState('');

  const handleAcceptResolution = async () => {
    try {
      await axios.post(`${API_URL}/support/tickets/${id}/accept_resolution/`);
      toast.success('Ticket closed successfully');
      fetchTicket();
    } catch (err) {
      toast.error('Failed to close ticket');
    }
  };

  const handleRejectResolution = async () => {
    const reason = await showPrompt({
      title: 'Reject Resolution',
      description: 'Please briefly explain why the issue is not resolved:',
      inputType: 'textarea',
      primaryLabel: 'Submit'
    });
    if (!reason) return;
    try {
      await axios.post(`${API_URL}/support/tickets/${id}/reject_resolution/`, { reason });
      toast.success('Ticket reopened');
      fetchTicket();
    } catch (err) {
      toast.error('Failed to reopen ticket');
    }
  };

  useEffect(() => {
    fetchTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function fetchTicket() {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/support/tickets/${id}/`);
      setTicket(res.data);
      setNewStatus(res.data.status);
    } catch (err) {
      toast.error('Failed to load ticket details');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    
    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/support/tickets/${id}/reply/`, {
        message: newMessage,
        is_internal: isInternal
      });
      setNewMessage('');
      setIsInternal(false);
      fetchTicket();
    } catch (err) {
      toast.error('Failed to send message');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (e) => {
    const status = e.target.value;
    setNewStatus(status);
    try {
      await axios.post(`${API_URL}/support/tickets/${id}/change_status/`, { status });
      toast.success('Status updated');
      fetchTicket();
    } catch (err) {
      toast.error('Failed to update status');
      setNewStatus(ticket?.status);
    }
  };

  if (loading) {
    return (
      <div className="container-fluid py-4 text-center">
        <div className="spinner-border text-primary mt-5"></div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="container-fluid py-4 text-center">
        <h4 className="text-muted mt-5">Ticket not found</h4>
      </div>
    );
  }

  const isPlatformOwner = user?.role === 'platform_owner';

  return (
    <div className="container-fluid py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <Link to={isPlatformOwner ? '/platform/support-tickets' : '/company/support-tickets'} className="text-decoration-none text-muted mb-2 d-inline-block">
            <i className="bi bi-arrow-left me-1"></i> Back to Tickets
          </Link>
          <h1 className="h3 mb-1 text-gray-800">#{ticket.ticket_number}: {ticket.subject}</h1>
          <p className="text-muted-premium mb-0">
            Created by {ticket.created_by?.get_full_name || ticket.created_by?.email} on {new Date(ticket.created_at).toLocaleString()}
          </p>
        </div>
        
        {isPlatformOwner && (
          <div className="d-flex align-items-center">
            <label className="me-2 fw-medium">Status:</label>
            <select className="form-select w-auto" value={newStatus} onChange={handleStatusChange}>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        )}
      </div>

      <div className="row">
        <div className="col-lg-8">
          <div className="card premium-stat-card border-0">
            <div className="card-header bg-white border-bottom p-4">
              <h5 className="mb-0">Description</h5>
            </div>
            <div className="card-body p-4">
              <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{ticket.description}</p>
            </div>
          </div>

          <h5 className="mb-3">Conversation</h5>
          
          <div className="d-flex flex-column gap-3 mb-4">
            {ticket.messages && ticket.messages.map(msg => (
              <div key={msg.id} className={`card border-0 shadow-sm ${msg.is_internal ? 'bg-warning-subtle border border-warning' : 'bg-white'}`}>
                <div className="card-body p-3">
                  <div className="d-flex justify-content-between mb-2">
                    <strong className="text-primary">{msg.sender?.get_full_name || msg.sender?.email}</strong>
                    <small className="text-muted-premium">
                      {msg.is_internal && <span className="badge bg-warning text-dark me-2">Internal Note</span>}
                      {new Date(msg.created_at).toLocaleString()}
                    </small>
                  </div>
                  <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{msg.message}</p>
                </div>
              </div>
            ))}
            
            {ticket.messages?.length === 0 && (
              <div className="text-center text-muted py-4">No messages yet.</div>
            )}
          </div>

          {ticket.status === 'resolved' && !isPlatformOwner && (
            <div className="alert alert-success d-flex flex-column align-items-center mb-4 rounded-4 shadow-sm border-0" style={{ backgroundColor: '#ecfdf5' }}>
              <div className="fs-4 mb-2">✅ Ticket Resolved</div>
              <p className="text-center mb-3 text-dark">
                The Platform Team believes your issue has been resolved.<br/>
                Are you satisfied with the provided solution?
              </p>
              <div className="d-flex gap-3">
                <button className="btn btn-success fw-medium" onClick={handleAcceptResolution}>Yes, Close Ticket</button>
                <button className="btn btn-outline-danger fw-medium" onClick={handleRejectResolution}>No, Reopen Ticket</button>
              </div>
            </div>
          )}

          {ticket.status === 'closed' && (
            <div className="alert alert-secondary d-flex flex-column align-items-center mb-4 rounded-4 shadow-sm border-0">
              <div className="fs-4 mb-2">🔒 Ticket Closed</div>
              <p className="text-center mb-0 text-dark">
                This support request has been closed.<br/>
                If you require further assistance, please create a new support ticket.
              </p>
            </div>
          )}

          {ticket.status !== 'closed' && (
          <div className="card premium-stat-card border-0">
            <div className="card-body p-4">
              <h6 className="mb-3">Reply</h6>
              <form onSubmit={handleSendMessage}>
                <textarea 
                  className="form-control mb-3" 
                  rows="4" 
                  placeholder="Type your message here..."
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  required
                ></textarea>
                
                <div className="d-flex justify-content-between align-items-center">
                  {isPlatformOwner ? (
                    <div className="form-check">
                      <input 
                        className="form-check-input" 
                        type="checkbox" 
                        id="internalNote" 
                        checked={isInternal}
                        onChange={e => setIsInternal(e.target.checked)}
                      />
                      <label className="form-check-label text-muted" htmlFor="internalNote">
                        Internal Note (Hidden from company)
                      </label>
                    </div>
                  ) : <div></div>}
                  
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Sending...' : 'Send Message'}
                  </button>
                </div>
              </form>
            </div>
          </div>
          )}
        </div>

        <div className="col-lg-4">
          <div className="card premium-stat-card border-0">
            <div className="card-header bg-white border-bottom p-4">
              <h5 className="mb-0">Ticket Details</h5>
            </div>
            <div className="card-body p-4">
              <div className="mb-3">
                <small className="text-muted d-block">Status</small>
                <span className={`badge rounded-pill bg-${ticket.status === 'open' ? 'warning' : ticket.status === 'resolved' ? 'success' : 'secondary'}`}>
                  {ticket.status.toUpperCase()}
                </span>
              </div>
              <div className="mb-3">
                <small className="text-muted d-block">Priority</small>
                <span className={`badge rounded-pill bg-${ticket.priority === 'critical' ? 'danger' : ticket.priority === 'high' ? 'warning' : 'primary'}`}>
                  {ticket.priority.toUpperCase()}
                </span>
              </div>
              <div className="mb-3">
                <small className="text-muted d-block">Category</small>
                <span className="fw-medium">{ticket.category.replace('_', ' ').toUpperCase()}</span>
              </div>
              {isPlatformOwner && (
                <div className="mb-3">
                  <small className="text-muted d-block">Company</small>
                  <span className="fw-medium">{ticket.company?.name || 'Unknown'}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketDetail;
