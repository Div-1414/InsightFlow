import React, { useState, useEffect, useContext } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { NotificationContext } from '../context/NotificationContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { Dropdown } from 'react-bootstrap';

const CustomToggle = React.forwardRef(({ children, onClick }, ref) => (
  <button
    ref={ref}
    className="btn btn-sm btn-light border-0 rounded-circle"
    style={{width:'32px', height:'32px', padding: 0}}
    onClick={(e) => {
      e.preventDefault();
      onClick(e);
    }}
  >
    {children}
  </button>
));

const Notifications = () => {
    const { darkMode } = useTheme();
    const { API_URL } = useAuth();
    const { unreadCount, markAllRead, markRead: contextMarkRead, fetchUnreadCount, deleteNotif } = useContext(NotificationContext);
    const navigate = useNavigate();

    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all'); // 'all', 'unread', 'archived'

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            let url = `${API_URL}/notifications/`;
            if (filter === 'unread') {
                url += '?is_read=false';
            } else if (filter === 'archived') {
                url += '?is_archived=true';
            }
            const res = await axios.get(url);
            // Handle DRF paginated responses
            const data = res.data.results !== undefined ? res.data.results : res.data;
            setNotifications(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Failed to load notifications', error);
            toast.error('Failed to load notifications');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
        fetchUnreadCount();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filter]);

    const handleMarkRead = async (id) => {
        await contextMarkRead(id);
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    };

    const handleMarkAllRead = async () => {
        await markAllRead();
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    };

    const handleArchive = async (id) => {
        try {
            await axios.post(`${API_URL}/notifications/${id}/archive/`);
            if (filter !== 'archived') {
                setNotifications(prev => prev.filter(n => n.id !== id));
            } else {
                setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_archived: true } : n));
            }
            toast.success('Notification archived');
        } catch (error) {
            toast.error('Failed to archive notification');
        }
    };

    const handleDelete = async (id) => {
        await deleteNotif(id);
        setNotifications(prev => prev.filter(n => n.id !== id));
        toast.success('Notification deleted');
    };

    const handleActionClick = (notif) => {
        if (!notif.is_read) {
            handleMarkRead(notif.id);
        }
        if (notif.action_url) {
            // Determine if the action URL is absolute or relative
            if (notif.action_url.startsWith('http')) {
                window.open(notif.action_url, '_blank');
            } else {
                navigate(notif.action_url);
            }
        }
    };

    const getCategoryIcon = (category) => {
        switch (category) {
            case 'alert': return <i className="fa-solid fa-triangle-exclamation text-danger"></i>;
            case 'announcement': return <i className="fa-solid fa-bullhorn text-primary"></i>;
            case 'message': return <i className="fa-solid fa-envelope text-success"></i>;
            case 'system': return <i className="fa-solid fa-server text-warning"></i>;
            case 'report': return <i className="fa-solid fa-chart-line text-info"></i>;
            default: return <i className="fa-solid fa-bell text-secondary"></i>;
        }
    };

    return (
        <div className={`container-fluid py-4 ${darkMode ? 'text-light' : ''}`}>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="mb-1">Notification Center</h2>
                    <p className={`mb-0 ${darkMode ? 'text-white-50' : 'text-muted'}`}>
                        Manage your alerts, announcements, and messages
                    </p>
                </div>
                <div className="d-flex gap-2">
                    {unreadCount > 0 && (
                        <button className="btn btn-outline-primary" onClick={handleMarkAllRead}>
                            <i className="fa-solid fa-check-double me-2"></i> Mark All Read
                        </button>
                    )}
                </div>
            </div>

            <div className={`card shadow-sm border-0 ${darkMode ? 'bg-dark' : 'bg-white'}`} style={{ borderRadius: '16px' }}>
                <div className={`card-header bg-transparent border-bottom px-4 py-3 d-flex justify-content-between align-items-center ${darkMode ? 'border-secondary' : ''}`}>
                    <ul className="nav nav-pills gap-2">
                        <li className="nav-item">
                            <button className={`nav-link ${filter === 'all' ? 'active' : ''} ${darkMode && filter !== 'all' ? 'text-light' : ''}`} onClick={() => setFilter('all')}>
                                All
                            </button>
                        </li>
                        <li className="nav-item">
                            <button className={`nav-link ${filter === 'unread' ? 'active' : ''} ${darkMode && filter !== 'unread' ? 'text-light' : ''}`} onClick={() => setFilter('unread')}>
                                Unread {unreadCount > 0 && <span className="badge bg-danger ms-1">{unreadCount}</span>}
                            </button>
                        </li>
                        <li className="nav-item">
                            <button className={`nav-link ${filter === 'archived' ? 'active' : ''} ${darkMode && filter !== 'archived' ? 'text-light' : ''}`} onClick={() => setFilter('archived')}>
                                Archived
                            </button>
                        </li>
                    </ul>
                </div>
                
                <div className="card-body p-0">
                    {loading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="text-center py-5">
                            <i className={`fa-regular fa-bell-slash fs-1 mb-3 ${darkMode ? 'text-secondary' : 'text-muted'}`}></i>
                            <h5 className={`${darkMode ? 'text-light' : ''}`}>No notifications found</h5>
                            <p className={`${darkMode ? 'text-white-50' : 'text-muted'}`}>You're all caught up!</p>
                        </div>
                    ) : (
                        <ul className="list-group list-group-flush" style={{ borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px' }}>
                            {notifications.map(notif => (
                                <li key={notif.id} className={`list-group-item px-4 py-3 d-flex align-items-start gap-3 ${darkMode ? 'bg-dark text-light border-secondary' : ''} ${!notif.is_read ? (darkMode ? 'bg-opacity-10 bg-primary' : 'bg-light') : ''}`} style={{ transition: 'background 0.2s', cursor: notif.action_url ? 'pointer' : 'default' }} onClick={() => handleActionClick(notif)}>
                                    
                                    <div className="mt-1 fs-5" style={{ minWidth: '32px', textAlign: 'center' }}>
                                        {getCategoryIcon(notif.category)}
                                    </div>

                                    <div className="flex-grow-1">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <h6 className="mb-0 fw-bold d-flex align-items-center gap-2">
                                                {notif.title}
                                                {!notif.is_read && <span className="badge bg-primary rounded-pill" style={{ fontSize: '0.6rem' }}>New</span>}
                                                {notif.priority === 'critical' && <span className="badge bg-danger rounded-pill" style={{ fontSize: '0.6rem' }}>Critical</span>}
                                            </h6>
                                            <small className={`${darkMode ? 'text-white-50' : 'text-muted'}`}>
                                                {new Date(notif.created_at).toLocaleString()}
                                            </small>
                                        </div>
                                        <p className={`mb-1 ${darkMode ? 'text-light' : 'text-dark'}`}>{notif.message}</p>
                                        <div className="d-flex gap-2 mt-2 align-items-center">
                                            <span className="badge bg-secondary bg-opacity-25 text-secondary">{notif.source_module.toUpperCase()}</span>
                                            {notif.sent_via_email && <span className="badge bg-info bg-opacity-25 text-info"><i className="fa-solid fa-envelope me-1"></i>Emailed</span>}
                                            
                                            {notif.action_url && (
                                                <button className="btn btn-sm btn-link text-decoration-none p-0 ms-auto" onClick={(e) => { e.stopPropagation(); handleActionClick(notif); }}>
                                                    View Details <i className="fa-solid fa-arrow-right ms-1"></i>
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="d-flex flex-column gap-2 ms-3" onClick={e => e.stopPropagation()}>
                                        <Dropdown align="end">
                                            <Dropdown.Toggle as={CustomToggle}>
                                                <i className="fa-solid fa-ellipsis-vertical"></i>
                                            </Dropdown.Toggle>
                                            <Dropdown.Menu className="shadow-sm border-0">
                                                {!notif.is_read && (
                                                    <Dropdown.Item onClick={() => handleMarkRead(notif.id)}>
                                                        <i className="fa-solid fa-check me-2 text-success"></i>Mark Read
                                                    </Dropdown.Item>
                                                )}
                                                {filter !== 'archived' && (
                                                    <Dropdown.Item onClick={() => handleArchive(notif.id)}>
                                                        <i className="fa-solid fa-box-archive me-2 text-warning"></i>Archive
                                                    </Dropdown.Item>
                                                )}
                                                <Dropdown.Divider />
                                                <Dropdown.Item className="text-danger" onClick={() => handleDelete(notif.id)}>
                                                    <i className="fa-solid fa-trash me-2"></i>Delete
                                                </Dropdown.Item>
                                            </Dropdown.Menu>
                                        </Dropdown>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Notifications;
