import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/ui/InsightDialog';
import { toastUtils as toast } from '../components/ui/InsightToast';


const Products = () => {
  const { API_URL } = useAuth();
  const { showDanger, showConfirm } = useDialog();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Product modal state
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Opening stock modal state
  const [showOpeningStockModal, setShowOpeningStockModal] = useState(false);
  const [openingStockProductId, setOpeningStockProductId] = useState(null);
  const [openingStockProductName, setOpeningStockProductName] = useState('');
  const [openingStockForm, setOpeningStockForm] = useState({ warehouse_id: '', quantity: '', remarks: '' });
  const [openingStockLoading, setOpeningStockLoading] = useState(false);

  const [expandedProductId, setExpandedProductId] = useState(null);
  const [distributionData, setDistributionData] = useState({});
  const [distributionLoading, setDistributionLoading] = useState({});

  // Search
  const [productSearch, setProductSearch] = useState('');
  const filteredProducts = useMemo(() => {
    if (!productSearch) return products;
    const q = productSearch.toLowerCase();
    return products.filter(p =>
      p.sku?.toLowerCase().includes(q) ||
      p.name?.toLowerCase().includes(q) ||
      p.category_name?.toLowerCase().includes(q)
    );
  }, [products, productSearch]);


  // Product form state
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    category: '',
    supplier: '',
    unit_price: '',
    cost_price: '',
    reorder_level: 10,
    max_stock_level: 1000,
    unit_of_measure: 'units'
  });

  useEffect(() => {
    fetchProducts();
    fetchCategoriesAndSuppliers();
    fetchWarehouses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/inventory/products/`);
      setProducts(response.data.results || response.data || []);
    } catch (error) {
      toast.error('Failed to fetch products');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategoriesAndSuppliers = async () => {
    try {
      const cats = await axios.get(`${API_URL}/inventory/categories/`);
      setCategories(cats.data?.results || cats.data || []);
      const sups = await axios.get(`${API_URL}/inventory/suppliers/`);
      setSuppliers(sups.data?.results || sups.data || []);
    } catch (err) {
      console.error('Failed to prefetch selectors data:', err);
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

  const fetchWarehouseDistribution = async (productId) => {
    setDistributionLoading(prev => ({ ...prev, [productId]: true }));
    try {
      const res = await axios.get(`${API_URL}/inventory/products/${productId}/warehouse_distribution/`);
      setDistributionData(prev => ({ ...prev, [productId]: res.data }));
    } catch (err) {
      console.error('Failed to fetch distribution:', err);
    } finally {
      setDistributionLoading(prev => ({ ...prev, [productId]: false }));
    }
  };

  const toggleDistribution = (productId) => {
    if (expandedProductId === productId) {
      setExpandedProductId(null);
    } else {
      setExpandedProductId(productId);
      if (!distributionData[productId]) {
        fetchWarehouseDistribution(productId);
      }
    }
  };

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setFormData({
      sku: '',
      name: '',
      description: '',
      category: '',
      supplier: '',
      unit_price: '',
      cost_price: '',
      reorder_level: 10,
      max_stock_level: 1000,
      unit_of_measure: 'units'
    });
    setShowModal(true);
  };

  const handleOpenEdit = (p) => {
    setEditingProduct(p);
    setFormData({
      sku: p.sku,
      name: p.name,
      description: p.description || '',
      category: p.category || '',
      supplier: p.supplier || '',
      unit_price: p.unit_price,
      cost_price: p.cost_price || '',
      reorder_level: p.reorder_level || 10,
      max_stock_level: p.max_stock_level || 1000,
      unit_of_measure: p.unit_of_measure || 'units'
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    const confirmed = await showDanger({
      title: 'Delete Product',
      description: 'Are you sure you want to delete this product? This action cannot be undone.'
    });
    if (!confirmed) return;
    try {
      await axios.delete(`${API_URL}/inventory/products/${id}/`);
      toast.success('Product deleted successfully');
      fetchProducts();
    } catch (err) {
      toast.error('Failed to delete product');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = { ...formData };
    if (!payload.category) payload.category = null;
    if (!payload.supplier) payload.supplier = null;

    try {
      if (editingProduct) {
        await axios.put(`${API_URL}/inventory/products/${editingProduct.id}/`, payload);
        toast.success('Product updated successfully');
        setShowModal(false);
        fetchProducts();
      } else {
        // Create product — always starts at 0 stock
        const res = await axios.post(`${API_URL}/inventory/products/`, payload);
        const createdProduct = res.data;
        toast.success('Product registered successfully');
        setShowModal(false);
        fetchProducts();

        // Ask if they want to add Opening Stock
        const addStock = await showConfirm({
          title: 'Product Registered!',
          description: `Product "${createdProduct.name}" has been registered. Would you like to add Opening Stock now?`,
          primaryLabel: 'Add Opening Stock',
          secondaryLabel: 'Skip for now'
        });
        if (addStock) {
          if (warehouses.length === 0) {
            toast.warning('No active warehouses found. Please create a warehouse before adding inventory.', { autoClose: 5000 });
          } else {
            setOpeningStockProductId(createdProduct.id);
            setOpeningStockProductName(createdProduct.name);
            setOpeningStockForm({ warehouse_id: '', quantity: '', remarks: '' });
            setShowOpeningStockModal(true);
          }
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.non_field_errors?.[0] || error.response?.data?.sku?.[0] || 'Failed to save product');
    }
  };

  const handleAddOpeningStock = async (productId) => {
    if (warehouses.length === 0) {
      toast.warning('No active warehouses available. Please create a warehouse first.', { autoClose: 5000 });
      return;
    }
    const product = products.find(p => p.id === productId);
    setOpeningStockProductId(productId);
    setOpeningStockProductName(product?.name || '');
    setOpeningStockForm({ warehouse_id: '', quantity: '', remarks: '' });
    setShowOpeningStockModal(true);
  };

  const handleSubmitOpeningStock = async (e) => {
    e.preventDefault();
    if (!openingStockForm.warehouse_id) {
      toast.error('Please select a warehouse.');
      return;
    }
    if (!openingStockForm.quantity || parseInt(openingStockForm.quantity) <= 0) {
      toast.error('Opening Stock quantity must be greater than zero.');
      return;
    }

    setOpeningStockLoading(true);
    try {
      await axios.post(`${API_URL}/inventory/products/${openingStockProductId}/opening_stock/`, {
        warehouse_id: openingStockForm.warehouse_id,
        quantity: parseInt(openingStockForm.quantity),
        remarks: openingStockForm.remarks
      });
      toast.success(`Opening Stock added to ${openingStockProductName} successfully`);
      setShowOpeningStockModal(false);
      fetchProducts();
      // Clear cached distribution so it refreshes
      setDistributionData(prev => { const n = { ...prev }; delete n[openingStockProductId]; return n; });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add Opening Stock');
    } finally {
      setOpeningStockLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      out_of_stock: 'bg-danger text-white',
      low_stock: 'bg-warning text-dark',
      overstock: 'bg-info text-dark',
      normal: 'bg-success text-white'
    };
    return <span className={`badge px-2 py-1 rounded-pill small ${styles[status] || 'bg-light text-dark'}`}>{status?.toUpperCase()?.replace('_', ' ')}</span>;
  };


  const headerActions = (
    <button className="btn btn-primary rounded-pill fw-bold px-4 py-2 shadow-sm" onClick={handleOpenCreate} style={{ whiteSpace: 'nowrap' }}>
      <i className="fa-solid fa-plus me-2"></i> Add Product
    </button>
  );


  return (
    <div className="pb-4">
      {/* Header */}
      <div className="mb-4">
        <h2 className="fw-bolder mb-1" style={{ color: '#1F1408', letterSpacing: '-0.5px' }}>Products Registry</h2>
        <p className="text-muted-premium mb-0">Monitor catalog items, pricing, and warehouse stock distribution.</p>
      </div>

      <div className="pf-card mb-4 overflow-hidden">
        {/* Table Header */}
        <div className="pf-card-header border-bottom-0 pt-4 pb-3 px-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 bg-transparent">
          <div className="position-relative" style={{ maxWidth: '350px', width: '100%' }}>
            <i className="fa-solid fa-search position-absolute text-muted" style={{ left: '16px', top: '50%', transform: 'translateY(-50%)', fontSize: '14px' }}></i>
            <input
              type="text"
              className="form-control bg-light border-0 rounded-pill ps-5"
              placeholder="Search SKU, product name, or category..."
              value={productSearch}
              onChange={e => setProductSearch(e.target.value)}
              style={{ padding: '12px 20px', fontSize: '14px', boxShadow: 'none' }}
            />
          </div>
          {headerActions}
        </div>
        {/* Table */}
        <div className="table-responsive" style={{ maxHeight: '620px', overflowY: 'auto' }}>
          {filteredProducts.length === 0 && !loading ? (
            <div className="p-5 text-center text-muted">
              <i className="fa-solid fa-box-open fa-2x mb-3 d-block opacity-30"></i>
              <p className="fw-semibold">No products found</p>
              <p className="small">Start building your inventory by creating your first product.</p>
            </div>
          ) : (
            <table className="table table-hover align-middle mb-0 custom-data-table">
              <thead className="bg-light sticky-top" style={{ zIndex: 10 }}>
                <tr>
                  <th className="border-bottom-0 py-3 px-4 text-uppercase text-muted fw-semibold" style={{ fontSize: '12px' }}>SKU</th>
                  <th className="border-bottom-0 py-3 px-4 text-uppercase text-muted fw-semibold" style={{ fontSize: '12px' }}>Product Name</th>
                  <th className="border-bottom-0 py-3 px-4 text-uppercase text-muted fw-semibold" style={{ fontSize: '12px' }}>Category</th>
                  <th className="border-bottom-0 py-3 px-4 text-uppercase text-muted fw-semibold" style={{ fontSize: '12px' }}>Available Stock</th>
                  <th className="border-bottom-0 py-3 px-4 text-uppercase text-muted fw-semibold" style={{ fontSize: '12px' }}>Price</th>
                  <th className="border-bottom-0 py-3 px-4 text-uppercase text-muted fw-semibold" style={{ fontSize: '12px' }}>Status</th>
                  <th className="border-bottom-0 py-3 px-4 text-uppercase text-muted fw-semibold" style={{ fontSize: '12px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((row) => (
                  <React.Fragment key={row.id}>
                    <tr style={{ transition: 'background-color 0.2s' }}>
                      <td className="py-3 px-4" style={{ fontSize: '14.5px' }}><span className="fw-bold text-dark">{row.sku}</span></td>
                      <td className="py-3 px-4" style={{ fontSize: '14.5px' }}><span className="fw-semibold text-dark">{row.name}</span></td>
                      <td className="py-3 px-4" style={{ fontSize: '14.5px' }}>{row.category_name || <span className="text-muted small fst-italic">Uncategorized</span>}</td>
                      <td className="py-3 px-4" style={{ fontSize: '14.5px' }}>
                        <div className="d-flex align-items-center gap-2">
                          <span className="fw-bold">{row.quantity_in_stock} <span className="text-muted fw-normal">{row.unit_of_measure}</span></span>
                          <button
                            className={`btn btn-sm rounded-pill px-2 py-0 border ${expandedProductId === row.id ? 'btn-warning' : 'btn-outline-secondary'}`}
                            style={{ fontSize: '11px' }}
                            onClick={() => toggleDistribution(row.id)}
                            title="View Warehouse Distribution"
                          >
                            <i className={`fa-solid ${expandedProductId === row.id ? 'fa-chevron-up' : 'fa-warehouse'} me-1`}></i>
                            {expandedProductId === row.id ? 'Hide' : 'Dist.'}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4" style={{ fontSize: '14.5px' }}><span className="text-success fw-semibold">₹{parseFloat(row.unit_price).toLocaleString('en-IN')}</span></td>
                      <td className="py-3 px-4" style={{ fontSize: '14.5px' }}>{getStatusBadge(row.stock_status)}</td>
                      <td className="py-3 px-4" style={{ fontSize: '14.5px' }}>
                        <div className="btn-group btn-group-sm rounded-pill p-1 border" style={{ background: '#fff' }}>
                          <button className="btn btn-sm text-success" onClick={() => handleAddOpeningStock(row.id)} title="Add Opening Stock / Stock In">
                            <i className="fa-solid fa-arrow-up-long"></i>
                          </button>
                          <div className="vr mx-1 opacity-25"></div>
                          <button className="btn btn-sm text-primary" onClick={() => handleOpenEdit(row)} title="Edit">
                            <i className="fa-solid fa-pen-to-square"></i>
                          </button>
                          <button className="btn btn-sm text-danger" onClick={() => handleDelete(row.id)} title="Delete">
                            <i className="fa-solid fa-trash-can"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedProductId === row.id && (
                      <tr>
                        <td colSpan="7" className="p-0 border-0">
                          <div className="mx-3 mb-3 rounded-4 border overflow-hidden" style={{ background: 'linear-gradient(135deg, #fffbf0 0%, #fff 100%)' }}>
                            <div className="px-4 py-3 border-bottom d-flex align-items-center gap-2" style={{ background: 'rgba(212,160,23,0.06)' }}>
                              <i className="fa-solid fa-warehouse text-warning"></i>
                              <span className="fw-bold text-dark small">Warehouse Distribution — {row.name}</span>
                              <button className="btn btn-sm btn-link ms-auto text-muted p-0 small" onClick={() => fetchWarehouseDistribution(row.id)}>
                                <i className="fa-solid fa-rotate-right me-1"></i>Refresh
                              </button>
                            </div>
                            <div className="p-3">
                              {distributionLoading[row.id] ? (
                                <div className="text-center py-3"><div className="spinner-border spinner-border-sm text-warning"></div></div>
                              ) : distributionData[row.id] ? (
                                <>
                                  <div className="row g-2">
                                    {distributionData[row.id].distribution.length === 0 ? (
                                      <div className="col-12 text-center py-2">
                                        <i className="fa-solid fa-box-open text-muted me-2"></i>
                                        <span className="text-muted small">No warehouse inventory. Use <strong>↑</strong> to add Opening Stock.</span>
                                      </div>
                                    ) : (
                                      distributionData[row.id].distribution.map(wh => (
                                        <div className="col-md-3 col-sm-6" key={wh.warehouse_id}>
                                          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
                                            <div className="card-body p-3">
                                              <div className="d-flex align-items-center gap-2 mb-1">
                                                <i className="fa-solid fa-warehouse fa-xs text-warning"></i>
                                                <span className="fw-semibold text-dark small">{wh.warehouse_name}</span>
                                              </div>
                                              {wh.location && <p className="text-muted mb-1" style={{ fontSize: '11px' }}><i className="fa-solid fa-location-dot me-1"></i>{wh.location}</p>}
                                              <div className="d-flex align-items-center justify-content-between mt-2">
                                                <span className="fw-bold text-dark fs-5">{wh.quantity}</span>
                                                <span className="text-muted small">{row.unit_of_measure}</span>
                                              </div>
                                              {!wh.is_active && <span className="badge bg-danger-subtle text-danger mt-1" style={{ fontSize: '10px' }}>Inactive</span>}
                                            </div>
                                          </div>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                  {distributionData[row.id].distribution.length > 0 && (
                                    <div className="mt-3 px-3 py-2 rounded-3 d-flex justify-content-between align-items-center" style={{ background: 'rgba(212,160,23,0.08)' }}>
                                      <span className="text-muted small fw-medium">Total Available Inventory</span>
                                      <span className="fw-bold text-dark fs-6">{distributionData[row.id].total_stock} <span className="text-muted fw-normal small">{row.unit_of_measure}</span></span>
                                    </div>
                                  )}
                                </>
                              ) : (
                                <div className="text-center py-3">
                                  <button className="btn btn-sm btn-outline-warning rounded-pill" onClick={() => fetchWarehouseDistribution(row.id)}>Load Distribution</button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Product Create / Edit Modal */}
      {showModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(31, 20, 8, 0.4)', backdropFilter: 'blur(8px)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '24px', overflow: 'hidden' }}>
              <div className="modal-header border-0 px-4 pt-4 pb-0">
                <div className="d-flex align-items-center gap-3">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48, background: 'rgba(212,160,23,0.1)', color: '#D4A017' }}>
                    <i className={`fa-solid ${editingProduct ? 'fa-pen-to-square' : 'fa-box-open'} fa-lg`}></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-dark mb-0">{editingProduct ? 'Edit Product' : 'Register New Product'}</h5>
                    <p className="text-muted small mb-0">
                      {editingProduct
                        ? 'Update product details and pricing'
                        : 'Products start with zero stock. Add Opening Stock after registration.'}
                    </p>
                  </div>
                </div>
                <button type="button" className="btn-close align-self-start" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body px-4 py-4">
                  <div className="row g-4">
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-dark">SKU (Unique Identifier) <span className="text-danger">*</span></label>
                      <input className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} placeholder="e.g. PRD-001" value={formData.sku} onChange={e => setFormData({ ...formData, sku: e.target.value })} required disabled={!!editingProduct} />
                      <div className="form-text small text-muted mt-1"><i className="fa-solid fa-circle-info me-1"></i>Cannot be changed later</div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-dark">Product Name <span className="text-danger">*</span></label>
                      <input className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} placeholder="Product Name" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-dark">Category</label>
                      <select className="form-select form-select-lg bg-light border-0" style={{ fontSize: '15px' }} value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                        <option value="">-- Select Category --</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-dark">Primary Supplier</label>
                      <select className="form-select form-select-lg bg-light border-0" style={{ fontSize: '15px' }} value={formData.supplier} onChange={e => setFormData({ ...formData, supplier: e.target.value })}>
                        <option value="">-- Select Supplier --</option>
                        {suppliers.map(s => (
                          <option key={s.id} value={s.id}>
                            {s.supplier_code ? `[${s.supplier_code}] ` : ''}{s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-12"><hr className="my-1 opacity-10" /></div>

                    <div className="col-md-4">
                      <label className="form-label small fw-bold text-dark">Selling Price (₹) <span className="text-danger">*</span></label>
                      <input type="number" step="0.01" className="form-control form-control-lg bg-light border-0 text-success fw-semibold" style={{ fontSize: '15px' }} placeholder="0.00" value={formData.unit_price} onChange={e => setFormData({ ...formData, unit_price: e.target.value })} required />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-bold text-dark">Cost Price (₹)</label>
                      <input type="number" step="0.01" className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} placeholder="0.00" value={formData.cost_price} onChange={e => setFormData({ ...formData, cost_price: e.target.value })} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-bold text-dark">Unit of Measure</label>
                      <input className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} placeholder="e.g. units, kg" value={formData.unit_of_measure} onChange={e => setFormData({ ...formData, unit_of_measure: e.target.value })} />
                    </div>

                    <div className="col-12"><hr className="my-1 opacity-10" /></div>

                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-dark">Reorder Threshold</label>
                      <input type="number" className="form-control form-control-lg bg-light border-0 text-warning" style={{ fontSize: '15px' }} value={formData.reorder_level} onChange={e => setFormData({ ...formData, reorder_level: parseInt(e.target.value) })} />
                      <div className="form-text small text-muted mt-1">Alert when stock hits this level</div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-dark">Max Stock Level</label>
                      <input type="number" className="form-control form-control-lg bg-light border-0" style={{ fontSize: '15px' }} value={formData.max_stock_level} onChange={e => setFormData({ ...formData, max_stock_level: parseInt(e.target.value) })} />
                      <div className="form-text small text-muted mt-1">Storage capacity limit</div>
                    </div>

                    {!editingProduct && (
                      <div className="col-12">
                        <div className="rounded-3 p-3 d-flex align-items-start gap-3" style={{ background: 'rgba(212,160,23,0.06)', border: '1px solid rgba(212,160,23,0.2)' }}>
                          <i className="fa-solid fa-info-circle text-warning mt-1"></i>
                          <div>
                            <p className="mb-0 small fw-semibold text-dark">Initial Stock = 0</p>
                            <p className="mb-0 small text-muted">After registering, you'll be prompted to add Opening Stock to a specific warehouse. This preserves your complete inventory audit trail.</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="col-12">
                      <label className="form-label small fw-bold text-dark">Product Description</label>
                      <textarea className="form-control form-control-lg bg-light border-0" rows="3" style={{ fontSize: '15px', borderRadius: '16px' }} placeholder="Optional details about the product..." value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-0 px-4 pb-4 pt-2">
                  <button type="button" className="btn btn-light rounded-pill fw-semibold px-4 py-2" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-pill fw-semibold px-4 py-2 shadow-sm">
                    {editingProduct ? 'Save Changes' : 'Register Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Opening Stock Modal */}
      {showOpeningStockModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(31, 20, 8, 0.55)', backdropFilter: 'blur(8px)', zIndex: 1060 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '24px', overflow: 'hidden' }}>
              <div className="modal-header border-0 px-4 pt-4 pb-0">
                <div className="d-flex align-items-center gap-3">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48, background: 'rgba(16,185,129,0.1)', color: '#10B981' }}>
                    <i className="fa-solid fa-warehouse fa-lg"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-dark mb-0">Add Opening Stock</h5>
                    <p className="text-muted small mb-0">{openingStockProductName}</p>
                  </div>
                </div>
                <button type="button" className="btn-close align-self-start" onClick={() => setShowOpeningStockModal(false)}></button>
              </div>
              <form onSubmit={handleSubmitOpeningStock}>
                <div className="modal-body px-4 py-4">
                  {warehouses.length === 0 ? (
                    <div className="alert alert-warning rounded-4 border-0 d-flex align-items-start gap-3">
                      <i className="fa-solid fa-triangle-exclamation mt-1"></i>
                      <div>
                        <strong>No Warehouse Available</strong>
                        <p className="mb-0 small mt-1">Please create a warehouse before adding Opening Stock. Inventory must always be stored in a warehouse location.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="row g-3">
                      <div className="col-12">
                        <label className="form-label small fw-bold text-dark">Select Warehouse <span className="text-danger">*</span></label>
                        <select
                          className="form-select form-select-lg bg-light border-0"
                          value={openingStockForm.warehouse_id}
                          onChange={e => setOpeningStockForm({ ...openingStockForm, warehouse_id: e.target.value })}
                          required
                        >
                          <option value="">-- Select Warehouse --</option>
                          {warehouses.map(w => (
                            <option key={w.id} value={w.id}>{w.name}{w.location ? ` (${w.location})` : ''}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-12">
                        <label className="form-label small fw-bold text-dark">Opening Quantity <span className="text-danger">*</span></label>
                        <input
                          type="number"
                          min="1"
                          className="form-control form-control-lg bg-light border-0 fw-bold"
                          style={{ fontSize: '22px' }}
                          placeholder="0"
                          value={openingStockForm.quantity}
                          onChange={e => setOpeningStockForm({ ...openingStockForm, quantity: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-12">
                        <label className="form-label small fw-bold text-dark">Remarks (Optional)</label>
                        <textarea
                          className="form-control bg-light border-0"
                          rows="2"
                          style={{ borderRadius: '12px' }}
                          placeholder="e.g. Initial stock from supplier..."
                          value={openingStockForm.remarks}
                          onChange={e => setOpeningStockForm({ ...openingStockForm, remarks: e.target.value })}
                        />
                      </div>
                      <div className="col-12">
                        <div className="rounded-3 p-2 d-flex align-items-center gap-2" style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
                          <i className="fa-solid fa-circle-check text-success small"></i>
                          <span className="small text-muted">This will create a Stock Movement record for full audit trail.</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div className="modal-footer border-0 px-4 pb-4 pt-2">
                  <button type="button" className="btn btn-light rounded-pill fw-semibold px-4 py-2" onClick={() => setShowOpeningStockModal(false)}>
                    {warehouses.length === 0 ? 'Close' : 'Skip for Now'}
                  </button>
                  {warehouses.length > 0 && (
                    <button type="submit" className="btn btn-success rounded-pill fw-semibold px-4 py-2 shadow-sm" disabled={openingStockLoading}>
                      {openingStockLoading ? <><span className="spinner-border spinner-border-sm me-2"></span>Adding...</> : <><i className="fa-solid fa-warehouse me-2"></i>Add Opening Stock</>}
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
