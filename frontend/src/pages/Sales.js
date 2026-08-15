import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import DataTable from '../components/DataTable';
import EntitySelectionDialog from '../components/ui/EntitySelectionDialog';

const calculateFinancials = (subtotal, discount, tax) => {
  const sub = parseFloat(subtotal) || 0;
  const discountAmount = (sub * (parseFloat(discount) || 0)) / 100;
  const afterDiscount = sub - discountAmount;
  const taxAmount = (afterDiscount * (parseFloat(tax) || 0)) / 100;
  const grandTotal = afterDiscount + taxAmount;
  return { grandTotal, taxAmount, discountAmount };
};

const Sales = () => {
  const { API_URL, getCurrencySymbol } = useAuth();
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCustomerDialog, setShowCustomerDialog] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showProductDialog, setShowProductDialog] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(null);
  const [formData, setFormData] = useState({ customer: '', items: [], tax: 0, discount: 0, notes: '' });

  // Per-item warehouse stock: { [itemIndex]: { loading, stocks: [{warehouse_id, warehouse_name, location, quantity}] } }
  const [itemWarehouseStocks, setItemWarehouseStocks] = useState({});

  useEffect(() => {
    fetchSales();
    fetchDependencies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSales = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/sales/sales/`);
      setSales(res.data.results || res.data || []);
    } catch (err) {
      toast.error('Failed to load sales');
    } finally {
      setLoading(false);
    }
  };

  const fetchDependencies = async () => {
    try {
      const prodRes = await axios.get(`${API_URL}/inventory/products/`);
      setProducts(prodRes.data?.results || prodRes.data || []);
    } catch (err) {
      console.error('Failed to fetch dependencies:', err);
    }
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { product: '', quantity: 1, unit_price: '', warehouse: '' }]
    }));
  };

  const removeItem = (index) => {
    setFormData(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));
    setItemWarehouseStocks(prev => {
      const next = { ...prev };
      delete next[index];
      // Shift indices
      const shifted = {};
      Object.keys(next).forEach(k => {
        const ki = parseInt(k);
        if (ki > index) shifted[ki - 1] = next[k];
        else shifted[k] = next[k];
      });
      return shifted;
    });
  };

  const fetchWarehouseStocksForProduct = async (productId, index) => {
    if (!productId) {
      setItemWarehouseStocks(prev => ({ ...prev, [index]: { loading: false, stocks: [] } }));
      return;
    }
    setItemWarehouseStocks(prev => ({ ...prev, [index]: { loading: true, stocks: [] } }));
    try {
      const res = await axios.get(`${API_URL}/inventory/warehouse-stock/?product=${productId}`);
      const stockList = res.data?.results || res.data || [];
      const withStock = stockList.filter(ws => ws.quantity > 0);
      setItemWarehouseStocks(prev => ({ ...prev, [index]: { loading: false, stocks: withStock } }));

      // Auto-select if only one warehouse has stock
      if (withStock.length === 1) {
        updateItem(index, 'warehouse', withStock[0].warehouse);
      } else {
        updateItem(index, 'warehouse', '');
      }
    } catch (err) {
      setItemWarehouseStocks(prev => ({ ...prev, [index]: { loading: false, stocks: [] } }));
    }
  };

  const updateItem = (index, field, value) => {
    setFormData(prev => {
      const items = [...prev.items];
      items[index] = { ...items[index], [field]: value };

      // Auto-fill price when product selected
      if (field === 'product' && value) {
        const prod = products.find(p => p.id === value);
        if (prod) items[index].unit_price = parseFloat(prod.unit_price) || '';
        items[index].warehouse = '';
      }
      return { ...prev, items };
    });

    // Fetch warehouse stocks when product changes
    if (field === 'product') {
      fetchWarehouseStocksForProduct(value, index);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      toast.error('Please add at least one product to the sale.');
      return;
    }
    if (!formData.customer) {
      toast.error('Please select a customer.');
      return;
    }

    // Validate: every item with a product selected must have a warehouse (if stock exists in warehouses)
    for (let i = 0; i < formData.items.length; i++) {
      const item = formData.items[i];
      if (!item.product) continue;
      const whs = itemWarehouseStocks[i]?.stocks || [];
      if (whs.length > 0 && !item.warehouse) {
        toast.error(`Row ${i + 1}: Please select a warehouse for the product.`);
        return;
      }
    }

    try {
      const payload = {
        customer: formData.customer,
        tax: formData.tax || 0,
        discount: formData.discount || 0,
        notes: formData.notes,
        status: 'completed',
        items: formData.items.filter(i => i.product).map(i => ({
          product: i.product,
          quantity: parseInt(i.quantity) || 1,
          unit_price: parseFloat(i.unit_price) || 0,
          warehouse: i.warehouse || null
        }))
      };

      await axios.post(`${API_URL}/sales/sales/`, payload);
      toast.success('Sale completed successfully');
      setShowCreateModal(false);
      setFormData({ customer: '', items: [], tax: 0, discount: 0, notes: '' });
      setSelectedCustomer(null);
      setItemWarehouseStocks({});
      fetchSales();
      fetchDependencies();
    } catch (err) {
      if (err.response?.data?.error) {
        toast.error(err.response.data.error, { autoClose: 8000 });
      } else if (err.response?.data?.non_field_errors) {
        toast.error(err.response.data.non_field_errors[0]);
      } else {
        toast.error('Failed to create sale. Please check inventory stock.');
      }
    }
  };

  if (loading) return <div>Loading...</div>;

  const subtotal = formData.items.reduce((sum, item) =>
    sum + (parseFloat(item.unit_price) || 0) * (parseInt(item.quantity) || 0), 0
  );
  const { grandTotal, taxAmount, discountAmount } = calculateFinancials(subtotal, formData.discount, formData.tax);

  const columns = [
    { key: 'invoice_number', label: 'Invoice #', render: (row) => <span className="fw-bold text-dark">{row.invoice_number}</span> },
    { key: 'customer', label: 'Customer', render: (row) => <span className="fw-medium">{row.customer_details?.name || 'Guest'}</span> },
    { key: 'sale_date', label: 'Date', render: (row) => new Date(row.sale_date).toLocaleDateString() },
    { key: 'grand_total', label: 'Amount', render: (row) => <span className="fw-bold text-success">{getCurrencySymbol()}{parseFloat(row.grand_total).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span> },
    {
      key: 'status', label: 'Status', render: (row) => (
        <span className={`badge bg-${row.status === 'completed' ? 'success' : row.status === 'draft' ? 'warning' : 'secondary'} bg-opacity-10 text-${row.status === 'completed' ? 'success' : row.status === 'draft' ? 'warning' : 'secondary'} px-3 py-2 rounded-pill text-capitalize small`}>
          {row.status}
        </span>
      )
    },
    {
      key: 'actions', label: 'Actions', render: (row) => (
        <Link to={`/company/sales/${row.id}/invoice`} className="btn btn-sm bg-light text-primary rounded-pill px-3 fw-semibold">
          <i className="fa-solid fa-file-invoice me-1"></i> View
        </Link>
      ), className: 'text-end'
    }
  ];

  const headerActions = (
    <button className="btn btn-primary rounded-pill fw-bold px-4 py-2 shadow-sm" onClick={() => setShowCreateModal(true)} style={{ whiteSpace: 'nowrap' }}>
      <i className="fa-solid fa-plus me-2"></i> New Sale
    </button>
  );

  return (
    <div className="pb-4">
      <div className="mb-4">
        <h2 className="fw-bolder mb-1" style={{ color: '#1F1408', letterSpacing: '-0.5px' }}>Sales & Invoices</h2>
        <p className="text-muted-premium mb-0">Manage customer transactions and generate invoices.</p>
      </div>

      <DataTable
        columns={columns}
        data={sales}
        loading={loading}
        searchPlaceholder="Search invoice # or customer..."
        emptyIcon="fa-receipt"
        emptyTitle="No sales found"
        emptyDescription="Create your first sale to start generating revenue and invoices."
        actions={headerActions}
      />

      {showCreateModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(31, 20, 8, 0.4)', backdropFilter: 'blur(8px)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered modal-xl">
            <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '24px', overflow: 'hidden' }}>
              <div className="modal-header border-0 px-4 pt-4 pb-0">
                <div className="d-flex align-items-center gap-3">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: 48, height: 48, background: 'rgba(5, 150, 105, 0.1)', color: '#059669' }}>
                    <i className="fa-solid fa-cart-shopping fa-lg"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-dark mb-0">Create New Sale</h5>
                    <p className="text-muted small mb-0">Record a new transaction — warehouse stock is deducted per line item</p>
                  </div>
                </div>
                <button type="button" className="btn-close align-self-start" onClick={() => { setShowCreateModal(false); setItemWarehouseStocks({}); }}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body px-4 py-4">
                  {/* Customer */}
                  <div className="row mb-4">
                    <div className="col-md-5">
                      <label className="form-label small fw-bold text-dark">Customer <span className="text-danger">*</span></label>
                      
                      {!selectedCustomer ? (
                        <button
                          type="button"
                          className="entity-selection-placeholder-btn"
                          onClick={() => setShowCustomerDialog(true)}
                        >
                          <i className="fa-solid fa-search"></i>
                          Search / Select Customer
                        </button>
                      ) : (
                        <div className="entity-selection-card">
                          <div>
                            <h6>{selectedCustomer.name}</h6>
                            <p>Contact: {selectedCustomer.contact_person || 'N/A'}</p>
                            <p>Phone: {selectedCustomer.phone || 'N/A'}</p>
                            <p>GST: {selectedCustomer.gst_number || 'N/A'}</p>
                          </div>
                          <button
                            type="button"
                            className="entity-selection-change-btn"
                            onClick={() => setShowCustomerDialog(true)}
                          >
                            Change
                          </button>
                        </div>
                      )}
                      
                    </div>
                  </div>


                  {/* Order Items */}
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="fw-bold mb-0 text-dark">Order Items</h6>
                    <button type="button" className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold" onClick={addItem}>
                      <i className="fa-solid fa-plus me-1"></i> Add Item
                    </button>
                  </div>

                  {formData.items.length === 0 ? (
                    <div className="text-center py-5 bg-light rounded-4 mb-4" style={{ border: '1px dashed #DEE2E6' }}>
                      <p className="text-muted mb-0 small">No items added to this sale yet.</p>
                    </div>
                  ) : (
                    <div className="bg-light rounded-4 p-3 mb-4">
                      {/* Column headers */}
                      <div className="row g-2 mb-2 px-1">
                        <div className="col-md-4"><span className="text-muted small fw-semibold">Product</span></div>
                        <div className="col-md-3"><span className="text-muted small fw-semibold">Warehouse</span></div>
                        <div className="col-md-2"><span className="text-muted small fw-semibold">Qty</span></div>
                        <div className="col-md-2"><span className="text-muted small fw-semibold">Price</span></div>
                        <div className="col-md-1"></div>
                      </div>

                      {formData.items.map((item, index) => {
                        const whData = itemWarehouseStocks[index] || { loading: false, stocks: [] };
                        const hasWarehouses = whData.stocks.length > 0;
                        const selectedWHStock = whData.stocks.find(ws => ws.warehouse === item.warehouse);

                        return (
                          <div className="row g-2 align-items-start mb-3" key={index}>
                            {/* Product */}
                            <div className="col-md-4">
                              {(() => {
                                const selectedProductObj = products.find(p => p.id === item.product);
                                return !selectedProductObj ? (
                                  <button
                                    type="button"
                                    className="entity-selection-placeholder-btn py-1 px-2 w-100 text-start"
                                    style={{ fontSize: '13px' }}
                                    onClick={() => {
                                      setActiveItemIndex(index);
                                      setShowProductDialog(true);
                                    }}
                                  >
                                    <i className="fa-solid fa-search"></i> Select Product...
                                  </button>
                                ) : (
                                  <div className="entity-selection-card py-1 px-2 w-100" style={{ minHeight: 'auto' }}>
                                    <div className="d-flex align-items-center justify-content-between">
                                      <div className="text-truncate me-2" style={{ fontSize: '13px' }}>
                                        <span className="fw-semibold">{selectedProductObj.name}</span>
                                        <span className="text-muted ms-1">({selectedProductObj.quantity_in_stock} in stock)</span>
                                      </div>
                                      <button
                                        type="button"
                                        className="entity-selection-change-btn py-0 px-2 flex-shrink-0"
                                        style={{ fontSize: '12px' }}
                                        onClick={() => {
                                          setActiveItemIndex(index);
                                          setShowProductDialog(true);
                                        }}
                                      >
                                        Change
                                      </button>
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>

                            {/* Warehouse selection */}
                            <div className="col-md-3">
                              {!item.product ? (
                                <select className="form-select form-select-sm border-0 shadow-sm" disabled>
                                  <option>Select product first</option>
                                </select>
                              ) : whData.loading ? (
                                <div className="form-select form-select-sm border-0 shadow-sm d-flex align-items-center gap-2 text-muted" style={{ fontSize: '12px' }}>
                                  <span className="spinner-border spinner-border-sm"></span> Loading...
                                </div>
                              ) : !hasWarehouses ? (
                                <div className="form-select form-select-sm border-0 shadow-sm text-danger" style={{ fontSize: '12px', background: '#fff3f3' }}>
                                  No stock in any warehouse
                                </div>
                              ) : whData.stocks.length === 1 ? (
                                <div className="form-control form-control-sm border-0 shadow-sm bg-white d-flex align-items-center gap-1" style={{ fontSize: '12px' }}>
                                  <i className="fa-solid fa-warehouse text-success fa-xs me-1"></i>
                                  <span className="fw-semibold">{whData.stocks[0].warehouse_name}</span>
                                  <span className="text-muted ms-auto">({whData.stocks[0].quantity})</span>
                                </div>
                              ) : (
                                <select
                                  className="form-select form-select-sm border-0 shadow-sm"
                                  value={item.warehouse}
                                  onChange={e => updateItem(index, 'warehouse', e.target.value)}
                                  required={hasWarehouses}
                                >
                                  <option value="">-- Select WH --</option>
                                  {whData.stocks.map(ws => (
                                    <option key={ws.warehouse} value={ws.warehouse}>
                                      {ws.warehouse_name} ({ws.quantity} avail.)
                                    </option>
                                  ))}
                                </select>
                              )}
                              {selectedWHStock && (
                                <div className="mt-1 text-muted" style={{ fontSize: '11px' }}>
                                  <i className="fa-solid fa-circle-check text-success me-1"></i>
                                  Avail: {selectedWHStock.quantity} units
                                </div>
                              )}
                            </div>

                            {/* Quantity */}
                            <div className="col-md-2">
                              <div className="input-group input-group-sm shadow-sm">
                                <span className="input-group-text border-0 bg-white text-muted small">Qty</span>
                                <input
                                  type="number"
                                  className="form-control border-0"
                                  min="1"
                                  max={selectedWHStock ? selectedWHStock.quantity : undefined}
                                  value={item.quantity}
                                  onChange={e => updateItem(index, 'quantity', e.target.value)}
                                  required
                                />
                              </div>
                            </div>

                            {/* Unit Price */}
                            <div className="col-md-2">
                              <div className="input-group input-group-sm shadow-sm">
                                <span className="input-group-text border-0 bg-white text-muted small">{getCurrencySymbol()}</span>
                                <input
                                  type="number"
                                  className="form-control border-0"
                                  step="0.01"
                                  value={item.unit_price}
                                  onChange={e => updateItem(index, 'unit_price', e.target.value)}
                                  required
                                />
                              </div>
                            </div>

                            {/* Remove */}
                            <div className="col-md-1 text-end">
                              <button type="button" className="btn btn-sm btn-light text-danger rounded-circle" onClick={() => removeItem(index)} style={{ width: '32px', height: '32px' }}>
                                <i className="fa-solid fa-xmark"></i>
                              </button>
                            </div>

                            {/* Row subtotal */}
                            <div className="col-12 text-end">
                              <span className="small text-success fw-semibold">
                                {getCurrencySymbol()}{((parseFloat(item.unit_price) || 0) * (parseInt(item.quantity) || 0)).toFixed(2)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Notes + Totals */}
                  <div className="row">
                    <div className="col-md-7">
                      <label className="form-label small fw-bold text-dark">Notes (Optional)</label>
                      <textarea
                        className="form-control bg-light border-0"
                        rows="4"
                        style={{ borderRadius: '16px', fontSize: '15px' }}
                        value={formData.notes}
                        onChange={e => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="Add any special instructions or a thank you note..."
                      />
                    </div>
                    <div className="col-md-5">
                      <div className="card bg-light border-0" style={{ borderRadius: '16px' }}>
                        <div className="card-body">
                          <div className="d-flex justify-content-between mb-3">
                            <span className="text-muted fw-medium small">Subtotal</span>
                            <span className="fw-bold">{getCurrencySymbol()}{subtotal.toFixed(2)}</span>
                          </div>
                          <div className="d-flex align-items-center justify-content-between mb-3">
                            <span className="text-muted fw-medium small">Tax (%) {taxAmount > 0 ? `(+${getCurrencySymbol()}${taxAmount.toFixed(2)})` : ''}</span>
                            <input type="number" className="form-control form-control-sm w-50 text-end border-0 shadow-sm rounded-3" step="0.01" value={formData.tax} onChange={e => setFormData({ ...formData, tax: e.target.value })} />
                          </div>
                          <div className="d-flex align-items-center justify-content-between mb-3">
                            <span className="text-muted fw-medium small">Discount (%) {discountAmount > 0 ? `(-${getCurrencySymbol()}${discountAmount.toFixed(2)})` : ''}</span>
                            <input type="number" className="form-control form-control-sm w-50 text-end border-0 shadow-sm rounded-3" step="0.01" value={formData.discount} onChange={e => setFormData({ ...formData, discount: e.target.value })} />
                          </div>
                          <hr className="my-3 opacity-10" />
                          <div className="d-flex justify-content-between align-items-center">
                            <span className="fw-bold fs-6 text-dark">Total</span>
                            <span className="fw-bold fs-4 text-success">{getCurrencySymbol()}{Math.max(0, grandTotal).toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-0 px-4 pb-4 pt-2">
                  <button type="button" className="btn btn-light rounded-pill fw-semibold px-4 py-2" onClick={() => { setShowCreateModal(false); setItemWarehouseStocks({}); }}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-pill fw-semibold px-4 py-2 shadow-sm" disabled={formData.items.length === 0}>
                    <i className="fa-solid fa-check-circle me-2"></i> Complete Sale & Sync Inventory
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {/* Entity Selection Dialog for Customers */}
      <EntitySelectionDialog
        isOpen={showCustomerDialog}
        onClose={() => setShowCustomerDialog(false)}
        onSelect={(customer) => {
          setSelectedCustomer(customer);
          setFormData({ ...formData, customer: customer.id });
        }}
        apiEndpoint={`${API_URL}/sales/customers/`}
        columns={[
          { key: 'name', label: 'Business Name' },
          { key: 'contact_person', label: 'Contact Person' },
          { key: 'phone', label: 'Phone' },
          { key: 'gst_number', label: 'GST Number' }
        ]}
        searchPlaceholder="Search by Business Name, Contact, Phone, GST..."
        title="Select Customer"
        entityName="customers"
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
            updateItem(activeItemIndex, 'product', product.id);
          }
        }}
        apiEndpoint={`${API_URL}/inventory/products/?is_active=true&in_stock=true`}
        columns={[
          { key: 'sku', label: 'SKU' },
          { key: 'name', label: 'Product Name' },
          { key: 'quantity_in_stock', label: 'In Stock' }
        ]}
        searchPlaceholder="Search by Name or SKU..."
        title="Select Product"
        entityName="products"
      />

    </div>
  );
};

export default Sales;
