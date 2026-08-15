import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import EmptyState from '../components/EmptyState';

const EmailLogs = () => {
  const { API_URL } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    fetchEmailLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchEmailLogs = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/emails/email-logs/`);
      setLogs(res.data?.results || res.data || []);
    } catch (err) {
      console.error('Failed to load email logs:', err);
      toast.error('Failed to load email logs');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      sent: 'bg-success text-white',
      pending: 'bg-warning text-dark',
      failed: 'bg-danger text-white'
    };
    return <span className={`badge px-2 py-1 rounded-pill small ${styles[status] || 'bg-light text-dark'}`}>{status?.toUpperCase()}</span>;
  };

  const filteredLogs = logs.filter(l => {
    const matchesStatus = statusFilter === 'all' || l.status === statusFilter;
    const matchesSearch = 
      l.recipient?.toLowerCase().includes(search.toLowerCase()) ||
      l.subject?.toLowerCase().includes(search.toLowerCase()) ||
      l.email_type?.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="pb-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Email Transmission Logs</h2>
          <p className="text-muted-premium mb-0">Track all transactional notifications and support correspondence sent to customers.</p>
        </div>
      </div>

      {/* Filter Card */}
      <div className="card premium-stat-card border-0" >
        <div className="row g-3">
          <div className="col-md-3">
            <select className="form-select rounded-pill" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="sent">Sent</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div className="col-md-9">
            <div className="position-relative">
              <span className="position-absolute top-50 start-0 translate-middle-y ps-3 text-muted">
                <i className="fa-solid fa-search"></i>
              </span>
              <input 
                type="text" 
                className="form-control rounded-pill ps-5" 
                placeholder="Search by recipient email, subject template..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="card premium-stat-card border-0" >
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-5 text-center">
              <EmptyState icon="fa-envelope" title="No Email Logs" description="No email logs found matching your filters." />
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">Sent At</th>
                    <th>Template Type</th>
                    <th>To Address</th>
                    <th>Subject</th>
                    <th>Status</th>
                    <th className="pe-4">Actions/Error Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="ps-4 text-muted small">{new Date(log.sent_at).toLocaleString()}</td>
                      <td><span className="text-dark small fw-semibold text-capitalize">{log.email_type?.replace('_', ' ')}</span></td>
                      <td><span className="text-dark small fw-semibold">{log.recipient}</span></td>
                      <td>
                        <div className="text-dark small text-truncate" style={{ maxWidth: '280px' }} title={log.subject}>
                          {log.subject}
                        </div>
                      </td>
                      <td>{getStatusBadge(log.status)}</td>
                      <td className="pe-4">
                        {log.error_message ? (
                          <span className="text-danger small text-break" style={{ fontSize: '11px' }}>
                            <i className="fa-solid fa-warning me-1"></i> {log.error_message}
                          </span>
                        ) : (
                          <span className="text-muted small">Success</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmailLogs;
