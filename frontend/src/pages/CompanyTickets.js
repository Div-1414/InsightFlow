import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';

const CompanyTickets = () => {
  const { API_URL } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // New ticket modal states
  const [showModal, setShowModal] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('technical');
  const [priority, setPriority] = useState('low');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchTickets();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/support/tickets/`);
      setTickets(res.data?.results || res.data || []);
    } catch (err) {
      toast.error('Failed to load tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/support/tickets/`, {
        subject,
        description,
        category,
        priority
      });
      toast.success('Ticket created successfully');
      setShowModal(false);
      setSubject('');
      setDescription('');
      setCategory('technical');
      setPriority('low');
      fetchTickets();
    } catch (err) {
      toast.error('Failed to create ticket');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-fluid py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 mb-1 text-gray-800">Support Tickets</h1>
          <p className="text-muted-premium mb-0">Manage your support requests</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <i className="bi bi-plus-lg me-2"></i>New Ticket
        </button>
      </div>

      <div className="card premium-stat-card border-0">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="bg-light">
              <tr>
                <th className="border-0 px-4 py-3">Ticket #</th>
                <th className="border-0 px-4 py-3">Subject</th>
                <th className="border-0 px-4 py-3">Status</th>
                <th className="border-0 px-4 py-3">Priority</th>
                <th className="border-0 px-4 py-3">Last Updated</th>
                <th className="border-0 px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-5">
                    <div className="spinner-border text-primary"></div>
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-0">
                    <EmptyState 
                      icon="bi-headset" 
                      title="No Tickets Found" 
                      message="You haven't created any support tickets yet." 
                    />
                  </td>
                </tr>
              ) : (
                tickets.map(t => (
                  <tr key={t.id}>
                    <td className="px-4 py-3">#{t.ticket_number}</td>
                    <td className="px-4 py-3 fw-medium">{t.subject}</td>
                    <td className="px-4 py-3">
                      <span className={`badge rounded-pill bg-${t.status === 'open' ? 'warning' : t.status === 'resolved' ? 'success' : 'secondary'}`}>
                        {t.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge rounded-pill bg-${t.priority === 'critical' ? 'danger' : t.priority === 'high' ? 'warning' : 'primary'}`}>
                        {t.priority.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted small">
                      {new Date(t.updated_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Link to={`/company/support-tickets/${t.id}`} className="btn btn-sm btn-light">
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title">Create Support Ticket</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <div className="modal-body">
                <form onSubmit={handleCreate}>
                  <div className="mb-3">
                    <label className="form-label">Subject</label>
                    <input type="text" className="form-control" required value={subject} onChange={e => setSubject(e.target.value)} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={category} onChange={e => setCategory(e.target.value)}>
                      <option value="technical">Technical Issue</option>
                      <option value="bug">Bug Report</option>
                      <option value="billing">Billing</option>
                      <option value="subscription">Subscription</option>
                      <option value="feature">Feature Request</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Priority</label>
                    <select className="form-select" value={priority} onChange={e => setPriority(e.target.value)}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Description</label>
                    <textarea className="form-control" rows="4" required value={description} onChange={e => setDescription(e.target.value)}></textarea>
                  </div>
                  <div className="text-end">
                    <button type="button" className="btn btn-light me-2" onClick={() => setShowModal(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? 'Submitting...' : 'Create Ticket'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyTickets;
