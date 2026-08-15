import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { NotificationContext } from '../context/NotificationContext';
import { toast } from 'react-toastify';

const PlatformAnnouncements = () => {
    const { API_URL } = useAuth();
    const { darkMode } = useTheme();
    const { fetchUnreadCount } = useContext(NotificationContext);

    const [companies, setCompanies] = useState([]);
    const [form, setForm] = useState({
        title: '',
        message: '',
        priority: 'normal',
        category: 'announcement',
        target: 'all',        // 'all' or specific company_id
        company_id: '',
        action_url: '',
    });
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState([]);

    useEffect(() => {
        axios.get(`${API_URL}/accounts/companies/`).then(res => {
            const data = res.data.results !== undefined ? res.data.results : res.data;
            setCompanies(Array.isArray(data) ? data : []);
        }).catch(() => {});
    }, [API_URL]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.title.trim() || !form.message.trim()) {
            toast.error('Title and message are required.');
            return;
        }
        if (form.target === 'specific' && !form.company_id) {
            toast.error('Please select a target company.');
            return;
        }
        setSending(true);
        try {
            await axios.post(`${API_URL}/notifications/`, {
                title: form.title,
                message: form.message,
                priority: form.priority,
                category: form.category,
                action_url: form.action_url || null,
                source_module: 'platform',
                company_id: form.target === 'specific' ? form.company_id : null,
            });
            const targetLabel = form.target === 'all'
                ? 'all companies'
                : companies.find(c => String(c.id) === String(form.company_id))?.name || 'selected company';
            toast.success(`Platform announcement sent to ${targetLabel}!`);
            setSent(prev => [{ ...form, sent_at: new Date().toISOString(), target_label: targetLabel }, ...prev]);
            setForm({ title: '', message: '', priority: 'normal', category: 'announcement', target: 'all', company_id: '', action_url: '' });
            fetchUnreadCount();
        } catch (error) {
            toast.error(error.response?.data?.detail || error.response?.data?.error || 'Failed to send announcement.');
        } finally {
            setSending(false);
        }
    };

    const priorityBadge = (priority) => {
        const map = { low: 'bg-secondary', normal: 'bg-info', high: 'bg-warning text-dark', critical: 'bg-danger' };
        return <span className={`badge ${map[priority] || 'bg-secondary'}`}>{priority.toUpperCase()}</span>;
    };

    return (
        <div className={`pb-5 ${darkMode ? 'text-white' : ''}`}>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold mb-1"><i className="fa-solid fa-satellite-dish me-2 text-danger"></i>Platform Announcements</h2>
                    <p className={`mb-0 ${darkMode ? 'text-white-50' : 'text-muted'}`}>
                        Broadcast messages to all companies or a specific company via the Notification Center.
                    </p>
                </div>
            </div>

            <div className="row g-4">
                {/* Compose Panel */}
                <div className="col-lg-6">
                    <div className={`card border-0 shadow-sm rounded-4 h-100 ${darkMode ? 'bg-dark' : 'bg-white'}`}>
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-4"><i className="fa-solid fa-pen-to-square me-2 text-danger"></i>New Platform Announcement</h5>
                            <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
                                <div>
                                    <label className="form-label fw-semibold small">Title <span className="text-danger">*</span></label>
                                    <input
                                        className={`form-control ${darkMode ? 'bg-dark-subtle text-white border-secondary' : ''}`}
                                        placeholder="e.g. Platform Maintenance Scheduled"
                                        value={form.title}
                                        onChange={e => setForm({ ...form, title: e.target.value })}
                                        maxLength={200}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="form-label fw-semibold small">Message <span className="text-danger">*</span></label>
                                    <textarea
                                        className={`form-control ${darkMode ? 'bg-dark-subtle text-white border-secondary' : ''}`}
                                        rows={4}
                                        placeholder="Write your platform announcement..."
                                        value={form.message}
                                        onChange={e => setForm({ ...form, message: e.target.value })}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="form-label fw-semibold small">Target Audience</label>
                                    <select
                                        className={`form-select ${darkMode ? 'bg-dark-subtle text-white border-secondary' : ''}`}
                                        value={form.target}
                                        onChange={e => setForm({ ...form, target: e.target.value, company_id: '' })}
                                    >
                                        <option value="all">All Companies</option>
                                        <option value="specific">Specific Company</option>
                                    </select>
                                </div>
                                {form.target === 'specific' && (
                                    <div>
                                        <label className="form-label fw-semibold small">Select Company</label>
                                        <select
                                            className={`form-select ${darkMode ? 'bg-dark-subtle text-white border-secondary' : ''}`}
                                            value={form.company_id}
                                            onChange={e => setForm({ ...form, company_id: e.target.value })}
                                            required
                                        >
                                            <option value="">-- Choose a company --</option>
                                            {companies.map(c => (
                                                <option key={c.id} value={c.id}>{c.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                                <div className="row g-3">
                                    <div className="col-md-6">
                                        <label className="form-label fw-semibold small">Priority</label>
                                        <select
                                            className={`form-select ${darkMode ? 'bg-dark-subtle text-white border-secondary' : ''}`}
                                            value={form.priority}
                                            onChange={e => setForm({ ...form, priority: e.target.value })}
                                        >
                                            <option value="low">Low</option>
                                            <option value="normal">Normal</option>
                                            <option value="high">High</option>
                                            <option value="critical">Critical</option>
                                        </select>
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label fw-semibold small">Category</label>
                                        <select
                                            className={`form-select ${darkMode ? 'bg-dark-subtle text-white border-secondary' : ''}`}
                                            value={form.category}
                                            onChange={e => setForm({ ...form, category: e.target.value })}
                                        >
                                            <option value="announcement">Announcement</option>
                                            <option value="alert">Alert</option>
                                            <option value="system">System</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="form-label fw-semibold small">Action URL <span className="text-muted small">(optional)</span></label>
                                    <input
                                        className={`form-control ${darkMode ? 'bg-dark-subtle text-white border-secondary' : ''}`}
                                        placeholder="/company/subscription"
                                        value={form.action_url}
                                        onChange={e => setForm({ ...form, action_url: e.target.value })}
                                    />
                                </div>
                                <div className={`alert alert-warning py-2 px-3 mb-0`}>
                                    <i className="fa-solid fa-triangle-exclamation me-2"></i>
                                    {form.target === 'all'
                                        ? 'This will be broadcast to ALL companies on the platform.'
                                        : 'This will be sent only to the selected company.'}
                                </div>
                                <button
                                    type="submit"
                                    className="btn btn-danger rounded-pill fw-bold px-5"
                                    disabled={sending}
                                >
                                    {sending
                                        ? <><span className="spinner-border spinner-border-sm me-2"></span>Sending...</>
                                        : <><i className="fa-solid fa-satellite-dish me-2"></i>Send Announcement</>
                                    }
                                </button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* Sent History */}
                <div className="col-lg-6">
                    <div className={`card border-0 shadow-sm rounded-4 h-100 ${darkMode ? 'bg-dark' : 'bg-white'}`}>
                        <div className="card-body p-4">
                            <h5 className="fw-bold mb-4"><i className="fa-solid fa-clock-rotate-left me-2 text-secondary"></i>Sent This Session</h5>
                            {sent.length === 0 ? (
                                <div className="text-center py-5">
                                    <i className={`fa-solid fa-satellite-dish fs-1 mb-3 ${darkMode ? 'text-secondary' : 'text-muted'}`}></i>
                                    <h6 className={darkMode ? 'text-light' : 'text-muted'}>No announcements sent yet</h6>
                                    <p className={`small ${darkMode ? 'text-white-50' : 'text-muted'}`}>Platform-level broadcasts will appear here.</p>
                                </div>
                            ) : (
                                <ul className="list-group list-group-flush">
                                    {sent.map((item, i) => (
                                        <li key={i} className={`list-group-item px-0 py-3 border-bottom ${darkMode ? 'bg-dark text-light border-secondary' : ''}`}>
                                            <div className="d-flex justify-content-between align-items-start mb-1">
                                                <h6 className="mb-0 fw-bold">{item.title}</h6>
                                                {priorityBadge(item.priority)}
                                            </div>
                                            <p className={`small mb-1 ${darkMode ? 'text-white-50' : 'text-muted'}`}>{item.message}</p>
                                            <div className="d-flex gap-2 align-items-center">
                                                <span className="badge bg-light text-dark border">
                                                    <i className="fa-solid fa-building me-1"></i>{item.target_label}
                                                </span>
                                                <span className={`small ${darkMode ? 'text-white-50' : 'text-muted'}`}>
                                                    <i className="fa-regular fa-clock me-1"></i>
                                                    {new Date(item.sent_at).toLocaleTimeString()}
                                                </span>
                                            </div>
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

export default PlatformAnnouncements;
