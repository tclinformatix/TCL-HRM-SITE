'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Container, Row, Col, Card, Badge, Form, Pagination, Spinner, Alert, Modal } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { useAppNotifications } from '@/context/AppNotificationContext';
import { useNotificationContext } from '@/context/useNotificationContext';
import { getAbsoluteUrl } from '@/utils/url';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const getToken = () => {
    if (typeof window !== 'undefined') {
        return secureTokenManager.getToken('access_token');
    }
    return null;
};

const notificationAPI = {
    fetchNotifications: async ({
        page = 1,
        page_size = 20,
        search = '',
        start_date = '',
        end_date = '',
        unread_only = false,
        unread_first = true,
    }) => {
        if (!getToken()) throw new Error('No authentication token found');
        const params = new URLSearchParams();
        params.append('page', page);
        params.append('page_size', page_size);
        if (search) params.append('search', search);
        if (start_date) params.append('start_date', start_date);
        if (end_date) params.append('end_date', end_date);
        if (unread_only) params.append('unread_only', 'true');
        if (unread_first) params.append('unread_first', 'true');

        const endpoint = unread_only
            ? `${BaseURL}/api/service_notification/notification/fetch-user-unread-notifications/?${params.toString()}`
            : `${BaseURL}/api/service_notification/notification/fetch-user-notifications/?${params.toString()}`;

        const response = await fetch(endpoint, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${getToken()}`,
                'Content-Type': 'application/json',
            },
        });
        if (!response.ok) throw new Error('Failed to fetch notifications');
        return await response.json();
    },

    markAsRead: async (notificationIds, markAll = false) => {
        if (!getToken()) throw new Error('No authentication token found');
        const formData = new FormData();
        if (markAll) {
            formData.append('mark_all', 'true');
            formData.append('notification_ids', []);
        } else {
            notificationIds.forEach((id) => formData.append('notification_ids', id));
        }
        const response = await fetch(`${BaseURL}/api/service_notification/notification/mark-as-read/`, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${getToken()}` },
            body: formData,
        });
        if (!response.ok) throw new Error('Failed to mark notifications as read');
        return await response.json();
    },
};

const getNotificationConfig = (type = '', title = '') => {
    const lowerTitle = (title || '').toLowerCase();
    let resolvedType = type;

    if (lowerTitle.includes('approved') || lowerTitle.includes('success')) {
        resolvedType = 'success';
    } else if (lowerTitle.includes('rejected') || lowerTitle.includes('denied') || lowerTitle.includes('failed')) {
        resolvedType = 'error';
    } else if (lowerTitle.includes('warning') || lowerTitle.includes('pending')) {
        resolvedType = 'warning';
    }

    const configs = {
        info: { icon: 'ri:information-line', color: 'info', bg: '#eff6ff', textColor: '#3b82f6', label: 'Info' },
        success: { icon: 'ri:check-line', color: 'success', bg: '#f0fdf4', textColor: '#22c55e', label: 'Success' },
        warning: { icon: 'ri:alert-line', color: 'warning', bg: '#fffbeb', textColor: '#f59e0b', label: 'Warning' },
        error: { icon: 'ri:error-warning-line', color: 'danger', bg: '#fef2f2', textColor: '#ef4444', label: 'Alert' },
        announcement: { icon: 'ri:megaphone-line', color: 'primary', bg: '#f5f3ff', textColor: '#8b5cf6', label: 'Announcement' },
        reminder: { icon: 'ri:time-line', color: 'secondary', bg: '#f8fafc', textColor: '#64748b', label: 'Reminder' },
        alert: { icon: 'ri:alarm-warning-line', color: 'danger', bg: '#fef2f2', textColor: '#dc2626', label: 'Alert' },
        system: { icon: 'ri:settings-3-line', color: 'dark', bg: '#f8fafc', textColor: '#64748b', label: 'System' },
    };
    return configs[resolvedType] || configs.info;
};

const formatValidDate = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

const NotificationCard = ({ userNotification, onMarkAsRead, onSelect, isSelected }) => {
    const { notification, read, time_ago, id, read_at } = userNotification;
    const config = getNotificationConfig(notification.notification_type, notification.title);
    const { showNotification } = useNotificationContext();
    const formattedReadDate = formatValidDate(read_at);

    const handleDownloadLink = async (url) => {
        try {
            const fullUrl = url.startsWith('http') ? url : `${BaseURL}${url.startsWith('/') ? '' : '/'}${url}`;
            const response = await fetch(fullUrl, {
                headers: { Authorization: `Bearer ${getToken()}` },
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
            try {
                await onMarkAsRead([id]);
            } catch (err) {
                console.error(err);
            }
        }
        if (!notification.link) return;

        if (notification.link.includes('download-temp')) {
            e.preventDefault();
            await handleDownloadLink(notification.link);
        }
    };

    const handleMarkAsReadBtn = async (e) => {
        e.stopPropagation();
        if (!read) {
            try {
                await onMarkAsRead([id]);
            } catch (err) {
                console.error(err);
            }
        }
    };

    return (
        <Card className={`mb-3 notification-card ${!read ? 'unread-notification' : 'read-notification'}`}>
            <Card.Body className="p-3">
                <div className="d-flex align-items-start gap-3">
                    <div className="pt-1">
                        <Form.Check
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                                e.stopPropagation();
                                onSelect(id);
                            }}
                            className="cursor-pointer"
                        />
                    </div>

                    <div
                        className="notification-icon-wrap flex-shrink-0"
                        style={{
                            backgroundColor: config.bg,
                            color: config.textColor,
                        }}
                    >
                        <IconifyIcon icon={config.icon} className="fs-18" />
                    </div>

                    <div className="flex-grow-1 min-w-0">
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                            <div className="d-flex flex-wrap align-items-center gap-2">
                                <Badge
                                    bg="light"
                                    className="text-uppercase border px-2 py-1"
                                    style={{ color: config.textColor, borderColor: `${config.textColor}33`, fontSize: '10px' }}
                                >
                                    {config.label}
                                </Badge>
                                {notification.company_name && (
                                    <span className="badge bg-light text-secondary border fw-medium px-2 py-1" style={{ fontSize: '10px' }}>
                                        {notification.company_name}
                                    </span>
                                )}
                                {!read && (
                                    <Badge bg="primary" className="rounded-pill px-2 py-1" style={{ fontSize: '10px' }}>
                                        New
                                    </Badge>
                                )}
                            </div>
                            <small className="text-muted d-inline-flex align-items-center gap-1">
                                <IconifyIcon icon="solar:clock-circle-broken" className="fs-13" />
                                {time_ago} ago
                            </small>
                        </div>

                        <h6 className={`mb-1 notification-title ${!read ? 'fw-bold text-dark' : 'text-secondary'}`}>
                            {notification.link ? (
                                <a
                                    href={getAbsoluteUrl(notification.link)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={handleCardClick}
                                    className="text-decoration-none text-primary d-inline-flex align-items-center gap-1"
                                >
                                    {notification.title}
                                    <IconifyIcon icon="ri:arrow-right-up-line" className="fs-14" />
                                </a>
                            ) : (
                                notification.title
                            )}
                        </h6>

                        {notification.description && (
                            <p className="text-muted mb-2 notification-description" style={{ fontSize: '13px', lineHeight: '1.45' }}>
                                {notification.description}
                            </p>
                        )}

                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2 pt-1 border-top border-light">
                            <div className="d-flex align-items-center gap-3" style={{ fontSize: '12px' }}>
                                {notification.created_by_name && (
                                    <span className="text-muted d-inline-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:user-broken" className="fs-14" />
                                        {notification.created_by_name}
                                    </span>
                                )}
                                {formattedReadDate && (
                                    <span className="text-success d-inline-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:check-circle-broken" className="fs-14" />
                                        Read on {formattedReadDate}
                                    </span>
                                )}
                            </div>

                            {!read && (
                                <AppButton
                                    variant="outline-primary"
                                    size="sm"
                                    onClick={handleMarkAsReadBtn}
                                    className="py-1 px-2"
                                    style={{ fontSize: '11.5px' }}
                                >
                                    <IconifyIcon icon="solar:check-read-broken" className="me-1" />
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

    const unreadSelected = selectedNotifications.filter((id) => {
        const n = notifications.find((item) => item.id === id);
        return n && !n.read;
    });

    const handleBulkMarkAsRead = async () => {
        if (unreadSelected.length === 0) {
            setShowConfirm(false);
            return;
        }
        try {
            await onMarkAsRead(unreadSelected);
            onClearSelection();
            setShowConfirm(false);
        } catch (e) {
            console.error(e);
        }
    };

    if (totalSelected === 0) return null;

    return (
        <>
            <Alert variant="primary" className="d-flex flex-wrap justify-content-between align-items-center gap-2 py-2 px-3 mb-3 border-0 shadow-sm rounded-3">
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:checklist-minimalistic-broken" className="fs-18" />
                    <span className="fw-medium">
                        {totalSelected} notification{totalSelected > 1 ? 's' : ''} selected
                        {unreadSelected.length !== totalSelected && (
                            <small className="opacity-75 ms-1">({unreadSelected.length} unread)</small>
                        )}
                    </span>
                </div>
                <div className="d-flex gap-2">
                    {unreadSelected.length > 0 && (
                        <AppButton variant="primary" size="sm" onClick={() => setShowConfirm(true)}>
                            <IconifyIcon icon="solar:check-read-broken" className="me-1" />
                            Mark as Read ({unreadSelected.length})
                        </AppButton>
                    )}
                    <AppButton variant="outline-secondary" size="sm" onClick={onClearSelection}>
                        Clear Selection
                    </AppButton>
                </div>
            </Alert>

            <Modal show={showConfirm} onHide={() => setShowConfirm(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="fs-16">Confirm Action</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    Are you sure you want to mark <strong>{unreadSelected.length}</strong> unread notification{unreadSelected.length > 1 ? 's' : ''} as read?
                    {totalSelected !== unreadSelected.length && (
                        <p className="text-muted mt-2 mb-0" style={{ fontSize: '13px' }}>
                            Note: {totalSelected - unreadSelected.length} already read notification{totalSelected - unreadSelected.length > 1 ? 's' : ''} will remain unchanged.
                        </p>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <AppButton variant="secondary" onClick={() => setShowConfirm(false)}>
                        Cancel
                    </AppButton>
                    <AppButton variant="primary" onClick={handleBulkMarkAsRead} disabled={unreadSelected.length === 0}>
                        Mark as Read ({unreadSelected.length})
                    </AppButton>
                </Modal.Footer>
            </Modal>
        </>
    );
};

const AllNotificationsPage = () => {
    const { fetchNotificationsWS, markAsRead } = useAppNotifications();

    const [notifications, setNotifications] = useState([]);
    const [pagination, setPagination] = useState({ count: 0, total_pages: 1, current_page: 1, page_size: 20 });
    const [loading, setLoading] = useState(true);
    const [selectedNotifications, setSelectedNotifications] = useState(new Set());
    const [currentPage, setCurrentPage] = useState(1);
    const [isClient, setIsClient] = useState(false);
    const [authError, setAuthError] = useState(false);

    // Filter states
    const [searchFilter, setSearchFilter] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [unreadOnly, setUnreadOnly] = useState(false);
    const [unreadFirst, setUnreadFirst] = useState(true);
    const [pageSize, setPageSize] = useState(20);

    const today = useMemo(() => new Date().toISOString().split('T')[0], []);

    useEffect(() => {
        setIsClient(true);
        if (!getToken()) {
            setAuthError(true);
            setLoading(false);
        }
    }, []);

    const fetchNotificationsData = useCallback(
        async (page = 1) => {
            if (!getToken()) {
                setAuthError(true);
                setLoading(false);
                return;
            }

            setLoading(true);
            setAuthError(false);
            try {
                const params = {
                    page,
                    page_size: pageSize,
                    search: searchFilter.trim(),
                    start_date: startDate || null,
                    end_date: endDate || null,
                    unread_only: unreadOnly,
                    unread_first: unreadFirst,
                };

                // Also notify WS for synchronized backend state
                fetchNotificationsWS(params);

                const data = await notificationAPI.fetchNotifications(params);
                setNotifications(data.results ?? []);
                setPagination({
                    count: data.count || 0,
                    total_pages: data.total_pages || Math.ceil((data.count || 1) / pageSize) || 1,
                    current_page: data.current_page || page,
                    page_size: data.page_size || pageSize,
                });
            } catch (error) {
                console.error('Error fetching notifications:', error);
                if (error.message && error.message.includes('authentication')) {
                    setAuthError(true);
                }
            } finally {
                setLoading(false);
            }
        },
        [pageSize, searchFilter, startDate, endDate, unreadOnly, unreadFirst, fetchNotificationsWS],
    );

    useEffect(() => {
        if (!isClient) return;
        fetchNotificationsData(currentPage);
    }, [isClient, currentPage, fetchNotificationsData]);

    const handleResetFilters = () => {
        setSearchFilter('');
        setStartDate('');
        setEndDate('');
        setUnreadOnly(false);
        setUnreadFirst(true);
        setPageSize(20);
        setCurrentPage(1);
        setSelectedNotifications(new Set());
    };

    const handleRemoveFilter = (key) => {
        if (key === 'search') setSearchFilter('');
        if (key === 'start_date') setStartDate('');
        if (key === 'end_date') setEndDate('');
        if (key === 'unread_only') setUnreadOnly(false);
        if (key === 'unread_first') setUnreadFirst(false);
        if (key === 'page_size') setPageSize(20);
        setCurrentPage(1);
    };

    const appliedFilters = useMemo(() => {
        const filters = [];
        if (searchFilter.trim()) {
            filters.push({ key: 'search', label: 'Search', value: searchFilter });
        }
        if (startDate) {
            filters.push({ key: 'start_date', label: 'Start Date', value: startDate });
        }
        if (endDate) {
            filters.push({ key: 'end_date', label: 'End Date', value: endDate });
        }
        if (unreadOnly) {
            filters.push({ key: 'unread_only', label: 'Status', value: 'Unread Only' });
        }
        if (!unreadFirst) {
            filters.push({ key: 'unread_first', label: 'Sorting', value: 'Normal' });
        }
        if (pageSize !== 20) {
            filters.push({ key: 'page_size', label: 'Per Page', value: `${pageSize}` });
        }
        return filters;
    }, [searchFilter, startDate, endDate, unreadOnly, unreadFirst, pageSize]);

    const handleMarkAsReadLocal = useCallback(
        async (notificationIds) => {
            const unreadIds = notificationIds.filter((id) => {
                const n = notifications.find((item) => item.id === id);
                return n && !n.read;
            });
            if (unreadIds.length === 0) return;

            try {
                await markAsRead(unreadIds);
                setNotifications((prev) =>
                    prev.map((n) =>
                        unreadIds.includes(n.id) ? { ...n, read: true, read_at: new Date().toISOString() } : n,
                    ),
                );
            } catch (error) {
                console.error('Error marking notifications as read:', error);
            }
        },
        [notifications, markAsRead],
    );

    const handleMarkAllAsReadLocal = useCallback(async () => {
        const hasUnread = notifications.some((n) => !n.read);
        if (!hasUnread) return;
        try {
            await markAsRead([], true);
            setNotifications((prev) =>
                prev.map((n) => ({ ...n, read: true, read_at: new Date().toISOString() })),
            );
            setSelectedNotifications(new Set());
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    }, [notifications, markAsRead]);

    const handleNotificationSelect = useCallback((id) => {
        setSelectedNotifications((prev) => {
            const newSet = new Set(prev);
            newSet.has(id) ? newSet.delete(id) : newSet.add(id);
            return newSet;
        });
    }, []);

    const handleSelectAll = useCallback(() => {
        const allIds = notifications.map((n) => n.id);
        const allSelected = allIds.every((id) => selectedNotifications.has(id));
        setSelectedNotifications((prev) => {
            const newSet = new Set(prev);
            allIds.forEach((id) => (allSelected ? newSet.delete(id) : newSet.add(id)));
            return newSet;
        });
    }, [notifications, selectedNotifications]);

    const handleClearSelection = useCallback(() => setSelectedNotifications(new Set()), []);

    const handlePageChange = (page) => {
        setCurrentPage(page);
        setSelectedNotifications(new Set());
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (!isClient) {
        return (
            <Container fluid className="py-4">
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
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
                    <AppButton variant="primary" href="/login">
                        Go to Login
                    </AppButton>
                </Alert>
            </Container>
        );
    }

    const unreadCount = notifications.filter((n) => !n.read).length;
    const allCurrentSelected = notifications.length > 0 && notifications.every((n) => selectedNotifications.has(n.id));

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
                    </Pagination.Item>,
                );
            } else if (p === currentPage - 3 || p === currentPage + 3) {
                pages.push(<Pagination.Ellipsis key={`ellipsis-${p}`} disabled />);
            }
        }
        return (
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-4 pt-2 border-top">
                <small className="text-muted">
                    Showing {(currentPage - 1) * pagination.page_size + 1} - {Math.min(currentPage * pagination.page_size, pagination.count)} of {pagination.count} items
                </small>
                <Pagination className="mb-0">
                    <Pagination.First onClick={() => handlePageChange(1)} disabled={currentPage === 1} />
                    <Pagination.Prev onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} />
                    {pages}
                    <Pagination.Next onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === pagination.total_pages} />
                    <Pagination.Last onClick={() => handlePageChange(pagination.total_pages)} disabled={currentPage === pagination.total_pages} />
                </Pagination>
            </div>
        );
    };

    return (
        <Container fluid className="py-3">
            {/* Page Header */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                <div>
                    <h4 className="mb-1 text-dark fw-bold d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:bell-bing-broken" className="text-primary fs-22" />
                        All Notifications
                    </h4>
                    <p className="text-muted mb-0" style={{ fontSize: '13px' }}>
                        Manage, filter, and review all your real-time and historical notifications
                        {unreadCount > 0 && (
                            <Badge bg="primary" pill className="ms-2">
                                {unreadCount} on this page
                            </Badge>
                        )}
                    </p>
                </div>

                <div className="d-flex align-items-center gap-2">
                    <AppButton
                        variant="outline-primary"
                        size="sm"
                        onClick={() => fetchNotificationsData(currentPage)}
                        disabled={loading}
                    >
                        <IconifyIcon icon="solar:restart-broken" className="me-1" />
                        Refresh
                    </AppButton>
                    {notifications.some((n) => !n.read) && (
                        <AppButton variant="primary" size="sm" onClick={handleMarkAllAsReadLocal}>
                            <IconifyIcon icon="solar:check-read-broken" className="me-1" />
                            Mark All Read
                        </AppButton>
                    )}
                </div>
            </div>

            {/* Global Filter Container */}
            <FilterContainer
                activeFilterCount={appliedFilters.length}
                appliedFilters={appliedFilters}
                onRemoveFilter={handleRemoveFilter}
            >
                <Row className="g-2 align-items-end">
                    {/* Search Field */}
                    <Col xs={12} md={4} lg={3}>
                        <Form.Label className="form-label fs-12 mb-1">Search</Form.Label>
                        <div className="position-relative">
                            <Form.Control
                                type="text"
                                size="sm"
                                placeholder="Search title, description..."
                                value={searchFilter}
                                onChange={(e) => {
                                    setSearchFilter(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </div>
                    </Col>

                    {/* Start Date */}
                    <Col xs={12} sm={6} md={3} lg={2}>
                        <UniversalDatePicker
                            label="Start Date"
                            value={startDate}
                            onChange={(e) => {
                                setStartDate(e.target.value);
                                setCurrentPage(1);
                            }}
                            max={endDate || today}
                            size="sm"
                        />
                    </Col>

                    {/* End Date */}
                    <Col xs={12} sm={6} md={3} lg={2}>
                        <UniversalDatePicker
                            label="End Date"
                            value={endDate}
                            onChange={(e) => {
                                setEndDate(e.target.value);
                                setCurrentPage(1);
                            }}
                            min={startDate}
                            max={today}
                            size="sm"
                        />
                    </Col>

                    {/* Status Dropdown */}
                    <Col xs={12} sm={6} md={3} lg={2}>
                        <UniversalSearchableDropdown
                            label="Status"
                            size="sm"
                            isClearable={false}
                            showIcon={false}
                            searchable={false}
                            options={[
                                { value: 'all', label: 'All Notifications' },
                                { value: 'unread', label: 'Unread Only' },
                            ]}
                            value={unreadOnly ? 'unread' : 'all'}
                            onChange={(e) => {
                                setUnreadOnly(e.target.value === 'unread');
                                setCurrentPage(1);
                            }}
                            placeholder="Select status..."
                        />
                    </Col>

                    {/* Unread First Toggle */}
                    <Col xs={12} sm={6} md={3} lg={2} xl={1}>
                        <UniversalSearchableDropdown
                            label="Order"
                            size="sm"
                            isClearable={false}
                            showIcon={false}
                            searchable={false}
                            options={[
                                { value: 'true', label: 'Unread First' },
                                { value: 'false', label: 'Date Order' },
                            ]}
                            value={unreadFirst ? 'true' : 'false'}
                            onChange={(e) => {
                                setUnreadFirst(e.target.value === 'true');
                                setCurrentPage(1);
                            }}
                            placeholder="Select order..."
                        />
                    </Col>

                    {/* Page Size */}
                    <Col xs={12} sm={6} md={2} lg={1}>
                        <UniversalSearchableDropdown
                            label="Show"
                            size="sm"
                            isClearable={false}
                            showIcon={false}
                            searchable={false}
                            options={[
                                { value: 10, label: '10' },
                                { value: 20, label: '20' },
                                { value: 50, label: '50' },
                                { value: 100, label: '100' },
                            ]}
                            value={pageSize}
                            onChange={(e) => {
                                setPageSize(Number(e.target.value));
                                setCurrentPage(1);
                            }}
                            placeholder="Page size"
                        />
                    </Col>

                    {/* Action Buttons */}
                    <Col xs={12} lg={1} className="d-flex justify-content-end">
                        <FilterActionButtons
                            showReset={appliedFilters.length > 0}
                            onReset={handleResetFilters}
                            resetLabel="Reset"
                        />
                    </Col>
                </Row>
            </FilterContainer>

            {/* Bulk Actions Bar */}
            <BulkActions
                selectedNotifications={[...selectedNotifications]}
                onMarkAsRead={handleMarkAsReadLocal}
                onClearSelection={handleClearSelection}
                totalSelected={selectedNotifications.size}
                notifications={notifications}
            />

            {/* Content List */}
            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-3 text-muted">Loading notifications...</p>
                </div>
            ) : notifications.length === 0 ? (
                <Card className="border shadow-none rounded-3">
                    <Card.Body className="text-center py-5">
                        <div className="avatar-lg bg-light rounded-circle mx-auto d-flex align-items-center justify-content-center mb-3">
                            <IconifyIcon icon="solar:bell-off-broken" className="fs-32 text-muted" />
                        </div>
                        <h5 className="fw-semibold text-dark mb-1">No notifications found</h5>
                        <p className="text-muted mb-3" style={{ fontSize: '13px' }}>
                            {appliedFilters.length > 0
                                ? 'No notifications match your filter criteria. Try resetting or refining your filters.'
                                : unreadOnly
                                  ? 'You have no unread notifications.'
                                  : 'Notifications will appear here as they arrive.'}
                        </p>
                        {appliedFilters.length > 0 && (
                            <AppButton variant="outline-primary" size="sm" onClick={handleResetFilters}>
                                <IconifyIcon icon="solar:restart-broken" className="me-1" />
                                Reset Filters
                            </AppButton>
                        )}
                    </Card.Body>
                </Card>
            ) : (
                <>
                    <div className="d-flex justify-content-between align-items-center mb-2 px-1">
                        <Form.Check
                            type="checkbox"
                            label={`Select all on this page (${notifications.length})`}
                            checked={allCurrentSelected}
                            onChange={handleSelectAll}
                            className="cursor-pointer fw-medium"
                            style={{ fontSize: '13px' }}
                        />
                        <small className="text-muted">
                            Total: <strong className="text-dark">{pagination.count}</strong> notifications
                        </small>
                    </div>

                    {notifications.map((notification) => (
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
                    border: 1px solid rgba(0, 0, 0, 0.08);
                    border-radius: 12px;
                    overflow: hidden;
                }
                .notification-card:hover {
                    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.05);
                    transform: translateY(-1px);
                }
                .unread-notification {
                    border-left: 4px solid var(--bs-primary, #604ae3) !important;
                    background-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.015);
                }
                .read-notification {
                    border-left: 4px solid transparent;
                    opacity: 0.92;
                }
                .notification-icon-wrap {
                    width: 38px;
                    height: 38px;
                    border-radius: 10px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .notification-title {
                    font-size: 14px;
                    letter-spacing: -0.01em;
                }
                .notification-description {
                    color: #64748b;
                }
                .cursor-pointer {
                    cursor: pointer;
                }
            `}</style>
        </Container>
    );
};

export default AllNotificationsPage;
