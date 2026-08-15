import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import axios from 'axios';

const ProfilePage = () => {
  const { user, fetchUser, API_URL } = useAuth();
  
  // Tabs: 'profile', 'company', 'settings'
  const [activeTab, setActiveTab] = useState('profile');

  // --- Profile State ---
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileData, setProfileData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
  });

  // --- Company Profile (Branding) State ---
  const [brandingLoading, setBrandingLoading] = useState(true);
  const [brandingSubmitting, setBrandingSubmitting] = useState(false);
  const [brandingId, setBrandingId] = useState(null);
  const [companyData, setCompanyData] = useState({
    name: '',
    primary_color: '#10B981',
    secondary_color: '#059669',
    custom_domain: '',
    theme_mode: 'light'
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  
  // --- Business Settings State ---
  const [businessSettings, setBusinessSettings] = useState({
    currency: 'USD',
    invoice_prefix: 'INV',
    timezone: 'UTC',
    tax_rate: 0
  });

  useEffect(() => {
    fetchCompanyBranding();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      await axios.put(`${API_URL}/accounts/users/${user.id}/`, profileData);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    }
    setProfileLoading(false);
  };

  const fetchCompanyBranding = async () => {
    setBrandingLoading(true);
    try {
      const res = await axios.get(`${API_URL}/branding/company-branding/`);
      const item = res.data?.results?.[0] || res.data?.[0];
      if (item) {
        setBrandingId(item.id);
        setCompanyData({
          name: item.name || user?.company_name || '',
          primary_color: item.primary_color || '#10B981',
          secondary_color: item.secondary_color || '#059669',
          custom_domain: item.custom_domain || '',
          theme_mode: item.theme_mode || 'light'
        });
        setBusinessSettings({
          currency: item.currency || 'USD',
          invoice_prefix: item.invoice_prefix || 'INV',
          timezone: item.timezone || 'UTC',
          tax_rate: item.tax_rate || 0
        });
        setLogoPreview(item.logo_url || '');
      } else {
        setCompanyData(prev => ({ ...prev, name: user?.company_name || '' }));
      }
    } catch (err) {
      toast.error('Failed to load company profile');
    } finally {
      setBrandingLoading(false);
    }
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Logo file size cannot exceed 2MB.");
        return;
      }
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setLogoPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleCompanyUpdate = async (e) => {
    e.preventDefault();
    setBrandingSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', companyData.name);
      formData.append('primary_color', companyData.primary_color);
      formData.append('secondary_color', companyData.secondary_color);
      if (logoFile) {
        formData.append('logo', logoFile);
      }

      const headers = { 'Content-Type': 'multipart/form-data' };

      if (brandingId) {
        await axios.put(`${API_URL}/branding/company-branding/${brandingId}/`, formData, { headers });
      } else {
        await axios.post(`${API_URL}/branding/company-branding/`, formData, { headers });
      }
      toast.success('Company profile updated successfully');
      setLogoFile(null);
      fetchCompanyBranding();
    } catch (err) {
      toast.error('Failed to update company profile');
    } finally {
      setBrandingSubmitting(false);
    }
  };

  const [settingsSubmitting, setSettingsSubmitting] = useState(false);

  const handleBusinessSettingsUpdate = async (e) => {
    e.preventDefault();
    setSettingsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('currency', businessSettings.currency);
      formData.append('invoice_prefix', businessSettings.invoice_prefix);
      formData.append('timezone', businessSettings.timezone);
      formData.append('tax_rate', businessSettings.tax_rate);
      
      const headers = { 'Content-Type': 'multipart/form-data' };
      if (brandingId) {
        await axios.put(`${API_URL}/branding/company-branding/${brandingId}/`, formData, { headers });
      } else {
        await axios.post(`${API_URL}/branding/company-branding/`, formData, { headers });
      }
      
      toast.success("Business Settings updated successfully");
      fetchCompanyBranding();
      if (fetchUser) fetchUser();
    } catch (err) {
      toast.error('Failed to update business settings');
    } finally {
      setSettingsSubmitting(false);
    }
  };

  return (
    <div className="pb-4">
      <h2 className="fw-bold mb-4">Settings & Profile</h2>

      <div className="card premium-stat-card border-0" >
        <div className="card-header bg-white border-bottom py-3" style={{ borderRadius: '20px 20px 0 0' }}>
          <ul className="nav nav-pills card-header-pills">
            <li className="nav-item">
              <button 
                className={`nav-link ${activeTab === 'profile' ? 'active bg-primary' : 'text-dark'}`}
                onClick={() => setActiveTab('profile')}
              >
                <i className="fa-solid fa-user me-2"></i> My Profile
              </button>
            </li>
            <li className="nav-item ms-2">
              <button 
                className={`nav-link ${activeTab === 'company' ? 'active bg-primary' : 'text-dark'}`}
                onClick={() => setActiveTab('company')}
              >
                <i className="fa-solid fa-building me-2"></i> Company Profile
              </button>
            </li>
            <li className="nav-item ms-2">
              <button 
                className={`nav-link ${activeTab === 'settings' ? 'active bg-primary' : 'text-dark'}`}
                onClick={() => setActiveTab('settings')}
              >
                <i className="fa-solid fa-cogs me-2"></i> Business Settings
              </button>
            </li>
          </ul>
        </div>
        
        <div className="card-body p-4">
          
          {/* --- TAB: MY PROFILE --- */}
          {activeTab === 'profile' && (
            <div>
              <div className="text-center mb-4">
                <div className="d-inline-flex align-items-center justify-content-center rounded-circle fw-bold text-white mb-3" style={{ width: '80px', height: '80px', fontSize: '28px', background: 'linear-gradient(135deg, #3B82F6, #1E40AF)' }}>
                  {user?.first_name?.[0]}{user?.last_name?.[0]}
                </div>
                <h5 className="fw-bold mb-1">{user?.full_name || 'User'}</h5>
                <span className="badge" style={{ background: user?.role === 'platform_owner' ? '#1E40AF' : '#059669' }}>
                  {user?.role === 'platform_owner' ? 'Platform Owner' : user?.role === 'company_admin' ? 'Company Admin' : 'Employee'}
                </span>
                
                {user?.role === 'company_employee' && (
                  <div className="mt-3 bg-light rounded-3 p-3 text-start d-inline-block border">
                    <div className="mb-2"><span className="fw-bold text-muted small">Designation:</span> <span className="fw-semibold">{user?.designation || '-'}</span></div>
                    <div className="mb-2"><span className="fw-bold text-muted small">Department:</span> <span className="fw-semibold text-capitalize">{user?.department || 'Other'}</span></div>
                    <div className="mb-0"><span className="fw-bold text-muted small">Access Role:</span> <span className="fw-semibold text-capitalize">{(user?.employee_role || 'Staff').replace('_', ' ')}</span></div>
                  </div>
                )}
              </div>

              <form onSubmit={handleProfileUpdate}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">First Name</label>
                    <input className="form-control" value={profileData.first_name} onChange={(e) => setProfileData({ ...profileData, first_name: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Last Name</label>
                    <input className="form-control" value={profileData.last_name} onChange={(e) => setProfileData({ ...profileData, last_name: e.target.value })} />
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-semibold">Email</label>
                    <input className="form-control" value={user?.email || ''} disabled />
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-semibold">Phone</label>
                    <input className="form-control" value={profileData.phone} onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })} />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary rounded-pill mt-4 fw-bold px-4" disabled={profileLoading}>
                  {profileLoading ? <span className="spinner-border spinner-border-sm me-2"></span> : <i className="fa-solid fa-save me-2"></i>}
                  Save Profile Changes
                </button>
              </form>
            </div>
          )}

          {/* --- TAB: COMPANY PROFILE --- */}
          {activeTab === 'company' && (
            <div>
              {brandingLoading ? (
                <div className="text-center py-5"><span className="spinner-border text-primary"></span></div>
              ) : (
                <form onSubmit={handleCompanyUpdate}>
                  <div className="row g-4">
                    <div className="col-md-12 text-center mb-3">
                      <div className="mb-3">
                        <label className="form-label fw-bold d-block">Company Logo</label>
                        <div 
                          className="mx-auto rounded-circle overflow-hidden shadow-sm d-flex align-items-center justify-content-center bg-light border"
                          style={{ width: '120px', height: '120px', cursor: 'pointer', position: 'relative' }}
                          onClick={() => document.getElementById('logoUpload').click()}
                        >
                          {logoPreview ? (
                            <img src={logoPreview} alt="Company Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <i className="fa-solid fa-camera fs-2 text-muted"></i>
                          )}
                          <div className="position-absolute bottom-0 w-100 bg-dark bg-opacity-75 text-white small py-1" style={{ fontSize: '10px' }}>
                            Upload Logo
                          </div>
                        </div>
                        <input type="file" id="logoUpload" className="d-none" accept="image/*" onChange={handleLogoChange} />
                      </div>
                    </div>
                    
                    <div className="col-md-12">
                      <label className="form-label fw-semibold">Company Name</label>
                      <input className="form-control" value={companyData.name} onChange={(e) => setCompanyData({ ...companyData, name: e.target.value })} required />
                    </div>
                    
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Primary Color</label>
                      <div className="d-flex align-items-center gap-2">
                        <input type="color" className="form-control form-control-color" value={companyData.primary_color} onChange={(e) => setCompanyData({ ...companyData, primary_color: e.target.value })} />
                        <input type="text" className="form-control" value={companyData.primary_color} onChange={(e) => setCompanyData({ ...companyData, primary_color: e.target.value })} />
                      </div>
                    </div>
                    
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Secondary Color</label>
                      <div className="d-flex align-items-center gap-2">
                        <input type="color" className="form-control form-control-color" value={companyData.secondary_color} onChange={(e) => setCompanyData({ ...companyData, secondary_color: e.target.value })} />
                        <input type="text" className="form-control" value={companyData.secondary_color} onChange={(e) => setCompanyData({ ...companyData, secondary_color: e.target.value })} />
                      </div>
                    </div>
                  </div>
                  
                  <button type="submit" className="btn btn-primary rounded-pill mt-4 fw-bold px-4" disabled={brandingSubmitting}>
                    {brandingSubmitting ? <span className="spinner-border spinner-border-sm me-2"></span> : <i className="fa-solid fa-save me-2"></i>}
                    Save Company Profile
                  </button>
                </form>
              )}
            </div>
          )}

          {/* --- TAB: BUSINESS SETTINGS --- */}
          {activeTab === 'settings' && (
            <div>
              <div className="alert alert-info mb-4 border-0">
                <i className="fa-solid fa-info-circle me-2"></i>
                These business settings will apply to your invoices and financial reports.
              </div>
              
              <form onSubmit={handleBusinessSettingsUpdate}>
                <div className="row g-4">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Default Currency</label>
                    <select className="form-select" value={businessSettings.currency} onChange={e => setBusinessSettings({...businessSettings, currency: e.target.value})}>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="INR">INR (₹)</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Timezone</label>
                    <select className="form-select" value={businessSettings.timezone} onChange={e => setBusinessSettings({...businessSettings, timezone: e.target.value})}>
                      <option value="UTC">UTC (Universal Coordinated Time)</option>
                      <option value="EST">EST (Eastern Standard Time)</option>
                      <option value="PST">PST (Pacific Standard Time)</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Invoice Prefix</label>
                    <input type="text" className="form-control" value={businessSettings.invoice_prefix} onChange={e => setBusinessSettings({...businessSettings, invoice_prefix: e.target.value})} placeholder="e.g. INV-" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Default Tax Rate (%)</label>
                    <input type="number" step="0.01" className="form-control" value={businessSettings.tax_rate} onChange={e => setBusinessSettings({...businessSettings, tax_rate: e.target.value})} />
                  </div>
                </div>
                
                <button type="submit" className="btn btn-primary rounded-pill mt-4 fw-bold px-4" disabled={settingsSubmitting}>
                  {settingsSubmitting ? <span className="spinner-border spinner-border-sm me-2"></span> : <i className="fa-solid fa-save me-2"></i>}
                  Save Business Settings
                </button>
              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
