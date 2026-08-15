import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import EmptyState from '../components/EmptyState';
import { Modal, Button } from 'react-bootstrap';

const PlatformInquiries = () => {
  const { API_URL } = useAuth();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [internalNotes, setInternalNotes] = useState('');
  const [updateStatus, setUpdateStatus] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchInquiries();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchInquiries = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/website/inquiries/`);
      setInquiries(res.data?.results || res.data || []);
    } catch (err) {
      toast.error('Failed to load inquiries');
    } finally {
      setLoading(false);
    }
  };

  const handleManage = (inquiry) => {
    setSelectedInquiry(inquiry);
    setInternalNotes(inquiry.internal_notes || '');
    setUpdateStatus(inquiry.status);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!selectedInquiry) return;
    setSaving(true);
    try {
      await axios.patch(`${API_URL}/website/inquiries/${selectedInquiry.id}/`, {
        status: updateStatus,
        internal_notes: internalNotes
      });
      toast.success('Inquiry updated successfully');
      setShowModal(false);
      fetchInquiries();
    } catch (err) {
      toast.error('Failed to update inquiry');
    } finally {
      setSaving(false);
    }
  };

  const filteredInquiries = inquiries.filter(t => {
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesSearch = 
      t.subject?.toLowerCase().includes(search.toLowerCase()) ||
      t.name?.toLowerCase().includes(search.toLowerCase()) ||
      t.company_name?.toLowerCase().includes(search.toLowerCase()) ||
      t.email?.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="container-fluid py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 mb-1 text-gray-800">Contact Inquiries</h1>
          <p className="text-muted-premium mb-0">Manage website contact form submissions</p>
        </div>
      </div>

      <div className="card premium-stat-card border-0">
        <div className="card-header bg-white border-bottom p-4">
          <div className="row g-3">
            <div className="col-md-6">
              <input 
                type="text" 
                className="form-control bg-light border-0" 
                placeholder="Search names, emails, subjects..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="col-md-6 text-md-end">
              <select className="form-select w-auto d-inline-block bg-light border-0" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All Statuses</option>
                <option value="new">New</option>
                <option value="in_progress">In Progress</option>
                <option value="replied">Replied</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="bg-light">
              <tr>
                <th className="border-0 px-4 py-3">Name</th>
                <th className="border-0 px-4 py-3">Company</th>
                <th className="border-0 px-4 py-3">Subject</th>
                <th className="border-0 px-4 py-3">Status</th>
                <th className="border-0 px-4 py-3">Created</th>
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
              ) : filteredInquiries.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-0">
                    <EmptyState 
                      icon="bi-envelope-paper" 
                      title="No Inquiries Found" 
                      message="No inquiries match your filters." 
                    />
                  </td>
                </tr>
              ) : (
                filteredInquiries.map(t => (
                  <tr key={t.id}>
                    <td className="px-4 py-3 fw-medium">
                      {t.name}
                      <div className="small text-muted">{t.email}</div>
                    </td>
                    <td className="px-4 py-3 text-muted">{t.company_name || '-'}</td>
                    <td className="px-4 py-3">{t.subject}</td>
                    <td className="px-4 py-3">
                      <span className={`badge rounded-pill bg-${t.status === 'new' ? 'primary' : t.status === 'closed' ? 'secondary' : t.status === 'replied' ? 'success' : 'warning'}`}>
                        {t.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted small">
                      {new Date(t.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button onClick={() => handleManage(t)} className="btn btn-sm btn-light">
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered>
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="h5 fw-bold">Manage Inquiry</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedInquiry && (
            <div className="row g-4">
              <div className="col-md-6">
                <div className="card border-0 bg-light p-3 h-100">
                  <h6 className="fw-bold mb-3">Sender Details</h6>
                  <p className="mb-1"><strong>Name:</strong> {selectedInquiry.name}</p>
                  <p className="mb-1"><strong>Email:</strong> <a href={`mailto:${selectedInquiry.email}`}>{selectedInquiry.email}</a></p>
                  <p className="mb-1"><strong>Phone:</strong> {selectedInquiry.phone || 'N/A'}</p>
                  <p className="mb-0"><strong>Company:</strong> {selectedInquiry.company_name || 'N/A'}</p>
                </div>
              </div>
              <div className="col-md-6">
                <div className="card border-0 bg-light p-3 h-100">
                  <h6 className="fw-bold mb-3">Inquiry Info</h6>
                  <p className="mb-1"><strong>Date:</strong> {new Date(selectedInquiry.created_at).toLocaleString()}</p>
                  <p className="mb-1"><strong>Subject:</strong> {selectedInquiry.subject}</p>
                </div>
              </div>
              <div className="col-12">
                <h6 className="fw-bold mb-2">Message</h6>
                <div className="p-3 bg-white border rounded" style={{ whiteSpace: 'pre-wrap' }}>
                  {selectedInquiry.message}
                </div>
              </div>
              <div className="col-md-6">
                <h6 className="fw-bold mb-2">Update Status</h6>
                <select className="form-select" value={updateStatus} onChange={(e) => setUpdateStatus(e.target.value)}>
                  <option value="new">New</option>
                  <option value="in_progress">In Progress</option>
                  <option value="replied">Replied</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div className="col-12">
                <h6 className="fw-bold mb-2">Internal Notes</h6>
                <textarea 
                  className="form-control" 
                  rows="3" 
                  placeholder="Private notes (not visible to sender)..."
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                ></textarea>
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0">
          <Button variant="light" onClick={() => setShowModal(false)}>
            Close
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default PlatformInquiries;
