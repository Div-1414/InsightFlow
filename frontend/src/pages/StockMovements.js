import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import DataTable from '../components/DataTable';
import EmptyState from '../components/EmptyState';
import { useNavigate } from 'react-router-dom';

const TYPE_CONFIG = {
  in:           { label: 'Stock In',       color: 'success',  sign: '+' },
  out:          { label: 'Stock Out',      color: 'danger',   sign: '-' },
  adjustment:   { label: 'Adjustment',    color: 'warning',  sign: '±' },
  transfer_in:  { label: 'Transfer In',   color: 'info',     sign: '+' },
  transfer_out: { label: 'Transfer Out',  color: 'secondary',sign: '-' },
  opening:      { label: 'Opening Stock', color: 'primary',  sign: '+' },
};

const StockMovements = () => {
  const { API_URL } = useAuth();
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchMovements();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchMovements = async () => {
    try {
      const response = await axios.get(`${API_URL}/inventory/stock-movements/`);
      setMovements(response.data.results || response.data || []);
    } catch (error) {
      toast.error('Failed to fetch stock movements');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      key: 'product_name',
      label: 'Product',
      render: (row) => <span className="fw-semibold text-dark">{row.product_name}</span>
    },
    {
      key: 'warehouse_name',
      label: 'Warehouse',
      render: (row) => row.warehouse_name
        ? (
          <div className="d-flex align-items-center gap-1">
            <i className="fa-solid fa-warehouse fa-xs text-warning"></i>
            <span className="small">{row.warehouse_name}</span>
          </div>
        )
        : <span className="text-muted small fst-italic">—</span>
    },
    {
      key: 'movement_type',
      label: 'Type',
      render: (row) => {
        const cfg = TYPE_CONFIG[row.movement_type] || { label: row.movement_type, color: 'secondary', sign: '' };
        return (
          <span className={`badge bg-${cfg.color} bg-opacity-10 text-${cfg.color} px-2 py-1 rounded-pill small fw-semibold`}>
            {cfg.label}
          </span>
        );
      }
    },
    {
      key: 'quantity',
      label: 'Quantity',
      render: (row) => {
        const cfg = TYPE_CONFIG[row.movement_type] || {};
        const isPositive = ['in', 'transfer_in', 'opening'].includes(row.movement_type);
        return (
          <span className={`fw-bold text-${isPositive ? 'success' : 'danger'}`}>
            {cfg.sign || ''}{row.quantity}
          </span>
        );
      }
    },
    {
      key: 'previous_stock',
      label: 'Prev. Stock',
      render: (row) => <span className="text-muted">{row.previous_stock}</span>
    },
    {
      key: 'new_stock',
      label: 'New Stock',
      render: (row) => <span className="fw-bold">{row.new_stock}</span>
    },
    {
      key: 'transfer_ref',
      label: 'Transfer Ref',
      render: (row) => row.transfer_ref
        ? (
          <span
            className="px-2 py-1 rounded-3 fw-semibold"
            style={{ background: 'rgba(212,160,23,0.1)', color: '#92660A', fontFamily: 'monospace', fontSize: '12px' }}
          >
            {row.transfer_ref}
          </span>
        )
        : <span className="text-muted small">—</span>
    },
    {
      key: 'reference',
      label: 'Reference',
      render: (row) => row.reference
        ? <span className="small text-muted">{row.reference}</span>
        : <span className="text-muted small">—</span>
    },
    {
      key: 'total_value',
      label: 'Value',
      render: (row) => row.total_value
        ? <span>₹{parseFloat(row.total_value).toLocaleString()}</span>
        : <span className="text-muted">—</span>
    },
    {
      key: 'user_name',
      label: 'Performed By',
      render: (row) => row.user_name || <span className="text-muted small">System</span>
    },
    {
      key: 'created_at',
      label: 'Date',
      render: (row) => <span className="small text-muted">{new Date(row.created_at).toLocaleString()}</span>
    },
  ];

  return (
    <div className="pb-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Stock Movements</h2>
          <p className="text-muted-premium mb-0">Complete inventory audit trail — every movement across all warehouses.</p>
        </div>
        <button className="btn btn-sm btn-outline-secondary rounded-pill px-3" onClick={fetchMovements}>
          <i className="fa-solid fa-rotate-right me-1"></i> Refresh
        </button>
      </div>
      <div className="card premium-stat-card border-0">
        <div className="card-body p-4">
          {movements.length === 0 && !loading ? (
            <EmptyState
              icon="fa-truck-ramp-box"
              title="No movements recorded"
              description="Stock movements will appear here when products are added, sold, received, or transferred."
              actionLabel="Go to Products"
              onAction={() => navigate('/company/products')}
            />
          ) : (
            <DataTable
              columns={columns}
              data={movements}
              loading={loading}
              searchPlaceholder="Search product, warehouse, or reference..."
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default StockMovements;
