import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import { Modal } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import DataTable from '../components/DataTable';
import EntitySelectionDialog from '../components/ui/EntitySelectionDialog';


const Purchases = () => {
  const { API_URL } = useAuth();
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSupplierDialog, setShowSupplierDialog] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [showProductDialog, setShowProductDialog] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(null);

  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPO, setSelectedPO] = useState(null);

  // Warehouse receive modal
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [receivingPOId, setReceivingPOId] = useState(null);
  const [receiveWarehouseId, setReceiveWarehouseId] = useState('');
  const [warehouses, setWarehouses] = useState([]);
  const [receiveLoading, setReceiveLoading] = useState(false);
  
  // Filter state
  const [statusFilter, setStatusFilter] = useState('all');

  // Form states
  const [supplierId, setSupplierId] = useState('');
  const [notes, setNotes] = useState('');
  const [branding, setBranding] = useState(null);
  const [expectedDate, setExpectedDate] = useState('');
  const [poItems, setPoItems] = useState([{ product: '', quantity: 1, unit_price: 0 }]);

  useEffect(() => {
    fetchPurchaseOrders();
    fetchSuppliersAndProducts();
    fetchBranding();
    fetchWarehouses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filter products when supplier changes, and clear selected products that don't belong to the new supplier
  useEffect(() => {
    if (supplierId) {
      setPoItems(prevItems => prevItems.map(item => {
        if (!item.product) return item;
        const prod = products.find(p => p.id === item.product);
        if (prod && prod.supplier !== supplierId) {
          return { ...item, product: '', unit_price: 0 };
        }
        return item;
      }));
    }
  }, [supplierId, products]);

  const fetchBranding = async () => {
    try {
      const res = await axios.get(`${API_URL}/branding/company-branding/`);
      const item = res.data?.results?.[0] || res.data?.[0];
      if (item) setBranding(item);
    } catch (err) {
      console.error('Failed to fetch branding:', err);
    }
  };

  const fetchPurchaseOrders = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/inventory/purchase-orders/`);
      setPurchaseOrders(res.data?.results || res.data || []);
    } catch (err) {
      toast.error('Failed to load purchase orders');
    } finally {
      setLoading(false);
    }
  };

  const fetchWarehouses = async () => {
    try {
      const res = await axios.get(`${API_URL}/inventory/warehouses/`);
      const list = res.data?.results || res.data || [];
      setWarehouses(list.filter(w => w.is_active));
    } catch (err) {
      console.error('Failed to fetch warehouses:', err);
    }
  };


  const fetchSuppliersAndProducts = async () => {
    try {
      const productsRes = await axios.get(`${API_URL}/inventory/products/`);
      setProducts(productsRes.data?.results || productsRes.data || []);
    } catch (err) {
      console.error('Failed to prefetch suppliers/products:', err);
    }
  };

  const handleOpenCreate = () => {
    setSupplierId('');
    setSelectedSupplier(null);
    setNotes('');
    setExpectedDate('');
    setPoItems([{ product: '', quantity: 1, unit_price: 0 }]);
    setShowCreateModal(true);
  };

  const handleAddItemRow = () => {
    setPoItems([...poItems, { product: '', quantity: 1, unit_price: 0 }]);
  };

  const handleRemoveItemRow = (index) => {
    if (poItems.length === 1) return;
    const newItems = poItems.filter((_, i) => i !== index);
    setPoItems(newItems);
  };

  const handleItemFieldChange = (index, field, val) => {
    const newItems = [...poItems];
    newItems[index][field] = val;
    
    // Auto populate unit price if product is selected
    if (field === 'product' && val) {
      const selectedProd = products.find(p => p.id === val);
      if (selectedProd) {
        newItems[index].unit_price = parseFloat(selectedProd.cost_price || selectedProd.unit_price || 0);
      }
    }
    setPoItems(newItems);
  };

  const handleCreatePO = async (e) => {
    e.preventDefault();
    if (!supplierId) {
      toast.error('Please select a supplier');
      return;
    }
    
    // Validate rows
    const validItems = poItems.filter(item => item.product && item.quantity > 0);
    if (validItems.length === 0) {
      toast.error('Please add at least one valid product');
      return;
    }

    try {
      // 1. Create Purchase Order container
      const orderNumber = 'PO-' + Math.floor(100000 + Math.random() * 900000);
      const poRes = await axios.post(`${API_URL}/inventory/purchase-orders/`, {
        supplier: supplierId,
        order_number: orderNumber,
        notes: notes,
        expected_date: expectedDate || null,
        status: 'pending' // directly transition to pending so it can be received
      });
      
      const createdPO = poRes.data;

      // 2. Add line items sequentially
      for (const item of validItems) {
        await axios.post(`${API_URL}/inventory/purchase-orders/${createdPO.id}/add_item/`, {
          product: item.product,
          quantity: parseInt(item.quantity),
          unit_price: parseFloat(item.unit_price)
        });
      }

      toast.success('Purchase Order created successfully!');
      setShowCreateModal(false);
      fetchPurchaseOrders();
    } catch (err) {
      toast.error('Failed to create purchase order');
    }
  };

  const handleOpenReceivePO = (id) => {
    setReceivingPOId(id);
    setReceiveWarehouseId('');
    setShowReceiveModal(true);
  };

  const handleConfirmReceive = async (e) => {
    e.preventDefault();
    if (!receiveWarehouseId) {
      toast.error('Please select a warehouse to receive the goods.');
      return;
    }
    const receivedDate = new Date().toISOString().split('T')[0];
    setReceiveLoading(true);
    try {
      await axios.post(`${API_URL}/inventory/purchase-orders/${receivingPOId}/receive/`, {
        warehouse_id: receiveWarehouseId,
        received_date: receivedDate
      });
      toast.success('Inventory received and stored in warehouse!');
      setShowReceiveModal(false);
      fetchPurchaseOrders();
      if (showDetailModal) setShowDetailModal(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to receive order');
    } finally {
      setReceiveLoading(false);
    }
  };


  const handleOpenDetail = (po) => {
    setSelectedPO(po);
    setShowDetailModal(true);
  };

  const getStatusBadge = (status) => {
    const styles = {
      draft: 'bg-light text-muted border',
      pending: 'bg-warning text-dark',
      received: 'bg-success text-white',
      cancelled: 'bg-danger text-white'
    };
    return <span className={`badge px-2 py-1 rounded-pill small ${styles[status] || 'bg-light text-dark'}`}>{status?.toUpperCase()}</span>;
  };

  const filteredPOs = purchaseOrders.filter(po => {
    if (statusFilter === 'all') return true;
    return po.status === statusFilter;
  });

  const filteredProducts = supplierId ? products.filter(p => p.supplier === supplierId) : [];

  const columns = [
    { key: 'order_number', label: 'Order #', render: (row) => <span className="fw-bold text-dark">{row.order_number}</span> },
    { key: 'supplier_name', label: 'Supplier', render: (row) => (
      <div>
        <div className="fw-semibold text-dark">{row.supplier_name}</div>
        {row.supplier_code && (
          <span
            className="badge rounded-pill px-2 py-1 mt-1 small"
            style={{ backgroundColor: 'rgba(99,102,241,0.1)', color: '#6366f1', fontFamily: 'monospace' }}
          >
            {row.supplier_code}
          </span>
        )}
      </div>
    )},
    { key: 'total_amount', label: 'Total Value', render: (row) => <span className="fw-semibold">₹{parseFloat(row.total_amount).toLocaleString()}</span> },
    { key: 'order_date', label: 'Date', render: (row) => new Date(row.order_date).toLocaleDateString() },
    { key: 'status', label: 'Status', render: (row) => getStatusBadge(row.status) },
    { key: 'actions', label: 'Actions', render: (row) => (
      <div className="btn-group btn-group-sm">
        <button className="btn btn-primary btn-sm rounded-pill px-3 me-2" onClick={() => handleOpenDetail(row)}>
          View
        </button>
        {row.status === 'pending' && (
          <button className="btn btn-success btn-sm rounded-pill px-3" onClick={() => handleOpenReceivePO(row.id)}>
            <i className="fa-solid fa-truck-ramp-box me-1"></i> Receive
          </button>
        )}
      </div>
    )}
  ];

  return (
    <div className="pb-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Purchase Orders</h2>
          <p className="text-muted-premium mb-0">Manage restock procurement and record supplier receipts.</p>
        </div>
        <button className="btn btn-primary rounded-pill fw-bold px-4" onClick={handleOpenCreate}>
          <i className="fa-solid fa-plus me-2"></i> Create Purchase Order
        </button>
      </div>

      {/* Main card */}
      <div className="card premium-stat-card border-0" >
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div className="btn-group btn-group-sm rounded-pill p-1 bg-light">
              <button className={`btn rounded-pill px-3 ${statusFilter === 'all' ? 'btn-primary' : 'btn-light text-muted'}`} onClick={() => setStatusFilter('all')}>All</button>
              <button className={`btn rounded-pill px-3 ${statusFilter === 'pending' ? 'btn-primary' : 'btn-light text-muted'}`} onClick={() => setStatusFilter('pending')}>Pending</button>
              <button className={`btn rounded-pill px-3 ${statusFilter === 'received' ? 'btn-primary' : 'btn-light text-muted'}`} onClick={() => setStatusFilter('received')}>Received</button>
            </div>
          </div>

          <DataTable columns={columns} data={filteredPOs} loading={loading} />
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" >
              <div className="modal-header border-0 px-4 pt-4">
                <h5 className="modal-title fw-bold">New Purchase Order</h5>
                <button type="button" className="btn-close" onClick={() => setShowCreateModal(false)}></button>
              </div>
              <form onSubmit={handleCreatePO}>
                <div className="modal-body px-4">
                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-muted">Supplier <span className="text-danger">*</span></label>
                      {!selectedSupplier ? (
                        <button
                          type="button"
                          className="entity-selection-placeholder-btn py-2"
                          onClick={() => setShowSupplierDialog(true)}
                        >
                          <i className="fa-solid fa-search"></i>
                          Search / Select Supplier
                        </button>
                      ) : (
                        <div className="entity-selection-card py-2">
                          <div>
                            <h6 className="mb-1">{selectedSupplier.name}</h6>
                            <p className="mb-0" style={{fontSize: '0.75rem'}}>Code: {selectedSupplier.supplier_code || 'N/A'}</p>
                            <p className="mb-0" style={{fontSize: '0.75rem'}}>Contact: {selectedSupplier.contact_person || 'N/A'}</p>
                          </div>
                          <button
                            type="button"
                            className="entity-selection-change-btn py-1 px-2"
                            onClick={() => setShowSupplierDialog(true)}
                          >
                            Change
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-muted">Expected Receipt Date</label>
                      <input 
                        type="date" 
                        className="form-control rounded-pill" 
                        value={expectedDate} 
                        onChange={e => setExpectedDate(e.target.value)} 
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-bold text-muted">Procurement Notes / Memo</label>
                      <textarea 
                        className="form-control" 
                        rows="2" 
                        
                        value={notes} 
                        onChange={e => setNotes(e.target.value)} 
                      />
                    </div>
                  </div>

                  <hr className="my-4 text-muted" />

                  <h6 className="fw-bold mb-3">Order Line Items</h6>
                  {poItems.map((item, idx) => (
                    <div className="row g-2 mb-2 align-items-end" key={idx}>
                      <div className="col-md-5">
                        {idx === 0 && <label className="form-label small fw-bold text-muted">Product</label>}
                        {(() => {
                          const selectedProductObj = products.find(p => p.id === item.product);
                          return !selectedProductObj ? (
                            <button
                              type="button"
                              className="entity-selection-placeholder-btn py-2"
                              disabled={!supplierId}
                              onClick={() => {
                                setActiveItemIndex(idx);
                                setShowProductDialog(true);
                              }}
                            >
                              <i className="fa-solid fa-search"></i>
                              {supplierId ? 'Search / Select Product' : 'Select a supplier first'}
                            </button>
                          ) : (
                            <div className="entity-selection-card py-2">
                              <div>
                                <h6 className="mb-1">{selectedProductObj.name}</h6>
                                <p className="mb-0" style={{fontSize: '0.75rem'}}>SKU: {selectedProductObj.sku}</p>
                              </div>
                              <button
                                type="button"
                                className="entity-selection-change-btn py-1 px-2"
                                onClick={() => {
                                  setActiveItemIndex(idx);
                                  setShowProductDialog(true);
                                }}
                              >
                                Change
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                      <div className="col-md-3">
                        {idx === 0 && <label className="form-label small fw-bold text-muted">Quantity</label>}
                        <input 
                          type="number" 
                          className="form-control rounded-pill" 
                          min="1" 
                          value={item.quantity} 
                          onChange={e => handleItemFieldChange(idx, 'quantity', parseInt(e.target.value))}
                          required 
                        />
                      </div>
                      <div className="col-md-3">
                        {idx === 0 && <label className="form-label small fw-bold text-muted">Purchase Cost (₹)</label>}
                        <input 
                          type="number" 
                          step="0.01" 
                          className="form-control rounded-pill" 
                          value={item.unit_price} 
                          onChange={e => handleItemFieldChange(idx, 'unit_price', parseFloat(e.target.value))}
                          required 
                        />
                      </div>
                      <div className="col-md-1">
                        <button type="button" className="btn btn-outline-danger rounded-circle p-2" style={{ width: '40px', height: '40px' }} onClick={() => handleRemoveItemRow(idx)}>
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  <button type="button" className="btn btn-outline-primary btn-sm rounded-pill mt-2" onClick={handleAddItemRow}>
                    <i className="fa-solid fa-plus me-1"></i> Add Product Row
                  </button>
                </div>
                <div className="modal-footer border-0 px-4 pb-4">
                  <button type="button" className="btn btn-light rounded-pill fw-bold px-4" onClick={() => setShowCreateModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-pill fw-bold px-4">Create & Dispatch</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailModal && selectedPO && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" >
              <div className="modal-header border-0 px-4 pt-4">
                <div className="d-flex align-items-center gap-3">
                  {branding?.logo_url && (
                    <img src={branding.logo_url} alt="Company Logo" style={{ height: '40px', width: 'auto', objectFit: 'contain' }} />
                  )}
                  <div>
                    <h5 className="modal-title fw-bold mb-0">Order Details: {selectedPO.order_number}</h5>
                    {getStatusBadge(selectedPO.status)}
                  </div>
                </div>
                <button type="button" className="btn-close" onClick={() => setShowDetailModal(false)}></button>
              </div>
              <div className="modal-body px-4">
                <div className="row mb-3">
                  <div className="col-sm-6">
                    <span className="text-muted small d-block">Supplier</span>
                    <strong className="text-dark">{selectedPO.supplier_name}</strong>
                    {selectedPO.supplier_code && (
                      <div className="mt-1">
                        <span
                          className="badge rounded-pill px-2 py-1 small"
                          style={{ backgroundColor: 'rgba(99,102,241,0.1)', color: '#6366f1', fontFamily: 'monospace' }}
                        >
                          {selectedPO.supplier_code}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="col-sm-6 text-sm-end">
                    <span className="text-muted small d-block">Date Created</span>
                    <strong>{new Date(selectedPO.order_date).toLocaleDateString()}</strong>
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="table align-middle">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th className="text-center">Quantity</th>
                        <th className="text-end">Unit Cost</th>
                        <th className="text-end">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedPO.items?.map((item, index) => (
                        <tr key={index}>
                          <td>{item.product_name}</td>
                          <td className="text-center">{item.quantity}</td>
                          <td className="text-end">₹{parseFloat(item.unit_price).toLocaleString()}</td>
                          <td className="text-end fw-semibold">₹{parseFloat(item.total_price).toLocaleString()}</td>
                        </tr>
                      ))}
                      <tr className="border-top-2 border-dark bg-light">
                        <td colSpan="3" className="text-end fw-bold">Total Amount:</td>
                        <td className="text-end fw-bold text-primary">₹{parseFloat(selectedPO.total_amount).toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {selectedPO.notes && (
                  <div className="mt-3 bg-light p-3 rounded" >
                    <span className="text-muted small d-block mb-1">Memos & Notes</span>
                    <p className="mb-0 text-dark small">{selectedPO.notes}</p>
                  </div>
                )}
              </div>
              <div className="modal-footer border-0 px-4 pb-4">
                {selectedPO.status === 'pending' && (
                  <button className="btn btn-success rounded-pill fw-bold px-4 me-auto" onClick={() => handleOpenReceivePO(selectedPO.id)}>
                    <i className="fa-solid fa-truck-ramp-box me-2"></i> Receive Goods
                  </button>
                )}
                <button type="button" className="btn btn-light rounded-pill fw-bold px-4" onClick={() => setShowDetailModal(false)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Receive Warehouse Selection Modal */}
      {showReceiveModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(31,20,8,0.5)', backdropFilter: 'blur(8px)', zIndex: 1060 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '24px', overflow: 'hidden' }}>
              <div className="modal-header border-0 px-4 pt-4 pb-0">
                <div className="d-flex align-items-center gap-3">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48, background: 'rgba(5,150,105,0.1)', color: '#059669' }}>
                    <i className="fa-solid fa-warehouse fa-lg"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-dark mb-0">Select Receiving Warehouse</h5>
                    <p className="text-muted small mb-0">All items in this order will be stored in the selected warehouse</p>
                  </div>
                </div>
                <button type="button" className="btn-close align-self-start" onClick={() => setShowReceiveModal(false)}></button>
              </div>
              <form onSubmit={handleConfirmReceive}>
                <div className="modal-body px-4 py-4">
                  {warehouses.length === 0 ? (
                    <div className="alert alert-warning rounded-4 border-0">
                      <i className="fa-solid fa-triangle-exclamation me-2"></i>
                      <strong>No Active Warehouses.</strong> Please create a warehouse before receiving goods.
                    </div>
                  ) : (
                    <div className="row g-3">
                      <div className="col-12">
                        <label className="form-label small fw-bold text-dark">Destination Warehouse <span className="text-danger">*</span></label>
                        <select
                          className="form-select form-select-lg bg-light border-0"
                          value={receiveWarehouseId}
                          onChange={e => setReceiveWarehouseId(e.target.value)}
                          required
                        >
                          <option value="">-- Select Warehouse --</option>
                          {warehouses.map(w => (
                            <option key={w.id} value={w.id}>{w.name}{w.location ? ` — ${w.location}` : ''}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-12">
                        <div className="rounded-3 p-3 d-flex align-items-start gap-2" style={{ background: 'rgba(5,150,105,0.05)', border: '1px solid rgba(5,150,105,0.15)' }}>
                          <i className="fa-solid fa-circle-info text-success mt-1 small"></i>
                          <p className="mb-0 small text-muted">Stock Movements will be created for each product line item. Product inventory will be synchronized automatically.</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div className="modal-footer border-0 px-4 pb-4 pt-2">
                  <button type="button" className="btn btn-light rounded-pill fw-semibold px-4" onClick={() => setShowReceiveModal(false)}>Cancel</button>
                  {warehouses.length > 0 && (
                    <button type="submit" className="btn btn-success rounded-pill fw-semibold px-4" disabled={receiveLoading}>
                      {receiveLoading ? <><span className="spinner-border spinner-border-sm me-2"></span>Receiving...</> : <><i className="fa-solid fa-truck-ramp-box me-2"></i>Receive Into Warehouse</>}
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {/* Supplier Selection Dialog */}
      <EntitySelectionDialog
        isOpen={showSupplierDialog}
        onClose={() => setShowSupplierDialog(false)}
        onSelect={(supplier) => {
          setSelectedSupplier(supplier);
          setSupplierId(supplier.id);
        }}
        apiEndpoint={`${API_URL}/inventory/suppliers/`}
        columns={[
          { key: 'name', label: 'Supplier Name' },
          { key: 'supplier_code', label: 'Supplier ID' },
          { key: 'contact_person', label: 'Contact Person' },
          { key: 'phone', label: 'Phone' },
          { key: 'gst_number', label: 'GST Number' }
        ]}
        searchPlaceholder="Search by Name, ID, Contact, Phone, GST..."
        title="Select Supplier"
        entityName="suppliers"
      />

      {/* Entity Selection Dialog for Products */}
      <EntitySelectionDialog
        isOpen={showProductDialog}
        onClose={() => setShowProductDialog(false)}
        onSelect={(product) => {
          if (activeItemIndex !== null) {
            setProducts(prev => {
              if (!prev.find(p => p.id === product.id)) {
                return [...prev, product];
              }
              return prev;
            });
            handleItemFieldChange(activeItemIndex, 'product', product.id);
          }
        }}
        apiEndpoint={`${API_URL}/inventory/products/?is_active=true${supplierId ? `&supplier=${supplierId}` : ''}`}
        columns={[
          { key: 'sku', label: 'SKU' },
          { key: 'name', label: 'Product Name' },
          { key: 'unit_price', label: 'Unit Price' }
        ]}
        searchPlaceholder="Search by Name or SKU..."
        title="Select Product"
        entityName="products"
      />

    </div>
  );
};

export default Purchases;
