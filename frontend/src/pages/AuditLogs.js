import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import EmptyState from '../components/EmptyState';

const AuditLogs = () => {
  const { API_URL } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [logType, setLogType] = useState('audit'); // 'audit' or 'activity'

  useEffect(() => {
    fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logType]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const endpoint = logType === 'audit' ? 'audit-logs' : 'activity-logs';
      const res = await axios.get(`${API_URL}/accounts/${endpoint}/`);
      setLogs(res.data?.results || res.data || []);
    } catch (err) {
      console.error('Failed to load logs:', err);
      toast.error('Failed to load system logs');
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(l => {
    const term = search.toLowerCase();
    if (logType === 'audit') {
      return (
        l.action?.toLowerCase().includes(term) ||
        l.entity_type?.toLowerCase().includes(term) ||
        l.description?.toLowerCase().includes(term) ||
        l.ip_address?.toLowerCase().includes(term)
      );
    } else {
      return (
        l.action?.toLowerCase().includes(term) ||
        l.module?.toLowerCase().includes(term) ||
        l.ip_address?.toLowerCase().includes(term)
      );
    }
  });

  return (
    <div className="pb-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Audit & Activity Trails</h2>
          <p className="text-muted-premium mb-0">Monitor system security modifications, authentication metrics, and platform updates.</p>
        </div>
        <div className="btn-group rounded-pill p-1 bg-light">
          <button 
            className={`btn btn-sm rounded-pill px-3 fw-bold ${logType === 'audit' ? 'btn-primary shadow-sm' : 'btn-light text-muted'}`}
            onClick={() => setLogType('audit')}
          >
            Security Audit
          </button>
          <button 
            className={`btn btn-sm rounded-pill px-3 fw-bold ${logType === 'activity' ? 'btn-primary shadow-sm' : 'btn-light text-muted'}`}
            onClick={() => setLogType('activity')}
          >
            User Activity
          </button>
        </div>
      </div>

      {/* Search Filter Card */}
      <div className="card premium-stat-card border-0" >
        <div className="position-relative">
          <span className="position-absolute top-50 start-0 translate-middle-y ps-3 text-muted">
            <i className="fa-solid fa-search"></i>
          </span>
          <input 
            type="text" 
            className="form-control rounded-pill ps-5" 
            placeholder="Search logs by action, IP, module description..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Main Table */}
      <div className="card premium-stat-card border-0" >
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-5 text-center text-muted">
              <EmptyState icon="fa-shield" title="No Logs Recorded" description="No activity matches your filters." />
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">Timestamp</th>
                    <th>Action</th>
                    {logType === 'audit' ? (
                      <>
                        <th>Target Model</th>
                        <th>Description</th>
                      </>
                    ) : (
                      <>
                        <th>Module</th>
                        <th>Details</th>
                      </>
                    )}
                    <th>Client IP</th>
                    <th className="pe-4">User</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="ps-4 text-muted small">{new Date(log.created_at).toLocaleString()}</td>
                      <td>
                        <span className={`badge rounded-pill px-2 py-1 ${
                          log.action?.includes('create') ? 'bg-success-subtle text-success' :
                          log.action?.includes('delete') ? 'bg-danger-subtle text-danger' :
                          log.action?.includes('block') ? 'bg-danger-subtle text-danger' :
                          log.action?.includes('update') ? 'bg-primary-subtle text-primary' :
                          'bg-secondary-subtle text-secondary'
                        }`}>
                          {log.action?.toUpperCase()}
                        </span>
                      </td>
                      {logType === 'audit' ? (
                        <>
                          <td><span className="text-dark small fw-semibold">{log.entity_type}</span></td>
                          <td>
                            <div className="text-muted small text-truncate" style={{ maxWidth: '300px' }} title={log.description}>
                              {log.description}
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td><span className="text-dark small fw-semibold text-capitalize">{log.module || '-'}</span></td>
                          <td>
                            <code className="text-muted small text-truncate d-block" style={{ maxWidth: '300px' }} title={JSON.stringify(log.details)}>
                              {JSON.stringify(log.details)}
                            </code>
                          </td>
                        </>
                      )}
                      <td><span className="text-muted small">{log.ip_address || '-'}</span></td>
                      <td className="pe-4"><span className="text-dark small fw-semibold">{log.user_email || log.user || 'System'}</span></td>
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

export default AuditLogs;
