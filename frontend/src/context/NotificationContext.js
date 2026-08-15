import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import AuthContext from './AuthContext';

export const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
    const { user, API_URL, fetchUser } = useContext(AuthContext);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const ws = useRef(null);

    const fetchUnreadCount = useCallback(async () => {
        if (!user) return;
        try {
            const res = await axios.get(`${API_URL}/notifications/unread_count/`);
            setUnreadCount(res.data.unread_count);
        } catch (error) {
            console.error('Failed to fetch unread count', error);
        }
    }, [user]);

    const connectWebSocket = useCallback(() => {
        const token = localStorage.getItem('access_token');
        if (!token) return;
        
        // Ensure connection is closed before opening a new one
        if (ws.current) {
            ws.current.close();
        }

        // Extract domain and port from API_URL, or fallback to window.location.host
        const backendHost = API_URL.replace(/^https?:\/\//, '').split('/')[0];
        const wsProtocol = window.location.protocol === 'https:' || API_URL.startsWith('https') ? 'wss:' : 'ws:';
        const wsUrl = `${wsProtocol}//${backendHost}/ws/notifications/?token=${token}`;
        ws.current = new WebSocket(wsUrl);

        ws.current.onopen = () => {
            console.log('WebSocket Connected to Notifications');
        };

        ws.current.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'notification') {
                const notif = data.data;
                
                // Real-time toast
                toast.info(`${notif.title}\n${notif.message}`, {
                    position: "bottom-right",
                    autoClose: 5000,
                });

                // Refresh frontend permissions automatically
                if (notif.notification_type === 'subscription_updated') {
                    fetchUser(); // This triggers AuthContext to fetch new permissions and re-render the app instantly
                }

                // Prepend to list if notifications are currently loaded
                setNotifications(prev => [notif, ...prev]);
                
                // Increment unread
                setUnreadCount(prev => prev + 1);
            }
        };

        ws.current.onclose = () => {
            console.log('WebSocket Disconnected from Notifications. Reconnecting in 5s...');
            setTimeout(connectWebSocket, 5000);
        };

        ws.current.onerror = (err) => {
            console.error('WebSocket encountered error: ', err, 'Closing socket');
            ws.current.close();
        };
    }, [API_URL, fetchUser]);

    useEffect(() => {
        if (user) {
            fetchUnreadCount();
            connectWebSocket();
        }

        return () => {
            if (ws.current) {
                ws.current.close();
            }
        };
    }, [user, fetchUnreadCount, connectWebSocket]);

    const markRead = async (id) => {
        try {
            await axios.post(`${API_URL}/notifications/${id}/mark_read/`);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error) {
            console.error('Error marking read', error);
        }
    };

    const markAllRead = async () => {
        try {
            await axios.post(`${API_URL}/notifications/mark_all_read/`);
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
            setUnreadCount(0);
        } catch (error) {
            console.error('Error marking all read', error);
        }
    };

    const archive = async (id) => {
        try {
            await axios.post(`${API_URL}/notifications/${id}/archive/`);
            setNotifications(prev => prev.filter(n => n.id !== id));
        } catch (error) {
            console.error('Error archiving', error);
        }
    };

    const deleteNotif = async (id) => {
        try {
            await axios.delete(`${API_URL}/notifications/${id}/`);
            setNotifications(prev => prev.filter(n => n.id !== id));
        } catch (error) {
            console.error('Error deleting', error);
        }
    };

    return (
        <NotificationContext.Provider value={{
            notifications,
            setNotifications,
            unreadCount,
            fetchUnreadCount,
            markRead,
            markAllRead,
            archive,
            deleteNotif
        }}>
            {children}
        </NotificationContext.Provider>
    );
};
