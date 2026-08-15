import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';



const SalesDashboard = () => {
  const { API_URL , getCurrencySymbol } = useAuth();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSales();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSales = async () => {
    try {
      const res = await axios.get(`${API_URL}/sales/sales/`);
      setSales(res.data?.results || res.data);
    } catch (err) {
      toast.error('Failed to load sales dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading Sales Dashboard...</div>;
  }

  // Calculate stats
  const completedSales = sales.filter(s => s.status === 'completed');
  const totalRevenue = completedSales.reduce((sum, s) => sum + parseFloat(s.grand_total), 0);
  
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const todaySales = completedSales.filter(s => s.sale_date.startsWith(todayStr));
  const todayRevenue = todaySales.reduce((sum, s) => sum + parseFloat(s.grand_total), 0);

  const thisMonthStr = todayStr.substring(0, 7);
  const monthSales = completedSales.filter(s => s.sale_date.startsWith(thisMonthStr));
  const monthRevenue = monthSales.reduce((sum, s) => sum + parseFloat(s.grand_total), 0);

  const recentSales = completedSales.slice(0, 5);

  // Calculate top selling products
  const productSales = {};
  completedSales.forEach(sale => {
    sale.items?.forEach(item => {
      const pName = item.product_details?.name || 'Unknown Product';
      if (!productSales[pName]) {
        productSales[pName] = { quantity: 0, revenue: 0 };
      }
      productSales[pName].quantity += item.quantity;
      productSales[pName].revenue += parseFloat(item.total_price);
    });
  });
  
  const topProducts = Object.entries(productSales)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return (
    <div className="pb-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold m-0">Sales Dashboard</h2>
        <Link to="/company/sales" className="btn btn-primary shadow-sm">
          <i className="fa-solid fa-plus me-2"></i> New Sale
        </Link>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-4">
          <div className="card premium-stat-card border-0">
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-3">
                <div className="bg-white bg-opacity-25 rounded p-2 me-3">
                  <i className="fa-solid fa-calendar-day fs-4"></i>
                </div>
                <h6 className="fw-medium m-0">Today's Revenue</h6>
              </div>
              <h3 className="fw-bold mb-1">{getCurrencySymbol()}{todayRevenue.toFixed(2)}</h3>
              <p className="small mb-0 text-white-50">{todaySales.length} orders today</p>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card premium-stat-card border-0">
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-3">
                <div className="bg-white bg-opacity-25 rounded p-2 me-3">
                  <i className="fa-solid fa-calendar-alt fs-4"></i>
                </div>
                <h6 className="fw-medium m-0">Monthly Revenue</h6>
              </div>
              <h3 className="fw-bold mb-1">{getCurrencySymbol()}{monthRevenue.toFixed(2)}</h3>
              <p className="small mb-0 text-white-50">{monthSales.length} orders this month</p>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card premium-stat-card border-0">
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-3">
                <div className="bg-primary bg-opacity-10 text-primary rounded p-2 me-3">
                  <i className="fa-solid fa-chart-line fs-4"></i>
                </div>
                <h6 className="fw-medium text-muted m-0">Total Lifetime Revenue</h6>
              </div>
              <h3 className="fw-bold mb-1 text-dark">{getCurrencySymbol()}{totalRevenue.toFixed(2)}</h3>
              <p className="small text-muted mb-0">{completedSales.length} total completed orders</p>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card premium-stat-card border-0">
            <div className="card-header bg-white border-0 pt-4 pb-0 d-flex justify-content-between align-items-center">
              <h5 className="fw-bold m-0">Recent Sales</h5>
              <Link to="/company/sales" className="btn btn-sm btn-light text-primary">View All</Link>
            </div>
            <div className="card-body">
              {recentSales.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  <i className="fa-solid fa-receipt fs-1 mb-3 opacity-50"></i>
                  <p>No recent sales found.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Invoice</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentSales.map(s => (
                        <tr key={s.id}>
                          <td className="fw-medium text-primary">
                            <Link to={`/company/sales/${s.id}/invoice`} className="text-decoration-none">{s.invoice_number}</Link>
                          </td>
                          <td>{s.customer_details?.name || 'Guest'}</td>
                          <td>{new Date(s.sale_date).toLocaleDateString()}</td>
                          <td className="fw-bold">{getCurrencySymbol()}{parseFloat(s.grand_total).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="col-lg-4">
          <div className="card premium-stat-card border-0">
            <div className="card-header bg-white border-0 pt-4 pb-0">
              <h5 className="fw-bold m-0">Top Selling Products</h5>
            </div>
            <div className="card-body">
              {topProducts.length === 0 ? (
                <div className="text-center py-4 text-muted">No data available</div>
              ) : (
                <ul className="list-group list-group-flush">
                  {topProducts.map((p, idx) => (
                    <li key={idx} className="list-group-item px-0 d-flex justify-content-between align-items-center border-0 mb-2">
                      <div className="d-flex align-items-center">
                        <div className="bg-light rounded p-2 me-3 text-muted fw-bold">#{idx + 1}</div>
                        <div>
                          <h6 className="mb-0 fw-medium">{p.name}</h6>
                          <small className="text-muted-premium">{p.quantity} sold</small>
                        </div>
                      </div>
                      <span className="fw-bold text-success">{getCurrencySymbol()}{p.revenue.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesDashboard;
