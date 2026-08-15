import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/ui/InsightDialog';
import { toastUtils as toast } from '../components/ui/InsightToast';
import EmptyState from '../components/EmptyState';
import { useTheme } from '../context/ThemeContext';
import { Dropdown } from 'react-bootstrap';

const CustomToggle = React.forwardRef(({ children, onClick }, ref) => (
  <button
    ref={ref}
    className="btn btn-sm btn-light rounded-circle shadow-sm"
    style={{width:'32px', height:'32px', padding: '0'}}
    onClick={(e) => {
      e.preventDefault();
      onClick(e);
    }}
  >
    {children}
  </button>
));

const EMPLOYEE_ROLES = [
  { value: 'staff', label: 'Staff' },
  { value: 'manager', label: 'Manager' },
  { value: 'inventory_manager', label: 'Inventory Manager' },
  { value: 'sales_manager', label: 'Sales Manager' },
  { value: 'analytics_manager', label: 'Analytics Manager' },
];

const DEPARTMENTS = [
  { value: 'management', label: 'Management' },
  { value: 'sales', label: 'Sales' },
  { value: 'inventory', label: 'Inventory & Operations' },
  { value: 'analytics', label: 'Data & Analytics' },
  { value: 'support', label: 'Customer Support' },
  { value: 'finance', label: 'Finance' },
  { value: 'hr', label: 'Human Resources' },
  { value: 'other', label: 'Other' },
];

const UserManagement = () => {
  const { API_URL, user: currentUser, isPlatformOwner, isCompanyAdmin } = useAuth();
  const { showDanger, showConfirm } = useDialog();
  const { darkMode } = useTheme();
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  
  const [selectedIds, setSelectedIds] = useState(new Set());
  
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  
  const [formData, setFormData] = useState({
    first_name: '', last_name: '', email: '', phone: '',
    role: 'company_employee', employee_role: 'staff', department: 'other', designation: '', password: ''
  });

  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/accounts/users/`);
      setUsers(response.data?.results || response.data || []);
      setSelectedIds(new Set());
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = { ...formData };
      if (editingUser) {
        delete data.password;
        await axios.put(`${API_URL}/accounts/users/${editingUser.id}/`, data);
        toast.success('Employee updated successfully');
      } else {
        await axios.post(`${API_URL}/accounts/users/`, data);
        toast.success('Employee created successfully. Welcome email sent.');
      }
      setShowDrawer(false);
      fetchUsers();
    } catch (error) {
      if (error.response && error.response.data) {
        const data = error.response.data;
        if (data.detail) {
          toast.error(data.detail);
        } else if (typeof data === 'object') {
          // Display DRF field validation errors
          Object.keys(data).forEach(key => {
            const msgs = Array.isArray(data[key]) ? data[key].join(' ') : data[key];
            toast.error(`${key}: ${msgs}`);
          });
        } else {
          toast.error('Failed to save employee');
        }
      } else {
        toast.error('Failed to save employee');
      }
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await showDanger({
      title: 'Delete Employee',
      description: 'Are you sure you want to delete this employee?'
    });
    if (!confirmed) return;
    try {
      await axios.delete(`${API_URL}/accounts/users/${id}/`);
      toast.success('Employee deleted');
      fetchUsers();
    } catch (error) {
      toast.error('Failed to delete employee');
    }
  };
  
  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const action = currentStatus ? 'deactivate' : 'activate';
      await axios.post(`${API_URL}/accounts/users/${id}/${action}/`);
      toast.success(`Employee ${currentStatus ? 'deactivated' : 'activated'}`);
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || error.response?.data?.error || 'Failed to update status');
    }
  };

  const handleResetPassword = async (id) => {
    const confirmed = await showConfirm({
      title: 'Reset Password',
      description: 'Are you sure you want to reset this employee\'s password? They will receive an email with the new password.',
      primaryLabel: 'Reset Password'
    });
    if (!confirmed) return;
    try {
      const res = await axios.post(`${API_URL}/accounts/users/${id}/reset_password/`);
      toast.success(`Password reset successful. Temporary password: ${res.data.temporary_password}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || error.response?.data?.error || 'Failed to reset password');
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedIds.size === 0) return;
    const confirmed = await showConfirm({
      title: `Bulk ${action}`,
      description: `Are you sure you want to ${action} ${selectedIds.size} employees?`,
      primaryLabel: action === 'delete' ? 'Delete All' : 'Confirm Action'
    });
    if (!confirmed) return;
    
    try {
      const promises = Array.from(selectedIds).map(id => {
        if (action === 'delete') {
          return axios.delete(`${API_URL}/accounts/users/${id}/`);
        } else {
          return axios.post(`${API_URL}/accounts/users/${id}/${action}/`);
        }
      });
      await Promise.all(promises);
      toast.success(`Bulk ${action} completed`);
      fetchUsers();
    } catch (error) {
      toast.error(`Some bulk actions failed`);
      fetchUsers();
    }
  };

  const toggleSelection = (id) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };
  
  const toggleAll = () => {
    if (selectedIds.size === filteredUsers.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredUsers.map(u => u.id)));
    }
  };

  const openDrawer = (user = null) => {
    setEditingUser(user);
    if (user) {
      setFormData({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        phone: user.phone || '',
        role: user.role || 'company_employee',
        employee_role: user.employee_role || 'staff',
        department: user.department || 'other',
        designation: user.designation || '',
        password: ''
      });
    } else {
      setFormData({
        first_name: '', last_name: '', email: '', phone: '',
        role: isCompanyAdmin() ? 'company_employee' : 'company_admin', 
        employee_role: 'staff', department: 'other', designation: '', password: ''
      });
    }
    setShowDrawer(true);
  };

  const getRoleBadge = (u) => {
    if (u.role === 'platform_owner') return <span className="badge bg-danger">Platform Owner</span>;
    if (u.role === 'company_admin') return <span className="badge bg-primary">Owner / Admin</span>;
    
    const roleLabel = EMPLOYEE_ROLES.find(r => r.value === u.employee_role)?.label || 'Staff';
    return <span className="badge bg-info text-dark">{roleLabel}</span>;
  };

  const filteredUsers = users.filter(u => {
    const matchSearch = (u.full_name || `${u.first_name} ${u.last_name}`).toLowerCase().includes(search.toLowerCase()) ||
                        (u.email || '').toLowerCase().includes(search.toLowerCase());
    const matchDept = departmentFilter ? u.department === departmentFilter : true;
    const matchRole = roleFilter ? u.employee_role === roleFilter : true;
    return matchSearch && matchDept && matchRole;
  });

  return (
    <div className={`pb-4 ${darkMode ? 'text-white' : 'text-dark'}`}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Employee Management</h2>
          <p className="text-muted-premium mb-0">Manage your enterprise workforce and access permissions.</p>
        </div>
        <button className="btn btn-primary rounded-pill fw-bold px-4 shadow-sm" onClick={() => openDrawer(null)}>
          <i className="fa-solid fa-plus me-2"></i> Add Employee
        </button>
      </div>
      
      {/* Stats Row */}
      <div className="row g-3 mb-4">
        <div className="col-md-3">
            <div className={`card border-0 shadow-sm rounded-4 ${darkMode ? 'bg-dark-subtle' : 'bg-white'}`}>
                <div className="card-body p-4 d-flex align-items-center">
                    <div className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center me-3" style={{width:'48px', height:'48px'}}>
                        <i className="fa-solid fa-users fs-5"></i>
                    </div>
                    <div>
                        <div className="text-muted small fw-semibold">Total Employees</div>
                        <div className="fs-4 fw-bold">{users.length}</div>
                    </div>
                </div>
            </div>
        </div>
        <div className="col-md-3">
            <div className={`card border-0 shadow-sm rounded-4 ${darkMode ? 'bg-dark-subtle' : 'bg-white'}`}>
                <div className="card-body p-4 d-flex align-items-center">
                    <div className="rounded-circle bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center me-3" style={{width:'48px', height:'48px'}}>
                        <i className="fa-solid fa-check-circle fs-5"></i>
                    </div>
                    <div>
                        <div className="text-muted small fw-semibold">Active</div>
                        <div className="fs-4 fw-bold">{users.filter(u=>u.is_active).length}</div>
                    </div>
                </div>
            </div>
        </div>
      </div>

      <div className={`card border-0 shadow-sm mb-4 rounded-4 ${darkMode ? 'bg-dark-subtle' : 'bg-white'}`}>
        <div className="card-body p-3">
          <div className="row g-3 align-items-center">
            <div className="col-md-4">
              <div className="input-group">
                <span className={`input-group-text border-0 ${darkMode ? 'bg-dark text-muted' : 'bg-light'}`}><i className="fa-solid fa-search text-muted"></i></span>
                <input className={`form-control border-0 ${darkMode ? 'bg-dark text-white' : 'bg-light'}`} placeholder="Search employees..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </div>
            <div className="col-md-3">
              <select className={`form-select border-0 ${darkMode ? 'bg-dark text-white' : 'bg-light'}`} value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)}>
                <option value="">All Departments</option>
                {DEPARTMENTS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <select className={`form-select border-0 ${darkMode ? 'bg-dark text-white' : 'bg-light'}`} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                <option value="">All Roles</option>
                {EMPLOYEE_ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
          </div>
          
          {selectedIds.size > 0 && (
            <div className="mt-3 p-2 bg-primary bg-opacity-10 rounded-3 d-flex align-items-center justify-content-between">
                <span className="fw-semibold text-primary ms-2">{selectedIds.size} employees selected</span>
                <div className="d-flex gap-2">
                    <button className="btn btn-sm btn-success rounded-pill px-3" onClick={() => handleBulkAction('activate')}>Activate</button>
                    <button className="btn btn-sm btn-warning rounded-pill px-3" onClick={() => handleBulkAction('deactivate')}>Deactivate</button>
                    <button className="btn btn-sm btn-danger rounded-pill px-3" onClick={() => handleBulkAction('delete')}>Delete</button>
                </div>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon="fa-users"
          title="No Employees Found"
          description="Start building your team by adding your first employee."
          actionLabel="Add Employee"
          onAction={() => openDrawer(null)}
        />
      ) : (
        <div className={`card border-0 shadow-sm rounded-4 overflow-hidden ${darkMode ? 'bg-dark-subtle' : 'bg-white'}`}>
          <div className="table-responsive">
            <table className={`table table-hover mb-0 align-middle ${darkMode ? 'table-dark' : ''}`}>
              <thead className={darkMode ? 'bg-dark text-white' : 'bg-light text-muted'}>
                <tr>
                  <th className="ps-4" style={{width: '40px'}}>
                    <input type="checkbox" className="form-check-input" checked={selectedIds.size === filteredUsers.length && filteredUsers.length > 0} onChange={toggleAll} />
                  </th>
                  <th className="fw-semibold py-3">Employee</th>
                  <th className="fw-semibold py-3">Department & Title</th>
                  <th className="fw-semibold py-3">Access Role</th>
                  <th className="fw-semibold py-3">Status</th>
                  <th className="fw-semibold py-3 text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="ps-4">
                        <input type="checkbox" className="form-check-input" checked={selectedIds.has(u.id)} onChange={() => toggleSelection(u.id)} />
                    </td>
                    <td>
                      <div className="d-flex align-items-center gap-3 py-2">
                        {u.avatar ? (
                            <img src={u.avatar} alt="Avatar" className="rounded-circle object-fit-cover" style={{ width: '42px', height: '42px' }} />
                        ) : (
                            <div className="d-flex align-items-center justify-content-center rounded-circle fw-bold text-white shadow-sm" style={{ width: '42px', height: '42px', fontSize: '15px', background: 'linear-gradient(135deg, #3B82F6, #1E40AF)' }}>
                              {u.first_name?.[0]}{u.last_name?.[0]}
                            </div>
                        )}
                        <div>
                          <div className="fw-bold mb-1">{u.full_name || `${u.first_name} ${u.last_name}`}</div>
                          <div className="text-muted small"><i className="fa-regular fa-envelope me-1"></i> {u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                        <div className="fw-semibold">{u.designation || '-'}</div>
                        <div className="text-muted small">{DEPARTMENTS.find(d => d.value === u.department)?.label || 'Other'}</div>
                    </td>
                    <td>{getRoleBadge(u)}</td>
                    <td>
                      <span className={`badge rounded-pill ${u.is_active ? 'bg-success bg-opacity-10 text-success border border-success' : 'bg-secondary bg-opacity-10 text-secondary border border-secondary'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-end pe-4">
                      <Dropdown align="end">
                        <Dropdown.Toggle as={CustomToggle}>
                          <i className="fa-solid fa-ellipsis-v text-muted"></i>
                        </Dropdown.Toggle>
                        <Dropdown.Menu className="shadow-lg border-0 rounded-3">
                          <Dropdown.Item className="py-2 fw-semibold" onClick={() => openDrawer(u)}>
                            <i className="fa-solid fa-edit me-2 text-primary"></i> Edit Profile
                          </Dropdown.Item>
                          <Dropdown.Item className="py-2 fw-semibold" onClick={() => handleResetPassword(u.id)}>
                            <i className="fa-solid fa-key me-2 text-warning"></i> Reset Password
                          </Dropdown.Item>
                          <Dropdown.Divider />
                          <Dropdown.Item className="py-2 fw-semibold" onClick={() => handleToggleStatus(u.id, u.is_active)}>
                            {u.is_active ? <><i className="fa-solid fa-ban me-2 text-secondary"></i> Deactivate</> : <><i className="fa-solid fa-check-circle me-2 text-success"></i> Activate</>}
                          </Dropdown.Item>
                          <Dropdown.Item className="py-2 text-danger fw-semibold" onClick={() => handleDelete(u.id)}>
                            <i className="fa-solid fa-trash me-2"></i> Delete Employee
                          </Dropdown.Item>
                        </Dropdown.Menu>
                      </Dropdown>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Slide-over Drawer for Create/Edit */}
      {showDrawer && (
        <>
            <div className="modal-backdrop show" style={{zIndex: 1040}} onClick={() => setShowDrawer(false)}></div>
            <div className={`offcanvas offcanvas-end show shadow-lg ${darkMode ? 'bg-dark text-white' : 'bg-white'}`} tabIndex="-1" style={{visibility: 'visible', width: '450px', zIndex: 1050}}>
                <div className="offcanvas-header border-bottom">
                    <h5 className="offcanvas-title fw-bold">{editingUser ? 'Edit Employee Profile' : 'Add New Employee'}</h5>
                    <button type="button" className={`btn-close ${darkMode ? 'btn-close-white' : ''}`} onClick={() => setShowDrawer(false)}></button>
                </div>
                <div className="offcanvas-body">
                    <form onSubmit={handleSubmit} className="d-flex flex-column h-100">
                        <div className="flex-grow-1">
                            <h6 className="fw-bold mb-3 text-primary">Personal Details</h6>
                            <div className="row g-3 mb-4">
                                <div className="col-md-6">
                                    <label className="form-label fw-semibold small">First Name</label>
                                    <input className={`form-control ${darkMode?'bg-dark-subtle text-white border-secondary':''}`} value={formData.first_name} onChange={(e) => setFormData({...formData, first_name: e.target.value})} required />
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label fw-semibold small">Last Name</label>
                                    <input className={`form-control ${darkMode?'bg-dark-subtle text-white border-secondary':''}`} value={formData.last_name} onChange={(e) => setFormData({...formData, last_name: e.target.value})} required />
                                </div>
                                <div className="col-12">
                                    <label className="form-label fw-semibold small">Email Address</label>
                                    <input type="email" className={`form-control ${darkMode?'bg-dark-subtle text-white border-secondary':''}`} value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} required />
                                </div>
                                <div className="col-12">
                                    <label className="form-label fw-semibold small">Phone Number</label>
                                    <input className={`form-control ${darkMode?'bg-dark-subtle text-white border-secondary':''}`} value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
                                </div>
                            </div>
                            
                            <h6 className="fw-bold mb-3 text-primary">Employment Details</h6>
                            <div className="row g-3 mb-4">
                                <div className="col-12">
                                    <label className="form-label fw-semibold small">Designation / Title</label>
                                    <input className={`form-control ${darkMode?'bg-dark-subtle text-white border-secondary':''}`} placeholder="e.g. Senior Data Analyst" value={formData.designation} onChange={(e) => setFormData({...formData, designation: e.target.value})} />
                                </div>
                                <div className="col-12">
                                    <label className="form-label fw-semibold small">Department</label>
                                    <select className={`form-select ${darkMode?'bg-dark-subtle text-white border-secondary':''}`} value={formData.department} onChange={(e) => setFormData({...formData, department: e.target.value})}>
                                        {DEPARTMENTS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                                    </select>
                                </div>
                            </div>

                            <h6 className="fw-bold mb-3 text-primary">Access & Security</h6>
                            <div className="row g-3 mb-4">
                                {isPlatformOwner() && (
                                <div className="col-12">
                                    <label className="form-label fw-semibold small">System Role</label>
                                    <select className={`form-select ${darkMode?'bg-dark-subtle text-white border-secondary':''}`} value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})}>
                                        <option value="company_admin">Company Admin (Full Access)</option>
                                        <option value="company_employee">Company Employee (RBAC)</option>
                                    </select>
                                </div>
                                )}
                                
                                {formData.role === 'company_employee' && (
                                <div className="col-12">
                                    <label className="form-label fw-semibold small">Enterprise RBAC Role</label>
                                    <select className={`form-select border-primary ${darkMode?'bg-dark-subtle text-white':''}`} value={formData.employee_role} onChange={(e) => setFormData({...formData, employee_role: e.target.value})}>
                                        {EMPLOYEE_ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                                    </select>
                                    <div className="form-text mt-2"><i className="fa-solid fa-shield-alt text-success me-1"></i> Defines module access permissions</div>
                                </div>
                                )}

                                {!editingUser && (
                                <div className="col-12">
                                    <label className="form-label fw-semibold small">Initial Password</label>
                                    <input type="password" className={`form-control ${darkMode?'bg-dark-subtle text-white border-secondary':''}`} value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} required minLength="8" />
                                    <div className="form-text">Welcome email will be sent automatically.</div>
                                </div>
                                )}
                            </div>
                        </div>
                        <div className="mt-4 pt-3 border-top d-flex gap-2">
                            <button type="submit" className="btn btn-primary rounded-pill fw-bold flex-grow-1">Save Employee</button>
                            <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => setShowDrawer(false)}>Cancel</button>
                        </div>
                    </form>
                </div>
            </div>
        </>
      )}
    </div>
  );
};

export default UserManagement;
