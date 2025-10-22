'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
    Container,
    Row,
    Col,
    Card,
    Badge,
    Button,
    Form,
    Pagination,
    Spinner,
    Alert,
    ButtonGroup,
    Modal,
    ListGroup
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

// Helper function to get token safely
const getToken = () => {
    if (typeof window !== 'undefined') {
        return secureTokenManager.getToken('access_token');
    }
    return null;
};

// API service functions
const notificationAPI = {
    getUserNotifications: async () => {
        const token = getToken();
        if (!token) {
            throw new Error('No authentication token found');
        }

        try {
            const response = await fetch(`${BaseURL}/api/service_notification/notification/fetch-user-notifications/`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });
            if (!response.ok) throw new Error('Failed to fetch notifications');
            return await response.json();
        } catch (error) {
            console.error('Error fetching notifications:', error);
            return [];
        }
    },

    getUnreadNotifications: async () => {
        const token = getToken();
        if (!token) {
            throw new Error('No authentication token found');
        }

        try {
            const response = await fetch(`${BaseURL}/api/service_notification/notification/fetch-user-unread-notifications/`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });
            if (!response.ok) throw new Error('Failed to fetch unread notifications');
            return await response.json();
        } catch (error) {
            console.error('Error fetching unread notifications:', error);
            return [];
        }
    },

    markAsRead: async (notificationIds, markAll = false) => {
        const token = getToken();
        if (!token) {
            throw new Error('No authentication token found');
        }

        try {
            const formData = new FormData();

            if (markAll) {
                formData.append('mark_all', 'true');
                formData.append('notification_ids', []);
            } else {
                notificationIds.forEach(id => {
                    formData.append('notification_ids', id);
                });
            }

            const response = await fetch(`${BaseURL}/api/service_notification/notification/mark-as-read/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
                body: formData,
            });

            if (!response.ok) throw new Error('Failed to mark notifications as read');
            return await response.json();
        } catch (error) {
            console.error('Error marking notifications as read:', error);
            throw error;
        }
    }
};

// Notification type configurations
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

// Individual notification card component
const NotificationCard = ({ userNotification, onMarkAsRead, onSelect, isSelected }) => {
    const { notification, read, time_ago, id, read_at } = userNotification;
    const config = getNotificationConfig(notification.notification_type);

    const handleCardClick = async () => {
        // Mark as read if unread
        if (!read) {
            try {
                await onMarkAsRead([id]);
            } catch (error) {
                console.error('Failed to mark notification as read:', error);
            }
        }

        // Navigate to link if provided
        if (notification.link) {
            window.location.href = notification.link; // Changed from window.open(..., '_blank')
        }
    };

    const handleMarkAsRead = async (e) => {
        e.stopPropagation();
        if (!read) {
            try {
                await onMarkAsRead([id]);
            } catch (error) {
                console.error('Failed to mark notification as read:', error);
            }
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
                    {/* Selection checkbox */}
                    <Form.Check
                        type="checkbox"
                        className="me-3 mt-1"
                        checked={isSelected}
                        onChange={handleSelect}
                    />

                    {/* Notification icon */}
                    <div className="flex-shrink-0 me-3">
                        <div className={`avatar-md ${config.bgColor} rounded-circle d-flex align-items-center justify-content-center`}>
                            <IconifyIcon icon={config.icon} className={`fs-20 text-${config.color}`} />
                        </div>
                    </div>

                    {/* Notification content */}
                    <div className="flex-grow-1">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <div className="d-flex align-items-center gap-2">
                                <Badge bg={config.color} className="text-uppercase">
                                    {config.label}
                                </Badge>
                                {notification.company_name && (
                                    <Badge bg="light" text="dark" className="border">
                                        {notification.company_name}
                                    </Badge>
                                )}
                                {!read && (
                                    <Badge bg="primary" className="rounded-pill px-2">
                                        New
                                    </Badge>
                                )}
                            </div>
                            <small className="text-muted">{time_ago} ago</small>
                        </div>

                        <h5
                            className={`mb-2 ${notification.link ? 'text-primary cursor-pointer' : ''} ${!read ? 'fw-bold' : ''}`}
                            onClick={handleCardClick}
                            style={{ cursor: notification.link ? 'pointer' : 'default' }}
                        >
                            {notification.title}
                            {notification.link && (
                                <IconifyIcon icon="ri:external-link-line" className="ms-1 fs-14" />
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
                                <Button
                                    variant="outline-primary"
                                    size="sm"
                                    onClick={handleMarkAsRead}
                                >
                                    <IconifyIcon icon="ri:check-line" className="me-1" />
                                    Mark as Read
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </Card.Body>
        </Card>
    );
};

// Filter component
const NotificationFilters = ({ filters, onFilterChange, notificationTypes }) => {
    return (
        <Card className="mb-4">
            <Card.Body>
                <Row className="g-3">
                    <Col md={4}>
                        <Form.Label>Status</Form.Label>
                        <Form.Select
                            value={filters.status}
                            onChange={(e) => onFilterChange('status', e.target.value)}
                        >
                            <option value="">All Notifications</option>
                            <option value="unread">Unread Only</option>
                            <option value="read">Read Only</option>
                        </Form.Select>
                    </Col>

                    <Col md={4}>
                        <Form.Label>Type</Form.Label>
                        <Form.Select
                            value={filters.type}
                            onChange={(e) => onFilterChange('type', e.target.value)}
                        >
                            <option value="">All Types</option>
                            {notificationTypes.map(type => (
                                <option key={type} value={type}>
                                    {getNotificationConfig(type).label}
                                </option>
                            ))}
                        </Form.Select>
                    </Col>

                    <Col md={4}>
                        <Form.Label>Search</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="Search notifications..."
                            value={filters.search}
                            onChange={(e) => onFilterChange('search', e.target.value)}
                        />
                    </Col>
                </Row>
            </Card.Body>
        </Card>
    );
};

// Bulk actions component
const BulkActions = ({ selectedNotifications, onMarkAsRead, onClearSelection, totalSelected, notifications }) => {
    const [showConfirm, setShowConfirm] = useState(false);

    // Filter out already read notifications
    const unreadSelectedNotifications = selectedNotifications.filter(id => {
        const notification = notifications.find(n => n.id === id);
        return notification && !notification.read;
    });

    const handleBulkMarkAsRead = async () => {
        if (unreadSelectedNotifications.length === 0) {
            setShowConfirm(false);
            return;
        }

        try {
            await onMarkAsRead(unreadSelectedNotifications);
            onClearSelection();
            setShowConfirm(false);
        } catch (error) {
            console.error('Failed to mark notifications as read:', error);
        }
    };

    if (totalSelected === 0) return null;

    return (
        <>
            <Alert variant="info" className="d-flex justify-content-between align-items-center">
                <span>
                    <IconifyIcon icon="ri:information-line" className="me-2" />
                    {totalSelected} notification{totalSelected > 1 ? 's' : ''} selected
                    {unreadSelectedNotifications.length !== totalSelected && (
                        <small className="text-muted ms-2">
                            ({unreadSelectedNotifications.length} unread)
                        </small>
                    )}
                </span>
                <div className="d-flex gap-2">
                    {unreadSelectedNotifications.length > 0 && (
                        <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={() => setShowConfirm(true)}
                        >
                            <IconifyIcon icon="ri:check-line" className="me-1" />
                            Mark as Read ({unreadSelectedNotifications.length})
                        </Button>
                    )}
                    <Button
                        variant="outline-secondary"
                        size="sm"
                        onClick={onClearSelection}
                    >
                        Clear Selection
                    </Button>
                </div>
            </Alert>

            <Modal show={showConfirm} onHide={() => setShowConfirm(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Confirm Action</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    Are you sure you want to mark {unreadSelectedNotifications.length} unread notification{unreadSelectedNotifications.length > 1 ? 's' : ''} as read?
                    {totalSelected !== unreadSelectedNotifications.length && (
                        <p className="text-muted mt-2 mb-0">
                            Note: {totalSelected - unreadSelectedNotifications.length} already read notification{totalSelected - unreadSelectedNotifications.length > 1 ? 's' : ''} will be skipped.
                        </p>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowConfirm(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleBulkMarkAsRead}
                        disabled={unreadSelectedNotifications.length === 0}
                    >
                        Mark as Read ({unreadSelectedNotifications.length})
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

// Main notifications page component
const AllNotificationsPage = () => {
    const [notifications, setNotifications] = useState([]);
    const [filteredNotifications, setFilteredNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedNotifications, setSelectedNotifications] = useState(new Set());
    const [currentPage, setCurrentPage] = useState(1);
    const [isClient, setIsClient] = useState(false);
    const [authError, setAuthError] = useState(false);
    const [filters, setFilters] = useState({
        status: '',
        type: '',
        search: ''
    });

    const itemsPerPage = 10;
    const totalPages = Math.ceil(filteredNotifications.length / itemsPerPage);
    const currentNotifications = filteredNotifications.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // Get unique notification types
    const notificationTypes = [...new Set(
        notifications.map(n => n.notification.notification_type)
    )];

    // Check if we're on client side and have auth token
    useEffect(() => {
        setIsClient(true);
        const token = getToken();
        if (!token) {
            setAuthError(true);
            setLoading(false);
        }
    }, []);

    // Fetch notifications
    const fetchNotifications = useCallback(async () => {
        // Don't fetch if we're on server side or don't have token
        if (!isClient) return;

        const token = getToken();
        if (!token) {
            setAuthError(true);
            setLoading(false);
            return;
        }

        setLoading(true);
        setAuthError(false);

        try {
            const data = await notificationAPI.getUserNotifications();
            setNotifications(data);
        } catch (error) {
            console.error('Error fetching notifications:', error);
            if (error.message.includes('authentication')) {
                setAuthError(true);
            }
        } finally {
            setLoading(false);
        }
    }, [isClient]);

    // Filter notifications
    useEffect(() => {
        let filtered = [...notifications];

        // Filter by status
        if (filters.status === 'read') {
            filtered = filtered.filter(n => n.read);
        } else if (filters.status === 'unread') {
            filtered = filtered.filter(n => !n.read);
        }

        // Filter by type
        if (filters.type) {
            filtered = filtered.filter(n => n.notification.notification_type === filters.type);
        }

        // Filter by search
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            filtered = filtered.filter(n =>
                n.notification.title.toLowerCase().includes(searchLower) ||
                n.notification.description.toLowerCase().includes(searchLower)
            );
        }

        setFilteredNotifications(filtered);
        setCurrentPage(1); // Reset to first page when filters change
    }, [notifications, filters]);

    // Handle filter changes
    const handleFilterChange = useCallback((filterType, value) => {
        setFilters(prev => ({
            ...prev,
            [filterType]: value
        }));
    }, []);

    // Handle marking as read
    const handleMarkAsRead = useCallback(async (notificationIds) => {
        // Filter out already read notifications
        const unreadIds = notificationIds.filter(id => {
            const notification = notifications.find(n => n.id === id);
            return notification && !notification.read;
        });

        if (unreadIds.length === 0) {
            return; // No unread notifications to mark
        }

        try {
            await notificationAPI.markAsRead(unreadIds);

            // Update local state
            setNotifications(prev =>
                prev.map(notification =>
                    unreadIds.includes(notification.id)
                        ? { ...notification, read: true, read_at: new Date().toISOString() }
                        : notification
                )
            );
        } catch (error) {
            console.error('Error marking notifications as read:', error);
            throw error;
        }
    }, [notifications]);

    // Handle mark all as read
    const handleMarkAllAsRead = useCallback(async () => {
        // Only proceed if there are unread notifications
        const hasUnreadNotifications = notifications.some(n => !n.read);

        if (!hasUnreadNotifications) {
            return; // No unread notifications to mark
        }

        try {
            await notificationAPI.markAsRead([], true);

            // Update local state
            setNotifications(prev =>
                prev.map(notification => ({
                    ...notification,
                    read: true,
                    read_at: new Date().toISOString()
                }))
            );
            setSelectedNotifications(new Set());
        } catch (error) {
            console.error('Error marking all notifications as read:', error);
        }
    }, [notifications]);

    // Handle notification selection
    const handleNotificationSelect = useCallback((id) => {
        setSelectedNotifications(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
                newSet.delete(id);
            } else {
                newSet.add(id);
            }
            return newSet;
        });
    }, []);

    // Handle select all
    const handleSelectAll = useCallback(() => {
        const allCurrentIds = currentNotifications.map(n => n.id);
        const allSelected = allCurrentIds.every(id => selectedNotifications.has(id));

        if (allSelected) {
            // Deselect all current
            setSelectedNotifications(prev => {
                const newSet = new Set(prev);
                allCurrentIds.forEach(id => newSet.delete(id));
                return newSet;
            });
        } else {
            // Select all current
            setSelectedNotifications(prev => {
                const newSet = new Set(prev);
                allCurrentIds.forEach(id => newSet.add(id));
                return newSet;
            });
        }
    }, [currentNotifications, selectedNotifications]);

    // Clear selection
    const handleClearSelection = useCallback(() => {
        setSelectedNotifications(new Set());
    }, []);

    // Load notifications when client is ready
    useEffect(() => {
        if (isClient) {
            fetchNotifications();
        }
    }, [isClient, fetchNotifications]);

    // Show loading if we're not on client side yet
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

    // Show auth error if no token
    if (authError) {
        return (
            <Container fluid className="py-4">
                <Alert variant="danger">
                    <Alert.Heading>Authentication Required</Alert.Heading>
                    <p>Please log in to view your notifications.</p>
                    <Button variant="primary" href="/login">
                        Go to Login
                    </Button>
                </Alert>
            </Container>
        );
    }

    const unreadCount = notifications.filter(n => !n.read).length;
    const allCurrentSelected = currentNotifications.length > 0 &&
        currentNotifications.every(n => selectedNotifications.has(n.id));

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
                                {unreadCount > 0 && (
                                    <Badge bg="primary" className="ms-2">
                                        {unreadCount} unread
                                    </Badge>
                                )}
                            </p>
                        </div>
                        <div className="d-flex gap-2">
                            <Button
                                variant="outline-primary"
                                onClick={fetchNotifications}
                                disabled={loading}
                            >
                                <IconifyIcon icon="ri:refresh-line" className="me-1" />
                                Refresh
                            </Button>
                            {unreadCount > 0 && (
                                <Button
                                    variant="primary"
                                    onClick={handleMarkAllAsRead}
                                >
                                    <IconifyIcon icon="ri:check-double-line" className="me-1" />
                                    Mark All Read
                                </Button>
                            )}
                        </div>
                    </div>
                </Col>
            </Row>

            {/* Filters */}
            <NotificationFilters
                filters={filters}
                onFilterChange={handleFilterChange}
                notificationTypes={notificationTypes}
            />

            {/* Bulk Actions */}
            <BulkActions
                selectedNotifications={[...selectedNotifications]}
                onMarkAsRead={handleMarkAsRead}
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
            ) : filteredNotifications.length === 0 ? (
                <Card>
                    <Card.Body className="text-center py-5">
                        <IconifyIcon icon="ri:notification-off-line" className="fs-1 text-muted mb-3" />
                        <h5>No notifications found</h5>
                        <p className="text-muted">
                            {filters.status || filters.type || filters.search
                                ? 'Try adjusting your filters'
                                : 'You have no notifications yet'
                            }
                        </p>
                    </Card.Body>
                </Card>
            ) : (
                <>
                    {/* Select All */}
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <Form.Check
                            type="checkbox"
                            label={`Select all on this page (${currentNotifications.length})`}
                            checked={allCurrentSelected}
                            onChange={handleSelectAll}
                        />
                        <small className="text-muted">
                            Showing {currentNotifications.length} of {filteredNotifications.length} notifications
                        </small>
                    </div>

                    {/* Notifications List */}
                    {currentNotifications.map((notification) => (
                        <NotificationCard
                            key={notification.id}
                            userNotification={notification}
                            onMarkAsRead={handleMarkAsRead}
                            onSelect={handleNotificationSelect}
                            isSelected={selectedNotifications.has(notification.id)}
                        />
                    ))}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="d-flex justify-content-center mt-4">
                            <Pagination>
                                <Pagination.First
                                    onClick={() => setCurrentPage(1)}
                                    disabled={currentPage === 1}
                                />
                                <Pagination.Prev
                                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                    disabled={currentPage === 1}
                                />

                                {[...Array(totalPages)].map((_, idx) => {
                                    const page = idx + 1;
                                    if (
                                        page === 1 ||
                                        page === totalPages ||
                                        (page >= currentPage - 2 && page <= currentPage + 2)
                                    ) {
                                        return (
                                            <Pagination.Item
                                                key={page}
                                                active={page === currentPage}
                                                onClick={() => setCurrentPage(page)}
                                            >
                                                {page}
                                            </Pagination.Item>
                                        );
                                    } else if (
                                        page === currentPage - 3 ||
                                        page === currentPage + 3
                                    ) {
                                        return <Pagination.Ellipsis key={page} />;
                                    }
                                    return null;
                                })}

                                <Pagination.Next
                                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                    disabled={currentPage === totalPages}
                                />
                                <Pagination.Last
                                    onClick={() => setCurrentPage(totalPages)}
                                    disabled={currentPage === totalPages}
                                />
                            </Pagination>
                        </div>
                    )}
                </>
            )}

            {/* Custom Styles */}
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
        
        .cursor-pointer {
          cursor: pointer;
        }
        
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