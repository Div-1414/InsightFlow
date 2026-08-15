import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import EmptyState from "../components/EmptyState";

// ─── Custom Confirm Dialog ────────────────────────────────────────────────────

const ConfirmDialog = ({ message, onConfirm, onCancel, danger = true }) => (
  <div
    style={{
      position: "fixed", inset: 0, zIndex: 2000,
      background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}
    onClick={onCancel}
  >
    <div
      className="p-4"
      style={{
        background: "#fff", borderRadius: 16, maxWidth: 420, width: "90%",
        boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
      }}
      onClick={e => e.stopPropagation()}
    >
      <div className="d-flex align-items-center gap-3 mb-3">
        <div style={{
          width: 44, height: 44, borderRadius: "50%",
          background: danger ? "#fee2e2" : "#dbeafe",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <i className={`fa-solid ${danger ? "fa-triangle-exclamation" : "fa-circle-info"}`}
            style={{ color: danger ? "#ef4444" : "#3b82f6" }} />
        </div>
        <div>
          <div className="fw-bold" style={{ color: "#111827" }}>Confirm Action</div>
          <div className="text-muted-premium" style={{ fontSize: "0.85rem" }}>Please review before proceeding.</div>
        </div>
      </div>
      <p style={{ color: "#374151", fontSize: "0.9rem" }} className="mb-4">{message}</p>
      <div className="d-flex gap-2 justify-content-end">
        <button className="btn btn-light rounded-pill px-4" onClick={onCancel}>Cancel</button>
        <button
          className={`btn ${danger ? "btn-danger" : "btn-primary"} rounded-pill px-4 fw-semibold`}
          onClick={onConfirm}
        >Confirm</button>
      </div>
    </div>
  </div>
);

// ─── Status Config ────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  active:    { bg: "#d1fae5", color: "#065f46", label: "Active",    icon: "fa-circle-check" },
  trial:     { bg: "#dbeafe", color: "#1e40af", label: "Trial",     icon: "fa-clock" },
  expired:   { bg: "#fee2e2", color: "#991b1b", label: "Expired",   icon: "fa-calendar-xmark" },
  suspended: { bg: "#fef3c7", color: "#92400e", label: "Suspended", icon: "fa-pause-circle" },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { bg: "#f1f5f9", color: "#475569", label: status, icon: "fa-question" };
  return (
    <span className="badge rounded-pill d-inline-flex align-items-center gap-1 px-3"
      style={{ background: cfg.bg, color: cfg.color, fontSize: "0.75rem", fontWeight: 600 }}>
      <i className={`fa-solid ${cfg.icon}`} style={{ fontSize: "0.65rem" }} />
      {cfg.label}
    </span>
  );
};

// ─── Plan Selector Modal ──────────────────────────────────────────────────────

const PlanSelectorModal = ({ plans, currentPlanId, title, description, onSelect, onCancel }) => {
  const [selectedPlan, setSelectedPlan] = useState(currentPlanId || "");
  const [billingCycle, setBillingCycle] = useState("monthly");
  const PLAN_TYPE_ICONS = { inventory: "fa-boxes-stacked", business_suite: "fa-layer-group" };
  const PLAN_TYPE_COLORS = { inventory: "#3b82f6", business_suite: "#10b981" };

  return (
    <div
      className="modal show d-block"
      style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)", zIndex: 1200 }}
      onClick={e => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable" style={{ maxWidth: 500 }}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 20 }}>
          <div className="modal-header border-0 px-4 pt-4 pb-2">
            <div>
              <h5 className="modal-title fw-bold mb-0">{title}</h5>
              <p className="text-muted-premium mb-0" style={{ fontSize: "0.85rem" }}>{description}</p>
            </div>
            <button className="btn-close" onClick={onCancel} />
          </div>
          <div className="modal-body px-4">
            {/* Billing Cycle */}
            <label className="form-label fw-semibold small mb-2">Billing Cycle</label>
            <div className="d-flex gap-2 mb-3">
              {["monthly", "yearly"].map(c => (
                <button key={c} type="button"
                  onClick={() => setBillingCycle(c)}
                  className="btn btn-sm rounded-pill fw-semibold px-4"
                  style={{
                    background: billingCycle === c ? "#6366f1" : "#eef2ff",
                    color: billingCycle === c ? "#fff" : "#6366f1", border: "none",
                  }}>
                  {c === "monthly" ? "Monthly" : "Yearly"}
                </button>
              ))}
            </div>

            {/* Plan List */}
            <label className="form-label fw-semibold small mb-2">Select Plan *</label>
            <div className="d-flex flex-column gap-2">
              {plans.length === 0 && <p className="text-muted-premium">No active plans available. Create plans first.</p>}
              {plans.map(plan => {
                const color = PLAN_TYPE_COLORS[plan.plan_type] || "#6366f1";
                const icon = PLAN_TYPE_ICONS[plan.plan_type] || "fa-tags";
                const isSelected = selectedPlan === plan.id;
                return (
                  <div
                    key={plan.id}
                    onClick={() => setSelectedPlan(plan.id)}
                    className="d-flex align-items-center gap-3 p-3"
                    style={{
                      borderRadius: 12, cursor: "pointer",
                      border: `2px solid ${isSelected ? color : "#e2e8f0"}`,
                      background: isSelected ? color + "0d" : "#fff",
                      transition: "all 0.15s",
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                      style={{ width: 36, height: 36, background: color + "18" }}>
                      <i className={`fa-solid ${icon}`} style={{ color, fontSize: "0.9rem" }} />
                    </div>
                    <div className="flex-grow-1">
                      <div className="fw-semibold" style={{ color: "#1e293b", fontSize: "0.9rem" }}>{plan.name}</div>
                      <div className="text-muted-premium" style={{ fontSize: "0.75rem" }}>
                        {billingCycle === "monthly"
                          ? (+plan.price_monthly === 0 ? "Free" : `₹${(+plan.price_monthly).toLocaleString()}/mo`)
                          : (+plan.price_yearly === 0 ? "Free" : `₹${(+plan.price_yearly).toLocaleString()}/yr`)}
                        {plan.has_inventory && " · Inventory"}
                        {plan.has_analytics && " · Analytics"}
                      </div>
                    </div>
                    {isSelected && <i className="fa-solid fa-circle-check" style={{ color }} />}
                    {plan.id === currentPlanId && !isSelected && (
                      <span className="badge" style={{ background: "#e2e8f0", color: "#64748b", fontSize: "0.68rem" }}>Current</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="modal-footer border-0 px-4 pb-4">
            <button className="btn btn-light rounded-pill px-4" onClick={onCancel}>Cancel</button>
            <button
              className="btn btn-primary rounded-pill px-4 fw-semibold"
              disabled={!selectedPlan}
              onClick={() => selectedPlan && onSelect(selectedPlan, billingCycle)}
            >
              Confirm
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Extend Modal ─────────────────────────────────────────────────────────────

const ExtendModal = ({ sub, onExtend, onCancel }) => {
  const [days, setDays] = useState(30);
  return (
    <div
      className="modal show d-block"
      style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)", zIndex: 1200 }}
      onClick={e => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 400 }}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 20 }}>
          <div className="modal-header border-0 px-4 pt-4 pb-2">
            <h5 className="modal-title fw-bold">Extend Subscription</h5>
            <button className="btn-close" onClick={onCancel} />
          </div>
          <div className="modal-body px-4">
            <p className="text-muted mb-3" style={{ fontSize: "0.9rem" }}>
              Extending <strong>{sub.company_name}</strong>'s subscription.
              Current end date: <strong>{sub.end_date ? new Date(sub.end_date).toLocaleDateString("en-IN") : "—"}</strong>
            </p>
            <label className="form-label fw-semibold">Days to Extend</label>
            <div className="d-flex gap-2 mb-3 flex-wrap">
              {[7, 14, 30, 60, 90, 180, 365].map(d => (
                <button key={d} type="button"
                  onClick={() => setDays(d)}
                  className="btn btn-sm rounded-pill"
                  style={{
                    background: days === d ? "#6366f1" : "#eef2ff",
                    color: days === d ? "#fff" : "#6366f1", border: "none", fontWeight: 600,
                  }}>
                  {d} days
                </button>
              ))}
            </div>
            <input type="number" className="form-control" value={days} min={1} max={3650}
              onChange={e => setDays(Math.max(1, +e.target.value))} />
          </div>
          <div className="modal-footer border-0 px-4 pb-4">
            <button className="btn btn-light rounded-pill px-4" onClick={onCancel}>Cancel</button>
            <button className="btn btn-primary rounded-pill px-4 fw-semibold" onClick={() => onExtend(days)}>
              Extend {days} day{days !== 1 ? "s" : ""}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Action Dropdown ──────────────────────────────────────────────────────────

const ActionDropdown = ({ sub, onAction, disabled }) => {
  const [open, setOpen] = useState(false);
  const ref = React.useRef();

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const actions = [
    { key: "assign",     label: "Assign Plan",  icon: "fa-tag",           show: true },
    { key: "upgrade",    label: "Upgrade Plan",  icon: "fa-arrow-up",      show: sub.plan != null },
    { key: "suspend",    label: "Suspend",       icon: "fa-pause-circle",  show: sub.status !== "suspended" },
    { key: "reactivate", label: "Reactivate",    icon: "fa-circle-play",   show: ["suspended", "expired"].includes(sub.status) },
    { key: "expire",     label: "Mark Expired",  icon: "fa-calendar-xmark",show: sub.status === "active" },
    { key: "extend",     label: "Extend",        icon: "fa-clock-rotate-left", show: true },
    { key: "renew",      label: "Renew (30d)",   icon: "fa-rotate",        show: true },
  ].filter(a => a.show);

  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <button
        className="btn btn-sm rounded-pill fw-semibold"
        style={{ background: "#f1f5f9", border: "none", color: "#475569", padding: "4px 12px" }}
        onClick={() => setOpen(v => !v)}
        disabled={disabled}
      >
        <i className="fa-solid fa-ellipsis-vertical me-1" />Actions
      </button>
      {open && (
        <div
          style={{
            position: "absolute", right: 0, top: "100%", marginTop: 4, zIndex: 100,
            background: "#fff", borderRadius: 12, boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
            minWidth: 180, padding: "4px 0",
          }}
        >
          {actions.map(a => (
            <button
              key={a.key}
              className="btn btn-sm w-100 text-start px-3 py-2"
              style={{ borderRadius: 0, fontSize: "0.85rem", color: a.key === "suspend" || a.key === "expire" ? "#dc2626" : "#1e293b" }}
              onClick={() => { setOpen(false); onAction(a.key, sub); }}
            >
              <i className={`fa-solid ${a.icon} me-2`} style={{ width: 16 }} />
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const SubscriptionManagement = () => {
  const { API_URL } = useAuth();

  const [subscriptions, setSubscriptions] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(null); // id of subscription being acted on
  const [confirm, setConfirm] = useState(null);
  const [planModal, setPlanModal] = useState(null);  // { sub, action }
  const [extendModal, setExtendModal] = useState(null); // sub
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchData = useCallback(async () => {
    try {
      const [subsRes, plansRes] = await Promise.all([
        axios.get(`${API_URL}/accounts/subscriptions/?ordering=-created_at`),
        axios.get(`${API_URL}/accounts/pricing-plans/?ordering=display_order,price_monthly`),
      ]);
      setSubscriptions(subsRes.data?.results || subsRes.data || []);
      setPlans(plansRes.data?.results || plansRes.data || []);
    } catch { toast.error("Failed to load subscriptions"); }
    finally { setLoading(false); }
  }, [API_URL]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const activePlans = plans.filter(p => p.is_active && p.status === "active");

  // ── Action handler ────────────────────────────────────────────────────────

  const handleAction = async (action, sub) => {
    if (action === "assign") {
      setPlanModal({ sub, action: "assign" });
      return;
    }
    if (action === "upgrade") {
      setPlanModal({ sub, action: "upgrade" });
      return;
    }
    if (action === "extend") {
      setExtendModal(sub);
      return;
    }

    const messages = {
      suspend:    { msg: `Suspend "${sub.company_name}"'s subscription? Access will be revoked immediately.`, danger: true },
      expire:     { msg: `Mark "${sub.company_name}"'s subscription as expired? Company access will stop.`, danger: true },
      reactivate: { msg: `Reactivate "${sub.company_name}"'s subscription? Access will be restored.`, danger: false },
      renew:      { msg: `Renew "${sub.company_name}"'s subscription for another 30 days?`, danger: false },
    };

    const cfg = messages[action];
    if (!cfg) return;

    setConfirm({
      ...cfg,
      onConfirm: async () => {
        setConfirm(null);
        await performAction(action, sub.id);
      },
    });
  };

  const performAction = async (action, subId, body = {}) => {
    setWorking(subId);
    try {
      await axios.post(`${API_URL}/accounts/subscriptions/${subId}/${action}/`, body);
      toast.success(`Action "${action}" applied successfully.`);
      await fetchData();
    } catch (err) {
      const msg = err?.response?.data?.error || `Failed to ${action} subscription.`;
      toast.error(msg);
    } finally { setWorking(null); }
  };

  const handlePlanSelected = async (planId, billingCycle) => {
    const { sub, action } = planModal;
    setPlanModal(null);
    await performAction(action, sub.id, { plan_id: planId, billing_cycle: billingCycle });
  };

  const handleExtend = async (days) => {
    const sub = extendModal;
    setExtendModal(null);
    await performAction("extend", sub.id, { days });
  };

  // ── Filter ────────────────────────────────────────────────────────────────

  const filtered = subscriptions.filter(sub => {
    const matchSearch = !search ||
      sub.company_name?.toLowerCase().includes(search.toLowerCase()) ||
      sub.plan_name?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || sub.status === statusFilter;
    return matchSearch && matchStatus;
  });

  // ── Stats ─────────────────────────────────────────────────────────────────

  const stats = {
    total:     subscriptions.length,
    active:    subscriptions.filter(s => s.status === "active").length,
    trial:     subscriptions.filter(s => s.status === "trial").length,
    expired:   subscriptions.filter(s => s.status === "expired").length,
    suspended: subscriptions.filter(s => s.status === "suspended").length,
  };

  return (
    <div className="pb-5">
      {confirm && <ConfirmDialog {...confirm} onCancel={() => setConfirm(null)} />}
      {planModal && (
        <PlanSelectorModal
          plans={activePlans}
          currentPlanId={planModal.sub?.plan}
          title={planModal.action === "assign" ? "Assign Plan" : "Upgrade / Downgrade Plan"}
          description={planModal.action === "assign"
            ? `Assign a plan to ${planModal.sub?.company_name}. Assigning a paid plan changes status to Active.`
            : `Change the plan for ${planModal.sub?.company_name}.`}
          onSelect={handlePlanSelected}
          onCancel={() => setPlanModal(null)}
        />
      )}
      {extendModal && (
        <ExtendModal sub={extendModal} onExtend={handleExtend} onCancel={() => setExtendModal(null)} />
      )}

      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Subscription Management</h2>
          <p className="text-muted-premium mb-0">
            Manage subscriptions for every company. Assign, upgrade, suspend, extend, or expire subscriptions.
            Company status syncs automatically.
          </p>
        </div>
        <button className="btn btn-outline-secondary rounded-pill fw-semibold px-4" onClick={fetchData} title="Refresh">
          <i className="fa-solid fa-rotate me-2" />Refresh
        </button>
      </div>

      {/* Stats Row */}
      <div className="row g-3 mb-4">
        {[
          { label: "Total",     value: stats.total,     icon: "fa-users",          color: "#6366f1", bg: "#eef2ff" },
          { label: "Active",    value: stats.active,    icon: "fa-circle-check",   color: "#10b981", bg: "#d1fae5" },
          { label: "Trial",     value: stats.trial,     icon: "fa-clock",          color: "#3b82f6", bg: "#dbeafe" },
          { label: "Expired",   value: stats.expired,   icon: "fa-calendar-xmark", color: "#ef4444", bg: "#fee2e2" },
          { label: "Suspended", value: stats.suspended, icon: "fa-pause-circle",   color: "#f59e0b", bg: "#fef3c7" },
        ].map(s => (
          <div key={s.label} className="col-6 col-md">
            <div className="card border-0" style={{ borderRadius: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              <div className="card-body p-3 d-flex align-items-center gap-2">
                <div className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                  style={{ width: 36, height: 36, background: s.bg }}>
                  <i className={`fa-solid ${s.icon}`} style={{ color: s.color, fontSize: "0.85rem" }} />
                </div>
                <div>
                  <div className="text-muted-premium" style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</div>
                  <div className="fw-bold" style={{ color: s.color, lineHeight: 1, fontSize: "1.3rem" }}>{s.value}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Search + Filter Bar */}
      <div className="d-flex gap-3 mb-4 flex-wrap align-items-center">
        <div className="position-relative flex-grow-1" style={{ maxWidth: 360 }}>
          <i className="fa-solid fa-search position-absolute"
            style={{ left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", fontSize: "0.85rem" }} />
          <input
            className="form-control rounded-pill"
            style={{ paddingLeft: 38, paddingRight: 16, border: "1.5px solid #e2e8f0" }}
            placeholder="Search by company or plan…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="d-flex gap-2 flex-wrap">
          {["all", "active", "trial", "expired", "suspended"].map(s => {
            const cfg = s === "all" ? { color: "#6366f1", bg: "#eef2ff" } : { color: STATUS_CONFIG[s]?.color, bg: STATUS_CONFIG[s]?.bg };
            return (
              <button key={s} onClick={() => setStatusFilter(s)}
                className="btn btn-sm rounded-pill fw-semibold px-3"
                style={{
                  background: statusFilter === s ? cfg.color : cfg.bg,
                  color: statusFilter === s ? "#fff" : cfg.color,
                  border: "none",
                }}>
                {s === "all" ? `All (${stats.total})` : `${STATUS_CONFIG[s]?.label} (${stats[s] || 0})`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subscriptions Table */}
      {loading ? (
        <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="fa-file-contract" title="No Subscriptions Found"
          description={search || statusFilter !== "all" ? "Try changing your search or filter." : "No companies have been registered yet."} />
      ) : (
        <div className="card premium-stat-card border-0" style={{ borderRadius: 20, overflow: "hidden" }}>
          <div className="table-responsive">
            <table className="table table-hover mb-0 align-middle">
              <thead style={{ background: "#f8fafc" }}>
                <tr>
                  <th className="fw-semibold ps-4 py-3" style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Company</th>
                  <th className="fw-semibold py-3" style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Plan</th>
                  <th className="fw-semibold py-3" style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Sub Status</th>
                  <th className="fw-semibold py-3" style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Co. Status</th>
                  <th className="fw-semibold py-3" style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Access</th>
                  <th className="fw-semibold py-3" style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Expires</th>
                  <th className="fw-semibold py-3" style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Billing</th>
                  <th className="fw-semibold text-end pe-4 py-3" style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(sub => {
                  const isExpiring = sub.end_date && new Date(sub.end_date) < new Date(Date.now() + 7 * 86400000);
                  const isWorking = working === sub.id;
                  return (
                    <tr key={sub.id} style={{ opacity: isWorking ? 0.6 : 1, transition: "opacity 0.2s" }}>
                      {/* Company */}
                      <td className="ps-4 py-3">
                        <div className="fw-semibold" style={{ color: "#1e293b", fontSize: "0.9rem" }}>{sub.company_name}</div>
                        <div className="text-muted-premium" style={{ fontSize: "0.73rem" }}>
                          {sub.is_trial && <span className="me-1"><i className="fa-solid fa-flask me-1 text-primary" />Trial</span>}
                          {sub.auto_renew && <span><i className="fa-solid fa-rotate me-1 text-success" />Auto-renew</span>}
                        </div>
                      </td>
                      {/* Plan */}
                      <td className="py-3">
                        {sub.plan_name ? (
                          <div>
                            <div className="fw-semibold" style={{ fontSize: "0.88rem", color: "#1e293b" }}>{sub.plan_name}</div>
                            <div className="text-muted-premium" style={{ fontSize: "0.73rem", textTransform: "capitalize" }}>{sub.plan_type?.replace("_", " ")}</div>
                          </div>
                        ) : (
                          <span className="badge rounded-pill px-2" style={{ background: "#f1f5f9", color: "#94a3b8", fontSize: "0.72rem" }}>No Plan</span>
                        )}
                      </td>
                      {/* Sub Status */}
                      <td className="py-3"><StatusBadge status={sub.status} /></td>
                      {/* Company Status */}
                      <td className="py-3">
                        <span className="badge rounded-pill px-2 py-1" style={{
                          background: STATUS_CONFIG[sub.company_status]?.bg || "#f1f5f9",
                          color: STATUS_CONFIG[sub.company_status]?.color || "#475569",
                          fontSize: "0.72rem",
                        }}>
                          {sub.company_status || "unknown"}
                        </span>
                      </td>
                      {/* Access */}
                      <td className="py-3">
                        <div className="d-flex flex-column gap-1">
                          <span className="badge rounded-pill px-2" style={{
                            background: sub.can_access_inventory ? "#eff6ff" : "#f1f5f9",
                            color: sub.can_access_inventory ? "#3b82f6" : "#94a3b8",
                            fontSize: "0.68rem",
                          }}>
                            <i className="fa-solid fa-boxes-stacked me-1" />
                            {sub.can_access_inventory ? "Inventory ✓" : "Inventory ✗"}
                          </span>
                          <span className="badge rounded-pill px-2" style={{
                            background: sub.can_access_analytics ? "#f5f3ff" : "#f1f5f9",
                            color: sub.can_access_analytics ? "#8b5cf6" : "#94a3b8",
                            fontSize: "0.68rem",
                          }}>
                            <i className="fa-solid fa-chart-line me-1" />
                            {sub.can_access_analytics ? "Analytics ✓" : "Analytics ✗"}
                          </span>
                        </div>
                      </td>
                      {/* Expiry */}
                      <td className="py-3">
                        <div style={{
                          fontSize: "0.83rem",
                          color: isExpiring && sub.status === "active" ? "#ef4444" : "#374151",
                          fontWeight: isExpiring ? 600 : 400,
                        }}>
                          {sub.end_date ? new Date(sub.end_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                          {isExpiring && sub.status === "active" && (
                            <div style={{ fontSize: "0.7rem", color: "#ef4444" }}>
                              <i className="fa-solid fa-triangle-exclamation me-1" />Expiring soon
                            </div>
                          )}
                        </div>
                      </td>
                      {/* Billing */}
                      <td className="py-3">
                        <span style={{ fontSize: "0.83rem", color: "#64748b", textTransform: "capitalize" }}>
                          {sub.billing_cycle || "—"}
                        </span>
                      </td>
                      {/* Actions */}
                      <td className="text-end pe-4 py-3">
                        <ActionDropdown sub={sub} onAction={handleAction} disabled={isWorking} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* Footer */}
          <div className="px-4 py-3" style={{ background: "#f8fafc", borderTop: "1px solid #f1f5f9", fontSize: "0.82rem", color: "#64748b" }}>
            Showing {filtered.length} of {subscriptions.length} subscription{subscriptions.length !== 1 ? "s" : ""}
          </div>
        </div>
      )}
    </div>
  );
};

export default SubscriptionManagement;
