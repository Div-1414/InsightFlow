import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';

const PlatformTickets = () => {
  const { API_URL } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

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

  const filteredTickets = tickets.filter(t => {
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesSearch = 
      t.subject?.toLowerCase().includes(search.toLowerCase()) ||
      t.ticket_number?.toLowerCase().includes(search.toLowerCase()) ||
      t.company_name?.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="container-fluid py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 mb-1 text-gray-800">Support Tickets (Admin)</h1>
          <p className="text-muted-premium mb-0">Manage all company support requests</p>
        </div>
      </div>

      <div className="card premium-stat-card border-0">
        <div className="card-header bg-white border-bottom p-4">
          <div className="row g-3">
            <div className="col-md-6">
              <input 
                type="text" 
                className="form-control bg-light border-0" 
                placeholder="Search tickets, companies..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="col-md-6 text-md-end">
              <select className="form-select w-auto d-inline-block bg-light border-0" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="bg-light">
              <tr>
                <th className="border-0 px-4 py-3">Ticket #</th>
                <th className="border-0 px-4 py-3">Company</th>
                <th className="border-0 px-4 py-3">Subject</th>
                <th className="border-0 px-4 py-3">Status</th>
                <th className="border-0 px-4 py-3">Priority</th>
                <th className="border-0 px-4 py-3">Assigned To</th>
                <th className="border-0 px-4 py-3">Created</th>
                <th className="border-0 px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-5">
                    <div className="spinner-border text-primary"></div>
                  </td>
                </tr>
              ) : filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-0">
                    <EmptyState 
                      icon="bi-headset" 
                      title="No Tickets Found" 
                      message="No tickets match your filters." 
                    />
                  </td>
                </tr>
              ) : (
                filteredTickets.map(t => (
                  <tr key={t.id}>
                    <td className="px-4 py-3">#{t.ticket_number}</td>
                    <td className="px-4 py-3 fw-medium">{t.company_name}</td>
                    <td className="px-4 py-3">{t.subject}</td>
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
                    <td className="px-4 py-3 text-muted">
                      {t.assigned_to_name || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3 text-muted small">
                      {new Date(t.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Link to={`/platform/support-tickets/${t.id}`} className="btn btn-sm btn-light">
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PlatformTickets;
