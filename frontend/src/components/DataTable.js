import React, { useState, useMemo } from 'react';
import EmptyState from './EmptyState';
import SkeletonLoader from './SkeletonLoader';

const DataTable = ({ 
  columns, 
  data, 
  loading, 
  searchPlaceholder = "Search...",
  emptyTitle = "No data available",
  emptyDescription = "There are no records to display at this time.",
  emptyIcon = "fa-inbox",
  itemsPerPage = 10,
  onRowClick = null,
  actions = null
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Search filter
  const filteredData = useMemo(() => {
    if (!data) return [];
    if (!searchTerm) return data;
    
    return data.filter(row => {
      return Object.values(row).some(value => {
        if (value === null || value === undefined) return false;
        return String(value).toLowerCase().includes(searchTerm.toLowerCase());
      });
    });
  }, [data, searchTerm]);

  // Pagination
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // Reset page when search changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  if (loading) {
    return (
      <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
        <div className="card-body p-4">
          <SkeletonLoader count={5} type="table" />
        </div>
      </div>
    );
  }

  return (
    <div className="pf-card mb-4 overflow-hidden" style={{ transition: 'box-shadow 0.3s ease' }}>
      
      {/* Table Header Controls */}
      <div className="pf-card-header border-bottom-0 pt-4 pb-3 px-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 bg-transparent">
        <div className="position-relative" style={{ maxWidth: '350px', width: '100%' }}>
          <i className="fa-solid fa-search position-absolute text-muted" style={{ left: '16px', top: '50%', transform: 'translateY(-50%)', fontSize: '14px' }}></i>
          <input 
            type="text" 
            className="form-control bg-light border-0 rounded-pill ps-5" 
            placeholder={searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ padding: '12px 20px', fontSize: '14px', boxShadow: 'none' }}
          />
        </div>
        {actions && (
          <div className="d-flex gap-2">
            {actions}
          </div>
        )}
      </div>

      {/* Table Body */}
      <div className="table-responsive" style={{ maxHeight: '600px', overflowY: 'auto' }}>
        {filteredData.length === 0 ? (
          <div className="p-5">
            <EmptyState 
              icon={emptyIcon} 
              title={emptyTitle} 
              description={searchTerm ? "No results match your search criteria." : emptyDescription}
              noCard={true}
            />
          </div>
        ) : (
          <table className="table table-hover align-middle mb-0 custom-data-table">
            <thead className="bg-light sticky-top" style={{ zIndex: 10 }}>
              <tr>
                {columns.map((col, index) => (
                  <th key={index} className={`border-bottom-0 py-3 px-4 text-uppercase text-muted fw-semibold ${col.className || ''}`} style={{ fontSize: '12px', letterSpacing: '0.5px' }}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginatedData.map((row, rowIndex) => (
                <tr 
                  key={rowIndex} 
                  onClick={() => onRowClick && onRowClick(row)}
                  style={{ cursor: onRowClick ? 'pointer' : 'default', transition: 'background-color 0.2s' }}
                >
                  {columns.map((col, colIndex) => (
                    <td key={colIndex} className={`py-3 px-4 border-light ${col.className || ''}`} style={{ fontSize: '14.5px', color: '#1F1408' }}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="pf-card-header border-top py-3 px-4 d-flex justify-content-between align-items-center flex-wrap gap-3 bg-transparent">
          <span className="text-muted small">
            Showing <strong>{(currentPage - 1) * itemsPerPage + 1}</strong> to <strong>{Math.min(currentPage * itemsPerPage, filteredData.length)}</strong> of <strong>{filteredData.length}</strong> results
          </span>
          <nav aria-label="Table pagination">
            <ul className="pagination pagination-sm mb-0 gap-1">
              <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                <button className="page-link border-0 rounded-circle text-dark" onClick={() => handlePageChange(currentPage - 1)} style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: currentPage === 1 ? 'transparent' : '#f8f9fa' }}>
                  <i className="fa-solid fa-chevron-left" style={{ fontSize: '12px' }}></i>
                </button>
              </li>
              
              {[...Array(totalPages)].map((_, i) => {
                const page = i + 1;
                // Show first, last, current, and +/- 1
                if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                  return (
                    <li key={page} className={`page-item ${currentPage === page ? 'active' : ''}`}>
                      <button 
                        className={`page-link border-0 rounded-circle ${currentPage === page ? 'bg-primary text-white shadow-sm' : 'text-dark'}`}
                        onClick={() => handlePageChange(page)}
                        style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: currentPage !== page ? '#f8f9fa' : '' }}
                      >
                        {page}
                      </button>
                    </li>
                  );
                } else if (page === currentPage - 2 || page === currentPage + 2) {
                  return <li key={page} className="page-item disabled"><span className="page-link border-0 bg-transparent text-muted px-1">...</span></li>;
                }
                return null;
              })}

              <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                <button className="page-link border-0 rounded-circle text-dark" onClick={() => handlePageChange(currentPage + 1)} style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: currentPage === totalPages ? 'transparent' : '#f8f9fa' }}>
                  <i className="fa-solid fa-chevron-right" style={{ fontSize: '12px' }}></i>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
};

export default DataTable;
