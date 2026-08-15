import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <nav className={`navbar navbar-expand-lg px-4 py-2 ${darkMode ? 'navbar-dark bg-dark' : 'navbar-light bg-white'}`} style={{ borderBottom: '1px solid #dee2e6' }}>
      <div className="container-fluid">
        <span className="navbar-text">
          Welcome back, <strong>{user?.full_name || user?.email}</strong>
        </span>
        <div className="d-flex align-items-center gap-3">
          <button className="btn btn-sm btn-outline-secondary" onClick={toggleTheme}>
            <i className={`fa-solid ${darkMode ? 'fa-sun' : 'fa-moon'}`}></i>
          </button>
          <button className="btn btn-sm btn-outline-secondary position-relative" onClick={() => navigate('/app/notifications')}>
            <i className="fa-solid fa-bell"></i>
            <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
              0
            </span>
          </button>
          <div className="dropdown">
            <button className="btn btn-sm btn-outline-secondary dropdown-toggle" data-bs-toggle="dropdown">
              <i className="fa-solid fa-user-circle me-1"></i>
              {user?.role?.replace('_', ' ')}
            </button>
            <ul className="dropdown-menu dropdown-menu-end">
              <li><button className="dropdown-item" onClick={() => navigate('/app/settings')}>Settings</button></li>
              <li><hr className="dropdown-divider" /></li>
              <li><button className="dropdown-item text-danger" onClick={() => { logout(); navigate('/login'); }}>Logout</button></li>
            </ul>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;