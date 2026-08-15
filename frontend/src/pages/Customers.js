import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const EMPTY_FORM = {
  name: '',
  contact_person: '',
  email: '',
  phone: '',
  address: '',
  gst_number: '',
  is_active: true,
};

const Customers = () => {
  const { API_URL } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add / Edit modal
  const [showModal, setShowModal] = useState(false);
  const [currentCustomer, setCurrentCustomer] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null); // customer object
  const [deleting, setDeleting] = useState(false);

  // Soft-delete info modal (when customer has sales)
  const [softDeleteInfo, setSoftDeleteInfo] = useState(null); // message string

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  const fetchCustomers = useCallback(async (search = '') => {
    setLoading(true);
    try {
      const params = search ? { search } : {};
      const res = await axios.get(`${API_URL}/sales/customers/`, { params });
      setCustomers(res.data?.results || res.data || []);
    } catch {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers(searchQuery);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchCustomers]);

  // ─── Add / Edit ───────────────────────────────────────────────────────────
  const openModal = (customer = null) => {
    setFormErrors({});
    if (customer) {
      setCurrentCustomer(customer);
      setFormData({
        name: customer.name || '',
        contact_person: customer.contact_person || '',
        email: customer.email || '',
        phone: customer.phone || '',
        address: customer.address || '',
        gst_number: customer.gst_number || '',
        is_active: customer.is_active,
      });
    } else {
      setCurrentCustomer(null);
      setFormData(EMPTY_FORM);
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setCurrentCustomer(null);
    setFormErrors({});
  };

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormErrors({});
    try {
      if (currentCustomer) {
        await axios.put(`${API_URL}/sales/customers/${currentCustomer.id}/`, formData);
        toast.success('Customer updated successfully');
      } else {
        await axios.post(`${API_URL}/sales/customers/`, formData);
        toast.success('Customer added successfully');
      }
      closeModal();
      fetchCustomers(searchQuery);
    } catch (err) {
      const data = err.response?.data;
      if (data && typeof data === 'object') {
        // Map field-level errors returned by DRF
        const mapped = {};
        Object.keys(data).forEach((key) => {
          mapped[key] = Array.isArray(data[key]) ? data[key][0] : data[key];
        });
        setFormErrors(mapped);
        toast.error('Please fix the errors below.');
      } else {
        toast.error('Failed to save customer');
      }
    } finally {
      setSaving(false);
    }
  };

  // ─── Delete ───────────────────────────────────────────────────────────────
  const confirmDelete = (customer) => {
    setDeleteTarget(customer);
  };

  const cancelDelete = () => {
    setDeleteTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await axios.delete(`${API_URL}/sales/customers/${deleteTarget.id}/`);
      const data = res.data || {};
      if (data.soft_deleted) {
        // Backend soft-deleted: customer had sales references
        setSoftDeleteInfo(data.detail);
      } else {
        toast.success('Customer permanently deleted.');
      }
      setDeleteTarget(null);
      fetchCustomers(searchQuery);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete customer');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="pb-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Customers</h2>
          <p className="text-muted small mb-0">Manage your business customers and their contact details.</p>
        </div>
        <button className="btn btn-primary shadow-sm" onClick={() => openModal()}>
          <i className="fa-solid fa-plus me-2"></i>Add Customer
        </button>
      </div>

      {/* Search Bar */}
      <div className="mb-3">
        <div className="input-group" style={{ maxWidth: '420px' }}>
          <span className="input-group-text bg-white border-end-0">
            <i className="fa-solid fa-magnifying-glass text-muted"></i>
          </span>
          <input
            type="text"
            className="form-control border-start-0"
            placeholder="Search by business name, contact, GST, email, phone…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className="btn btn-outline-secondary border-start-0" onClick={() => setSearchQuery('')}>
              <i className="fa-solid fa-xmark"></i>
            </button>
          )}
        </div>
      </div>

      {/* Customer Table */}
      <div className="card premium-stat-card border-0">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th className="ps-4">Business Name</th>
                  <th>Contact Person</th>
                  <th>GST Number</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th className="text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="text-center py-5">
                      <div className="spinner-border spinner-border-sm text-primary" role="status"></div>
                      <span className="ms-2 text-muted">Loading customers…</span>
                    </td>
                  </tr>
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-5 text-muted">
                      {searchQuery ? `No customers match "${searchQuery}".` : 'No customers yet. Add your first business customer.'}
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id}>
                      <td className="ps-4 fw-semibold text-dark">{c.name}</td>
                      <td className="text-muted">{c.contact_person || <span className="text-muted fst-italic">—</span>}</td>
                      <td>
                        {c.gst_number ? (
                          <code className="small bg-light px-2 py-1 rounded">{c.gst_number}</code>
                        ) : (
                          <span className="text-muted fst-italic">—</span>
                        )}
                      </td>
                      <td className="text-muted">{c.phone || '—'}</td>
                      <td className="text-muted">{c.email || '—'}</td>
                      <td>
                        <span
                          className={`badge px-3 py-2 rounded-pill bg-${c.is_active ? 'success' : 'secondary'} bg-opacity-10 text-${c.is_active ? 'success' : 'secondary'}`}
                        >
                          {c.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-end pe-4">
                        <button
                          id={`edit-customer-${c.id}`}
                          className="btn btn-sm btn-light text-primary me-2"
                          title="Edit Customer"
                          onClick={() => openModal(c)}
                        >
                          <i className="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button
                          id={`delete-customer-${c.id}`}
                          className="btn btn-sm btn-light text-danger"
                          title="Delete Customer"
                          onClick={() => confirmDelete(c)}
                        >
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Add / Edit Modal ─────────────────────────────────────────────── */}
      {showModal && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header border-bottom-0 pb-0">
                <div>
                  <h5 className="modal-title fw-bold mb-0">
                    {currentCustomer ? 'Edit Customer' : 'Add Customer'}
                  </h5>
                  <p className="text-muted small mb-0 mt-1">
                    {currentCustomer ? 'Update business customer information.' : 'Register a new business customer.'}
                  </p>
                </div>
                <button type="button" className="btn-close" onClick={closeModal}></button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="modal-body pt-3">
                  <div className="row g-3">
                    {/* Business Name */}
                    <div className="col-md-6">
                      <label className="form-label fw-medium">
                        Business Name <span className="text-danger">*</span>
                      </label>
                      <input
                        id="customer-name"
                        type="text"
                        className={`form-control ${formErrors.name ? 'is-invalid' : ''}`}
                        placeholder="e.g. TechZone Electronics"
                        value={formData.name}
                        onChange={handleChange('name')}
                        required
                      />
                      {formErrors.name && <div className="invalid-feedback">{formErrors.name}</div>}
                    </div>

                    {/* Contact Person */}
                    <div className="col-md-6">
                      <label className="form-label fw-medium">Contact Person / Business Owner</label>
                      <input
                        id="customer-contact-person"
                        type="text"
                        className={`form-control ${formErrors.contact_person ? 'is-invalid' : ''}`}
                        placeholder="e.g. Rahul Patel"
                        value={formData.contact_person}
                        onChange={handleChange('contact_person')}
                      />
                      {formErrors.contact_person && (
                        <div className="invalid-feedback">{formErrors.contact_person}</div>
                      )}
                    </div>

                    {/* Email */}
                    <div className="col-md-6">
                      <label className="form-label fw-medium">Email Address</label>
                      <input
                        id="customer-email"
                        type="email"
                        className={`form-control ${formErrors.email ? 'is-invalid' : ''}`}
                        placeholder="business@example.com"
                        value={formData.email}
                        onChange={handleChange('email')}
                      />
                      {formErrors.email && <div className="invalid-feedback">{formErrors.email}</div>}
                    </div>

                    {/* Phone */}
                    <div className="col-md-6">
                      <label className="form-label fw-medium">Phone Number</label>
                      <input
                        id="customer-phone"
                        type="text"
                        className={`form-control ${formErrors.phone ? 'is-invalid' : ''}`}
                        placeholder="+91 98765 43210"
                        value={formData.phone}
                        onChange={handleChange('phone')}
                      />
                      {formErrors.phone && <div className="invalid-feedback">{formErrors.phone}</div>}
                    </div>

                    {/* GST Number */}
                    <div className="col-md-6">
                      <label className="form-label fw-medium">
                        GST Number{' '}
                        <span className="text-muted fw-normal small">(optional)</span>
                      </label>
                      <input
                        id="customer-gst"
                        type="text"
                        className={`form-control font-monospace ${formErrors.gst_number ? 'is-invalid' : ''}`}
                        placeholder="e.g. 24ABCDE1234F1Z5"
                        value={formData.gst_number}
                        onChange={handleChange('gst_number')}
                        maxLength={15}
                        style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}
                      />
                      {formErrors.gst_number && (
                        <div className="invalid-feedback">{formErrors.gst_number}</div>
                      )}
                      <div className="form-text">Must be unique within your company.</div>
                    </div>

                    {/* Billing Address */}
                    <div className="col-md-6">
                      <label className="form-label fw-medium">Billing Address</label>
                      <textarea
                        id="customer-address"
                        className={`form-control ${formErrors.address ? 'is-invalid' : ''}`}
                        rows="3"
                        placeholder="Street, City, State, PIN"
                        value={formData.address}
                        onChange={handleChange('address')}
                      ></textarea>
                      {formErrors.address && <div className="invalid-feedback">{formErrors.address}</div>}
                    </div>

                    {/* Active Switch */}
                    <div className="col-12">
                      <div className="form-check form-switch">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          role="switch"
                          id="customer-active-switch"
                          checked={formData.is_active}
                          onChange={handleChange('is_active')}
                        />
                        <label className="form-check-label ms-2" htmlFor="customer-active-switch">
                          Active Customer
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="modal-footer border-top-0 pt-0">
                  <button type="button" className="btn btn-light" onClick={closeModal} disabled={saving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary px-4" disabled={saving}>
                    {saving ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Saving…
                      </>
                    ) : currentCustomer ? (
                      'Save Changes'
                    ) : (
                      'Add Customer'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ─────────────────────────────────────── */}
      {deleteTarget && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header border-bottom-0 pb-0">
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="d-flex align-items-center justify-content-center rounded-circle bg-danger bg-opacity-10"
                    style={{ width: 44, height: 44, flexShrink: 0 }}
                  >
                    <i className="fa-solid fa-triangle-exclamation text-danger"></i>
                  </div>
                  <h5 className="modal-title fw-bold mb-0">Delete Customer</h5>
                </div>
                <button type="button" className="btn-close" onClick={cancelDelete} disabled={deleting}></button>
              </div>

              <div className="modal-body">
                <p className="text-muted mb-1">
                  Are you sure you want to permanently delete{' '}
                  <strong className="text-dark">{deleteTarget.name}</strong>?
                </p>
                <p className="text-muted small mb-0">
                  If this customer has existing sales or invoices, they will be deactivated instead
                  to preserve historical business records.
                </p>
              </div>

              <div className="modal-footer border-top-0 pt-0">
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={cancelDelete}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  id="confirm-delete-customer"
                  type="button"
                  className="btn btn-danger px-4"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                      Deleting…
                    </>
                  ) : (
                    'Delete Customer'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Soft-Delete Info Modal ────────────────────────────────────────── */}
      {softDeleteInfo && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header border-bottom-0 pb-0">
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="d-flex align-items-center justify-content-center rounded-circle bg-warning bg-opacity-10"
                    style={{ width: 44, height: 44, flexShrink: 0 }}
                  >
                    <i className="fa-solid fa-circle-info text-warning"></i>
                  </div>
                  <h5 className="modal-title fw-bold mb-0">Customer Deactivated</h5>
                </div>
              </div>
              <div className="modal-body">
                <p className="text-muted mb-0">{softDeleteInfo}</p>
              </div>
              <div className="modal-footer border-top-0 pt-0">
                <button
                  type="button"
                  className="btn btn-primary px-4"
                  onClick={() => setSoftDeleteInfo(null)}
                >
                  Understood
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;
