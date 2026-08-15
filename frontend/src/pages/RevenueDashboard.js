import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmt = (n) =>
  `₹${parseFloat(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;

const fmtFull = (n) =>
  `₹${parseFloat(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const STATUS_COLORS = {
  paid: "#059669",
  pending: "#D97706",
  overdue: "#DC2626",
  partially_paid: "#7C3AED",
  trial: "#0891B2",
  expired: "#6B7280",
  suspended: "#9F1239",
};

const PLAN_COLORS = ["#D4A017", "#10B981", "#F59E0B", "#B87333", "#EC4899", "#14B8A6"];

const PERIOD_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "week",  label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "year",  label: "This Year" },
  { value: "custom",label: "Custom" },
];

// ─── KPI Card ────────────────────────────────────────────────────────────────

function KpiCard({ label, value, icon, color, bg, sub, trend }) {
  return (
    <div
      className="card border-0 h-100"
      style={{
        borderRadius: 20,
        background: bg || "#fff",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.06)",
        transition: "transform 0.2s",
      }}
      onMouseEnter={e => (e.currentTarget.style.transform = "translateY(-2px)")}
      onMouseLeave={e => (e.currentTarget.style.transform = "translateY(0)")}
    >
      <div className="card-body p-4">
        <div className="d-flex align-items-start justify-content-between mb-3">
          <div
            style={{
              background: `${color}18`,
              borderRadius: 14,
              width: 48,
              height: 48,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <i className={`fa-solid ${icon}`} style={{ color, fontSize: 20 }} />
          </div>
          {trend !== undefined && (
            <span style={{ fontSize: 12, color: trend >= 0 ? "#059669" : "#DC2626", fontWeight: 600 }}>
              {trend >= 0 ? "▲" : "▼"} {Math.abs(trend)}%
            </span>
          )}
        </div>
        <div className="fw-bold mb-1" style={{ fontSize: 24, color: "#1E293B" }}>{value}</div>
        <div className="fw-semibold text-muted small">{label}</div>
        {sub && <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 4 }}>{sub}</div>}
      </div>
    </div>
  );
}

// ─── Chart Card ──────────────────────────────────────────────────────────────

function ChartCard({ title, subtitle, children, height = 280 }) {
  return (
    <div
      className="card border-0 h-100"
      style={{
        borderRadius: 20,
        boxShadow: "0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.06)",
      }}
    >
      <div className="card-body p-4">
        <div className="mb-3">
          <h6 className="fw-bold mb-0" style={{ fontSize: 15 }}>{title}</h6>
          {subtitle && <div className="text-muted small mt-1">{subtitle}</div>}
        </div>
        <div style={{ height }}>{children}</div>
      </div>
    </div>
  );
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

const RevenueTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 12, padding: "10px 14px", boxShadow: "0 4px 16px rgba(0,0,0,0.12)" }}>
      <div className="fw-semibold mb-1" style={{ fontSize: 13 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, fontSize: 12, fontWeight: 600 }}>
          {p.name}: {p.name === "Revenue" ? fmtFull(p.value) : p.value}
        </div>
      ))}
    </div>
  );
};

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyChart({ message = "No data available for this period" }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center h-100 text-muted">
      <i className="fa-solid fa-chart-bar fa-2x mb-3 opacity-25" />
      <div className="small">{message}</div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

const RevenueDashboard = () => {
  const { API_URL } = useAuth();
  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [period, setPeriod]     = useState("month");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo]     = useState(new Date().toISOString().slice(0, 10));

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { period };
      if (period === "custom") {
        params.date_from = dateFrom;
        params.date_to   = dateTo;
      }
      const res = await axios.get(`${API_URL}/accounts/revenue-dashboard/`, { params });
      setData(res.data);
    } catch (err) {
      setError("Failed to load revenue data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [API_URL, period, dateFrom, dateTo]);

  useEffect(() => {
    if (period !== "custom" || (dateFrom && dateTo)) {
      fetchData();
    }
  }, [fetchData]);

  // ── Custom period apply ───────────────────────────────────────────────────
  const handleApplyCustom = () => {
    if (!dateFrom || !dateTo) return;
    fetchData();
  };

  // ── Chart data processing ─────────────────────────────────────────────────
  const monthlyTrend = data?.monthly_trend || [];
  const planBreakdown = data?.plan_breakdown || [];
  const statusDist = (data?.status_distribution || []).filter(s => s.count > 0);

  const hasMonthlyData = monthlyTrend.some(m => m.revenue > 0 || m.new_companies > 0);
  const hasPlanData    = planBreakdown.some(p => p.payment_count > 0);
  const hasStatusData  = statusDist.length > 0;

  if (loading && !data) {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{ minHeight: 400 }}>
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" />
          <div className="text-muted-premium">Loading revenue data...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-5">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-start mb-4 gap-3">
        <div>
          <h2 className="fw-bold mb-1">Revenue Dashboard</h2>
          <p className="text-muted-premium mb-0">Real-time financial overview across all companies.</p>
        </div>
        <button
          className="btn btn-light border rounded-pill px-3 py-2"
          style={{ fontSize: 13 }}
          onClick={fetchData}
          disabled={loading}
        >
          <i className={`fa-solid fa-rotate-right me-2 ${loading ? "fa-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Period Filter */}
      <div className="card premium-stat-card border-0" style={{ borderRadius: 18 }}>
        <div className="card-body p-3">
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <span className="text-muted small fw-semibold me-1">Period:</span>
            {PERIOD_OPTIONS.map(opt => (
              <button
                key={opt.value}
                className="btn btn-sm rounded-pill fw-semibold"
                style={{
                  background: period === opt.value ? "#1E40AF" : "#F1F5F9",
                  color: period === opt.value ? "#fff" : "#374151",
                  border: "none",
                  padding: "5px 16px",
                  fontSize: 13,
                  transition: "all 0.15s",
                }}
                onClick={() => setPeriod(opt.value)}
              >
                {opt.label}
              </button>
            ))}
            {period === "custom" && (
              <div className="d-flex align-items-center gap-2 ms-2">
                <input
                  type="date"
                  className="form-control form-control-sm"
                  style={{ maxWidth: 140, fontSize: 13 }}
                  value={dateFrom}
                  max={dateTo}
                  onChange={e => setDateFrom(e.target.value)}
                />
                <span className="text-muted small">to</span>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  style={{ maxWidth: 140, fontSize: 13 }}
                  value={dateTo}
                  min={dateFrom}
                  onChange={e => setDateTo(e.target.value)}
                />
                <button
                  className="btn btn-sm btn-primary rounded-pill px-3 fw-semibold"
                  onClick={handleApplyCustom}
                  disabled={!dateFrom || !dateTo}
                >
                  Apply
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger rounded-4 d-flex align-items-center gap-2 mb-4">
          <i className="fa-solid fa-circle-exclamation" />
          {error}
          <button className="btn btn-sm btn-outline-danger ms-auto rounded-pill" onClick={fetchData}>Retry</button>
        </div>
      )}

      {/* KPI Row 1 — Revenue */}
      <div className="row g-3 mb-3">
        <div className="col-6 col-md-3">
          <KpiCard
            label="Total Revenue (All-time)"
            value={fmt(data?.total_revenue)}
            icon="fa-indian-rupee-sign"
            color="#1E40AF"
            bg="linear-gradient(135deg, #EFF6FF, #DBEAFE)"
            sub="All payments recorded"
          />
        </div>
        <div className="col-6 col-md-3">
          <KpiCard
            label="Collected Revenue"
            value={fmt(data?.total_paid)}
            icon="fa-check-circle"
            color="#059669"
            bg="linear-gradient(135deg, #ECFDF5, #D1FAE5)"
            sub={`${data?.paid_count || 0} paid invoices`}
          />
        </div>
        <div className="col-6 col-md-3">
          <KpiCard
            label="Monthly Revenue"
            value={fmt(data?.monthly_revenue)}
            icon="fa-calendar-check"
            color="#7C3AED"
            bg="linear-gradient(135deg, #F5F3FF, #EDE9FE)"
            sub="This calendar month"
          />
        </div>
        <div className="col-6 col-md-3">
          <KpiCard
            label="Yearly Revenue"
            value={fmt(data?.yearly_revenue)}
            icon="fa-chart-line"
            color="#0891B2"
            bg="linear-gradient(135deg, #ECFEFF, #CFFAFE)"
            sub="This calendar year"
          />
        </div>
      </div>

      {/* KPI Row 2 — Receivables & Companies */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <KpiCard
            label="Pending Revenue"
            value={fmt(data?.pending_revenue)}
            icon="fa-clock"
            color="#D97706"
            bg="linear-gradient(135deg, #FFFBEB, #FEF3C7)"
            sub={`${data?.pending_count || 0} pending`}
          />
        </div>
        <div className="col-6 col-md-3">
          <KpiCard
            label="Overdue Revenue"
            value={fmt(data?.overdue_revenue)}
            icon="fa-exclamation-circle"
            color="#DC2626"
            bg="linear-gradient(135deg, #FEF2F2, #FEE2E2)"
            sub={`${data?.overdue_count || 0} overdue`}
          />
        </div>
        <div className="col-6 col-md-3">
          <KpiCard
            label="Trial Companies"
            value={data?.trial_companies ?? "—"}
            icon="fa-flask"
            color="#0891B2"
            bg="#F0FDFF"
            sub={`${data?.active_companies || 0} active companies`}
          />
        </div>
        <div className="col-6 col-md-3">
          <KpiCard
            label="Expired Companies"
            value={data?.expired_companies ?? "—"}
            icon="fa-times-circle"
            color="#6B7280"
            bg="#F9FAFB"
            sub={`${data?.suspended_companies || 0} suspended`}
          />
        </div>
      </div>

      {/* Charts Row 1 — Monthly Trend */}
      <div className="row g-3 mb-3">
        <div className="col-12">
          <ChartCard
            title="Monthly Revenue Trend"
            subtitle="Paid revenue over the last 12 months"
            height={300}
          >
            {!hasMonthlyData ? (
              <EmptyChart message="No paid revenue recorded in the last 12 months. Mark payments as Paid to see trend data." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrend} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#D4A017" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#D4A017" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="coGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#10B981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="month_short" tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#94A3B8" }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v}`} />
                  <Tooltip content={<RevenueTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#D4A017" strokeWidth={2.5} fill="url(#revGrad)" dot={{ r: 3, fill: "#D4A017" }} />
                  <Area type="monotone" dataKey="new_companies" name="New Companies" stroke="#10B981" strokeWidth={2} fill="url(#coGrad)" dot={{ r: 3, fill: "#10B981" }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>
      </div>

      {/* Charts Row 2 — Plan Breakdown + Status Distribution */}
      <div className="row g-3 mb-4">
        <div className="col-md-7">
          <ChartCard
            title="Revenue by Plan"
            subtitle="Payment count and revenue per pricing plan"
            height={280}
          >
            {!hasPlanData ? (
              <EmptyChart message="No payments linked to plans yet. Assign plans to payments to see breakdown." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={planBreakdown} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="plan_name" tick={{ fontSize: 12, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#94A3B8" }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v}`} />
                  <Tooltip content={<RevenueTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="revenue" name="Revenue" radius={[6, 6, 0, 0]} maxBarSize={60}>
                    {planBreakdown.map((_, i) => (
                      <Cell key={i} fill={PLAN_COLORS[i % PLAN_COLORS.length]} />
                    ))}
                  </Bar>
                  <Bar dataKey="payment_count" name="Payments" fill="#E2E8F0" radius={[6, 6, 0, 0]} maxBarSize={60} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>

        <div className="col-md-5">
          <ChartCard
            title="Payment Status Distribution"
            subtitle="Count of payments by current status"
            height={280}
          >
            {!hasStatusData ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDist}
                    cx="45%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={3}
                    dataKey="count"
                    nameKey="label"
                    label={({ label, count }) => `${label}: ${count}`}
                    labelLine={false}
                  >
                    {statusDist.map((entry, i) => (
                      <Cell key={i} fill={STATUS_COLORS[entry.status] || "#94A3B8"} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name, { payload }) => [
                      `${value} payments (${fmtFull(payload.amount)})`,
                      payload.label,
                    ]}
                  />
                  <Legend
                    formatter={(value, { payload }) => (
                      <span style={{ fontSize: 12, color: "#374151" }}>
                        {payload.payload.label} ({payload.payload.count})
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>
      </div>

      {/* Summary Table */}
      <div className="card premium-stat-card border-0" style={{ borderRadius: 20 }}>
        <div className="card-body p-4">
          <h6 className="fw-bold mb-3" style={{ fontSize: 15 }}>Payment Status Summary</h6>
          <div className="table-responsive">
            <table className="table table-sm mb-0 align-middle">
              <thead>
                <tr style={{ background: "#F8FAFC" }}>
                  <th className="fw-semibold text-muted small border-0 py-2">STATUS</th>
                  <th className="fw-semibold text-muted small border-0 py-2 text-end">COUNT</th>
                  <th className="fw-semibold text-muted small border-0 py-2 text-end">AMOUNT</th>
                  <th className="fw-semibold text-muted small border-0 py-2">SHARE</th>
                </tr>
              </thead>
              <tbody>
                {(data?.status_distribution || []).map(s => {
                  const total = data?.total_revenue || 1;
                  const pct = ((s.amount / total) * 100).toFixed(1);
                  const cfg = { color: STATUS_COLORS[s.status] || "#6B7280" };
                  return (
                    <tr key={s.status}>
                      <td className="py-2">
                        <span style={{
                          background: `${cfg.color}18`,
                          color: cfg.color,
                          borderRadius: 20,
                          padding: "2px 10px",
                          fontSize: 12,
                          fontWeight: 600,
                        }}>
                          {s.label}
                        </span>
                      </td>
                      <td className="py-2 text-end fw-semibold">{s.count}</td>
                      <td className="py-2 text-end fw-semibold">{fmtFull(s.amount)}</td>
                      <td className="py-2" style={{ width: 200 }}>
                        <div className="d-flex align-items-center gap-2">
                          <div style={{ flex: 1, background: "#F1F5F9", borderRadius: 4, height: 6 }}>
                            <div style={{
                              width: `${Math.min(pct, 100)}%`,
                              height: "100%",
                              background: cfg.color,
                              borderRadius: 4,
                              transition: "width 0.4s",
                            }} />
                          </div>
                          <span className="text-muted-premium" style={{ fontSize: 11, minWidth: 32 }}>{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RevenueDashboard;
