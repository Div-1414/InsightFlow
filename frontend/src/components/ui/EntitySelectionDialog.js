import React, { useState, useEffect, useCallback, useRef } from 'react';
import ReactDOM from 'react-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import './EntitySelectionDialog.css';

const EntitySelectionDialog = ({
  isOpen,
  onClose,
  onSelect,
  apiEndpoint,
  columns,
  searchPlaceholder,
  title,
  entityName = 'records'
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Pagination state
  const [nextPage, setNextPage] = useState(null);
  const [prevPage, setPrevPage] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const debounceTimeout = useRef(null);

  const fetchResults = useCallback(async (urlToFetch) => {
    setLoading(true);
    try {
      const res = await axios.get(urlToFetch);
      // Django REST Framework paginated response format
      if (res.data && typeof res.data === 'object' && 'results' in res.data) {
        setResults(res.data.results);
        setNextPage(res.data.next);
        setPrevPage(res.data.previous);
        setTotalCount(res.data.count);
      } else {
        // Fallback for non-paginated arrays
        setResults(Array.isArray(res.data) ? res.data : []);
        setNextPage(null);
        setPrevPage(null);
        setTotalCount(Array.isArray(res.data) ? res.data.length : 0);
      }
    } catch (err) {
      console.error(`Failed to fetch ${entityName}:`, err);
      toast.error(`Failed to load ${entityName}. Please try again.`);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [entityName]);

  // Initial fetch when opened
  useEffect(() => {
    if (isOpen) {
      const initialUrl = new URL(apiEndpoint);
      if (searchQuery.trim()) {
        initialUrl.searchParams.set('search', searchQuery.trim());
      }
      fetchResults(initialUrl.toString());
    } else {
      // Reset state on close
      setSearchQuery('');
      setResults([]);
      setCurrentPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, apiEndpoint]);

  // Debounced search effect
  useEffect(() => {
    if (!isOpen) return;
    
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    debounceTimeout.current = setTimeout(() => {
      const searchUrl = new URL(apiEndpoint);
      if (searchQuery.trim()) {
        searchUrl.searchParams.set('search', searchQuery.trim());
      }
      setCurrentPage(1);
      fetchResults(searchUrl.toString());
    }, 400);

    return () => {
      if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    };
  }, [searchQuery, apiEndpoint, fetchResults, isOpen]);

  const handlePageChange = (direction) => {
    if (direction === 'next' && nextPage) {
      fetchResults(nextPage);
      setCurrentPage(prev => prev + 1);
    } else if (direction === 'prev' && prevPage) {
      fetchResults(prevPage);
      setCurrentPage(prev => prev - 1);
    }
  };

  const handleSelect = (entity) => {
    onSelect(entity);
    onClose();
  };

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isOpen && e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <div className="glass-dialog-overlay" onClick={onClose}>
      <div className="glass-dialog-content" onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div className="glass-dialog-header">
          <h3 className="glass-dialog-title">{title}</h3>
          <button className="glass-dialog-close" onClick={onClose} title="Close (Esc)">
            &times;
          </button>
        </div>

        {/* Body */}
        <div className="glass-dialog-body">
          <div className="glass-dialog-search-container">
            <i className="fa-solid fa-search glass-dialog-search-icon"></i>
            <input
              type="text"
              className="glass-dialog-search-input"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
          </div>

          <div className="glass-dialog-table-container">
            <table className="glass-dialog-table">
              <thead>
                <tr>
                  {columns.map((col, idx) => (
                    <th key={idx}>{col.label}</th>
                  ))}
                  <th style={{ width: '100px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={columns.length + 1} className="text-center py-4">
                      <div className="spinner-border spinner-border-sm text-secondary me-2" role="status"></div>
                      <span className="text-muted small">Loading {entityName}...</span>
                    </td>
                  </tr>
                ) : results.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length + 1}>
                      <div className="glass-empty-state">
                        <i className="fa-solid fa-folder-open"></i>
                        <p className="mb-0">
                          {searchQuery 
                            ? `No ${entityName} found for "${searchQuery}".` 
                            : `No ${entityName} available.`}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  results.map((item) => (
                    <tr key={item.id}>
                      {columns.map((col, idx) => (
                        <td key={idx}>{col.render ? col.render(item) : item[col.key]}</td>
                      ))}
                      <td style={{ textAlign: 'right' }}>
                        <button 
                          className="glass-dialog-select-btn" 
                          onClick={() => handleSelect(item)}
                        >
                          Select <i className="fa-solid fa-check ms-1"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {(nextPage || prevPage || totalCount > 0) && (
            <div className="glass-dialog-pagination">
              <span className="glass-pagination-info">
                Showing page {currentPage} • Total: {totalCount}
              </span>
              <div>
                <button 
                  className="glass-pagination-btn me-2" 
                  onClick={() => handlePageChange('prev')} 
                  disabled={!prevPage || loading}
                >
                  <i className="fa-solid fa-chevron-left me-1"></i> Prev
                </button>
                <button 
                  className="glass-pagination-btn" 
                  onClick={() => handlePageChange('next')} 
                  disabled={!nextPage || loading}
                >
                  Next <i className="fa-solid fa-chevron-right ms-1"></i>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>,
    document.body
  );
};

export default EntitySelectionDialog;
