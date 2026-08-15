import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/ui/InsightDialog';
import { toastUtils as toast } from '../components/ui/InsightToast';
import DataTable from '../components/DataTable';
import EmptyState from '../components/EmptyState';

const Categories = () => {
  const { API_URL } = useAuth();
  const { showDanger } = useDialog();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });

  useEffect(() => {
    fetchCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/inventory/categories/`);
      setCategories(res.data?.results || res.data || []);
    } catch (err) {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setFormData({ name: '', description: '' });
    setShowModal(true);
  };

  const handleOpenEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    const confirmed = await showDanger({
      title: 'Delete Category',
      description: 'Are you sure you want to delete this category? This action cannot be undone.'
    });
    if (!confirmed) return;
    try {
      await axios.delete(`${API_URL}/inventory/categories/${id}/`);
      toast.success('Category deleted successfully');
      fetchCategories();
    } catch (err) {
      toast.error('Failed to delete category');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await axios.put(`${API_URL}/inventory/categories/${editingCategory.id}/`, formData);
        toast.success('Category updated successfully');
      } else {
        await axios.post(`${API_URL}/inventory/categories/`, formData);
        toast.success('Category created successfully');
      }
      setShowModal(false);
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.non_field_errors?.[0] || 'Failed to save category');
    }
  };

  const filteredCategories = categories.filter(cat => 
    cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cat.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const columns = [
    { key: 'name', label: 'Category Name', render: (row) => <span className="fw-semibold text-dark">{row.name}</span> },
    { key: 'description', label: 'Description', render: (row) => row.description || <span className="text-muted small">No description</span> },
    { key: 'created_at', label: 'Created At', render: (row) => new Date(row.created_at).toLocaleString() },
    { key: 'actions', label: 'Actions', render: (row) => (
      <div className="btn-group btn-group-sm rounded-pill bg-light p-1">
        <button className="btn btn-sm btn-light rounded-pill px-3 me-1" onClick={() => handleOpenEdit(row)} title="Edit">
          <i className="fa-solid fa-edit text-primary"></i>
        </button>
        <button className="btn btn-sm btn-light rounded-pill px-3 text-danger" onClick={() => handleDelete(row.id)} title="Delete">
          <i className="fa-solid fa-trash"></i>
        </button>
      </div>
    )}
  ];

  return (
    <div className="pb-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Product Categories</h2>
          <p className="text-muted-premium mb-0">Organize and group items inside your product catalog.</p>
        </div>
        <button className="btn btn-primary rounded-pill fw-bold px-4" onClick={handleOpenCreate}>
          <i className="fa-solid fa-plus me-2"></i> Add Category
        </button>
      </div>

      {/* Main Card */}
      <div className="card premium-stat-card border-0" >
        <div className="card-body p-4">
          <div className="mb-3 col-md-4">
            <div className="input-group rounded-pill border bg-light px-3 py-1">
              <span className="input-group-text border-0 bg-transparent text-muted"><i className="fa-solid fa-search"></i></span>
              <input 
                type="text" 
                className="form-control border-0 bg-transparent" 
                placeholder="Search categories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {categories.length === 0 && !loading ? (
            <EmptyState 
              icon="fa-tags" 
              title="No categories found" 
              description="Organize your products by creating your first category." 
              actionLabel="Add Category" 
              onAction={handleOpenCreate} 
            />
          ) : (
            <DataTable columns={columns} data={filteredCategories} loading={loading} />
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg" >
              <div className="modal-header border-0 px-4 pt-4">
                <h5 className="modal-title fw-bold">{editingCategory ? 'Edit Category' : 'Create New Category'}</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body px-4">
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Category Name</label>
                    <input 
                      type="text" 
                      className="form-control rounded-pill" 
                      value={formData.name} 
                      onChange={e => setFormData({ ...formData, name: e.target.value })} 
                      required 
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Description</label>
                    <textarea 
                      className="form-control" 
                      rows="4" 
                      
                      value={formData.description} 
                      onChange={e => setFormData({ ...formData, description: e.target.value })} 
                    />
                  </div>
                </div>
                <div className="modal-footer border-0 px-4 pb-4">
                  <button type="button" className="btn btn-light rounded-pill fw-bold px-4" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary rounded-pill fw-bold px-4">
                    {editingCategory ? 'Save Changes' : 'Create Category'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Categories;
