import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import DataTable from '../components/DataTable';

const WarehouseTransfers = () => {
  const { API_URL } = useAuth();
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransfers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTransfers = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/inventory/transfers/`);
      setTransfers(res.data?.results || res.data || []);
    } catch (err) {
      toast.error('Failed to load transfer history');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      key: 'transfer_ref',
      label: 'Reference #',
      render: (row) => (
        <span
          className="fw-bold text-dark px-2 py-1 rounded-3"
          style={{ background: 'rgba(212,160,23,0.1)', fontFamily: 'monospace', fontSize: '13px' }}
        >
          {row.transfer_ref}
        </span>
      )
    },
    {
      key: 'product_name',
      label: 'Product',
      render: (row) => (
        <div>
          <span className="fw-semibold text-dark d-block">{row.product_name}</span>
          <span className="text-muted small">{row.product_sku}</span>
        </div>
      )
    },
    {
      key: 'source_warehouse_name',
      label: 'From',
      render: (row) => (
        <div className="d-flex align-items-center gap-2">
          <i className="fa-solid fa-warehouse fa-xs text-muted"></i>
          <span className="small fw-medium">{row.source_warehouse_name}</span>
        </div>
      )
    },
    {
      key: 'arrow',
      label: '',
      render: () => <i className="fa-solid fa-arrow-right text-muted"></i>
    },
    {
      key: 'destination_warehouse_name',
      label: 'To',
      render: (row) => (
        <div className="d-flex align-items-center gap-2">
          <i className="fa-solid fa-warehouse fa-xs text-primary"></i>
          <span className="small fw-medium">{row.destination_warehouse_name}</span>
        </div>
      )
    },
    {
      key: 'quantity',
      label: 'Quantity',
      render: (row) => (
        <span
          className="fw-bold px-3 py-1 rounded-pill"
          style={{ background: 'rgba(59,130,246,0.08)', color: '#3B82F6' }}
        >
          {row.quantity}
        </span>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <span className={`badge rounded-pill px-3 py-2 ${row.status === 'completed' ? 'bg-success' : 'bg-danger'} bg-opacity-10 text-${row.status === 'completed' ? 'success' : 'danger'} small`}>
          {row.status}
        </span>
      )
    },
    {
      key: 'created_by_name',
      label: 'Transferred By',
      render: (row) => <span className="small text-muted">{row.created_by_name || 'System'}</span>
    },
    {
      key: 'created_at',
      label: 'Date & Time',
      render: (row) => (
        <span className="small text-muted">{new Date(row.created_at).toLocaleString()}</span>
      )
    },
  ];

  const headerActions = (
    <div className="d-flex align-items-center gap-3">
      <span className="text-muted small">
        <i className="fa-solid fa-circle-info me-1"></i>
        Transfers are initiated from the <Link to="/company/warehouses" className="fw-semibold text-decoration-none text-primary">Warehouses</Link> page.
      </span>
      <button className="btn btn-sm btn-outline-secondary rounded-pill px-3" onClick={fetchTransfers}>
        <i className="fa-solid fa-rotate-right me-1"></i> Refresh
      </button>
    </div>
  );

  return (
    <div className="pb-4">
      <div className="mb-4">
        <div className="d-flex align-items-start gap-3">
          <div
            className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
            style={{ width: 52, height: 52, background: 'rgba(212,160,23,0.1)' }}
          >
            <i className="fa-solid fa-arrows-left-right fa-lg text-warning"></i>
          </div>
          <div>
            <h2 className="fw-bolder mb-1" style={{ color: '#1F1408', letterSpacing: '-0.5px' }}>Transfer History</h2>
            <p className="text-muted-premium mb-0">Complete audit trail of all inter-warehouse stock transfers with reference numbers.</p>
          </div>
        </div>
      </div>

      {/* Summary banner */}
      {!loading && transfers.length > 0 && (
        <div className="row g-3 mb-4">
          <div className="col-md-3">
            <div className="card border-0 shadow-sm" style={{ borderRadius: '16px', background: 'linear-gradient(135deg, #fffbf0, #fff)' }}>
              <div className="card-body p-3">
                <p className="text-muted small mb-1 fw-medium">Total Transfers</p>
                <p className="fw-bold fs-4 mb-0 text-dark">{transfers.length}</p>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card border-0 shadow-sm" style={{ borderRadius: '16px', background: 'linear-gradient(135deg, #f0f9ff, #fff)' }}>
              <div className="card-body p-3">
                <p className="text-muted small mb-1 fw-medium">Completed</p>
                <p className="fw-bold fs-4 mb-0 text-success">{transfers.filter(t => t.status === 'completed').length}</p>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card border-0 shadow-sm" style={{ borderRadius: '16px' }}>
              <div className="card-body p-3">
                <p className="text-muted small mb-1 fw-medium">Total Units Moved</p>
                <p className="fw-bold fs-4 mb-0 text-primary">{transfers.reduce((s, t) => s + (t.quantity || 0), 0).toLocaleString()}</p>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card border-0 shadow-sm" style={{ borderRadius: '16px' }}>
              <div className="card-body p-3">
                <p className="text-muted small mb-1 fw-medium">Unique Products</p>
                <p className="fw-bold fs-4 mb-0 text-dark">{new Set(transfers.map(t => t.product)).size}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={transfers}
        loading={loading}
        searchPlaceholder="Search reference #, product, or warehouse..."
        emptyIcon="fa-arrows-left-right"
        emptyTitle="No transfers yet"
        emptyDescription="Stock transfers between warehouses will appear here with their reference numbers."
        actions={headerActions}
      />
    </div>
  );
};

export default WarehouseTransfers;
