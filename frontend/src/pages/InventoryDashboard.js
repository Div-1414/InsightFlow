import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';



const InventoryDashboard = () => {
  const { API_URL } = useAuth();
  const [summary, setSummary] = useState(null);
  const [lowStockProds, setLowStockProds] = useState([]);
  const [movements, setMovements] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Summary
      const summaryRes = await axios.get(`${API_URL}/inventory/products/stock_summary/`);
      setSummary(summaryRes.data);

      // 2. Fetch Low Stock Items
      const lowStockRes = await axios.get(`${API_URL}/inventory/products/?status=low_stock`);
      setLowStockProds((lowStockRes.data?.results || lowStockRes.data || []).slice(0, 5));

      // 3. Fetch Recent Movements
      const movementsRes = await axios.get(`${API_URL}/inventory/stock-movements/`);
      setMovements((movementsRes.data?.results || movementsRes.data || []).slice(0, 5));

      // 4. Fetch Recent Purchase Orders
      const poRes = await axios.get(`${API_URL}/inventory/purchase-orders/`);
      setPurchaseOrders((poRes.data?.results || poRes.data || []).slice(0, 5));

    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      toast.error('Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  const kpis = [
    { title: 'Total Catalog', value: summary?.total_products || 0, icon: 'fa-box', color: '#D4A017', desc: 'Distinct SKUs' },
    { title: 'Stock Value', value: `'${summary?.total_stock_value?.toLocaleString() || '0'}`, icon: 'fa-indian-rupee-sign', color: '#10B981', desc: 'Weighted cost value' },
    { title: 'Low Stock Alerts', value: summary?.low_stock || 0, icon: 'fa-triangle-exclamation', color: '#F59E0B', desc: 'Below safety threshold' },
    { title: 'Out of Stock', value: summary?.out_of_stock || 0, icon: 'fa-circle-xmark', color: '#EF4444', desc: 'Critical zero inventory' },
    { title: 'Overstock Items', value: summary?.overstock || 0, icon: 'fa-warehouse', color: '#B87333', desc: 'Above max capacity' },
  ];

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '300px' }}>
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );
  }

  return (
    <div className="pb-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Inventory Operations</h2>
          <p className="text-muted-premium mb-0">Overview of warehouse stock status, replenishment metrics, and catalogs.</p>
        </div>
      </div>

      {/* KPI Row */}
      <div className="row g-3 mb-4">
        {kpis.map((kpi, index) => (
          <div className="col-xl col-lg-3 col-md-6" key={index}>
            <div className="card premium-stat-card border-0" >
              <div className="card-body p-3">
                <div className="d-flex align-items-center">
                  <div className="rounded-circle d-flex align-items-center justify-content-center me-3" style={{ width: '48px', height: '48px', backgroundColor: kpi.color + '20', color: kpi.color }}>
                    <i className={`fa-solid ${kpi.icon} fa-lg`}></i>
                  </div>
                  <div>
                    <h6 className="text-muted mb-0 small fw-bold">{kpi.title}</h6>
                    <h4 className="mb-0 fw-bold text-dark">{kpi.value}</h4>
                    <span className="text-muted-premium" style={{ fontSize: '10px' }}>{kpi.desc}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-4">
        {/* Left Side: Low Stock Warnings */}
        <div className="col-lg-6">
          <div className="card premium-stat-card border-0" >
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0 text-dark">Critical Restock Alerts</h5>
                <Link to="/company/products" className="btn btn-sm btn-outline-primary rounded-pill px-3">View Catalog</Link>
              </div>
              
              {lowStockProds.length === 0 ? (
                <div className="text-center py-5">
                  <i className="fa-solid fa-circle-check text-success fa-3x mb-3"></i>
                  <p className="text-muted-premium mb-0">All items are healthy. Zero low stock items.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle table-hover">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th className="text-center">Stock</th>
                        <th className="text-center">Min Threshold</th>
                        <th className="text-end">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowStockProds.map(p => (
                        <tr key={p.id}>
                          <td>
                            <strong className="text-dark d-block">{p.name}</strong>
                            <span className="text-muted small">{p.sku}</span>
                          </td>
                          <td className="text-center fw-bold text-danger">{p.quantity_in_stock}</td>
                          <td className="text-center text-muted">{p.reorder_level}</td>
                          <td className="text-end">
                            <span className="badge bg-warning text-dark px-2 py-1 rounded-pill small">LOW STOCK</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Recent Activity Logs */}
        <div className="col-lg-6">
          <div className="card premium-stat-card border-0" >
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0 text-dark">Recent Stock Movements</h5>
                <Link to="/company/stock-movements" className="btn btn-sm btn-outline-primary rounded-pill px-3">View Logs</Link>
              </div>

              {movements.length === 0 ? (
                <div className="text-center py-5 text-muted">No stock movements logged.</div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {movements.map(m => (
                    <div key={m.id} className="d-flex align-items-center border-bottom pb-2">
                      <div className="rounded-circle p-2 bg-light d-flex align-items-center justify-content-center me-3" style={{ width: '40px', height: '40px' }}>
                        <i className={`fa-solid ${m.movement_type === 'in' ? 'fa-arrow-down text-success' : m.movement_type === 'out' ? 'fa-arrow-up text-danger' : 'fa-sliders text-warning'}`}></i>
                      </div>
                      <div className="flex-grow-1">
                        <strong className="text-dark small d-block">{m.product_name}</strong>
                        <span className="text-muted small" style={{ fontSize: '11px' }}>
                          Ref: {m.reference || 'Manual'} | {new Date(m.created_at).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-end">
                        <span className={`fw-bold ${m.movement_type === 'in' ? 'text-success' : 'text-danger'}`}>
                          {m.movement_type === 'in' ? '+' : '-'}{m.quantity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Purchase Orders Tracker */}
        <div className="col-12">
          <div className="card premium-stat-card border-0" >
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0 text-dark">Active Restock Purchase Orders</h5>
                <Link to="/company/purchases" className="btn btn-sm btn-outline-primary rounded-pill px-3">Procurement Center</Link>
              </div>

              {purchaseOrders.length === 0 ? (
                <div className="text-center py-4 text-muted">No Purchase Orders created yet.</div>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle">
                    <thead>
                      <tr>
                        <th>Order Number</th>
                        <th>Supplier</th>
                        <th className="text-end">Total Amount</th>
                        <th>Date Ordered</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchaseOrders.map(po => (
                        <tr key={po.id}>
                          <td><strong>{po.order_number}</strong></td>
                          <td>
                            <div>{po.supplier_name}</div>
                            {po.supplier_code && (
                              <span
                                className="badge rounded-pill px-2 py-1 mt-1 small"
                                style={{ backgroundColor: 'rgba(99,102,241,0.1)', color: '#6366f1', fontFamily: 'monospace' }}
                              >
                                {po.supplier_code}
                              </span>
                            )}
                          </td>
                          <td className="text-end fw-semibold">₹{parseFloat(po.total_amount).toLocaleString()}</td>
                          <td>{new Date(po.order_date).toLocaleDateString()}</td>
                          <td>
                            <span className={`badge px-2 py-1 rounded-pill small ${po.status === 'received' ? 'bg-success' : 'bg-warning text-dark'}`}>
                              {po.status?.toUpperCase()}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InventoryDashboard;
