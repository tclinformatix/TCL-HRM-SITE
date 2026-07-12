'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Container, Row, Col, Card, Badge, Form, Pagination, Spinner, Alert, Modal } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { useAppNotifications } from '@/context/AppNotificationContext';
import { useNotificationContext } from '@/context/useNotificationContext';
import { getAbsoluteUrl } from '@/utils/url';

const getToken = () => {
    if (typeof window !== 'undefined') {
        return secureTokenManager.getToken('access_token');
    }
    return null;
};

const notificationAPI = {
    getUserNotifications: async (page = 1) => {
        if (!getToken()) throw new Error('No authentication token found');
        const response = await fetch(
            `${BaseURL}/api/service_notification/notification/fetch-user-notifications/?page=${page}`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${getToken()}`,
                    'Content-Type': 'application/json',
                },
            }
        );
        if (!response.ok) throw new Error('Failed to fetch notifications');
        return await response.json();
    },

    getUnreadNotifications: async (page = 1) => {
        if (!getToken()) throw new Error('No authentication token found');
        const response = await fetch(
            `${BaseURL}/api/service_notification/notification/fetch-user-unread-notifications/?page=${page}`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${getToken()}`,
                    'Content-Type': 'application/json',
                },
            }
        );
        if (!response.ok) throw new Error('Failed to fetch unread notifications');
        return await response.json();
    },

    markAsRead: async (notificationIds, markAll = false) => {
        // Now handled by Context, this is just for reference or fallback
        if (!getToken()) throw new Error('No authentication token found');
        const formData = new FormData();
        if (markAll) {
            formData.append('mark_all', 'true');
            formData.append('notification_ids', []);
        } else {
            notificationIds.forEach(id => formData.append('notification_ids', id));
        }
        const response = await fetch(
            `${BaseURL}/api/service_notification/notification/mark-as-read/`,
            {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${getToken()}` },
                body: formData,
            }
        );
        if (!response.ok) throw new Error('Failed to mark notifications as read');
        return await response.json();
    },
};

const getNotificationConfig = (type) => {
    const configs = {
        info: {
 icon: 'ri:information-line',
color: 'info',
bgColor: 'bg-soft-info',
label: 'Info' 
},
        success: {
 icon: 'ri:check-line',
color: 'success',
bgColor: 'bg-soft-success',
label: 'Success' 
},
        warning: {
 icon: 'ri:alert-line',
color: 'warning',
bgColor: 'bg-soft-warning',
label: 'Warning' 
},
        error: {
 icon: 'ri:error-warning-line',
color: 'danger',
bgColor: 'bg-soft-danger',
label: 'Error' 
},
        announcement: {
 icon: 'ri:megaphone-line',
color: 'primary',
bgColor: 'bg-soft-primary',
label: 'Announcement' 
},
        reminder: {
 icon: 'ri:time-line',
color: 'secondary',
bgColor: 'bg-soft-secondary',
label: 'Reminder' 
},
        alert: {
 icon: 'ri:alarm-warning-line',
color: 'danger',
bgColor: 'bg-soft-danger',
label: 'Alert' 
},
        system: {
 icon: 'ri:settings-3-line',
color: 'dark',
bgColor: 'bg-soft-dark',
label: 'System' 
},
    };
    return configs[type] || configs.info;
};

const NotificationCard = ({ userNotification, onMarkAsRead, onSelect, isSelected }) => {
    const { notification, read, time_ago, id, read_at } = userNotification;
    const config = getNotificationConfig(notification.notification_type);

    const { showNotification } = useNotificationContext();

    const handleDownloadLink = async (url) => {
        try {
            const fullUrl = url.startsWith('http') ? url : `${BaseURL}${url.startsWith('/') ? '' : '/'}${url}`;
            const response = await fetch(fullUrl, {
                headers: { 'Authorization': `Bearer ${getToken()}` },
            });

            if (response.ok) {
                const blob = await response.blob();
                const objectUrl = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = objectUrl;

                const contentDisposition = response.headers.get('content-disposition');
                let filename = 'report.xlsx';
                if (contentDisposition) {
                    const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (match && match[1]) filename = match[1].replace(/['"]/g, '');
                }

                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(objectUrl);
                document.body.removeChild(a);
            } else {
                const data = await response.json().catch(() => ({}));
                showNotification({
                    title: 'Download Failed',
                    message: data.detail || 'File not found or already downloaded.',
                    variant: 'danger',
                    delay: 5000,
                });
            }
        } catch (error) {
            console.error('Failed to download file:', error);
            showNotification({
                title: 'Download Failed',
                message: 'An error occurred while downloading the file.',
                variant: 'danger',
                delay: 5000,
            });
        }
    };

    const handleCardClick = async (e) => {
        if (!read) {
            try { await onMarkAsRead([id]); } catch (e) { console.error(e); }
        }
        if (!notification.link) return;

        if (notification.link.includes('download-temp')) {
            e.preventDefault();
            await handleDownloadLink(notification.link);
        }
    };

    const handleMarkAsRead = async (e) => {
        e.stopPropagation();
        if (!read) {
            try { await onMarkAsRead([id]); } catch (e) { console.error(e); }
        }
    };

    const handleSelect = (e) => {
        e.stopPropagation();
        onSelect(id);
    };

    return (
        <Card className={`mb-3 notification-card ${!read ? 'unread-notification' : ''}`}>
            <Card.Body>
                <div className="d-flex align-items-start">
                    <Form.Check
                        type="checkbox"
                        className="me-3 mt-1"
                        checked={isSelected}
                        onChange={handleSelect}
                    />
                    <div className="flex-shrink-0 me-3">
                        <div className={`avatar-md ${config.bgColor} rounded-circle d-flex align-items-center justify-content-center`}>
                            <IconifyIcon icon={config.icon} className={`fs-20 text-${config.color}`} />
                        </div>
                    </div>
                    <div className="flex-grow-1">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <div className="d-flex align-items-center gap-2">
                                <Badge bg={config.color} className="text-uppercase">{config.label}</Badge>
                                {notification.company_name && (
                                    <Badge bg="light" text="dark" className="border">{notification.company_name}</Badge>
                                )}
                                {!read && <Badge bg="primary" className="rounded-pill px-2">New</Badge>}
                            </div>
                            <small className="text-muted">{time_ago} ago</small>
                        </div>
                        <h5 className={`mb-2 ${!read ? 'fw-bold' : ''}`}>
                            {notification.link ? (
                                <a
                                    href={getAbsoluteUrl(notification.link)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={handleCardClick}
                                    className="text-primary text-decoration-none"
                                    style={{ cursor: 'pointer' }}
                                >
                                    {notification.title}
                                    <IconifyIcon icon="ri:external-link-line" className="ms-1 fs-14" />
                                </a>
                            ) : (
                                notification.title
                            )}
                        </h5>
                        <p className="text-muted mb-2">{notification.description}</p>
                        <div className="d-flex justify-content-between align-items-center">
                            <div className="d-flex align-items-center gap-3">
                                {notification.created_by_name && (
                                    <small className="text-muted">
                                        <IconifyIcon icon="ri:user-line" className="me-1" />
                                        By {notification.created_by_name}
                                    </small>
                                )}
                                {read_at && (
                                    <small className="text-success">
                                        <IconifyIcon icon="ri:check-line" className="me-1" />
                                        Read {new Date(read_at).toLocaleDateString()}
                                    </small>
                                )}
                            </div>
                            {!read && (
                                <AppButton variant="outline-primary" size="sm" onClick={handleMarkAsRead}>
                                    <IconifyIcon icon="ri:check-line" className="me-1" />
                                    Mark as Read
                                </AppButton>
                            )}
                        </div>
                    </div>
                </div>
            </Card.Body>
        </Card>
    );
};

const BulkActions = ({ selectedNotifications, onMarkAsRead, onClearSelection, totalSelected, notifications }) => {
    const [showConfirm, setShowConfirm] = useState(false);

    const unreadSelected = selectedNotifications.filter(id => {
        const n = notifications.find(n => n.id === id);
        return n && !n.read;
    });

    const handleBulkMarkAsRead = async () => {
        if (unreadSelected.length === 0) { setShowConfirm(false); return; }
        try {
            await onMarkAsRead(unreadSelected);
            onClearSelection();
            setShowConfirm(false);
        } catch (e) { console.error(e); }
    };

    if (totalSelected === 0) return null;

    return (
        <>
            <Alert variant="info" className="d-flex justify-content-between align-items-center">
                <span>
                    <IconifyIcon icon="ri:information-line" className="me-2" />
                    {totalSelected} notification{totalSelected > 1 ? 's' : ''} selected
                    {unreadSelected.length !== totalSelected && (
                        <small className="text-muted ms-2">({unreadSelected.length} unread)</small>
                    )}
                </span>
                <div className="d-flex gap-2">
                    {unreadSelected.length > 0 && (
                        <AppButton variant="outline-primary" size="sm" onClick={() => setShowConfirm(true)}>
                            <IconifyIcon icon="ri:check-line" className="me-1" />
                            Mark as Read ({unreadSelected.length})
                        </AppButton>
                    )}
                    <AppButton variant="outline-secondary" size="sm" onClick={onClearSelection}>
                        Clear Selection
                    </AppButton>
                </div>
            </Alert>

            <Modal show={showConfirm} onHide={() => setShowConfirm(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Confirm Action</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    Are you sure you want to mark {unreadSelected.length} unread notification{unreadSelected.length > 1 ? 's' : ''} as read?
                    {totalSelected !== unreadSelected.length && (
                        <p className="text-muted mt-2 mb-0">
                            Note: {totalSelected - unreadSelected.length} already read notification{totalSelected - unreadSelected.length > 1 ? 's' : ''} will be skipped.
                        </p>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <AppButton variant="secondary" onClick={() => setShowConfirm(false)}>Cancel</AppButton>
                    <AppButton variant="primary" onClick={handleBulkMarkAsRead} disabled={unreadSelected.length === 0}>
                        Mark as Read ({unreadSelected.length})
                    </AppButton>
                </Modal.Footer>
            </Modal>
        </>
    );
};

const AllNotificationsPage = () => {
    const { 
        allNotificationsData, 
        unreadNotificationsData, 
        loading: wsLoading, 
        authError: wsAuthError,
        fetchAll,
        fetchInitialDataFromAPI,
        markAsRead
    } = useAppNotifications();

    const [notifications, setNotifications] = useState([]);
    const [pagination, setPagination] = useState({
 count: 0,
total_pages: 0,
current_page: 1,
page_size: 20 
});
    const [loading, setLoading] = useState(true);
    const [selectedNotifications, setSelectedNotifications] = useState(new Set());
    const [currentPage, setCurrentPage] = useState(1);
    const [isClient, setIsClient] = useState(false);
    const [authError, setAuthError] = useState(false);
    // 'unread' is default; '' means all notifications
    const [statusFilter, setStatusFilter] = useState('unread');
    const [searchFilter, setSearchFilter] = useState('');

    // Client-side search applied on current page results
    const displayedNotifications = notifications.filter(n => {
        if (searchFilter) {
            const s = searchFilter.toLowerCase();
            if (
                !n.notification.title.toLowerCase().includes(s) &&
                !n.notification.description.toLowerCase().includes(s)
            ) return false;
        }
        return true;
    });



    useEffect(() => {
        setIsClient(true);
        if (!getToken()) {
            setAuthError(true);
            setLoading(false);
        }
    }, []);

    const fetchNotificationsFromAPI = useCallback(async (page = 1) => {
        if (!isClient) return;
        if (!getToken()) { setAuthError(true); setLoading(false); return; }

        setLoading(true);
        setAuthError(false);
        try {
            const data = statusFilter === 'unread'
                ? await notificationAPI.getUnreadNotifications(page)
                : await notificationAPI.getUserNotifications(page);

            setNotifications(data.results ?? []);
            setPagination({
                count: data.count,
                total_pages: data.total_pages,
                current_page: data.current_page,
                page_size: data.page_size,
            });
        } catch (error) {
            console.error('Error fetching notifications:', error);
            if (error.message.includes('authentication')) setAuthError(true);
        } finally {
            setLoading(false);
        }
    }, [isClient, statusFilter]);

    // Re-fetch when page changes or data updates
    useEffect(() => {
        if (!isClient) return;
        if (wsAuthError) {
            setAuthError(true);
            return;
        }

        if (currentPage === 1) {
            const activeData = statusFilter === 'unread' ? unreadNotificationsData : allNotificationsData;
            if (activeData) {
                setNotifications(Array.isArray(activeData) ? activeData : (activeData.results || []));
                setPagination(Array.isArray(activeData) ? {
                    count: activeData.length,
                    total_pages: 1,
                    current_page: 1,
                    page_size: activeData.length || 20
                } : {
                    count: activeData.count || 0,
                    total_pages: activeData.total_pages || 1,
                    current_page: activeData.current_page || 1,
                    page_size: activeData.page_size || 20
                });
                setLoading(false);
            } else if (!wsLoading) {
                fetchNotificationsFromAPI(1);
            } else {
                setLoading(true);
            }
        } else {
            fetchNotificationsFromAPI(currentPage);
        }
    }, [isClient, currentPage, fetchNotificationsFromAPI, statusFilter, unreadNotificationsData, allNotificationsData, wsLoading, wsAuthError]);

    // Reset to page 1 when status filter changes (triggers re-fetch via currentPage effect)
    const handleStatusChange = (value) => {
        setStatusFilter(value);
        setCurrentPage(1);
        setSelectedNotifications(new Set());
    };

    const handleMarkAsReadLocal = useCallback(async (notificationIds) => {
        const unreadIds = notificationIds.filter(id => {
            const n = notifications.find(n => n.id === id);
            return n && !n.read;
        });
        if (unreadIds.length === 0) return;

        try {
            await markAsRead(unreadIds);
            
            // If on page > 1, update local state since context updates won't affect it
            if (currentPage > 1) {
                if (statusFilter === 'unread') {
                    await fetchNotificationsFromAPI(currentPage);
                } else {
                    setNotifications(prev =>
                        prev.map(n =>
                            unreadIds.includes(n.id)
                                ? {
 ...n,
read: true,
read_at: new Date().toISOString() 
}
                                : n
                        )
                    );
                }
            }
        } catch (error) {
            console.error('Error marking notifications as read:', error);
            throw error;
        }
    }, [notifications, statusFilter, currentPage, fetchNotificationsFromAPI, markAsRead]);

    const handleMarkAllAsReadLocal = useCallback(async () => {
        const hasUnread = notifications.some(n => !n.read);
        if (!hasUnread) return;
        try {
            await markAsRead([], true);
            if (currentPage > 1) {
                if (statusFilter === 'unread') {
                    await fetchNotificationsFromAPI(currentPage);
                    setCurrentPage(1);
                } else {
                    setNotifications(prev =>
                        prev.map(n => ({
 ...n,
read: true,
read_at: new Date().toISOString() 
}))
                    );
                }
            }
            setSelectedNotifications(new Set());
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    }, [notifications, statusFilter, currentPage, fetchNotificationsFromAPI, markAsRead]);

    const handleNotificationSelect = useCallback((id) => {
        setSelectedNotifications(prev => {
            const newSet = new Set(prev);
            newSet.has(id) ? newSet.delete(id) : newSet.add(id);
            return newSet;
        });
    }, []);

    const handleSelectAll = useCallback(() => {
        const allIds = displayedNotifications.map(n => n.id);
        const allSelected = allIds.every(id => selectedNotifications.has(id));
        setSelectedNotifications(prev => {
            const newSet = new Set(prev);
            allIds.forEach(id => allSelected ? newSet.delete(id) : newSet.add(id));
            return newSet;
        });
    }, [displayedNotifications, selectedNotifications]);

    const handleClearSelection = useCallback(() => setSelectedNotifications(new Set()), []);

    const handlePageChange = (page) => {
        setCurrentPage(page);
        setSelectedNotifications(new Set());
        window.scrollTo({
 top: 0,
behavior: 'smooth' 
});
    };

    if (!isClient) {
        return (
            <Container fluid className="py-4">
                <div className="text-center py-5">
                    <Spinner animation="border" />
                    <p className="mt-3 text-muted">Loading...</p>
                </div>
            </Container>
        );
    }

    if (authError) {
        return (
            <Container fluid className="py-4">
                <Alert variant="danger">
                    <Alert.Heading>Authentication Required</Alert.Heading>
                    <p>Please log in to view your notifications.</p>
                    <AppButton variant="primary" href="/login">Go to Login</AppButton>
                </Alert>
            </Container>
        );
    }

    const unreadCount = statusFilter === 'unread' ? pagination.count : notifications.filter(n => !n.read).length;
    const allCurrentSelected = displayedNotifications.length > 0 &&
        displayedNotifications.every(n => selectedNotifications.has(n.id));

    const renderPagination = () => {
        if (pagination.total_pages <= 1) return null;
        const pages = [];
        for (let p = 1; p <= pagination.total_pages; p++) {
            if (
                p === 1 ||
                p === pagination.total_pages ||
                (p >= currentPage - 2 && p <= currentPage + 2)
            ) {
                pages.push(
                    <Pagination.Item
                        key={p}
                        active={p === currentPage}
                        onClick={() => handlePageChange(p)}
                    >
                        {p}
                    </Pagination.Item>
                );
            } else if (p === currentPage - 3 || p === currentPage + 3) {
                pages.push(<Pagination.Ellipsis key={`ellipsis-${p}`} disabled />);
            }
        }
        return (
            <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
                <Pagination className="mb-0">
                    <Pagination.First onClick={() => handlePageChange(1)} disabled={currentPage === 1} />
                    <Pagination.Prev onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} />
                    {pages}
                    <Pagination.Next onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === pagination.total_pages} />
                    <Pagination.Last onClick={() => handlePageChange(pagination.total_pages)} disabled={currentPage === pagination.total_pages} />
                </Pagination>
                <small className="text-muted">
                    Page {currentPage} of {pagination.total_pages} &mdash; {pagination.count} total
                </small>
            </div>
        );
    };

    return (
        <Container fluid className="py-4">
            {/* Page Header */}
            <Row className="mb-4">
                <Col>
                    <div className="d-flex justify-content-between align-items-center">
                        <div>
                            <h1 className="h3 mb-1">All Notifications</h1>
                            <p className="text-muted mb-0">
                                Manage and view all your notifications
                                {unreadCount > 0 && statusFilter === 'unread' && (
                                    <Badge bg="primary" className="ms-2">{unreadCount} unread</Badge>
                                )}
                            </p>
                        </div>
                        <div className="d-flex gap-2">
                            <AppButton
                                variant="outline-primary"
                                onClick={() => currentPage === 1 ? fetchAll() : fetchNotificationsFromAPI(currentPage)}
                                disabled={loading}
                            >
                                <IconifyIcon icon="ri:refresh-line" className="me-1" />
                                Refresh
                            </AppButton>
                            {notifications.some(n => !n.read) && (
                                <AppButton variant="primary" onClick={handleMarkAllAsReadLocal}>
                                    <IconifyIcon icon="ri:check-double-line" className="me-1" />
                                    Mark All Read
                                </AppButton>
                            )}
                        </div>
                    </div>
                </Col>
            </Row>

            {/* Filters */}
            <Card className="mb-4">
                <Card.Body>
                    <Row className="g-3">
                        <Col md={4}>
                            <Form.Label>Status</Form.Label>
                            <Form.Select
                                value={statusFilter}
                                onChange={(e) => handleStatusChange(e.target.value)}
                            >
                                <option value="unread">Unread Only</option>
                                <option value="">All Notifications</option>
                            </Form.Select>
                        </Col>
                        <Col md={8}>
                            <Form.Label>Search</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Search notifications..."
                                value={searchFilter}
                                onChange={(e) => setSearchFilter(e.target.value)}
                            />
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            {/* Bulk Actions */}
            <BulkActions
                selectedNotifications={[...selectedNotifications]}
                onMarkAsRead={handleMarkAsReadLocal}
                onClearSelection={handleClearSelection}
                totalSelected={selectedNotifications.size}
                notifications={notifications}
            />

            {/* Content */}
            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" />
                    <p className="mt-3 text-muted">Loading notifications...</p>
                </div>
            ) : displayedNotifications.length === 0 ? (
                <Card>
                    <Card.Body className="text-center py-5">
                        <IconifyIcon icon="ri:notification-off-line" className="fs-1 text-muted mb-3" />
                        <h5>No notifications found</h5>
                        <p className="text-muted">
                            {searchFilter
                                ? 'Try adjusting your search query'
                                : statusFilter === 'unread'
                                    ? 'You have no unread notifications'
                                    : 'You have no notifications yet'
                            }
                        </p>
                    </Card.Body>
                </Card>
            ) : (
                <>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <Form.Check
                            type="checkbox"
                            label={`Select all on this page (${displayedNotifications.length})`}
                            checked={allCurrentSelected}
                            onChange={handleSelectAll}
                        />
                        <small className="text-muted">
                            Showing {displayedNotifications.length} notification{displayedNotifications.length !== 1 ? 's' : ''}
                            {pagination.count > 0 && ` — ${pagination.count} total`}
                        </small>
                    </div>

                    {displayedNotifications.map((notification) => (
                        <NotificationCard
                            key={notification.id}
                            userNotification={notification}
                            onMarkAsRead={handleMarkAsReadLocal}
                            onSelect={handleNotificationSelect}
                            isSelected={selectedNotifications.has(notification.id)}
                        />
                    ))}

                    {renderPagination()}
                </>
            )}

            <style jsx>{`
        .notification-card {
          transition: all 0.2s ease;
          border: 1px solid rgba(0,0,0,0.125);
        }
        .notification-card:hover {
          box-shadow: 0 0.125rem 0.25rem rgba(0,0,0,0.075);
          transform: translateY(-1px);
        }
        .unread-notification {
          border-left: 4px solid var(--bs-primary);
          background-color: rgba(var(--bs-primary-rgb), 0.02);
        }
        .cursor-pointer { cursor: pointer; }
        .bg-soft-info { background-color: rgba(var(--bs-info-rgb), 0.1); }
        .bg-soft-success { background-color: rgba(var(--bs-success-rgb), 0.1); }
        .bg-soft-warning { background-color: rgba(var(--bs-warning-rgb), 0.1); }
        .bg-soft-danger { background-color: rgba(var(--bs-danger-rgb), 0.1); }
        .bg-soft-primary { background-color: rgba(var(--bs-primary-rgb), 0.1); }
        .bg-soft-secondary { background-color: rgba(var(--bs-secondary-rgb), 0.1); }
        .bg-soft-dark { background-color: rgba(var(--bs-dark-rgb), 0.1); }
      `}</style>
        </Container>
    );
};

export default AllNotificationsPage;
