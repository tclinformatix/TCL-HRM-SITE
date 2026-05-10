'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const AppNotificationContext = createContext(null);

export const AppNotificationProvider = ({ children }) => {
    const [unreadNotifications, setUnreadNotifications] = useState([]);
    const [allNotifications, setAllNotifications] = useState([]);
    const [unreadNotificationsData, setUnreadNotificationsData] = useState(null);
    const [allNotificationsData, setAllNotificationsData] = useState(null);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isConnected, setIsConnected] = useState(false);
    const [authError, setAuthError] = useState(false);

    const wsRef = useRef(null);
    const reconnectTimeoutRef = useRef(null);

    const getToken = () => {
        if (typeof window !== 'undefined') {
            return secureTokenManager.getToken('access_token');
        }
        return null;
    };

    const getWsUrl = () => {
        const token = getToken();
        if (!token) return null;
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        // BaseURL might not have the host, let's parse it
        const host = BaseURL.replace(/^https?:\/\//, '');
        return `${protocol}//${host}/ws/notifications/?token=${token}`;
    };

    const connect = useCallback(() => {
        const wsUrl = getWsUrl();
        if (!wsUrl) {
            setAuthError(true);
            setLoading(false);
            return;
        }

        if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
            return;
        }

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
            setIsConnected(true);
            setAuthError(false);
            // We no longer send fetch_all and fetch_unread via WS here
            // because we are using REST API for initial load as requested.
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
            }
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                
                if (data.type === 'initial' || data.type === 'unread_notifications') {
                    const notificationsData = data.data || data.notifications || data;
                    setUnreadNotificationsData(notificationsData);
                    
                    if (Array.isArray(notificationsData)) {
                        setUnreadNotifications(notificationsData);
                        setUnreadCount(notificationsData.length);
                    } else if (notificationsData && Array.isArray(notificationsData.results)) {
                        setUnreadNotifications(notificationsData.results);
                        setUnreadCount(notificationsData.count || notificationsData.results.length);
                    }
                    setLoading(false);
                } else if (data.type === 'all_notifications') {
                    const notificationsData = data.data || data.notifications || data;
                    setAllNotificationsData(notificationsData);
                    
                    if (Array.isArray(notificationsData)) {
                        setAllNotifications(notificationsData);
                    } else if (notificationsData && Array.isArray(notificationsData.results)) {
                        setAllNotifications(notificationsData.results);
                    }
                } else if (data.type === 'new_notification') {
                    const newNotif = data.notification || data.data;
                    if (newNotif) {
                        setUnreadNotifications(prev => [newNotif, ...prev]);
                        setUnreadCount(prev => prev + 1);
                        setAllNotifications(prev => [newNotif, ...prev]);
                        
                        // Also update data objects if they exist
                        setUnreadNotificationsData(prev => prev && !Array.isArray(prev) ? { ...prev, results: [newNotif, ...(prev.results || [])], count: (prev.count || 0) + 1 } : prev);
                        setAllNotificationsData(prev => prev && !Array.isArray(prev) ? { ...prev, results: [newNotif, ...(prev.results || [])], count: (prev.count || 0) + 1 } : prev);
                    }
                }
            } catch (err) {
                console.error('Error parsing WS message', err);
            }
        };

        ws.onclose = () => {
            setIsConnected(false);
            // Auto reconnect after 5s
            reconnectTimeoutRef.current = setTimeout(() => {
                if (getToken()) connect();
            }, 5000);
        };

        ws.onerror = (err) => {
            console.error('WebSocket error', err);
        };
    }, []);

    const fetchInitialDataFromAPI = useCallback(async () => {
        const token = getToken();
        if (!token) return;

        setLoading(true);
        try {
            const [allResp, unreadResp] = await Promise.all([
                fetch(`${BaseURL}/api/service_notification/notification/fetch-user-notifications/?page=1`, {
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
                }),
                fetch(`${BaseURL}/api/service_notification/notification/fetch-user-unread-notifications/?page=1`, {
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
                })
            ]);

            if (allResp.ok && unreadResp.ok) {
                const allData = await allResp.json();
                const unreadData = await unreadResp.json();

                setAllNotificationsData(allData);
                setAllNotifications(allData.results || []);
                
                setUnreadNotificationsData(unreadData);
                setUnreadNotifications(unreadData.results || []);
                setUnreadCount(unreadData.count || (unreadData.results ? unreadData.results.length : 0));
            }
        } catch (error) {
            console.error('Error fetching initial notifications via REST:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchInitialDataFromAPI();
        connect();
        return () => {
            if (wsRef.current) {
                wsRef.current.close();
            }
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
            }
        };
    }, [connect, fetchInitialDataFromAPI]);
    
    const fetchAll = useCallback(() => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ action: 'fetch_all' }));
        } else {
            connect();
        }
    }, [connect]);

    const fetchUnread = useCallback(() => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ action: 'fetch_unread' }));
        } else {
            connect();
        }
    }, [connect]);



    const markAsRead = useCallback(async (notificationIds, markAll = false) => {
        try {
            const formData = new FormData();
            if (markAll) {
                formData.append('mark_all', 'true');
                formData.append('notification_ids', []);
            } else {
                notificationIds.forEach(id => formData.append('notification_ids', id));
            }
            
            const response = await fetch(`${BaseURL}/api/service_notification/notification/mark-as-read/`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${getToken()}` },
                body: formData,
            });

            if (!response.ok) throw new Error('Failed to mark as read');
            
            // Optimistically update states
            const now = new Date().toISOString();
            if (markAll) {
                setUnreadNotifications([]);
                setUnreadCount(0);
                setAllNotifications(prev => prev.map(n => ({ ...n, read: true, read_at: n.read_at || now })));
                
                setUnreadNotificationsData(prev => prev && !Array.isArray(prev) ? { ...prev, results: [], count: 0 } : prev);
                setAllNotificationsData(prev => prev && !Array.isArray(prev) ? { 
                    ...prev, 
                    results: prev.results.map(n => ({ ...n, read: true, read_at: n.read_at || now })) 
                } : prev);
            } else {
                setUnreadNotifications(prev => prev.filter(n => !notificationIds.includes(n.id)));
                setUnreadCount(prev => Math.max(0, prev - notificationIds.length));
                setAllNotifications(prev => prev.map(n => 
                    notificationIds.includes(n.id) ? { ...n, read: true, read_at: n.read_at || now } : n
                ));
                
                setUnreadNotificationsData(prev => prev && !Array.isArray(prev) ? { 
                    ...prev, 
                    results: prev.results.filter(n => !notificationIds.includes(n.id)),
                    count: Math.max(0, (prev.count || 0) - notificationIds.length)
                } : prev);
                setAllNotificationsData(prev => prev && !Array.isArray(prev) ? { 
                    ...prev, 
                    results: prev.results.map(n => notificationIds.includes(n.id) ? { ...n, read: true, read_at: n.read_at || now } : n) 
                } : prev);
            }
            
            // Re-fetch updated data from server via WebSocket
            fetchAll();
            fetchUnread();
            
            return await response.json();
        } catch (error) {
            console.error('Error marking as read', error);
            throw error;
        }
    }, []);

    return (
        <AppNotificationContext.Provider value={{
            unreadNotifications,
            allNotifications,
            unreadNotificationsData,
            allNotificationsData,
            unreadCount,
            loading,
            isConnected,
            authError,
            fetchAll,
            fetchUnread,
            fetchInitialDataFromAPI,
            markAsRead,
        }}>
            {children}
        </AppNotificationContext.Provider>
    );
};

export const useAppNotifications = () => {
    const context = useContext(AppNotificationContext);
    if (!context) {
        throw new Error('useAppNotifications must be used within an AppNotificationProvider');
    }
    return context;
};
