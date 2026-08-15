import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/ui/InsightDialog';
import { toastUtils as toast } from '../components/ui/InsightToast';
import DataTable from '../components/DataTable';

const Datasets = () => {
  const { API_URL } = useAuth();
  const { showDanger, showError } = useDialog();
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Upload wizard states
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [mapping, setMapping] = useState({});
  const [uploading, setUploading] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  useEffect(() => {
    fetchDatasets();
  }, [showArchived]);

  const fetchDatasets = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/analytics/datasets/?archived=${showArchived}`);
      setDatasets(response.data.results || response.data);
    } catch (error) {
      toast.error('Failed to fetch datasets');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    setFile(selectedFile);
    
    // Auto preview
    const formData = new FormData();
    formData.append('file', selectedFile);
    try {
      const res = await axios.post(`${API_URL}/analytics/datasets/upload-preview/`, formData);
      setPreview(res.data);
      setMapping(res.data.auto_mapping || {});
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate preview');
      setFile(null);
      setPreview(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', file.name);
    formData.append('file_type', file.name.endsWith('.csv') ? 'csv' : 'excel');
    formData.append('mapping', JSON.stringify(mapping));
    
    try {
      await axios.post(`${API_URL}/analytics/datasets/`, formData);
      toast.success('Dataset imported successfully');
      setFile(null);
      setPreview(null);
      setMapping({});
      fetchDatasets();
    } catch (error) {
      toast.error('Failed to import dataset');
    } finally {
      setUploading(false);
    }
  };
  
  const handleArchive = async (id, currentStatus) => {
    try {
      if (currentStatus) {
        await axios.post(`${API_URL}/analytics/datasets/${id}/unarchive/`);
        toast.success('Dataset unarchived');
      } else {
        await axios.post(`${API_URL}/analytics/datasets/${id}/archive/`);
        toast.success('Dataset archived');
      }
      fetchDatasets();
    } catch (e) {
      toast.error('Failed to update status');
    }
  };
  
  const handleDelete = async (id) => {
    const confirmed = await showDanger({
      title: 'Delete Dataset',
      description: 'Are you sure you want to delete this dataset? This will remove all associated historical data.'
    });
    if (!confirmed) return;
    try {
      await axios.delete(`${API_URL}/analytics/datasets/${id}/`);
      toast.success('Dataset deleted');
      fetchDatasets();
    } catch (e) {
      toast.error('Failed to delete dataset');
    }
  };

  const targetFields = [
    { value: '', label: '-- Skip / Unmapped --' },
    { value: 'invoice_number', label: 'Invoice Number' },
    { value: 'sale_date', label: 'Sale Date' },
    { value: 'customer_name', label: 'Customer Name' },
    { value: 'product_name', label: 'Product Name' },
    { value: 'quantity', label: 'Quantity' },
    { value: 'grand_total', label: 'Grand Total (Amount)' },
    { value: 'subtotal', label: 'Subtotal' },
    { value: 'tax', label: 'Tax Amount' },
    { value: 'discount', label: 'Discount Amount' },
    { value: 'category', label: 'Product Category' },
    { value: 'supplier', label: 'Supplier' },
    { value: 'payment_status', label: 'Payment Status' }
  ];

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'file_type', label: 'Type' },
    { key: 'row_count', label: 'Valid Rows', render: (row) => row.validation_summary?.imported || row.row_count || 0 },
    { key: 'skipped', label: 'Skipped Rows', render: (row) => row.validation_summary?.skipped || 0 },
    { key: 'status', label: 'Status', render: (row) => (
      <span className={`badge bg-${row.status === 'ready' ? 'success' : row.status === 'processing' ? 'warning' : 'danger'}`}>
        {row.status}
      </span>
    )},
    { key: 'created_at', label: 'Uploaded', render: (row) => new Date(row.created_at).toLocaleDateString() },
    { key: 'actions', label: 'Actions', render: (row) => (
      <div className="btn-group">
        {row.validation_errors && row.validation_errors.length > 0 && (
          <button className="btn btn-sm btn-outline-danger" onClick={() => showError({ title: 'Validation Errors', body: <div className="text-start" style={{maxHeight:'200px',overflow:'auto'}}><pre className="mb-0 small">{row.validation_errors.join('\n')}</pre></div> })} title="View Errors">
            <i className="fa-solid fa-triangle-exclamation"></i>
          </button>
        )}
        <button className="btn btn-sm btn-outline-secondary" onClick={() => handleArchive(row.id, row.is_archived)} title={row.is_archived ? "Unarchive" : "Archive"}>
          <i className={`fa-solid ${row.is_archived ? 'fa-box-open' : 'fa-box'}`}></i>
        </button>
        <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(row.id)} title="Delete">
          <i className="fa-solid fa-trash"></i>
        </button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2>Historical Data Import</h2>
        <div className="form-check form-switch">
          <input className="form-check-input" type="checkbox" role="switch" id="archivedSwitch" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          <label className="form-check-label" htmlFor="archivedSwitch">Show Archived Datasets</label>
        </div>
      </div>
      
      {!preview ? (
        <div className="card premium-stat-card border-0">
          <div className="card-body p-5 text-center">
            <i className="fa-solid fa-cloud-arrow-up display-1 text-primary mb-3"></i>
            <h4>Upload Historical Sales Data</h4>
            <p className="text-muted mb-4">Upload your previous sales data via CSV or Excel to enrich your analytics dashboard. We will automatically map standard columns.</p>
            <label className="btn btn-primary btn-lg px-5">
              <i className="fa-solid fa-file-excel me-2"></i> Select File
              <input type="file" hidden accept=".csv,.xlsx,.xls" onChange={handleFileChange} />
            </label>
          </div>
        </div>
      ) : (
        <div className="card premium-stat-card border-0">
          <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h5 className="mb-0"><i className="fa-solid fa-list-check me-2 text-primary"></i> Data Preview & Column Mapping</h5>
            <div>
              <button className="btn btn-outline-secondary me-2" onClick={() => { setPreview(null); setFile(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={handleImport} disabled={uploading}>
                {uploading ? <><span className="spinner-border spinner-border-sm me-2"></span> Importing...</> : <><i className="fa-solid fa-check me-2"></i> Confirm & Import Data</>}
              </button>
            </div>
          </div>
          <div className="card-body">
            <div className="alert alert-info border-0">
              <i className="fa-solid fa-circle-info me-2"></i>
              We've scanned the first 15 rows. Please review our automatic column mappings below. Any unmapped columns will be stored as extra JSON data but won't be used in standard charts.
            </div>
            
            <div className="table-responsive">
              <table className="table table-bordered table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    {preview.columns.map((col, idx) => (
                      <th key={idx} style={{ minWidth: '200px' }}>
                        <div className="mb-2 text-muted small">{col}</div>
                        <select 
                          className="form-select form-select-sm border-primary" 
                          value={mapping[col] || ''} 
                          onChange={(e) => setMapping({...mapping, [col]: e.target.value})}
                        >
                          {targetFields.map(f => (
                            <option key={f.value} value={f.value}>{f.label}</option>
                          ))}
                        </select>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.preview.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {preview.columns.map((col, cIdx) => (
                        <td key={cIdx} className="text-truncate" style={{ maxWidth: '200px' }}>
                          {row[col] !== null ? String(row[col]) : <span className="text-muted fst-italic">null</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className="card premium-stat-card border-0">
        <div className="card-header bg-white py-3">
          <h5 className="mb-0">Imported Datasets</h5>
        </div>
        <div className="card-body p-0">
          <DataTable columns={columns} data={datasets} loading={loading} />
        </div>
      </div>
    </div>
  );
};

export default Datasets;
