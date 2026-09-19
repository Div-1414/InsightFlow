file_path = r'frontend/src/pages/PlatformSeatManagement.js'
content = r'''import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toastUtils as toast } from '../components/ui/InsightToast';
import { useDialog } from '../components/ui/InsightDialog';
import { useTheme } from '../context/ThemeContext';

const PlatformSeatManagement = () => {
  const { API_URL } = useAuth();
  const { darkMode } = useTheme();

  const [settings, setSettings] = useState(null);
  const [price, setPrice] = useState('');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [setRes, reqRes] = await Promise.all([
        axios.get(`${API_URL}/accounts/system-settings/`),
        axios.get(`${API_URL}/accounts/employee-seat-requests/`)
      ]);
      const settingData = setRes.data.length ? setRes.data[0] : null;
      setSettings(settingData);
      setPrice(settingData?.additional_employee_seat_price || '500');
      
      setRequests(reqRes.data?.results || reqRes.data || []);
    } catch (e) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      if (settings?.id) {
        await axios.put(`${API_URL}/accounts/system-settings/${settings.id}/`, {
            additional_employee_seat_price: price
        });
      } else {
        await axios.post(`${API_URL}/accounts/system-settings/`, {
            additional_employee_seat_price: price
        });
      }
      toast.success('Pricing updated successfully');
      fetchData();
    } catch (e) {
      toast.error('Failed to save settings');
    }
  };

  const handleAction = async (id, action) => {
      try {
          await axios.post(`${API_URL}/accounts/employee-seat-requests/${id}/${action}/`);
          toast.success(`Request ${action}d successfully`);
          fetchData();
      } catch (e) {
          toast.error(e.response?.data?.detail || `Failed to ${action} request`);
      }
  };

  return (
    <div className={`pb-4 ${darkMode ? 'text-white' : 'text-dark'}`}>
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Employee Seat Management</h2>
        <p className="text-muted mb-0">Configure additional seat pricing and approve seat requests from companies.</p>
      </div>

      <div className={`card border-0 shadow-sm rounded-4 mb-4 ${darkMode ? 'bg-dark-subtle' : 'bg-white'}`}>
        <div className="card-body p-4">
            <h5 className="fw-bold mb-3">Global Seat Pricing</h5>
            <div className="row g-3 align-items-end">
                <div className="col-md-4">
                    <label className="form-label fw-semibold small">Price per Additional Seat (?)</label>
                    <input type="number" className={`form-control ${darkMode ? 'bg-dark text-white border-secondary' : ''}`} value={price} onChange={(e) => setPrice(e.target.value)} />
                </div>
                <div className="col-md-2">
                    <button className="btn btn-primary fw-bold w-100" onClick={saveSettings}>Save Price</button>
                </div>
            </div>
        </div>
      </div>

      <div className={`card border-0 shadow-sm rounded-4 overflow-hidden ${darkMode ? 'bg-dark-subtle' : 'bg-white'}`}>
          <div className="card-header border-0 bg-transparent py-3 px-4">
              <h5 className="fw-bold mb-0">Seat Requests</h5>
          </div>
          <div className="table-responsive">
            <table className={`table table-hover mb-0 align-middle ${darkMode ? 'table-dark' : ''}`}>
              <thead className={darkMode ? 'bg-dark text-white' : 'bg-light text-muted'}>
                <tr>
                  <th className="fw-semibold py-3 ps-4">Company</th>
                  <th className="fw-semibold py-3">Requested Seats</th>
                  <th className="fw-semibold py-3">Unit Price</th>
                  <th className="fw-semibold py-3">Total Amount</th>
                  <th className="fw-semibold py-3">Status</th>
                  <th className="fw-semibold py-3 text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.length === 0 ? (
                    <tr><td colSpan="6" className="text-center py-4 text-muted">No seat requests found.</td></tr>
                ) : (
                    requests.map(r => (
                        <tr key={r.id}>
                            <td className="ps-4 fw-semibold">{r.company_name}</td>
                            <td><span className="badge bg-primary bg-opacity-10 text-primary border border-primary rounded-pill px-3">{r.requested_quantity}</span></td>
                            <td>?{r.price_per_seat}</td>
                            <td className="fw-bold">?{r.requested_quantity * parseFloat(r.price_per_seat)}</td>
                            <td>
                                {r.status === 'pending' && <span className="badge bg-warning text-dark">Pending</span>}
                                {r.status === 'approved' && <span className="badge bg-success">Approved</span>}
                                {r.status === 'rejected' && <span className="badge bg-danger">Rejected</span>}
                                {r.status === 'cancelled' && <span className="badge bg-secondary">Cancelled</span>}
                            </td>
                            <td className="text-end pe-4">
                                {r.status === 'pending' && (
                                    <div className="d-flex justify-content-end gap-2">
                                        <button className="btn btn-sm btn-outline-success fw-bold" onClick={() => handleAction(r.id, 'approve')}><i className="fa-solid fa-check me-1"></i> Approve</button>
                                        <button className="btn btn-sm btn-outline-danger fw-bold" onClick={() => handleAction(r.id, 'reject')}><i className="fa-solid fa-xmark me-1"></i> Reject</button>
                                    </div>
                                )}
                            </td>
                        </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
      </div>
    </div>
  );
};

export default PlatformSeatManagement;
'''
with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("File rewritten")
