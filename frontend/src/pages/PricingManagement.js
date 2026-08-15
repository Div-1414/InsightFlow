import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import { CORE_FEATURES_LIST, SUITE_FEATURES_LIST } from "../utils/pricingFeatures";

const PricingManagement = () => {
  const { API_URL } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPlans = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/accounts/pricing-plans/?ordering=display_order,price_monthly`);
      setPlans(res.data?.results || res.data || []);
    } catch { 
      toast.error("Failed to load pricing plans"); 
    } finally { 
      setLoading(false); 
    }
  }, [API_URL]);

  useEffect(() => { fetchPlans(); }, [fetchPlans]);

  if (loading) {
    return (
      <div className="container-fluid py-4 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  const getPlan = (slug) => plans.find(p => p.slug === slug);
  const corePlan = getPlan('inventory');
  const suitePlan = getPlan('business_suite');
  const trialPlan = getPlan('trial');

  return (
    <div className="container-fluid py-4" style={{ maxWidth: '1200px' }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="mb-1 text-dark fw-bold">Commercial Configurations</h2>
          <p className="text-muted mb-0">Manage system subscription pricing and trial settings.</p>
        </div>
      </div>

      <div className="row g-4">
        {corePlan && (
          <div className="col-12 col-xl-4">
            <PlanConfigCard 
              title="InsightFlow Core" 
              plan={corePlan} 
              apiUrl={API_URL} 
              onSave={fetchPlans}
              features={CORE_FEATURES_LIST}
            />
          </div>
        )}
        {suitePlan && (
          <div className="col-12 col-xl-4">
            <PlanConfigCard 
              title="InsightFlow Business Suite" 
              plan={suitePlan} 
              apiUrl={API_URL} 
              onSave={fetchPlans}
              features={SUITE_FEATURES_LIST}
            />
          </div>
        )}
        {trialPlan && (
          <div className="col-12 col-xl-4">
            <TrialConfigCard 
              title="Business Suite Trial" 
              plan={trialPlan} 
              apiUrl={API_URL} 
              onSave={fetchPlans}
            />
          </div>
        )}
      </div>
    </div>
  );
};

const PlanConfigCard = ({ title, plan, apiUrl, onSave, features }) => {
  const [formData, setFormData] = useState({
    price_monthly: plan.price_monthly,
    price_yearly: plan.price_yearly,
    status: plan.status,
    description: plan.description || ""
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.patch(`${apiUrl}/accounts/pricing-plans/${plan.id}/`, formData);
      toast.success(`${title} configuration saved.`);
      onSave();
    } catch (err) {
      toast.error("Failed to save configuration.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card shadow-sm h-100 border-0" style={{ borderRadius: '12px' }}>
      <div className="card-header bg-white border-bottom-0 pt-4 pb-0 px-4">
        <h5 className="fw-bold mb-0 text-primary">{title}</h5>
      </div>
      <div className="card-body p-4 d-flex flex-column gap-3">
        <div>
          <label className="form-label small fw-bold text-muted mb-1">Monthly Price</label>
          <div className="input-group">
            <span className="input-group-text bg-light border-end-0">₹</span>
            <input type="number" className="form-control border-start-0 ps-0" name="price_monthly" value={formData.price_monthly} onChange={handleChange} min="0" />
          </div>
        </div>
        
        <div>
          <label className="form-label small fw-bold text-muted mb-1">Yearly Price</label>
          <div className="input-group">
            <span className="input-group-text bg-light border-end-0">₹</span>
            <input type="number" className="form-control border-start-0 ps-0" name="price_yearly" value={formData.price_yearly} onChange={handleChange} min="0" />
          </div>
        </div>

        <div>
          <label className="form-label small fw-bold text-muted mb-1">Status</label>
          <select className="form-select" name="status" value={formData.status} onChange={handleChange}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        <div>
          <label className="form-label small fw-bold text-muted mb-1">Description</label>
          <textarea className="form-control" name="description" value={formData.description} onChange={handleChange} rows="2"></textarea>
        </div>
        
        <div className="mt-2">
          <label className="form-label small fw-bold text-muted mb-1">Features (System Managed)</label>
          <div className="bg-light p-2 rounded" style={{ maxHeight: '120px', overflowY: 'auto', fontSize: '12px' }}>
            {features.map((f, i) => (
              <div key={i} className="mb-1 text-muted"><i className="fas fa-check text-success me-2"></i>{f}</div>
            ))}
          </div>
        </div>

        <div className="mt-auto pt-3">
          <button className="btn btn-primary w-100 fw-bold" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

const TrialConfigCard = ({ title, plan, apiUrl, onSave }) => {
  const [formData, setFormData] = useState({
    trial_duration_days: plan.trial_duration_days,
    free_trial_available: plan.free_trial_available,
    status: plan.status
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.patch(`${apiUrl}/accounts/pricing-plans/${plan.id}/`, formData);
      toast.success(`${title} configuration saved.`);
      onSave();
    } catch (err) {
      toast.error("Failed to save configuration.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card shadow-sm h-100 border-0" style={{ borderRadius: '12px' }}>
      <div className="card-header bg-white border-bottom-0 pt-4 pb-0 px-4">
        <h5 className="fw-bold mb-0 text-warning">{title}</h5>
      </div>
      <div className="card-body p-4 d-flex flex-column gap-3">
        
        <div className="form-check form-switch mt-2">
          <input className="form-check-input" type="checkbox" role="switch" id="trialEnabled" name="free_trial_available" checked={formData.free_trial_available} onChange={handleChange} />
          <label className="form-check-label small fw-bold text-muted ms-2" htmlFor="trialEnabled">Trial Enabled</label>
        </div>

        <div>
          <label className="form-label small fw-bold text-muted mb-1">Trial Duration (Days)</label>
          <input type="number" className="form-control" name="trial_duration_days" value={formData.trial_duration_days} onChange={handleChange} min="0" />
        </div>

        <div>
          <label className="form-label small fw-bold text-muted mb-1">Status</label>
          <select className="form-select" name="status" value={formData.status} onChange={handleChange}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        <div className="mt-auto pt-3">
          <button className="btn btn-warning w-100 fw-bold text-dark" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PricingManagement;
