import React, { useEffect, useState, useCallback, useRef } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { toastUtils as toast } from "../components/ui/InsightToast";
import { useDialog } from "../components/ui/InsightDialog";
import EmptyState from "../components/EmptyState";

// ─── Constants ────────────────────────────────────────────────────────────────

const WRITABLE_FIELDS = [
  "name", "owner_name", "email", "phone", "business_type", "industry",
  "address", "city", "state", "country", "gst_number",
  "website", "status",
];

const BLANK_FORM = {
  name: "", owner_name: "", email: "", phone: "", business_type: "", industry: "",
  address: "", city: "", state: "", country: "India", gst_number: "",
  website: "", status: "trial", admin_password: "", plan_id: "",
};

// ─── Pure-React Action Dropdown (NO Bootstrap JS required) ───────────────────

const ActionDropdown = ({ company, onEdit, onAction, onDelete }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const s = company.status;

  // Close when clicking outside
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const item = (icon, label, color, onClick) => (
    <button
      key={label}
      className="dropdown-item d-flex align-items-center gap-2 py-2"
      style={{ color: color || "#374151", fontSize: "0.875rem" }}
      onClick={() => { setOpen(false); onClick(); }}
    >
      <i className={`fa-solid ${icon}`} style={{ width: 16 }} />
      {label}
    </button>
  );

  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <button
        className="btn btn-sm d-flex align-items-center justify-content-center"
        style={{
          width: 34, height: 34, background: "#f1f5f9",
          border: "none", borderRadius: "50%",
        }}
        onClick={(e) => { e.stopPropagation(); setOpen(o => !o); }}
        title="Actions"
      >
        <i className="fa-solid fa-ellipsis-v" style={{ color: "#64748b" }} />
      </button>

      {open && (
        <div
          className="shadow"
          style={{
            position: "absolute", right: 0, top: "calc(100% + 4px)",
            background: "#fff", borderRadius: 12, minWidth: 175,
            zIndex: 1050, border: "1px solid #f1f5f9",
            boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
          }}
        >
          <div className="py-1">
            {item("fa-pen", "Edit Details", "#3b82f6", () => onEdit(company))}
            <hr className="my-1" style={{ margin: "4px 12px", borderColor: "#f1f5f9" }} />

            {/* Status-based actions */}
            {(s === "active" || s === "trial") && <>
              {item("fa-pause-circle", "Suspend", "#f59e0b", () => onAction(company.id, "suspend", "Suspend"))}
              {item("fa-ban", "Block", "#ef4444", () => onAction(company.id, "block", "Block", { reason: "Administrative action" }))}
            </>}

            {s === "suspended" &&
              item("fa-check-circle", "Activate", "#10b981", () => onAction(company.id, "activate", "Activate"))
            }

            {s === "blocked" &&
              item("fa-lock-open", "Unblock", "#10b981", () => onAction(company.id, "unblock", "Unblock"))
            }

            {(s === "expired" || s === "inactive") &&
              item("fa-check-circle", "Activate", "#10b981", () => onAction(company.id, "activate", "Activate"))
            }

            <hr className="my-1" style={{ margin: "4px 12px", borderColor: "#f1f5f9" }} />
            {item("fa-trash", "Delete", "#ef4444", () => onDelete(company.id))}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Removed Custom Confirm Dialog ────────────────────────────────────────────

// ─── Main Component ───────────────────────────────────────────────────────────

const CompanyManagement = () => {
  const { API_URL } = useAuth();
  const { showConfirm, showDanger, showPrompt } = useDialog();

  const [companies, setCompanies] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [formData, setFormData] = useState(BLANK_FORM);

  // ── Data fetching ────────────────────────────────────────────────────────────

  const fetchCompanies = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/accounts/companies/`);
      setCompanies(res.data?.results || res.data || []);
    } catch {
      toast.error("Failed to load companies. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  const fetchPlans = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/accounts/pricing-plans/`);
      const data = res.data?.results || res.data || [];
      setPlans(data.filter(p => p.is_active));
    } catch {
      console.warn("Could not load pricing plans.");
    }
  }, [API_URL]);

  useEffect(() => {
    fetchCompanies();
    fetchPlans();
  }, [fetchCompanies, fetchPlans]);

  // ── Error extraction ─────────────────────────────────────────────────────────

  const extractError = (error) => {
    const data = error?.response?.data;
    if (!data) return "Request failed. Please check your connection.";
    if (typeof data === "string") return data;
    if (typeof data === "object") {
      return Object.entries(data)
        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
        .join(" | ");
    }
    return "An unexpected error occurred.";
  };

  // ── Modal helpers ────────────────────────────────────────────────────────────

  const closeModal = () => {
    setShowModal(false);
    setEditingCompany(null);
    setFormData(BLANK_FORM);
  };

  const openCreate = () => {
    setEditingCompany(null);
    setFormData(BLANK_FORM);
    setShowModal(true);
  };

  const openEdit = (company) => {
    setEditingCompany(company);
    const data = {};
    WRITABLE_FIELDS.forEach(f => { data[f] = company[f] ?? ""; });
    data.admin_password = "";
    data.plan_id = "";
    setFormData(data);
    setShowModal(true);
  };

  // ── Form submit ──────────────────────────────────────────────────────────────

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate required fields for creation
    if (!editingCompany) {
      if (!formData.plan_id) {
        toast.error("Please select a subscription plan.");
        return;
      }
      if (!formData.admin_password || formData.admin_password.length < 8) {
        toast.error("Admin password must be at least 8 characters.");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (editingCompany) {
        // PATCH: only send writable fields
        const payload = {};
        WRITABLE_FIELDS.forEach(f => { payload[f] = formData[f]; });
        await axios.patch(
          `${API_URL}/accounts/companies/${editingCompany.id}/`,
          payload
        );
        toast.success("Company updated successfully.");
      } else {
        // POST: full payload including plan_id and admin_password
        await axios.post(`${API_URL}/accounts/companies/`, { ...formData });
        toast.success("Company created! Admin account has been set up.");
      }

      // SUCCESS: close modal, reset form, refresh table
      closeModal();
      await fetchCompanies();
    } catch (error) {
      // FAILURE: keep modal open, show error
      toast.error(extractError(error));
    } finally {
      setSubmitting(false);
    }
  };

  // ── Company actions ──────────────────────────────────────────────────────────

  const handleAction = async (id, action, label, payload = {}) => {
    const actionMessages = {
      activate: "This will activate the company and restore their access.",
      suspend: "This will suspend the company and temporarily disable their access.",
      block: "This will BLOCK the company. They will not be able to log in.",
      unblock: "This will unblock the company and restore their access.",
    };
    const message = actionMessages[action] || `Are you sure you want to ${label} this company?`;
    const companyName = companies.find(c => c.id === id)?.name || "";

    if (action === 'block' || action === 'suspend') {
      const reason = await showPrompt({
        title: `${label} Company`,
        description: `Please provide the reason for changing the status of "${companyName}" to ${label}:\n${message}`,
        primaryLabel: label,
        inputPlaceholder: "Enter reason (Required)...",
        required: true
      });
      if (reason === null) return;
      payload.reason = reason;
    } else {
      const confirmed = await showConfirm({
        title: 'Confirm Action',
        description: `${label} company "${companyName}"?\n${message}`,
        primaryLabel: 'Confirm'
      });
      if (!confirmed) return;
    }
    
    try {
      await axios.post(
        `${API_URL}/accounts/companies/${id}/${action}/`,
        payload
      );
      toast.success(`Company ${label.toLowerCase()}d successfully.`);
      await fetchCompanies();
    } catch (error) {
      toast.error(extractError(error));
    }
  };

  const handleDelete = async (id) => {
    const company = companies.find(c => c.id === id);
    const confirmed = await showDanger({
      title: 'Delete Company',
      description: `Permanently delete "${company?.name}"? This will remove all company data and cannot be undone.`
    });
    if (!confirmed) return;
    
    try {
      await axios.delete(`${API_URL}/accounts/companies/${id}/`);
      toast.success("Company deleted permanently.");
      await fetchCompanies();
    } catch (error) {
      toast.error(extractError(error));
    }
  };

  // ── UI helpers ───────────────────────────────────────────────────────────────

  const statusBadgeConfig = {
    active:    { bg: "#d1fae5", color: "#065f46", label: "Active" },
    trial:     { bg: "#fef3c7", color: "#92400e", label: "Trial" },
    blocked:   { bg: "#fee2e2", color: "#991b1b", label: "Blocked" },
    suspended: { bg: "#ffedd5", color: "#9a3412", label: "Suspended" },
    expired:   { bg: "#f1f5f9", color: "#475569", label: "Expired" },
    inactive:  { bg: "#f1f5f9", color: "#475569", label: "Inactive" },
  };

  const getStatusBadge = (status) => {
    const cfg = statusBadgeConfig[status] || { bg: "#f1f5f9", color: "#475569", label: status || "—" };
    return (
      <span
        className="badge rounded-pill px-3 py-1 fw-semibold"
        style={{ background: cfg.bg, color: cfg.color, fontSize: "0.75rem" }}
      >
        {cfg.label}
      </span>
    );
  };

  const filtered = companies.filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !q
      || c.name?.toLowerCase().includes(q)
      || c.email?.toLowerCase().includes(q)
      || c.gst_number?.toLowerCase().includes(q);
    const matchStatus = !statusFilter || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const statusCounts = ["active", "trial", "suspended", "blocked", "expired"].reduce((acc, s) => {
    acc[s] = companies.filter(c => c.status === s).length;
    return acc;
  }, {});

  const cardStyle = {
    borderRadius: "16px", border: "none",
    boxShadow: "0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.06)",
  };

  const field = (label, required, children) => (
    <div>
      <label className="form-label fw-semibold small mb-1">
        {label} {required && <span className="text-danger">*</span>}
      </label>
      {children}
    </div>
  );

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="pb-5">


      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Companies</h2>
          <p className="text-muted-premium mb-0">
            Manage all customer companies on your platform.
          </p>
        </div>
        <button
          className="btn btn-primary rounded-pill fw-semibold px-4"
          onClick={openCreate}
        >
          <i className="fa-solid fa-plus me-2" />Add Company
        </button>
      </div>

      {/* Status filter pills */}
      <div className="d-flex gap-2 mb-4 flex-wrap">
        {[
          { key: "",          label: "All",       count: companies.length,        color: "#6366f1" },
          { key: "active",    label: "Active",    count: statusCounts.active,     color: "#10b981" },
          { key: "trial",     label: "Trial",     count: statusCounts.trial,      color: "#f59e0b" },
          { key: "suspended", label: "Suspended", count: statusCounts.suspended,  color: "#f97316" },
          { key: "blocked",   label: "Blocked",   count: statusCounts.blocked,    color: "#ef4444" },
          { key: "expired",   label: "Expired",   count: statusCounts.expired,    color: "#64748b" },
        ].map(s => (
          <button
            key={s.key}
            onClick={() => setStatusFilter(s.key)}
            className="btn btn-sm rounded-pill fw-semibold px-3"
            style={{
              background: statusFilter === s.key ? s.color : s.color + "18",
              color: statusFilter === s.key ? "#fff" : s.color,
              border: "none",
              transition: "all 0.15s",
            }}
          >
            {s.label}{" "}
            <span className="opacity-75 ms-1">{s.count}</span>
          </button>
        ))}
      </div>

      {/* Search bar */}
      <div className="card mb-4" style={cardStyle}>
        <div className="card-body py-3 px-4">
          <div className="input-group" style={{ maxWidth: 440 }}>
            <span className="input-group-text bg-light border-0">
              <i className="fa-solid fa-search text-muted" />
            </span>
            <input
              className="form-control bg-light border-0"
              placeholder="Search by name, email, or GST..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button className="btn btn-light border-0" onClick={() => setSearch("")}>
                <i className="fa-solid fa-xmark text-muted" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Company table */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
          <p className="text-muted mt-2">Loading companies...</p>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="fa-building"
          title="No Companies Found"
          description={
            search || statusFilter
              ? "No companies match your search or filter."
              : "Start by adding your first customer company."
          }
          actionLabel="Add Company"
          onAction={openCreate}
        />
      ) : (
        <div className="card" style={cardStyle}>
          <div className="table-responsive">
            <table className="table table-hover mb-0 align-middle">
              <thead style={{ background: "#f8fafc" }}>
                <tr>
                  {["Company", "Contact", "GST", "Status", "Plan", "Users", "Actions"].map(h => (
                    <th
                      key={h}
                      className={`fw-semibold py-3 ${h === "Company" ? "ps-4" : ""} ${h === "Actions" ? "pe-4 text-end" : ""}`}
                      style={{ color: "#64748b", fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap" }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(company => (
                  <tr key={company.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    {/* Company */}
                    <td className="ps-4 py-3">
                      <div className="d-flex align-items-center gap-3">
                        <div
                          className="d-flex align-items-center justify-content-center rounded-circle fw-bold text-white flex-shrink-0"
                          style={{
                            width: 36, height: 36,
                            background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                            fontSize: "0.9rem",
                          }}
                        >
                          {company.name?.charAt(0)?.toUpperCase() || "?"}
                        </div>
                        <div>
                          <div className="fw-semibold" style={{ color: "#1e293b" }}>
                            {company.name}
                          </div>
                          <div className="text-muted-premium" style={{ fontSize: "0.78rem" }}>
                            {[company.city, company.state].filter(Boolean).join(", ") || company.business_type || "—"}
                          </div>
                        </div>
                      </div>
                    </td>
                    {/* Contact */}
                    <td className="py-3">
                      <div className="fw-semibold" style={{ fontSize: "0.88rem", color: "#374151" }}>
                        <i className="fa-solid fa-user text-muted me-1" style={{ fontSize: "0.75rem" }}></i>
                        {company.owner_name}
                      </div>
                      <div className="text-muted-premium" style={{ fontSize: "0.78rem" }}>{company.email}</div>
                    </td>
                    {/* GST */}
                    <td className="py-3">
                      <span className="font-monospace" style={{ fontSize: "0.78rem", color: "#64748b" }}>
                        {company.gst_number || "—"}
                      </span>
                    </td>
                    {/* Status */}
                    <td className="py-3">{getStatusBadge(company.status)}</td>
                    {/* Plan */}
                    <td className="py-3">
                      <span className="text-muted-premium" style={{ fontSize: "0.85rem" }}>
                        {company.subscription_plan || "—"}
                      </span>
                    </td>
                    {/* Users */}
                    <td className="py-3">
                      <span
                        className="badge rounded-pill px-3 py-1 fw-semibold"
                        style={{ background: "#eef2ff", color: "#4f46e5", fontSize: "0.78rem" }}
                      >
                        {company.user_count ?? 0}
                      </span>
                    </td>
                    {/* Actions */}
                    <td className="pe-4 py-3 text-end">
                      <ActionDropdown
                        company={company}
                        onEdit={openEdit}
                        onAction={handleAction}
                        onDelete={handleDelete}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div
            className="px-4 py-3 d-flex align-items-center justify-content-between"
            style={{ borderTop: "1px solid #f1f5f9" }}
          >
            <span className="text-muted-premium" style={{ fontSize: "0.85rem" }}>
              Showing <strong>{filtered.length}</strong> of <strong>{companies.length}</strong> companies
            </span>
          </div>
        </div>
      )}

      {/* ── Create / Edit Modal ─────────────────────────────────────────────── */}
      {showModal && (
        <div
          className="modal show d-block"
          style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
          onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div
              className="modal-content border-0 shadow-lg"
              style={{ borderRadius: 20 }}
              onClick={e => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="modal-header border-0 px-4 pt-4 pb-2">
                <div>
                  <h5 className="modal-title fw-bold mb-0">
                    {editingCompany ? "Edit Company" : "Add New Company"}
                  </h5>
                  <p className="text-muted-premium mb-0" style={{ fontSize: "0.85rem" }}>
                    {editingCompany
                      ? "Update company information below."
                      : "Fill in company details and set up the admin account."}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={closeModal}
                  disabled={submitting}
                />
              </div>

              {/* Modal body */}
              <div className="modal-body px-4 py-3">
                <form onSubmit={handleSubmit} noValidate>

                  {/* ── Company Information ─────────────────────────────────── */}
                  <p
                    className="fw-semibold text-uppercase mb-3"
                    style={{ fontSize: "0.72rem", color: "#6366f1", letterSpacing: "0.08em" }}
                  >
                    <i className="fa-solid fa-building me-1" />Company Information
                  </p>
                  <div className="row g-3 mb-4">
                    <div className="col-md-6">
                      {field("Company Name", true,
                        <input
                          className="form-control"
                          value={formData.name}
                          onChange={e => setFormData(f => ({ ...f, name: e.target.value }))}
                          required
                          placeholder="Acme Corp"
                        />
                      )}
                    </div>
                    <div className="col-md-6">
                      {field("Company Owner Name", true,
                        <input
                          className="form-control"
                          value={formData.owner_name}
                          onChange={e => setFormData(f => ({ ...f, owner_name: e.target.value }))}
                          required
                          placeholder="Jane Doe"
                        />
                      )}
                    </div>
                    <div className="col-md-6">
                      {field("Company Email", true,
                        <input
                          type="email"
                          className="form-control"
                          value={formData.email}
                          onChange={e => setFormData(f => ({ ...f, email: e.target.value }))}
                          required
                          placeholder="admin@company.com"
                          disabled={!!editingCompany}
                        />
                      )}
                      {editingCompany && (
                        <small className="text-muted-premium">Email cannot be changed after creation.</small>
                      )}
                    </div>
                    <div className="col-md-6">
                      {field("Phone", false,
                        <input
                          className="form-control"
                          value={formData.phone}
                          onChange={e => setFormData(f => ({ ...f, phone: e.target.value }))}
                          placeholder="+91 98765 43210"
                        />
                      )}
                    </div>
                    <div className="col-md-6">
                      {field("GST Number", false,
                        <input
                          className="form-control font-monospace"
                          value={formData.gst_number}
                          onChange={e => setFormData(f => ({ ...f, gst_number: e.target.value }))}
                          placeholder="22AAAAA0000A1Z5"
                        />
                      )}
                    </div>
                    <div className="col-md-6">
                      {field("Business Type", false,
                        <select
                          className="form-select"
                          value={formData.business_type}
                          onChange={e => setFormData(f => ({ ...f, business_type: e.target.value }))}
                        >
                          <option value="">Select type...</option>
                          {["retail","wholesale","manufacturing","restaurant","healthcare","technology","logistics","education","other"]
                            .map(v => <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>)}
                        </select>
                      )}
                    </div>
                    <div className="col-md-6">
                      {field("Industry", false,
                        <select
                          className="form-select"
                          value={formData.industry}
                          onChange={e => setFormData(f => ({ ...f, industry: e.target.value }))}
                        >
                          <option value="">Select industry...</option>
                          <option value="retail">Retail</option>
                          <option value="ecommerce">E-Commerce</option>
                          <option value="manufacturing">Manufacturing</option>
                          <option value="food_beverage">Food &amp; Beverage</option>
                          <option value="healthcare">Healthcare</option>
                          <option value="technology">Technology</option>
                          <option value="logistics">Logistics</option>
                          <option value="education">Education</option>
                          <option value="finance">Finance</option>
                          <option value="real_estate">Real Estate</option>
                          <option value="other">Other</option>
                        </select>
                      )}
                    </div>
                    <div className="col-12">
                      {field("Address", false,
                        <textarea
                          className="form-control"
                          rows={2}
                          value={formData.address}
                          onChange={e => setFormData(f => ({ ...f, address: e.target.value }))}
                          placeholder="Street address..."
                        />
                      )}
                    </div>
                    <div className="col-md-4">
                      {field("City", false,
                        <input
                          className="form-control"
                          value={formData.city}
                          onChange={e => setFormData(f => ({ ...f, city: e.target.value }))}
                        />
                      )}
                    </div>
                    <div className="col-md-4">
                      {field("State", false,
                        <input
                          className="form-control"
                          value={formData.state}
                          onChange={e => setFormData(f => ({ ...f, state: e.target.value }))}
                        />
                      )}
                    </div>
                    <div className="col-md-4">
                      {field("Country", false,
                        <input
                          className="form-control"
                          value={formData.country}
                          onChange={e => setFormData(f => ({ ...f, country: e.target.value }))}
                        />
                      )}
                    </div>
                    <div className="col-md-6">
                      {field("Website", false,
                        <input
                          className="form-control"
                          value={formData.website}
                          onChange={e => setFormData(f => ({ ...f, website: e.target.value }))}
                          placeholder="https://company.com"
                        />
                      )}
                    </div>
                    <div className="col-md-6">
                      {field("Status", false,
                        <select
                          className="form-select"
                          value={formData.status}
                          onChange={e => setFormData(f => ({ ...f, status: e.target.value }))}
                        >
                          <option value="trial">Trial</option>
                          <option value="active">Active</option>
                          <option value="blocked">Blocked</option>
                          <option value="suspended">Suspended</option>
                          <option value="expired">Expired</option>
                        </select>
                      )}
                    </div>
                  </div>

                  {/* ── Admin Account Setup (Create only) ──────────────────── */}
                  {!editingCompany && (
                    <>
                      <hr style={{ borderColor: "#f1f5f9" }} />
                      <p
                        className="fw-semibold text-uppercase mb-3 mt-3"
                        style={{ fontSize: "0.72rem", color: "#10b981", letterSpacing: "0.08em" }}
                      >
                        <i className="fa-solid fa-user-shield me-1" />Admin Account Setup
                      </p>
                      <div className="row g-3 mb-3">
                        <div className="col-md-6">
                          {field("Subscription Plan", true,
                            <select
                              className="form-select"
                              value={formData.plan_id}
                              onChange={e => setFormData(f => ({ ...f, plan_id: e.target.value }))}
                              required
                            >
                              <option value="">-- Select a plan --</option>
                              {plans.map(p => (
                                <option key={p.id} value={p.id}>
                                  {p.name}{p.price_monthly ? ` — ₹${p.price_monthly}/mo` : " (Free/Trial)"}
                                </option>
                              ))}
                            </select>
                          )}
                          {plans.length === 0 && (
                            <small className="text-warning d-block mt-1">
                              No active plans found. Create plans in Subscription Management first.
                            </small>
                          )}
                        </div>
                        <div className="col-md-6">
                          {field("Admin Password", true,
                            <input
                              type="password"
                              className="form-control"
                              placeholder="Company admin login password"
                              value={formData.admin_password}
                              onChange={e => setFormData(f => ({ ...f, admin_password: e.target.value }))}
                              required
                              minLength={8}
                            />
                          )}
                          <small className="text-muted d-block mt-1">
                            Min 8 characters. This is the company admin's password, not yours.
                          </small>
                        </div>
                      </div>
                      <div
                        className="d-flex align-items-center gap-2 p-3 mb-2 rounded-3"
                        style={{ background: "#eef2ff", color: "#4f46e5", fontSize: "0.82rem" }}
                      >
                        <i className="fa-solid fa-circle-info flex-shrink-0" />
                        The company admin logs in with the company email and the password you set above.
                      </div>
                    </>
                  )}

                  {/* ── Form actions ────────────────────────────────────────── */}
                  <div className="d-flex gap-2 mt-4">
                    <button
                      type="submit"
                      className="btn btn-primary rounded-pill fw-semibold px-4"
                      disabled={submitting}
                    >
                      {submitting
                        ? <><span className="spinner-border spinner-border-sm me-2" />Saving...</>
                        : editingCompany ? "Save Changes" : "Create Company"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-light rounded-pill px-4"
                      onClick={closeModal}
                      disabled={submitting}
                    >
                      Cancel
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

export default CompanyManagement;
