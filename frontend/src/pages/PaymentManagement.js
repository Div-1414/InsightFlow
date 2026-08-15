import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

// ─── Helpers ────────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  paid:           { label: "Paid",           color: "#059669", bg: "#D1FAE5", icon: "fa-check-circle" },
  pending:        { label: "Pending",        color: "#D97706", bg: "#FEF3C7", icon: "fa-clock" },
  partially_paid: { label: "Partially Paid", color: "#7C3AED", bg: "#EDE9FE", icon: "fa-adjust" },
  overdue:        { label: "Overdue",        color: "#DC2626", bg: "#FEE2E2", icon: "fa-exclamation-circle" },
  trial:          { label: "Trial",          color: "#0891B2", bg: "#CFFAFE", icon: "fa-flask" },
  expired:        { label: "Expired",        color: "#6B7280", bg: "#F3F4F6", icon: "fa-times-circle" },
  suspended:      { label: "Suspended",      color: "#9F1239", bg: "#FFE4E6", icon: "fa-ban" },
};

const PAYMENT_METHODS = [
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "upi",           label: "UPI" },
  { value: "cash",          label: "Cash" },
  { value: "credit_card",   label: "Credit Card" },
  { value: "cheque",        label: "Cheque" },
  { value: "other",         label: "Other" },
];

const fmt = (n) => `₹${parseFloat(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const isOverdue = (p) => p.status === "pending" && p.due_date && new Date(p.due_date) < new Date();

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || { label: status, color: "#6B7280", bg: "#F3F4F6", icon: "fa-circle" };
  return (
    <span style={{ background: cfg.bg, color: cfg.color, borderRadius: 20, padding: "3px 10px", fontSize: 12, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5 }}>
      <i className={`fa-solid ${cfg.icon}`} style={{ fontSize: 10 }} />
      {cfg.label}
    </span>
  );
}

// ─── Confirm Dialog ──────────────────────────────────────────────────────────

function ConfirmDialog({ title, message, confirmLabel = "Confirm", confirmClass = "btn-danger", onConfirm, onCancel }) {
  return (
    <div className="modal show d-block" style={{ background: "rgba(0,0,0,0.45)" }}>
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 420 }}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 20 }}>
          <div className="modal-body p-4 text-center">
            <div className="mb-3"><i className="fa-solid fa-triangle-exclamation fa-2x text-warning" /></div>
            <h5 className="fw-bold mb-2">{title}</h5>
            <p className="text-muted small mb-4">{message}</p>
            <div className="d-flex gap-2 justify-content-center">
              <button className="btn btn-light rounded-pill px-4" onClick={onCancel}>Cancel</button>
              <button className={`btn ${confirmClass} rounded-pill px-4`} onClick={onConfirm}>{confirmLabel}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Action Dropdown ─────────────────────────────────────────────────────────

function ActionDropdown({ payment, onAction }) {
  const [open, setOpen] = useState(false);
  const actions = [
    { key: "mark_paid",           label: "Mark as Paid",           icon: "fa-check-circle",     color: "#059669", show: payment.status !== "paid" },
    { key: "mark_pending",        label: "Mark as Pending",        icon: "fa-clock",            color: "#D97706", show: payment.status !== "pending" },
    { key: "mark_partially_paid", label: "Mark as Partially Paid", icon: "fa-adjust",           color: "#7C3AED", show: payment.status !== "partially_paid" },
    { key: "mark_trial",          label: "Mark as Trial",          icon: "fa-flask",            color: "#0891B2", show: payment.status !== "trial" },
    { key: "mark_overdue",        label: "Mark as Overdue",        icon: "fa-exclamation-circle",color: "#DC2626", show: payment.status !== "overdue" },
    { key: "mark_expired",        label: "Mark as Expired",        icon: "fa-times-circle",     color: "#6B7280", show: payment.status !== "expired" },
    { key: "divider" },
    { key: "suspend_access",      label: "Suspend Access",         icon: "fa-ban",              color: "#9F1239", show: payment.status !== "suspended" },
    { key: "restore_access",      label: "Restore Access",         icon: "fa-rotate-left",      color: "#059669", show: payment.status === "suspended" },
    { key: "divider2" },
    { key: "edit",                label: "Edit Payment",           icon: "fa-pen",              color: "#1E40AF", show: true },
    { key: "delete",              label: "Delete",                 icon: "fa-trash",            color: "#DC2626", show: true },
  ].filter(a => a.key === "divider" || a.key === "divider2" || a.show);

  return (
    <div style={{ position: "relative" }}>
      <button
        id={`action-btn-${payment.id}`}
        className="btn btn-sm border-0"
        style={{ background: "#F1F5F9", borderRadius: 8, width: 32, height: 32, padding: 0 }}
        onClick={() => setOpen(o => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      >
        <i className="fa-solid fa-ellipsis-vertical text-muted" />
      </button>
      {open && (
        <div style={{
          position: "absolute", right: 0, top: 36, zIndex: 1000,
          background: "#fff", borderRadius: 14, boxShadow: "0 8px 32px rgba(0,0,0,0.14)",
          minWidth: 200, padding: "6px 0", border: "1px solid #E5E7EB"
        }}>
          {actions.map((a, i) =>
            a.key.startsWith("divider") ? (
              <div key={i} style={{ height: 1, background: "#F3F4F6", margin: "4px 0" }} />
            ) : (
              <button
                key={a.key}
                className="dropdown-item d-flex align-items-center gap-2 py-2 px-3"
                style={{ color: a.color, fontSize: 13, fontWeight: 500 }}
                onMouseDown={() => { setOpen(false); onAction(payment, a.key); }}
              >
                <i className={`fa-solid ${a.icon}`} style={{ width: 16 }} />
                {a.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

// ─── Payment Form Modal ───────────────────────────────────────────────────────

function PaymentModal({ API_URL, payment, companies, subscriptions, plans, onClose, onSaved }) {
  const isEdit = !!payment;
  const [form, setForm] = useState({
    company: payment?.company || "",
    subscription: payment?.subscription || "",
    plan: payment?.plan || "",
    amount: payment?.amount || "",
    status: payment?.status || "pending",
    payment_method: payment?.payment_method || "bank_transfer",
    invoice_number: payment?.invoice_number || "",
    due_date: payment?.due_date ? payment.due_date.slice(0, 10) : new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    paid_date: payment?.paid_date ? payment.paid_date.slice(0, 10) : "",
    notes: payment?.notes || "",
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // When company changes, auto-select its subscription
  const handleCompanyChange = (companyId) => {
    set("company", companyId);
    const sub = subscriptions.find(s => String(s.company) === String(companyId));
    if (sub) {
      set("subscription", sub.id);
      if (sub.plan) set("plan", sub.plan);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company || !form.subscription || !form.amount) {
      toast.error("Company, Subscription and Amount are required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        due_date: form.due_date ? new Date(form.due_date).toISOString() : null,
        paid_date: form.paid_date ? new Date(form.paid_date).toISOString() : null,
        plan: form.plan || null,
      };
      if (isEdit) {
        await axios.patch(`${API_URL}/accounts/payments/${payment.id}/`, payload);
        toast.success("Payment updated.");
      } else {
        await axios.post(`${API_URL}/accounts/payments/`, payload);
        toast.success("Payment created.");
      }
      onSaved();
      onClose();
    } catch (err) {
      const data = err.response?.data;
      if (data) {
        const msgs = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join(" | ");
        toast.error(msgs);
      } else {
        toast.error("Failed to save payment.");
      }
    } finally {
      setSaving(false);
    }
  };

  const field = (label, required, children) => (
    <div className="mb-3">
      <label className="form-label fw-semibold small mb-1">{label} {required && <span className="text-danger">*</span>}</label>
      {children}
    </div>
  );

  return (
    <div className="modal show d-block" style={{ background: "rgba(0,0,0,0.45)" }}>
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 24 }}>
          <div className="modal-header border-0 pb-0 px-4 pt-4">
            <h5 className="fw-bold mb-0">{isEdit ? "Edit Payment" : "Create Payment"}</h5>
            <button className="btn-close" onClick={onClose} />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body px-4 py-3">
              <div className="row g-3">
                <div className="col-md-6">
                  {field("Company", true,
                    <select className="form-select" value={form.company} onChange={e => handleCompanyChange(e.target.value)} disabled={isEdit}>
                      <option value="">— Select Company —</option>
                      {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  )}
                </div>
                <div className="col-md-6">
                  {field("Subscription", true,
                    <select className="form-select" value={form.subscription} onChange={e => set("subscription", e.target.value)} disabled={isEdit}>
                      <option value="">— Select Subscription —</option>
                      {subscriptions
                        .filter(s => !form.company || String(s.company) === String(form.company))
                        .map(s => <option key={s.id} value={s.id}>{s.company_name || s.id} ({s.status})</option>)}
                    </select>
                  )}
                </div>
                <div className="col-md-6">
                  {field("Plan",false,
                    <select className="form-select" value={form.plan} onChange={e => set("plan", e.target.value)}>
                      <option value="">— No Plan —</option>
                      {plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  )}
                </div>
                <div className="col-md-6">
                  {field("Amount (₹)", true,
                    <input className="form-control" type="number" step="0.01" min="0" value={form.amount} onChange={e => set("amount", e.target.value)} placeholder="0.00" />
                  )}
                </div>
                <div className="col-md-6">
                  {field("Status", true,
                    <select className="form-select" value={form.status} onChange={e => set("status", e.target.value)}>
                      {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  )}
                </div>
                <div className="col-md-6">
                  {field("Payment Method", false,
                    <select className="form-select" value={form.payment_method} onChange={e => set("payment_method", e.target.value)}>
                      {PAYMENT_METHODS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  )}
                </div>
                <div className="col-md-6">
                  {field("Invoice Number", false,
                    <input className="form-control font-monospace" value={form.invoice_number} onChange={e => set("invoice_number", e.target.value)} placeholder="Auto-generated if blank" />
                  )}
                </div>
                <div className="col-md-6">
                  {field("Due Date", true,
                    <input className="form-control" type="date" value={form.due_date} onChange={e => set("due_date", e.target.value)} />
                  )}
                </div>
                <div className="col-md-6">
                  {field("Paid Date", false,
                    <input className="form-control" type="date" value={form.paid_date} onChange={e => set("paid_date", e.target.value)} />
                  )}
                </div>
                <div className="col-12">
                  {field("Notes", false,
                    <textarea className="form-control" rows={2} value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Optional notes..." />
                  )}
                </div>
              </div>
            </div>
            <div className="modal-footer border-0 px-4 pb-4 pt-0">
              <button type="button" className="btn btn-light rounded-pill px-4" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary rounded-pill px-4 fw-semibold" disabled={saving}>
                {saving ? <><span className="spinner-border spinner-border-sm me-2" />Saving...</> : (isEdit ? "Update Payment" : "Create Payment")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── Stats Card ───────────────────────────────────────────────────────────────

function StatsCard({ label, value, icon, color, bg, sub }) {
  return (
    <div className="card border-0 h-100" style={{ borderRadius: 18, background: bg, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
      <div className="card-body p-4">
        <div className="d-flex align-items-start justify-content-between mb-2">
          <div style={{ background: `${color}20`, borderRadius: 12, width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <i className={`fa-solid ${icon}`} style={{ color, fontSize: 18 }} />
          </div>
        </div>
        <div className="fw-bold mb-1" style={{ fontSize: 22, color }}>{value}</div>
        <div className="text-muted small fw-semibold">{label}</div>
        {sub && <div className="text-muted-premium" style={{ fontSize: 11, marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

const PaymentManagement = () => {
  const { API_URL } = useAuth();
  const [payments, setPayments]         = useState([]);
  const [companies, setCompanies]       = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [plans, setPlans]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modal, setModal]               = useState(null); // null | { type: 'create' | 'edit', payment? }
  const [confirm, setConfirm]           = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  const fetchPayments = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/accounts/payments/`, { params: { page_size: 500 } });
      setPayments(res.data?.results || res.data || []);
    } catch { toast.error("Failed to load payments."); }
    finally { setLoading(false); }
  }, [API_URL]);

  useEffect(() => {
    fetchPayments();
    // Load supporting data for create/edit form
    axios.get(`${API_URL}/accounts/companies/?page_size=500`).then(r => setCompanies(r.data?.results || r.data || []));
    axios.get(`${API_URL}/accounts/subscriptions/?page_size=500`).then(r => setSubscriptions(r.data?.results || r.data || []));
    axios.get(`${API_URL}/accounts/pricing-plans/?page_size=500`).then(r => setPlans(r.data?.results || r.data || []));
  }, [fetchPayments, API_URL]);

  // ── Action handler ────────────────────────────────────────────────────────
  const handleAction = async (payment, actionKey) => {
    if (actionKey === "edit") { setModal({ type: "edit", payment }); return; }
    if (actionKey === "delete") {
      setConfirm({
        title: "Delete Payment",
        message: `Delete invoice ${payment.invoice_number}? This cannot be undone.`,
        confirmLabel: "Delete",
        onConfirm: async () => {
          setConfirm(null);
          try {
            await axios.delete(`${API_URL}/accounts/payments/${payment.id}/`);
            toast.success("Payment deleted.");
            fetchPayments();
          } catch { toast.error("Failed to delete payment."); }
        },
      });
      return;
    }
    // Status change actions
    const actionLabels = {
      mark_paid: "Mark as Paid", mark_pending: "Mark as Pending",
      mark_partially_paid: "Mark as Partially Paid", mark_trial: "Mark as Trial",
      mark_overdue: "Mark as Overdue", mark_expired: "Mark as Expired",
      suspend_access: "Suspend Access", restore_access: "Restore Access",
    };
    setConfirm({
      title: actionLabels[actionKey] || actionKey,
      message: `Are you sure you want to ${actionLabels[actionKey]?.toLowerCase()} for ${payment.company_name}?`,
      confirmLabel: "Confirm",
      confirmClass: ["suspend_access","mark_expired","mark_overdue"].includes(actionKey) ? "btn-danger" : "btn-primary",
      onConfirm: async () => {
        setConfirm(null);
        setActionLoading(payment.id);
        try {
          await axios.post(`${API_URL}/accounts/payments/${payment.id}/${actionKey}/`);
          toast.success(`${actionLabels[actionKey]} successful.`);
          fetchPayments();
        } catch (err) {
          toast.error(err.response?.data?.detail || "Action failed.");
        } finally { setActionLoading(null); }
      },
    });
  };

  // ── Filtered list ─────────────────────────────────────────────────────────
  const filtered = payments.filter(p => {
    const q = search.toLowerCase();
    const matchSearch = !q || (p.company_name || "").toLowerCase().includes(q)
      || (p.invoice_number || "").toLowerCase().includes(q)
      || (p.plan_name || "").toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  // ── Stats ──────────────────────────────────────────────────────────────────
  const totalPaid    = payments.filter(p => p.status === "paid").reduce((s, p) => s + parseFloat(p.amount || 0), 0);
  const totalPending = payments.filter(p => p.status === "pending").reduce((s, p) => s + parseFloat(p.amount || 0), 0);
  const totalOverdue = payments.filter(p => p.status === "overdue").reduce((s, p) => s + parseFloat(p.amount || 0), 0);
  const totalAmount  = payments.reduce((s, p) => s + parseFloat(p.amount || 0), 0);

  const STATUSES = [
    { value: "all", label: "All" },
    ...Object.entries(STATUS_CONFIG).map(([k, v]) => ({ value: k, label: v.label })),
  ];

  return (
    <div className="pb-5">
      {confirm && <ConfirmDialog {...confirm} onCancel={() => setConfirm(null)} />}
      {modal && (
        <PaymentModal
          API_URL={API_URL}
          payment={modal.type === "edit" ? modal.payment : null}
          companies={companies}
          subscriptions={subscriptions}
          plans={plans}
          onClose={() => setModal(null)}
          onSaved={fetchPayments}
        />
      )}

      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Payment Management</h2>
          <p className="text-muted-premium mb-0">Track and manage all company invoices and payments.</p>
        </div>
        <button
          className="btn btn-primary rounded-pill fw-semibold px-4"
          style={{ boxShadow: "0 4px 12px rgba(59,130,246,0.3)" }}
          onClick={() => setModal({ type: "create" })}
        >
          <i className="fa-solid fa-plus me-2" />New Payment
        </button>
      </div>

      {/* Stats */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <StatsCard label="Total Revenue" value={fmt(totalAmount)} icon="fa-indian-rupee-sign" color="#1E40AF" bg="#EFF6FF" />
        </div>
        <div className="col-6 col-md-3">
          <StatsCard label="Collected (Paid)" value={fmt(totalPaid)} icon="fa-check-circle" color="#059669" bg="#ECFDF5"
            sub={`${payments.filter(p => p.status === "paid").length} payments`} />
        </div>
        <div className="col-6 col-md-3">
          <StatsCard label="Pending" value={fmt(totalPending)} icon="fa-clock" color="#D97706" bg="#FFFBEB"
            sub={`${payments.filter(p => p.status === "pending").length} payments`} />
        </div>
        <div className="col-6 col-md-3">
          <StatsCard label="Overdue" value={fmt(totalOverdue)} icon="fa-exclamation-circle" color="#DC2626" bg="#FEF2F2"
            sub={`${payments.filter(p => p.status === "overdue").length} payments`} />
        </div>
      </div>

      {/* Filters */}
      <div className="card premium-stat-card border-0" style={{ borderRadius: 18 }}>
        <div className="card-body p-3">
          <div className="d-flex flex-wrap gap-3 align-items-center">
            {/* Search */}
            <div className="input-group" style={{ maxWidth: 280 }}>
              <span className="input-group-text border-0" style={{ background: "#F1F5F9" }}>
                <i className="fa-solid fa-search text-muted" style={{ fontSize: 13 }} />
              </span>
              <input
                className="form-control border-0"
                style={{ background: "#F1F5F9" }}
                placeholder="Search company, invoice, plan..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            {/* Status filter pills */}
            <div className="d-flex flex-wrap gap-2">
              {STATUSES.map(s => (
                <button
                  key={s.value}
                  className="btn btn-sm rounded-pill fw-semibold"
                  style={{
                    background: statusFilter === s.value ? "#1E40AF" : "#F1F5F9",
                    color: statusFilter === s.value ? "#fff" : "#374151",
                    border: "none",
                    fontSize: 12,
                    padding: "4px 14px",
                    transition: "all 0.15s",
                  }}
                  onClick={() => setStatusFilter(s.value)}
                >
                  {s.label}
                  {s.value !== "all" && (
                    <span className="ms-1 opacity-75">
                      ({payments.filter(p => p.status === s.value).length})
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card premium-stat-card border-0" style={{ borderRadius: 20 }}>
        <div className="table-responsive">
          <table className="table table-hover mb-0 align-middle">
            <thead style={{ background: "#F8FAFC" }}>
              <tr>
                <th className="fw-semibold ps-4 py-3 text-muted small border-0">INVOICE #</th>
                <th className="fw-semibold py-3 text-muted small border-0">COMPANY</th>
                <th className="fw-semibold py-3 text-muted small border-0">PLAN</th>
                <th className="fw-semibold py-3 text-muted small border-0">AMOUNT</th>
                <th className="fw-semibold py-3 text-muted small border-0">METHOD</th>
                <th className="fw-semibold py-3 text-muted small border-0">STATUS</th>
                <th className="fw-semibold py-3 text-muted small border-0">DUE DATE</th>
                <th className="fw-semibold py-3 text-muted small border-0">PAID DATE</th>
                <th className="fw-semibold py-3 text-muted small border-0 text-end pe-4">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="text-center py-5">
                    <div className="spinner-border text-primary" />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-5">
                    <i className="fa-solid fa-file-invoice-dollar fa-2x text-muted mb-3 d-block" />
                    <div className="text-muted fw-semibold">No payments found</div>
                    <div className="text-muted small mt-1">Try adjusting your filters or create a new payment</div>
                  </td>
                </tr>
              ) : (
                filtered.map(p => (
                  <tr
                    key={p.id}
                    style={{
                      opacity: actionLoading === p.id ? 0.5 : 1,
                      borderLeft: isOverdue(p) ? "3px solid #DC2626" : "3px solid transparent",
                    }}
                  >
                    <td className="ps-4 py-3">
                      <span className="font-monospace small fw-semibold text-muted">{p.invoice_number}</span>
                    </td>
                    <td className="py-3">
                      <div className="fw-semibold" style={{ fontSize: 14 }}>{p.company_name}</div>
                      <div className="text-muted-premium" style={{ fontSize: 11 }}>Sub: {p.subscription_status || "—"}</div>
                    </td>
                    <td className="py-3">
                      {p.plan_name
                        ? <span className="badge text-bg-light fw-semibold" style={{ fontSize: 11 }}>{p.plan_name}</span>
                        : <span className="text-muted small">—</span>}
                    </td>
                    <td className="py-3 fw-bold" style={{ fontSize: 15, color: "#1E293B" }}>{fmt(p.amount)}</td>
                    <td className="py-3">
                      <span className="text-muted small">{p.payment_method_display || "—"}</span>
                    </td>
                    <td className="py-3">
                      <StatusBadge status={p.status} />
                      {isOverdue(p) && <div className="text-danger" style={{ fontSize: 10, marginTop: 2 }}>⚠ Overdue</div>}
                    </td>
                    <td className="py-3 text-muted small">{fmtDate(p.due_date)}</td>
                    <td className="py-3 text-muted small">{fmtDate(p.paid_date)}</td>
                    <td className="py-3 text-end pe-4">
                      <ActionDropdown payment={p} onAction={handleAction} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 && (
          <div className="px-4 py-3 border-top d-flex justify-content-between align-items-center" style={{ background: "#FAFBFC" }}>
            <span className="text-muted small">
              Showing <strong>{filtered.length}</strong> of <strong>{payments.length}</strong> payments
            </span>
            <span className="text-muted small">
              Total: <strong className="text-dark">{fmt(filtered.reduce((s, p) => s + parseFloat(p.amount || 0), 0))}</strong>
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentManagement;
