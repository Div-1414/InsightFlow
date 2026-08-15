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
  is_active: true,
};

const Suppliers = () => {
  const { API_URL } = useAuth();
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add / Edit modal
  const [showModal, setShowModal] = useState(false);
  const [currentSupplier, setCurrentSupplier] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  const fetchSuppliers = useCallback(async (search = '') => {
    setLoading(true);
    try {
      const params = search ? { search } : {};
      const res = await axios.get(`${API_URL}/inventory/suppliers/`, { params });
      setSuppliers(res.data?.results || res.data || []);
    } catch {
      toast.error('Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSuppliers(searchQuery);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchSuppliers]);

  // ─── Add / Edit ───────────────────────────────────────────────────────────
  const openModal = (supplier = null) => {
    setFormErrors({});
    if (supplier) {
      setCurrentSupplier(supplier);
      setFormData({
        name: supplier.name || '',
        contact_person: supplier.contact_person || '',
        email: supplier.email || '',
        phone: supplier.phone || '',
        address: supplier.address || '',
        is_active: supplier.is_active,
      });
    } else {
      setCurrentSupplier(null);
      setFormData(EMPTY_FORM);
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setCurrentSupplier(null);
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
      if (currentSupplier) {
        await axios.put(`${API_URL}/inventory/suppliers/${currentSupplier.id}/`, formData);
        toast.success('Supplier updated successfully');
      } else {
        await axios.post(`${API_URL}/inventory/suppliers/`, formData);
        toast.success('Supplier added successfully');
      }
      closeModal();
      fetchSuppliers(searchQuery);
    } catch (err) {
      const data = err.response?.data;
      if (data && typeof data === 'object') {
        const mapped = {};
        Object.keys(data).forEach((key) => {
          mapped[key] = Array.isArray(data[key]) ? data[key][0] : data[key];
        });
        setFormErrors(mapped);
        toast.error('Please fix the errors below.');
      } else {
        toast.error('Failed to save supplier');
      }
    } finally {
      setSaving(false);
    }
  };

  // ─── Delete ───────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await axios.delete(`${API_URL}/inventory/suppliers/${deleteTarget.id}/`);
      toast.success('Supplier deleted successfully');
      setDeleteTarget(null);
      fetchSuppliers(searchQuery);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete supplier');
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
          <h2 className="fw-bold mb-1">Suppliers</h2>
          <p className="text-muted small mb-0">Manage your supply chain partners and vendor contacts.</p>
        </div>
        <button className="btn btn-primary shadow-sm" onClick={() => openModal()}>
          <i className="fa-solid fa-plus me-2"></i>Add Supplier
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
            placeholder="Search by Supplier ID, name, contact, email, phone…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              className="btn btn-outline-secondary border-start-0"
              onClick={() => setSearchQuery('')}
              title="Clear search"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          )}
        </div>
      </div>

      {/* Supplier Table */}
      <div className="card premium-stat-card border-0">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th className="ps-4" style={{ width: '130px' }}>Supplier ID</th>
                  <th>Supplier Name</th>
                  <th>Contact Person</th>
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
                      <span className="ms-2 text-muted">Loading suppliers…</span>
                    </td>
                  </tr>
                ) : suppliers.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-5 text-muted">
                      {searchQuery
                        ? `No suppliers match "${searchQuery}".`
                        : 'No suppliers yet. Add your first vendor to manage inventory sourcing.'}
                    </td>
                  </tr>
                ) : (
                  suppliers.map((s) => (
                    <tr key={s.id}>
                      <td className="ps-4">
                        {s.supplier_code ? (
                          <span
                            className="badge rounded-pill px-3 py-2 small fw-semibold"
                            style={{
                              backgroundColor: 'rgba(99,102,241,0.1)',
                              color: '#6366f1',
                              fontFamily: 'monospace',
                              letterSpacing: '0.04em',
                            }}
                          >
                            {s.supplier_code}
                          </span>
                        ) : (
                          <span className="text-muted fst-italic small">—</span>
                        )}
                      </td>
                      <td className="fw-semibold text-dark">{s.name}</td>
                      <td className="text-muted">{s.contact_person || <span className="fst-italic">—</span>}</td>
                      <td className="text-muted">{s.phone || '—'}</td>
                      <td className="text-muted">{s.email || '—'}</td>
                      <td>
                        <span
                          className={`badge px-3 py-2 rounded-pill bg-${s.is_active ? 'success' : 'secondary'} bg-opacity-10 text-${s.is_active ? 'success' : 'secondary'}`}
                        >
                          {s.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-end pe-4">
                        <button
                          id={`edit-supplier-${s.id}`}
                          className="btn btn-sm btn-light text-primary me-2"
                          title="Edit Supplier"
                          onClick={() => openModal(s)}
                        >
                          <i className="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button
                          id={`delete-supplier-${s.id}`}
                          className="btn btn-sm btn-light text-danger"
                          title="Delete Supplier"
                          onClick={() => setDeleteTarget(s)}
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
                    {currentSupplier ? 'Edit Supplier' : 'Add Supplier'}
                  </h5>
                  {currentSupplier && currentSupplier.supplier_code && (
                    <div className="mt-1">
                      <span
                        className="badge rounded-pill px-3 py-1 small fw-semibold"
                        style={{
                          backgroundColor: 'rgba(99,102,241,0.1)',
                          color: '#6366f1',
                          fontFamily: 'monospace',
                        }}
                      >
                        {currentSupplier.supplier_code}
                      </span>
                      <span className="text-muted small ms-2">System-generated · Read-only</span>
                    </div>
                  )}
                  {!currentSupplier && (
                    <p className="text-muted small mb-0 mt-1">
                      A Supplier ID will be automatically generated upon creation.
                    </p>
                  )}
                </div>
                <button type="button" className="btn-close" onClick={closeModal}></button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="modal-body pt-3">
                  <div className="row g-3">
                    {/* Supplier Name */}
                    <div className="col-md-6">
                      <label className="form-label fw-medium">
                        Supplier / Company Name <span className="text-danger">*</span>
                      </label>
                      <input
                        id="supplier-name"
                        type="text"
                        className={`form-control ${formErrors.name ? 'is-invalid' : ''}`}
                        placeholder="e.g. Ingram Micro India Pvt. Ltd."
                        value={formData.name}
                        onChange={handleChange('name')}
                        required
                      />
                      {formErrors.name && <div className="invalid-feedback">{formErrors.name}</div>}
                    </div>

                    {/* Contact Person */}
                    <div className="col-md-6">
                      <label className="form-label fw-medium">Contact Person</label>
                      <input
                        id="supplier-contact"
                        type="text"
                        className={`form-control ${formErrors.contact_person ? 'is-invalid' : ''}`}
                        placeholder="e.g. Ramesh Gupta"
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
                        id="supplier-email"
                        type="email"
                        className={`form-control ${formErrors.email ? 'is-invalid' : ''}`}
                        placeholder="supplier@example.com"
                        value={formData.email}
                        onChange={handleChange('email')}
                      />
                      {formErrors.email && <div className="invalid-feedback">{formErrors.email}</div>}
                    </div>

                    {/* Phone */}
                    <div className="col-md-6">
                      <label className="form-label fw-medium">Phone Number</label>
                      <input
                        id="supplier-phone"
                        type="text"
                        className={`form-control ${formErrors.phone ? 'is-invalid' : ''}`}
                        placeholder="+91 98765 43210"
                        value={formData.phone}
                        onChange={handleChange('phone')}
                      />
                      {formErrors.phone && <div className="invalid-feedback">{formErrors.phone}</div>}
                    </div>

                    {/* Address */}
                    <div className="col-12">
                      <label className="form-label fw-medium">Address</label>
                      <textarea
                        id="supplier-address"
                        className={`form-control ${formErrors.address ? 'is-invalid' : ''}`}
                        rows="3"
                        placeholder="Street, City, State, PIN"
                        value={formData.address}
                        onChange={handleChange('address')}
                      ></textarea>
                      {formErrors.address && <div className="invalid-feedback">{formErrors.address}</div>}
                    </div>

                    {/* Active Toggle */}
                    <div className="col-12">
                      <div className="form-check form-switch">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          role="switch"
                          id="supplier-active-switch"
                          checked={formData.is_active}
                          onChange={handleChange('is_active')}
                        />
                        <label className="form-check-label ms-2" htmlFor="supplier-active-switch">
                          Active Supplier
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
                    ) : currentSupplier ? (
                      'Save Changes'
                    ) : (
                      'Add Supplier'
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
                  <div>
                    <h5 className="modal-title fw-bold mb-0">Delete Supplier</h5>
                    {deleteTarget.supplier_code && (
                      <span
                        className="badge rounded-pill px-2 py-1 small mt-1"
                        style={{
                          backgroundColor: 'rgba(99,102,241,0.1)',
                          color: '#6366f1',
                          fontFamily: 'monospace',
                        }}
                      >
                        {deleteTarget.supplier_code}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                ></button>
              </div>

              <div className="modal-body">
                <p className="text-muted mb-1">
                  Are you sure you want to delete{' '}
                  <strong className="text-dark">{deleteTarget.name}</strong>?
                </p>
                <p className="text-muted small mb-0">
                  This will remove the supplier record. Existing purchase orders linked to this supplier
                  will retain their historical data.
                </p>
              </div>

              <div className="modal-footer border-top-0 pt-0">
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  id="confirm-delete-supplier"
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
                    'Delete Supplier'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Suppliers;
