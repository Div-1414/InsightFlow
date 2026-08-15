import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import EmptyState from '../components/EmptyState';

const SupportPage = () => {
  const { API_URL } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Filter states
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  // Action dialog states
  const [resolvingTicket, setResolvingTicket] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/accounts/support-requests/`);
      setTickets(res.data?.results || res.data || []);
    } catch (err) {
      console.error('Failed to load tickets:', err);
      toast.error('Failed to load support tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!resolvingTicket) return;
    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/accounts/support-requests/${resolvingTicket.id}/resolve/`, {
        resolution_notes: resolutionNotes
      });
      toast.success('Ticket marked as resolved');
      setResolvingTicket(null);
      setResolutionNotes('');
      fetchTickets();
    } catch (err) {
      toast.error('Failed to resolve support ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const getPriorityBadge = (priority) => {
    const styles = {
      critical: 'bg-danger text-white',
      high: 'bg-orange text-white',
      medium: 'bg-primary text-white',
      low: 'bg-secondary text-white'
    };
    const styleMap = {
      orange: { backgroundColor: '#F97316' }
    };
    const styleClass = styles[priority] || 'bg-light text-dark';
    const isOrange = styleClass.includes('bg-orange');
    return (
      <span 
        className={`badge px-2 py-1 rounded-pill small ${isOrange ? 'text-white' : styleClass}`}
        style={isOrange ? styleMap.orange : {}}
      >
        {priority?.toUpperCase()}
      </span>
    );
  };

  const getStatusBadge = (status) => {
    const styles = {
      open: 'bg-warning-subtle text-warning border border-warning',
      in_progress: 'bg-primary-subtle text-primary border border-primary',
      resolved: 'bg-success-subtle text-success border border-success',
      closed: 'bg-light text-muted border border-light'
    };
    return <span className={`badge px-2 py-1 rounded-pill small ${styles[status] || 'bg-light text-dark'}`}>{status?.toUpperCase()}</span>;
  };

  const filteredTickets = tickets.filter(t => {
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
    const matchesSearch = 
      t.subject?.toLowerCase().includes(search.toLowerCase()) ||
      t.email?.toLowerCase().includes(search.toLowerCase()) ||
      t.company_name?.toLowerCase().includes(search.toLowerCase()) ||
      t.message?.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesPriority && matchesSearch;
  });

  return (
    <div className="pb-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Support Dashboard</h2>
          <p className="text-muted-premium mb-0">Manage customer issues, resolve tickets, and review system requests.</p>
        </div>
      </div>

      {/* Filters Card */}
      <div className="card premium-stat-card border-0" >
        <div className="row g-3">
          <div className="col-md-3">
            <label className="form-label fw-bold small text-muted">STATUS FILTER</label>
            <select className="form-select rounded-pill" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label fw-bold small text-muted">PRIORITY FILTER</label>
            <select className="form-select rounded-pill" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
              <option value="all">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div className="col-md-6 d-flex flex-column justify-content-end">
            <label className="form-label fw-bold small text-muted">SEARCH</label>
            <div className="position-relative">
              <span className="position-absolute top-50 start-0 translate-middle-y ps-3 text-muted">
                <i className="fa-solid fa-search"></i>
              </span>
              <input 
                type="text" 
                className="form-control rounded-pill ps-5" 
                placeholder="Search by email, subject, company..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      {loading ? (
        <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
      ) : filteredTickets.length === 0 ? (
        <div className="card premium-stat-card border-0" >
          <EmptyState icon="fa-ticket" title="No Support Tickets" description="No support tickets are matching the selected filter criteria." />
        </div>
      ) : (
        <div className="row g-3">
          {filteredTickets.map((ticket) => (
            <div className="col-12" key={ticket.id}>
              <div className="card premium-stat-card border-0" >
                <div className="card-body p-4">
                  <div className="d-flex flex-column flex-md-row justify-content-between align-items-start gap-3">
                    <div className="flex-grow-1">
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                        <span className="fw-bold fs-5 text-dark">{ticket.subject}</span>
                        {getPriorityBadge(ticket.priority)}
                        {getStatusBadge(ticket.status)}
                      </div>
                      
                      <div className="d-flex flex-wrap gap-x-4 gap-y-1 text-muted small mb-3">
                        <div>
                          <i className="fa-solid fa-building me-1"></i>
                          Company: <span className="fw-semibold text-dark">{ticket.company_name || 'N/A'}</span>
                        </div>
                        <div>
                          <i className="fa-solid fa-envelope me-1"></i>
                          From: <span className="fw-semibold text-dark">{ticket.email}</span>
                        </div>
                        <div>
                          <i className="fa-solid fa-clock me-1"></i>
                          Created: {new Date(ticket.created_at).toLocaleString()}
                        </div>
                      </div>

                      <div className="p-3 bg-light rounded-3 small text-muted border-start border-3" style={{ borderColor: '#e2e8f0' }}>
                        {ticket.message}
                      </div>

                      {ticket.status === 'resolved' && ticket.resolution_notes && (
                        <div className="mt-3 p-3 bg-success-subtle rounded-3 small text-success border-start border-success border-3">
                          <strong>Resolution Notes:</strong> "{ticket.resolution_notes}"
                          <div className="text-muted small mt-1">Resolved at: {new Date(ticket.resolved_at).toLocaleString()}</div>
                        </div>
                      )}
                    </div>

                    <div className="d-flex flex-row flex-md-column gap-2 ms-md-auto self-stretch justify-content-end align-items-md-end">
                      {ticket.status !== 'resolved' && ticket.status !== 'closed' && (
                        <button 
                          className="btn btn-success rounded-pill fw-bold px-4"
                          onClick={() => { setResolvingTicket(ticket); setResolutionNotes(''); }}
                        >
                          <i className="fa-solid fa-check me-2"></i> Resolve
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resolve Ticket Modal */}
      {resolvingTicket && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '24px' }}>
              <div className="modal-header border-0 pb-0">
                <h5 className="fw-bold mb-0">Resolve Support Ticket</h5>
                <button type="button" className="btn-close" onClick={() => setResolvingTicket(null)}></button>
              </div>
              <form onSubmit={handleResolveSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-bold">Ticket Subject</label>
                    <input className="form-control" value={resolvingTicket.subject} disabled />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-bold">Resolution Notes</label>
                    <textarea 
                      className="form-control" 
                      rows="4" 
                      placeholder="Detail how the issue was resolved or write reply notes..."
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      required
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer border-0 pt-0">
                  <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setResolvingTicket(null)}>Cancel</button>
                  <button type="submit" className="btn btn-success rounded-pill px-4 fw-bold" disabled={submitting}>
                    {submitting ? 'Resolving...' : 'Confirm Resolve'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupportPage;
