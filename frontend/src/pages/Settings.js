import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-toastify';

const Settings = () => {
  const { user, API_URL, isPlatformOwner, isCompanyAdmin } = useAuth();
  const { theme, setThemeMode, darkMode } = useTheme();
  const [systemSettings, setSystemSettings] = useState(null);
  const [companySettings, setCompanySettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [passwordForm, setPasswordForm] = useState({ old_password: '', new_password: '', confirm_password: '' });

  useEffect(() => {
    fetchSettings();
  }, [user]);

  const fetchSettings = async () => {
    try {
      if (isPlatformOwner()) {
        const res = await axios.get(`${API_URL}/accounts/system-settings/`).catch(() => ({ data: {} }));
        setSystemSettings(res.data?.results?.[0] || res.data || {});
      } else if (isCompanyAdmin()) {
        const res = await axios.get(`${API_URL}/accounts/companies/${user.company_id}/settings/`).catch(() => ({ data: {} }));
        setCompanySettings(res.data || {});
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error('Passwords do not match');
      return;
    }
    try {
      await axios.post(`${API_URL}/auth/change-password/`, {
        old_password: passwordForm.old_password,
        new_password: passwordForm.new_password,
      });
      toast.success('Password changed successfully');
      setPasswordForm({ old_password: '', new_password: '', confirm_password: '' });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to change password');
    }
  };

  const handleThemeChange = (mode) => {
    setThemeMode(mode);
    toast.success(`Theme changed to ${mode === 'system' ? 'System' : mode === 'dark' ? 'Dark' : 'Light'} Mode`);
  };

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>;

  return (
    <div className="pb-4">
      <div className="mb-4">
        <h2 className="fw-bolder mb-1" style={{ color: '#1F1408', letterSpacing: '-0.5px' }}>Settings & Preferences</h2>
        <p className="text-muted-premium mb-0">Manage your personal and company configurations.</p>
      </div>

      <div className="row g-4">
        {/* Theme Settings */}
        <div className="col-lg-6">
          <div className="card premium-stat-card border-0" >
            <div className="card-header bg-white border-0 py-3" style={{ borderRadius: '20px 20px 0 0' }}>
              <h5 className="fw-bold mb-0"><i className="fa-solid fa-palette me-2 text-primary"></i>Appearance</h5>
            </div>
            <div className="card-body p-4">
              <p className="text-muted mb-3">Choose your preferred theme mode.</p>
              <div className="d-flex gap-2">
                <button className={`btn rounded-pill px-4 fw-bold ${theme === 'light' ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => handleThemeChange('light')}>
                  <i className="fa-solid fa-sun me-2"></i>Light
                </button>
                <button className={`btn rounded-pill px-4 fw-bold ${theme === 'dark' ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => handleThemeChange('dark')}>
                  <i className="fa-solid fa-moon me-2"></i>Dark
                </button>
                <button className={`btn rounded-pill px-4 fw-bold ${theme === 'system' ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => handleThemeChange('system')}>
                  <i className="fa-solid fa-desktop me-2"></i>System
                </button>
              </div>
              <div className="mt-3 p-3 rounded-3" style={{ background: darkMode ? '#1e293b' : '#f1f5f9' }}>
                <div className="d-flex align-items-center gap-2">
                  <div className={`badge ${darkMode ? 'bg-dark' : 'bg-light'} border`}>Preview</div>
                  <span className="text-muted small">Current mode: {theme === 'system' ? 'System' : theme === 'dark' ? 'Dark' : 'Light'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Password Change */}
        <div className="col-lg-6">
          <div className="card premium-stat-card border-0" >
            <div className="card-header bg-white border-0 py-3" style={{ borderRadius: '20px 20px 0 0' }}>
              <h5 className="fw-bold mb-0"><i className="fa-solid fa-key me-2 text-primary"></i>Change Password</h5>
            </div>
            <div className="card-body p-4">
              <form onSubmit={handlePasswordChange}>
                <div className="mb-3">
                  <label className="form-label small fw-bold text-dark">Current Password</label>
                  <input type="password" className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} value={passwordForm.old_password} onChange={e => setPasswordForm({...passwordForm, old_password: e.target.value})} required />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-bold text-dark">New Password</label>
                  <input type="password" className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} value={passwordForm.new_password} onChange={e => setPasswordForm({...passwordForm, new_password: e.target.value})} required minLength="8" />
                  <div className="form-text">Min 8 chars, uppercase, lowercase, number, and special character</div>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-bold text-dark">Confirm New Password</label>
                  <input type="password" className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} value={passwordForm.confirm_password} onChange={e => setPasswordForm({...passwordForm, confirm_password: e.target.value})} required />
                </div>
                <button type="submit" className="btn btn-primary rounded-pill fw-bold px-4">
                  <i className="fa-solid fa-key me-2"></i>Change Password
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Platform Settings */}
        {isPlatformOwner() && systemSettings && (
          <div className="col-12">
            <div className="card premium-stat-card border-0" >
              <div className="card-header bg-white border-0 py-3" style={{ borderRadius: '20px 20px 0 0' }}>
                <h5 className="fw-bold mb-0"><i className="fa-solid fa-cogs me-2 text-primary"></i>Platform Settings</h5>
              </div>
              <div className="card-body p-4">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-dark">Platform Name</label>
                    <input className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} value={systemSettings.platform_name || 'InsightFlow'} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-dark">Support Email</label>
                    <input className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} value={systemSettings.support_email || ''} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-dark">Default Currency</label>
                    <input className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} value={systemSettings.default_currency || 'INR'} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-dark">Trial Days</label>
                    <input className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} value={systemSettings.trial_days || 14} readOnly />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Company Settings */}
        {isCompanyAdmin() && companySettings && (
          <div className="col-12">
            <div className="card premium-stat-card border-0" >
              <div className="card-header bg-white border-0 py-3" style={{ borderRadius: '20px 20px 0 0' }}>
                <h5 className="fw-bold mb-0"><i className="fa-solid fa-building me-2 text-primary"></i>Company Settings</h5>
              </div>
              <div className="card-body p-4">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-dark">Theme</label>
                    <input className="form-control text-capitalize" value={companySettings.theme || 'light'} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-dark">Currency</label>
                    <input className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} value={companySettings.currency || 'INR'} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-dark">Timezone</label>
                    <input className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} value={companySettings.timezone || 'Asia/Kolkata'} readOnly />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-dark">Date Format</label>
                    <input className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} value={companySettings.date_format || 'DD/MM/YYYY'} readOnly />
                  </div>
                  <div className="col-12">
                    <div className="form-check">
                      <input className="form-check-input" type="checkbox" checked={companySettings.email_notifications} readOnly />
                      <label className="form-check-label fw-semibold">Email Notifications</label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
