import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/ui/InsightDialog';
import { toastUtils as toast } from '../components/ui/InsightToast';
import DataTable from '../components/DataTable';
import { getFilteredReportCategories } from '../utils/reportRegistry';

const PERIODS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'quarter', label: 'This Quarter' },
  { key: 'year', label: 'This Year' },
  { key: 'custom', label: 'Custom Range' }
];

const FORMATS = [
  { key: 'pdf', label: 'PDF Document', icon: 'fa-file-pdf', color: 'danger' },
  { key: 'excel', label: 'Excel Spreadsheet', icon: 'fa-file-excel', color: 'success' },
  { key: 'csv', label: 'CSV Data', icon: 'fa-file-csv', color: 'info' }
];

const Reports = () => {
  const { API_URL, user, canAccessInventory, canAccessAnalytics } = useAuth();
  const { showPrompt } = useDialog();
  const [reportsHistory, setReportsHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const REPORT_CATEGORIES = getFilteredReportCategories(user, canAccessInventory(), canAccessAnalytics());
  const initialCategory = REPORT_CATEGORIES.length > 0 ? REPORT_CATEGORIES[0].key : '';
  const initialType = (REPORT_CATEGORIES.length > 0 && REPORT_CATEGORIES[0].types.length > 0) ? REPORT_CATEGORIES[0].types[0].key : '';

  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [activeType, setActiveType] = useState(initialType);
  
  const [formData, setFormData] = useState({
    name: REPORT_CATEGORIES.length > 0 ? REPORT_CATEGORIES[0].types[0].label : 'Report',
    format: 'pdf',
    period: 'month',
    period_start: '',
    period_end: '',
    filters: {}
  });

  // Reference data for filters
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    fetchHistory();
    fetchFilterData();
    // eslint-disable-next-line
  }, []);

  // Update default name when type changes
  useEffect(() => {
    const cat = REPORT_CATEGORIES.find(c => c.key === activeCategory);
    if (cat) {
      const type = cat.types.find(t => t.key === activeType);
      if (type) {
        setFormData(prev => ({ ...prev, name: `${type.label}` }));
      }
    }
  }, [activeType, activeCategory]);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API_URL}/reports/reports/`);
      setReportsHistory(response.data.results || response.data);
    } catch (error) {
      toast.error('Failed to load report history');
    } finally {
      setLoading(false);
    }
  };

  const fetchFilterData = async () => {
    try {
      // Safely fetch filter lists if endpoints exist (we might get 403 based on subscription, so ignore errors)
      axios.get(`${API_URL}/sales/customers/`).then(res => setCustomers(res.data.results || res.data)).catch(e => {});
      axios.get(`${API_URL}/inventory/suppliers/`).then(res => setSuppliers(res.data.results || res.data)).catch(e => {});
      axios.get(`${API_URL}/inventory/products/`).then(res => setProducts(res.data.results || res.data)).catch(e => {});
    } catch (error) {
      console.log('Error fetching filter data', error);
    }
  };

  const handleGenerate = async (action = 'download', emailAddress = '') => {
    
    if (formData.period === 'custom' && (!formData.period_start || !formData.period_end)) {
      toast.error("Please select both start and end dates for custom period.");
      return;
    }
    
    // Validate filters
    if (activeType === 'customer_history' && !formData.filters.customer) {
      toast.error("Please select a customer for this report.");
      return;
    }

    const payload = {
      ...formData,
      report_type: activeType
    };
    
    // Clean empty date strings for standard periods to prevent API validation errors
    if (payload.period !== 'custom') {
      delete payload.period_start;
      delete payload.period_end;
    }
    
    let reportId = null;

    try {
      toast.info("Generating report...");
      const response = await axios.post(`${API_URL}/reports/reports/`, payload);
      reportId = response.data.id;
      toast.success('Report generation completed.');
      fetchHistory();
      
      // Post-generation action
      if (action === 'download') {
        downloadReport(response.data);
      } else if (action === 'email') {
        await axios.post(`${API_URL}/reports/reports/${reportId}/email/`, { email: emailAddress });
        toast.success(`Report emailed to ${emailAddress}`);
      }
      
    } catch (error) {
      toast.error(error.response?.data?.detail || error.response?.data?.error || 'Failed to generate report');
    }
  };

  const downloadReport = async (row) => {
    try {
      const response = await axios.get(`${API_URL}/reports/reports/${row.id}/download/`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const extension = row.format === 'excel' ? 'xlsx' : row.format === 'csv' ? 'csv' : 'pdf';
      const cleanName = row.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      link.setAttribute('download', `${cleanName}.${extension}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error('Download failed. Ensure the report has finished generating.');
    }
  };

  const emailReport = async (row) => {
    const email = await showPrompt({
      title: 'Email Report',
      description: 'Enter email address to send this report to:',
      inputType: 'email',
      defaultValue: user?.email || '',
      placeholder: 'Enter email address'
    });
    if (!email) return;
    try {
      await axios.post(`${API_URL}/reports/reports/${row.id}/email/`, { email });
      toast.success(`Report emailed successfully to ${email}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || error.response?.data?.error || 'Failed to email report');
    }
  };

  const updateFilter = (key, value) => {
    setFormData({
      ...formData,
      filters: { ...formData.filters, [key]: value }
    });
  };

  const historyColumns = [
    { key: 'name', label: 'Report Name', render: (row) => <span className="fw-semibold text-dark">{row.name}</span> },
    { key: 'report_type_display', label: 'Type' },
    { 
      key: 'format', 
      label: 'Format', 
      render: (row) => {
        const fmt = FORMATS.find(f => f.key === row.format) || FORMATS[0];
        return <span className={`badge bg-${fmt.color} bg-opacity-10 text-${fmt.color} border border-${fmt.color} border-opacity-25 px-2 py-1 rounded-pill small`}><i className={`fa-solid ${fmt.icon} me-1`}></i> {row.format.toUpperCase()}</span>;
      }
    },
    { 
      key: 'period', 
      label: 'Period',
      render: (row) => (
        <span>
          {PERIODS.find(p => p.key === row.period)?.label || row.period}
          {row.period === 'custom' && <div className="text-muted small">{row.period_start} to {row.period_end}</div>}
        </span>
      )
    },
    { 
      key: 'status', 
      label: 'Status', 
      render: (row) => (
        <span className={`badge bg-${row.status === 'ready' ? 'success' : row.status === 'generating' ? 'warning' : 'danger'} bg-opacity-10 text-${row.status === 'ready' ? 'success' : row.status === 'generating' ? 'warning' : 'danger'} px-3 py-1 rounded-pill text-capitalize small`}>
          {row.status}
        </span>
      )
    },
    { 
      key: 'actions', 
      label: 'Actions', 
      render: (row) => (
        <div className="btn-group btn-group-sm rounded-pill p-1 border" style={{ background: '#fff' }}>
          <button className="btn btn-sm text-primary" onClick={() => downloadReport(row)} disabled={row.status !== 'ready'} title="Download">
            <i className="fa-solid fa-download"></i>
          </button>
          <div className="vr mx-1 opacity-25"></div>
          <button className="btn btn-sm text-secondary" onClick={() => emailReport(row)} disabled={row.status !== 'ready'} title="Email">
            <i className="fa-solid fa-envelope"></i>
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="pb-4">
      <div className="mb-4">
        <h2 className="fw-bolder mb-1" style={{ color: '#1F1408', letterSpacing: '-0.5px' }}>Reporting & Analytics</h2>
        <p className="text-muted-premium mb-0">Generate deep insights and export data across all modules.</p>
      </div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div style={{ display: 'none' }}>
          <h2 className="mb-0 fw-bold">Smart Reporting Engine</h2>
          <p className="text-muted-premium mb-0">Generate, download, and email dynamic reports using real-time data.</p>
        </div>
      </div>

      <div className="row g-4">
        {/* Report Builder Panel */}
        <div className="col-12 col-xl-8">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-header bg-white border-0 pt-4 pb-0">
              <h5 className="mb-0 fw-bold"><i className="fa-solid fa-wand-magic-sparkles text-primary me-2"></i> Report Builder</h5>
            </div>
            <div className="card-body p-4">
              
              <div className="row g-4">
                {/* Categories */}
                <div className="col-md-4 border-end">
                  <h6 className="fw-bold mb-3 text-muted text-uppercase small">1. Category</h6>
                  <div className="list-group list-group-flush gap-1">
                    {REPORT_CATEGORIES.map(cat => (
                        <button 
                          key={cat.key} 
                          className={`list-group-item list-group-item-action border-0 rounded ${activeCategory === cat.key ? 'bg-primary text-white shadow-sm' : ''}`}
                          onClick={() => {
                            setActiveCategory(cat.key);
                            setActiveType(cat.types[0].key);
                          }}
                        >
                          <i className={`fa-solid ${cat.icon} fa-fw me-2`}></i> {cat.label}
                        </button>
                      ))}
                  </div>
                </div>

                {/* Types & Options */}
                <div className="col-md-8">
                  <h6 className="fw-bold mb-3 text-muted text-uppercase small">2. Configuration</h6>
                  
                  <div className="mb-4">
                    <label className="form-label fw-bold">Report Type</label>
                    <select 
                      className="form-select form-select-lg" 
                      value={activeType} 
                      onChange={e => setActiveType(e.target.value)}
                    >
                      {REPORT_CATEGORIES.find(c => c.key === activeCategory)?.types.map(t => (
                        <option key={t.key} value={t.key}>{t.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="row g-3 mb-4">
                    <div className="col-md-6">
                      <label className="form-label fw-bold">Time Period</label>
                      <select 
                        className="form-select" 
                        value={formData.period} 
                        onChange={e => setFormData({...formData, period: e.target.value})}
                      >
                        {PERIODS.map(p => (
                          <option key={p.key} value={p.key}>{p.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-bold">Export Format</label>
                      <select 
                        className="form-select" 
                        value={formData.format} 
                        onChange={e => setFormData({...formData, format: e.target.value})}
                      >
                        {FORMATS.map(f => (
                          <option key={f.key} value={f.key}>{f.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {formData.period === 'custom' && (
                    <div className="row g-3 mb-4 bg-light p-3 rounded">
                      <div className="col-md-6">
                        <label className="form-label text-muted small">Start Date</label>
                        <input type="date" className="form-control" value={formData.period_start} onChange={e => setFormData({...formData, period_start: e.target.value})} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label text-muted small">End Date</label>
                        <input type="date" className="form-control" value={formData.period_end} onChange={e => setFormData({...formData, period_end: e.target.value})} />
                      </div>
                    </div>
                  )}

                  {/* Advanced Filters */}
                  <div className="mb-4">
                    <h6 className="fw-bold mb-2 text-muted text-uppercase small border-bottom pb-2">3. Advanced Filters</h6>
                    <div className="row g-3">
                      {(activeType.includes('customer') || activeType.includes('sales')) && (
                        <div className="col-md-6">
                          <label className="form-label small">Specific Customer</label>
                          <select className="form-select form-select-sm" value={formData.filters.customer || ''} onChange={e => updateFilter('customer', e.target.value)}>
                            <option value="">All Customers</option>
                            {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                        </div>
                      )}
                      
                      {(activeType.includes('supplier') || activeType.includes('purchase')) && (
                        <div className="col-md-6">
                          <label className="form-label small">Specific Supplier</label>
                          <select className="form-select form-select-sm" value={formData.filters.supplier || ''} onChange={e => updateFilter('supplier', e.target.value)}>
                            <option value="">All Suppliers</option>
                            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </select>
                        </div>
                      )}

                      {(activeType.includes('inventory')) && (
                        <div className="col-md-6">
                          <label className="form-label small">Specific Product</label>
                          <select className="form-select form-select-sm" value={formData.filters.product || ''} onChange={e => updateFilter('product', e.target.value)}>
                            <option value="">All Products</option>
                            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-bold">Report Title</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={formData.name} 
                      onChange={e => setFormData({...formData, name: e.target.value})} 
                      placeholder="e.g. Q3 Sales Report"
                    />
                  </div>
                  
                  <div className="d-flex gap-2">
                    <button className="btn btn-primary px-4 py-2 fw-bold" onClick={() => handleGenerate('download')}>
                      <i className="fa-solid fa-file-arrow-down me-2"></i> Generate & Download
                    </button>
                    <button className="btn btn-outline-primary px-4 py-2 fw-bold" onClick={() => handleGenerate('email', user?.email)}>
                      <i className="fa-solid fa-paper-plane me-2"></i> Send via Email
                    </button>
                  </div>

                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Info & Help Panel */}
        <div className="col-12 col-xl-4">
          <div className="card shadow-sm border-0 bg-primary text-white h-100">
            <div className="card-body p-4">
              <h4 className="fw-bold mb-3"><i className="fa-solid fa-circle-info me-2"></i> Smart Insights</h4>
              <p className="opacity-75 mb-4">
                Our smart reporting engine processes live data directly from your business database.
                Generate boardroom-ready PDFs, comprehensive Excel spreadsheets, or raw CSV data in seconds.
              </p>
              
              <ul className="list-unstyled mb-0">
                <li className="mb-3 d-flex">
                  <i className="fa-solid fa-check-circle mt-1 me-3 text-warning"></i>
                  <div>
                    <h6 className="fw-bold mb-1">Company Branded</h6>
                    <small className="opacity-75">All PDFs automatically include your company logo, custom colors, and address.</small>
                  </div>
                </li>
                <li className="mb-3 d-flex">
                  <i className="fa-solid fa-check-circle mt-1 me-3 text-warning"></i>
                  <div>
                    <h6 className="fw-bold mb-1">Unified Export</h6>
                    <small className="opacity-75">Switch seamlessly between PDF for presentation and Excel for deep-dive analysis.</small>
                  </div>
                </li>
                <li className="mb-0 d-flex">
                  <i className="fa-solid fa-check-circle mt-1 me-3 text-warning"></i>
                  <div>
                    <h6 className="fw-bold mb-1">Email Delivery</h6>
                    <small className="opacity-75">Schedule or instantly dispatch generated reports securely to any email address.</small>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="mt-5">
        <h5 className="mb-4 fw-bold text-dark"><i className="fa-solid fa-clock-rotate-left text-muted me-2"></i> Report History</h5>
        <DataTable 
          columns={historyColumns} 
          data={reportsHistory} 
          loading={loading}
          searchPlaceholder="Search report name or type..."
          emptyIcon="fa-chart-pie"
          emptyTitle="No Reports Yet"
          emptyDescription="Generate your first report above to see it in your history."
        />
      </div>
    </div>
  );
};

export default Reports;
