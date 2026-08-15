import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/ui/InsightDialog';
import { toastUtils as toast } from '../components/ui/InsightToast';
import EmptyState from '../components/EmptyState';
import DataTable from '../components/DataTable';

const Warehouses = () => {
  const { API_URL } = useAuth();
  const { showDanger } = useDialog();
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedWH, setSelectedWH] = useState(null);
  const [warehouseStocks, setWarehouseStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingStocks, setLoadingStocks] = useState(false);

  // Modals state
  const [showWHModal, setShowWHModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Form states
  const [editingWH, setEditingWH] = useState(null);
  const [whForm, setWhForm] = useState({ name: '', location: '', contact_phone: '' });
  
  const [assignForm, setAssignForm] = useState({ product_id: '', quantity: 0 });
  const [transferForm, setTransferForm] = useState({ product_id: '', destination_warehouse_id: '', quantity: 0, remarks: '' });

  useEffect(() => {
    fetchWarehouses();
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedWH) {
      fetchWarehouseStocks(selectedWH.id);
    } else {
      setWarehouseStocks([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWH]);

  const fetchWarehouses = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/inventory/warehouses/`);
      const list = res.data?.results || res.data || [];
      setWarehouses(list);
      if (list.length > 0 && !selectedWH) {
        setSelectedWH(list[0]);
      }
    } catch (err) {
      toast.error('Failed to load warehouses');
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await axios.get(`${API_URL}/inventory/products/`);
      setProducts(res.data?.results || res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchWarehouseStocks = async (whId) => {
    setLoadingStocks(true);
    try {
      const res = await axios.get(`${API_URL}/inventory/warehouse-stock/?warehouse=${whId}`);
      setWarehouseStocks(res.data?.results || res.data || []);
    } catch (err) {
      toast.error('Failed to load warehouse stocks');
    } finally {
      setLoadingStocks(false);
    }
  };

  const handleOpenCreateWH = () => {
    setEditingWH(null);
    setWhForm({ name: '', location: '', contact_phone: '' });
    setShowWHModal(true);
  };

  const handleOpenEditWH = (wh, e) => {
    e.stopPropagation();
    setEditingWH(wh);
    setWhForm({
      name: wh.name,
      location: wh.location || '',
      contact_phone: wh.contact_phone || ''
    });
    setShowWHModal(true);
  };

  const handleDeleteWH = async (id, e) => {
    e.stopPropagation();
    const confirmed = await showDanger({
      title: 'Delete Warehouse',
      description: 'Delete this warehouse? This will clean up its stock balances.'
    });
    if (!confirmed) return;
    try {
      await axios.delete(`${API_URL}/inventory/warehouses/${id}/`);
      toast.success('Warehouse deleted');
      if (selectedWH?.id === id) {
        setSelectedWH(null);
      }
      fetchWarehouses();
    } catch (err) {
      toast.error('Failed to delete warehouse');
    }
  };

  const handleSubmitWH = async (e) => {
    e.preventDefault();
    try {
      if (editingWH) {
        await axios.put(`${API_URL}/inventory/warehouses/${editingWH.id}/`, whForm);
        toast.success('Warehouse updated');
      } else {
        await axios.post(`${API_URL}/inventory/warehouses/`, whForm);
        toast.success('Warehouse created');
      }
      setShowWHModal(false);
      fetchWarehouses();
    } catch (err) {
      toast.error('Failed to save warehouse');
    }
  };

  const handleOpenAssign = () => {
    setAssignForm({ product_id: '', quantity: 0 });
    setShowAssignModal(true);
  };

  const handleAssignStock = async (e) => {
    e.preventDefault();
    if (!assignForm.product_id) {
      toast.error('Select a product');
      return;
    }
    try {
      await axios.post(`${API_URL}/inventory/warehouses/${selectedWH.id}/assign_stock/`, assignForm);
      toast.success('Warehouse stock balance assigned successfully');
      setShowAssignModal(false);
      fetchWarehouseStocks(selectedWH.id);
    } catch (err) {
      toast.error('Failed to assign stock');
    }
  };

  const handleOpenTransfer = () => {
    setTransferForm({ product_id: '', destination_warehouse_id: '', quantity: 0, remarks: '' });
    setShowTransferModal(true);
  };

  const handleTransferStock = async (e) => {
    e.preventDefault();
    if (!transferForm.product_id || !transferForm.destination_warehouse_id || transferForm.quantity <= 0) {
      toast.error('Please input valid transfer details');
      return;
    }
    if (transferForm.destination_warehouse_id === selectedWH.id) {
      toast.error('Source and Destination warehouses must be different');
      return;
    }
    try {
      const res = await axios.post(`${API_URL}/inventory/warehouses/${selectedWH.id}/transfer_stock/`, transferForm);
      const ref = res.data?.transfer_ref;
      toast.success(`Stock transferred! Reference: ${ref || 'N/A'}`, { autoClose: 6000 });
      setShowTransferModal(false);
      fetchWarehouseStocks(selectedWH.id);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to transfer stock');
    }
  };

  const stockColumns = [
    { key: 'product_sku', label: 'SKU' },
    { key: 'product_name', label: 'Product Name', render: (row) => <span className="fw-semibold">{row.product_name}</span> },
    { key: 'quantity', label: 'Qty in Warehouse', render: (row) => <span className="badge bg-light text-dark border fw-bold px-3 py-1 rounded">{row.quantity}</span> },
    { key: 'updated_at', label: 'Last Updated', render: (row) => new Date(row.updated_at).toLocaleString() }
  ];

  return (
    <div className="pb-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Warehouse Management</h2>
          <p className="text-muted-premium mb-0">Track product distributions and perform stock transfers across depot locations.</p>
        </div>
        <button className="btn btn-primary rounded-pill fw-bold px-4" onClick={handleOpenCreateWH}>
          <i className="fa-solid fa-plus me-2"></i> Add Warehouse
        </button>
      </div>

      <div className="row g-4">
        {/* Left Side: Warehouses Lists */}
        <div className="col-lg-4 col-md-5">
          <h5 className="fw-bold mb-3 text-dark">Depot Locations</h5>
          {loading ? (
            <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
          ) : warehouses.length === 0 ? (
            <div className="card premium-stat-card border-0">
              <span className="text-muted d-block mb-2">No warehouses registered.</span>
              <button className="btn btn-sm btn-outline-primary rounded-pill mt-2" onClick={handleOpenCreateWH}>Create Warehouse</button>
            </div>
          ) : (
            <div className="d-flex flex-column gap-2">
              {warehouses.map(wh => (
                <div 
                  key={wh.id} 
                  className={`card border-0 shadow-sm cursor-pointer transition-all ${selectedWH?.id === wh.id ? 'bg-primary text-white' : 'bg-white text-dark'}`}
                  style={{ borderRadius: '15px', transform: selectedWH?.id === wh.id ? 'scale(1.02)' : 'none' }}
                  onClick={() => setSelectedWH(wh)}
                >
                  <div className="card-body p-3">
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <h6 className="fw-bold mb-1">{wh.name}</h6>
                        <span className={`small d-block ${selectedWH?.id === wh.id ? 'text-white-50' : 'text-muted'}`}>
                          <i className="fa-solid fa-location-dot me-1"></i> {wh.location || 'No location specified'}
                        </span>
                        <span className={`small d-block ${selectedWH?.id === wh.id ? 'text-white-50' : 'text-muted'}`}>
                          <i className="fa-solid fa-phone me-1"></i> {wh.contact_phone || '-'}
                        </span>
                      </div>
                      <div className="d-flex gap-1">
                        <button className="btn btn-sm p-1 text-inherit border-0 bg-transparent" onClick={(e) => handleOpenEditWH(wh, e)}>
                          <i className="fa-solid fa-edit"></i>
                        </button>
                        <button className="btn btn-sm p-1 text-inherit border-0 bg-transparent" onClick={(e) => handleDeleteWH(wh.id, e)}>
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Stock details in selected Warehouse */}
        <div className="col-lg-8 col-md-7">
          {selectedWH ? (
            <div className="card premium-stat-card border-0" >
              <div className="card-header bg-transparent border-0 px-4 pt-4 d-flex justify-content-between align-items-center">
                <div>
                  <h5 className="fw-bold mb-1 text-dark">Stocks inside: {selectedWH.name}</h5>
                  <p className="text-muted small mb-0">{selectedWH.location}</p>
                </div>
                <div className="d-flex gap-2">
                  <button className="btn btn-outline-primary btn-sm rounded-pill px-3 fw-bold" onClick={handleOpenAssign}>
                    Assign Initial Stock
                  </button>
                  <button className="btn btn-primary btn-sm rounded-pill px-3 fw-bold" onClick={handleOpenTransfer}>
                    <i className="fa-solid fa-arrows-left-right me-1"></i> Transfer Stock
                  </button>
                </div>
              </div>
              <div className="card-body px-4 pb-4">
                <DataTable columns={stockColumns} data={warehouseStocks} loading={loadingStocks} />
              </div>
            </div>
          ) : (
            <div className="card premium-stat-card border-0" >
              <EmptyState icon="fa-warehouse" title="No Warehouse Selected" description="Create or click a warehouse on the left to review its inventory balance." />
            </div>
          )}
        </div>
      </div>

      {/* WH Modal */}
      {showWHModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" >
              <div className="modal-header border-0 px-4 pt-4">
                <h5 className="modal-title fw-bold">{editingWH ? 'Edit Warehouse' : 'New Warehouse'}</h5>
                <button type="button" className="btn-close" onClick={() => setShowWHModal(false)}></button>
              </div>
              <form onSubmit={handleSubmitWH}>
                <div className="modal-body px-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Warehouse Name</label>
                    <input type="text" className="form-control rounded-pill" value={whForm.name} onChange={e => setWhForm({ ...whForm, name: e.target.value })} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Location / Address</label>
                    <input type="text" className="form-control rounded-pill" value={whForm.location} onChange={e => setWhForm({ ...whForm, location: e.target.value })} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Contact Phone</label>
                    <input type="text" className="form-control rounded-pill" value={whForm.contact_phone} onChange={e => setWhForm({ ...whForm, contact_phone: e.target.value })} />
                  </div>
                </div>
                <div className="modal-footer border-0 px-4 pb-4">
                  <button type="button" className="btn btn-light rounded-pill fw-bold px-4" onClick={() => setShowWHModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-pill fw-bold px-4">Save Depot</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssignModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" >
              <div className="modal-header border-0 px-4 pt-4">
                <h5 className="modal-title fw-bold">Assign Stock: {selectedWH?.name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowAssignModal(false)}></button>
              </div>
              <form onSubmit={handleAssignStock}>
                <div className="modal-body px-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Product</label>
                    <select className="form-select rounded-pill" value={assignForm.product_id} onChange={e => setAssignForm({ ...assignForm, product_id: e.target.value })} required>
                      <option value="">Select Product</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Stock Quantity</label>
                    <input type="number" min="0" className="form-control rounded-pill" value={assignForm.quantity} onChange={e => setAssignForm({ ...assignForm, quantity: parseInt(e.target.value) })} required />
                  </div>
                </div>
                <div className="modal-footer border-0 px-4 pb-4">
                  <button type="button" className="btn btn-light rounded-pill fw-bold px-4" onClick={() => setShowAssignModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-pill fw-bold px-4">Set stock</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {showTransferModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" >
              <div className="modal-header border-0 px-4 pt-4">
                <h5 className="modal-title fw-bold">Transfer Stock from: {selectedWH?.name}</h5>
                <button type="button" className="btn-close" onClick={() => setShowTransferModal(false)}></button>
              </div>
              <form onSubmit={handleTransferStock}>
                <div className="modal-body px-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Product</label>
                    <select 
                      className="form-select rounded-pill" 
                      value={transferForm.product_id} 
                      onChange={e => setTransferForm({ ...transferForm, product_id: e.target.value })} 
                      required
                    >
                      <option value="">Select Product</option>
                      {warehouseStocks.map(s => <option key={s.product} value={s.product}>{s.product_sku} - {s.product_name} (Avail: {s.quantity})</option>)}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Destination Warehouse</label>
                    <select 
                      className="form-select rounded-pill" 
                      value={transferForm.destination_warehouse_id} 
                      onChange={e => setTransferForm({ ...transferForm, destination_warehouse_id: e.target.value })} 
                      required
                    >
                      <option value="">Select Destination</option>
                      {warehouses.filter(w => w.id !== selectedWH?.id).map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Transfer Quantity</label>
                    <input 
                      type="number" 
                      min="1" 
                      className="form-control rounded-pill" 
                      value={transferForm.quantity} 
                      onChange={e => setTransferForm({ ...transferForm, quantity: parseInt(e.target.value) })} 
                      required 
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Remarks (Optional)</label>
                    <textarea
                      className="form-control"
                      rows="2"
                      style={{ borderRadius: '12px' }}
                      placeholder="e.g. Restocking southern depot..."
                      value={transferForm.remarks}
                      onChange={e => setTransferForm({ ...transferForm, remarks: e.target.value })}
                    />
                  </div>
                  <div className="rounded-3 p-2 d-flex align-items-center gap-2" style={{ background: 'rgba(212,160,23,0.06)', border: '1px solid rgba(212,160,23,0.15)' }}>
                    <i className="fa-solid fa-hashtag text-warning small"></i>
                    <span className="small text-muted">A professional Transfer Reference (TRF-YYYYMM-XXXX) will be auto-generated.</span>
                  </div>
                </div>
                <div className="modal-footer border-0 px-4 pb-4">
                  <button type="button" className="btn btn-light rounded-pill fw-bold px-4" onClick={() => setShowTransferModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-pill fw-bold px-4">Transfer Stock</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Warehouses;
