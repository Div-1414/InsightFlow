import re

file_path = r'frontend/src/pages/UserManagement.js'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# I will write a simple complete replacement for UserManagement.js 
# to save time since it's a major UI rewrite.

new_content = r'''import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/ui/InsightDialog';
import { toastUtils as toast } from '../components/ui/InsightToast';
import EmptyState from '../components/EmptyState';
import { useTheme } from '../context/ThemeContext';
import { Dropdown, Modal, Button } from 'react-bootstrap';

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

const PERMISSION_GROUPS = [
    {
        title: 'Sales & Customers',
        key: 'sales',
        perms: [
            { id: 'view_sales', label: 'View Sales' },
            { id: 'manage_sales', label: 'Manage Sales (Create/Edit/Cancel)' },
            { id: 'view_customers', label: 'View Customers' },
            { id: 'manage_customers', label: 'Manage Customers' },
        ]
    },
    {
        title: 'Inventory & Operations',
        key: 'inventory',
        perms: [
            { id: 'view_inventory', label: 'View Inventory (Catalog)' },
            { id: 'manage_inventory', label: 'Manage Inventory (Products)' },
            { id: 'manage_stock', label: 'Manage Stock (Adjustments/Transfers)' },
            { id: 'manage_warehouses', label: 'Manage Warehouses' },
        ]
    },
    {
        title: 'Purchases & Suppliers',
        key: 'purchases',
        perms: [
            { id: 'view_purchases', label: 'View Purchases' },
            { id: 'manage_purchases', label: 'Manage Purchases' },
            { id: 'view_suppliers', label: 'View Suppliers' },
            { id: 'manage_suppliers', label: 'Manage Suppliers' },
        ]
    },
    {
        title: 'Treasury & Finance (Suite)',
        key: 'treasury',
        perms: [
            { id: 'view_treasury', label: 'View Treasury' },
            { id: 'manual_treasury', label: 'Manual Treasury Entry (Deposit/Withdrawal)' },
        ]
    },
    {
        title: 'Analytics & Reporting',
        key: 'analytics',
        perms: [
            { id: 'view_analytics', label: 'View Analytics' },
            { id: 'view_reports', label: 'View Reports' },
            { id: 'view_business_advisor', label: 'View Business Advisor' },
        ]
    },
    {
        title: 'Team Management',
        key: 'team',
        perms: [
            { id: 'view_team', label: 'View Team' },
            { id: 'manage_team', label: 'Manage Team (Invite/Disable)' },
        ]
    }
];

const UserManagement = () => {
  const { API_URL, user: currentUser, isPlatformOwner, isCompanyAdmin } = useAuth();
  const { showDanger, showConfirm } = useDialog();
  const { darkMode } = useTheme();
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Seat state
  const [seatRequests, setSeatRequests] = useState([]);
  const [seatPricing, setSeatPricing] = useState(500); // Default
  const [showSeatModal, setShowSeatModal] = useState(false);
  const [requestQuantity, setRequestQuantity] = useState(1);
  
  // Drawer
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    first_name: '', last_name: '', email: '', phone: '',
    role: 'company_employee', password: '', permissions: {}
  });

  useEffect(() => {
    fetchUsers();
    fetchSeatData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/accounts/users/`);
      setUsers(response.data?.results || response.data || []);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const fetchSeatData = async () => {
      try {
          const res = await axios.get(`${API_URL}/accounts/employee-seat-requests/`);
          setSeatRequests(res.data?.results || res.data || []);
      } catch(e) {}
  };

  const getEffectiveCapacity = () => {
      if(!currentUser?.company_plan_name) return 0;
      const base = currentUser.company_plan_name.toLowerCase().includes('suite') ? 4 : 2;
      const extra = seatRequests.filter(r => r.status === 'approved').reduce((acc, r) => acc + (r.approved_quantity || 0), 0);
      return base + extra;
  };
  
  const getActiveCount = () => {
      return users.filter(u => u.is_active && u.role === 'company_employee').length;
  };
  
  const getAvailableSeats = () => {
      return Math.max(0, getEffectiveCapacity() - getActiveCount());
  };

  const handleTogglePermission = (permId) => {
      setFormData(prev => ({
          ...prev,
          permissions: {
              ...prev.permissions,
              [permId]: !prev.permissions[permId]
          }
      }));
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
      if (error.response?.data?.detail) {
          toast.error(error.response.data.detail);
      } else {
          toast.error('Failed to save employee');
      }
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const action = currentStatus ? 'deactivate' : 'activate';
      await axios.post(`${API_URL}/accounts/users/${id}/${action}/`);
      toast.success(`Employee ${currentStatus ? 'deactivated' : 'activated'}`);
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update status');
    }
  };
  
  const handleRequestSeats = async () => {
      try {
          await axios.post(`${API_URL}/accounts/employee-seat-requests/`, {
              requested_quantity: requestQuantity
          });
          toast.success('Seat request submitted for approval.');
          setShowSeatModal(false);
          fetchSeatData();
      } catch (e) {
          toast.error(e.response?.data?.detail || 'Failed to request seats. Ensure you do not already have a pending request.');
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
        password: '',
        permissions: user.permissions || {}
      });
    } else {
      setFormData({
        first_name: '', last_name: '', email: '', phone: '',
        role: isCompanyAdmin() ? 'company_employee' : 'company_admin', 
        password: '',
        permissions: {}
      });
    }
    setShowDrawer(true);
  };

  const filteredUsers = users.filter(u => 
    (u.full_name || `${u.first_name} ${u.last_name}`).toLowerCase().includes(search.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={`pb-4 ${darkMode ? 'text-white' : 'text-dark'}`}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Employee Management</h2>
          <p className="text-muted-premium mb-0">Manage your enterprise workforce, access permissions, and seat capacity.</p>
        </div>
        <button 
            className="btn btn-primary rounded-pill fw-bold px-4 shadow-sm" 
            onClick={() => openDrawer(null)}
            disabled={!isPlatformOwner() && getAvailableSeats() <= 0}
        >
          <i className="fa-solid fa-plus me-2"></i> Add Employee
        </button>
      </div>
      
      {/* Seat Stats Row */}
      <div className="row g-3 mb-4">
        <div className="col-md-3">
            <div className={`card border-0 shadow-sm rounded-4 ${darkMode ? 'bg-dark-subtle' : 'bg-white'}`}>
                <div className="card-body p-4 d-flex align-items-center">
                    <div className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center me-3" style={{width:'48px', height:'48px'}}>
                        <i className="fa-solid fa-users fs-5"></i>
                    </div>
                    <div>
                        <div className="text-muted small fw-semibold">Active Employees</div>
                        <div className="fs-4 fw-bold">{getActiveCount()} <span className="fs-6 fw-normal text-muted">/ {getEffectiveCapacity()}</span></div>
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
                        <div className="text-muted small fw-semibold">Available Seats</div>
                        <div className="fs-4 fw-bold">{getAvailableSeats()}</div>
                    </div>
                </div>
            </div>
        </div>
        
        <div className="col-md-6 d-flex justify-content-end align-items-center">
             {seatRequests.some(r => r.status === 'pending') ? (
                 <div className="alert alert-warning rounded-pill py-2 px-4 mb-0 d-flex align-items-center">
                    <i className="fa-solid fa-clock me-2"></i> Pending seat request awaiting approval
                 </div>
             ) : (
                <button className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setShowSeatModal(true)}>
                    <i className="fa-solid fa-cart-plus me-2"></i> Request Additional Seats
                </button>
             )}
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
          </div>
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
                  <th className="fw-semibold py-3 ps-4">Employee</th>
                  <th className="fw-semibold py-3">System Role</th>
                  <th className="fw-semibold py-3">Status</th>
                  <th className="fw-semibold py-3 text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="ps-4">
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
                        {u.role === 'platform_owner' ? <span className="badge bg-danger">Platform Owner</span> :
                         u.role === 'company_admin' ? <span className="badge bg-primary">Owner / Admin</span> :
                         <span className="badge bg-info text-dark">Employee</span>}
                    </td>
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
                            <i className="fa-solid fa-edit me-2 text-primary"></i> Edit Profile & Permissions
                          </Dropdown.Item>
                          <Dropdown.Divider />
                          <Dropdown.Item className="py-2 fw-semibold" onClick={() => handleToggleStatus(u.id, u.is_active)}>
                            {u.is_active ? <><i className="fa-solid fa-ban me-2 text-secondary"></i> Deactivate</> : <><i className="fa-solid fa-check-circle me-2 text-success"></i> Activate</>}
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

      {/* Drawer */}
      {showDrawer && (
        <>
            <div className="modal-backdrop show" style={{zIndex: 1040}} onClick={() => setShowDrawer(false)}></div>
            <div className={`offcanvas offcanvas-end show shadow-lg ${darkMode ? 'bg-dark text-white' : 'bg-white'}`} tabIndex="-1" style={{visibility: 'visible', width: '500px', zIndex: 1050}}>
                <div className="offcanvas-header border-bottom">
                    <h5 className="offcanvas-title fw-bold">{editingUser ? 'Edit Employee' : 'Add New Employee'}</h5>
                    <button type="button" className={`btn-close ${darkMode ? 'btn-close-white' : ''}`} onClick={() => setShowDrawer(false)}></button>
                </div>
                <div className="offcanvas-body">
                    <form onSubmit={handleSubmit} className="d-flex flex-column h-100">
                        <div className="flex-grow-1">
                            <h6 className="fw-bold mb-3 text-primary">Personal Details</h6>
                            <div className="row g-3 mb-4">
                                <div className="col-md-6">
                                    <label className="form-label fw-semibold small">First Name</label>
                                    <input className={`form-control ${darkMode?'bg-dark-subtle text-white':''}`} value={formData.first_name} onChange={(e) => setFormData({...formData, first_name: e.target.value})} required />
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label fw-semibold small">Last Name</label>
                                    <input className={`form-control ${darkMode?'bg-dark-subtle text-white':''}`} value={formData.last_name} onChange={(e) => setFormData({...formData, last_name: e.target.value})} required />
                                </div>
                                <div className="col-12">
                                    <label className="form-label fw-semibold small">Email Address</label>
                                    <input type="email" className={`form-control ${darkMode?'bg-dark-subtle text-white':''}`} value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} required />
                                </div>
                                <div className="col-12">
                                    <label className="form-label fw-semibold small">Phone Number</label>
                                    <input className={`form-control ${darkMode?'bg-dark-subtle text-white':''}`} value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
                                </div>
                            </div>

                            <h6 className="fw-bold mb-3 text-primary">System Role</h6>
                            <div className="row g-3 mb-4">
                                {isPlatformOwner() && (
                                <div className="col-12">
                                    <select className={`form-select ${darkMode?'bg-dark-subtle text-white':''}`} value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})}>
                                        <option value="company_admin">Company Admin (Full Access)</option>
                                        <option value="company_employee">Company Employee (Granular Permissions)</option>
                                    </select>
                                </div>
                                )}
                                {!editingUser && (
                                <div className="col-12">
                                    <label className="form-label fw-semibold small">Initial Password</label>
                                    <input type="password" className={`form-control ${darkMode?'bg-dark-subtle text-white':''}`} value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} required minLength="8" />
                                </div>
                                )}
                            </div>

                            {formData.role === 'company_employee' && (
                                <>
                                    <h6 className="fw-bold mb-3 text-primary border-top pt-4">Explicit Permissions</h6>
                                    <p className="small text-muted mb-3">Select the exact actions this employee can perform. Permissions cannot override subscription limits.</p>
                                    
                                    <div className="accordion" id="permissionsAccordion">
                                        {PERMISSION_GROUPS.map((group, idx) => (
                                            <div className={`accordion-item ${darkMode?'bg-dark text-white border-secondary':''}`} key={group.key}>
                                                <h2 className="accordion-header">
                                                    <button className={`accordion-button collapsed fw-semibold ${darkMode?'bg-dark-subtle text-white':''}`} type="button" data-bs-toggle="collapse" data-bs-target={`#collapse${group.key}`}>
                                                        {group.title}
                                                    </button>
                                                </h2>
                                                <div id={`collapse${group.key}`} className="accordion-collapse collapse" data-bs-parent="#permissionsAccordion">
                                                    <div className="accordion-body">
                                                        {group.perms.map(p => (
                                                            <div className="form-check form-switch mb-2" key={p.id}>
                                                                <input 
                                                                    className="form-check-input" 
                                                                    type="checkbox" 
                                                                    id={p.id}
                                                                    checked={formData.permissions[p.id] || false}
                                                                    onChange={() => handleTogglePermission(p.id)}
                                                                />
                                                                <label className="form-check-label" htmlFor={p.id}>{p.label}</label>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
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

      {/* Seat Modal */}
      <Modal show={showSeatModal} onHide={() => setShowSeatModal(false)} centered contentClassName={darkMode ? 'bg-dark text-white' : ''}>
        <Modal.Header closeButton closeVariant={darkMode ? 'white' : undefined}>
            <Modal.Title className="fw-bold">Request Additional Seats</Modal.Title>
        </Modal.Header>
        <Modal.Body>
            <p className="text-muted">You have reached your active employee capacity limit. Request additional seats from the Platform Owner to add more employees.</p>
            <div className="mb-3">
                <label className="form-label fw-semibold">Quantity to Request</label>
                <input type="number" min="1" max="100" className={`form-control ${darkMode ? 'bg-dark-subtle text-white' : ''}`} value={requestQuantity} onChange={(e) => setRequestQuantity(parseInt(e.target.value) || 1)} />
            </div>
        </Modal.Body>
        <Modal.Footer className="border-0">
            <Button variant="light" className="rounded-pill" onClick={() => setShowSeatModal(false)}>Cancel</Button>
            <Button variant="primary" className="rounded-pill px-4 fw-bold" onClick={handleRequestSeats}>Submit Request</Button>
        </Modal.Footer>
      </Modal>

    </div>
  );
};

export default UserManagement;
'''

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(new_content)
