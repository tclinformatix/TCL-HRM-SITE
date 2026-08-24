'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Container, Badge, Modal } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { useAppNotifications } from '@/context/AppNotificationContext';
import { useNotificationContext } from '@/context/useNotificationContext';
import { getAbsoluteUrl } from '@/utils/url';
import NotificationFilters from './components/NotificationFilters';
import SmartTableSection from '@/components/table/SmartTableSection';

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
        if (start_date) {
            params.append('start_date', start_date);
            params.append('date_from', start_date);
            params.append('from_date', start_date);
            params.append('created_at__gte', start_date);
        }
        if (end_date) {
            params.append('end_date', end_date);
            params.append('date_to', end_date);
            params.append('to_date', end_date);
            params.append('created_at__lte', end_date);
        }
        if (unread_only) {
            params.append('unread_only', 'true');
            params.append('read', 'false');
        }
        if (unread_first) {
            params.append('unread_first', 'true');
        }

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

const getItemDate = (row) => {
    if (!row) return null;
    return (
        row.created_at ||
        row.created_on ||
        row.timestamp ||
        row.date ||
        row.notification?.created_at ||
        row.notification?.created_at_formatted ||
        row.notification?.created_on ||
        row.notification?.timestamp ||
        row.notification?.date ||
        null
    );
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
        info: { icon: 'solar:info-circle-broken', color: 'info', bg: 'rgba(59, 130, 246, 0.1)', textColor: '#3b82f6', label: 'Info' },
        success: { icon: 'solar:check-circle-broken', color: 'success', bg: 'rgba(34, 197, 94, 0.1)', textColor: '#22c55e', label: 'Success' },
        warning: { icon: 'solar:danger-triangle-broken', color: 'warning', bg: 'rgba(245, 158, 11, 0.1)', textColor: '#f59e0b', label: 'Warning' },
        error: { icon: 'solar:close-circle-broken', color: 'danger', bg: 'rgba(239, 68, 68, 0.1)', textColor: '#ef4444', label: 'Alert' },
        announcement: { icon: 'solar:megaphone-broken', color: 'primary', bg: 'rgba(139, 92, 246, 0.1)', textColor: '#8b5cf6', label: 'Announcement' },
        reminder: { icon: 'solar:clock-circle-broken', color: 'secondary', bg: 'rgba(100, 116, 139, 0.1)', textColor: '#64748b', label: 'Reminder' },
        alert: { icon: 'solar:bell-broken', color: 'danger', bg: 'rgba(220, 38, 38, 0.1)', textColor: '#dc2626', label: 'Alert' },
        system: { icon: 'solar:settings-broken', color: 'dark', bg: 'rgba(71, 85, 105, 0.1)', textColor: '#475569', label: 'System' },
    };
    return configs[resolvedType] || configs.info;
};

const parseDateToTimestamp = (dateStr) => {
    if (!dateStr) return null;
    if (typeof dateStr !== 'string') {
        const d = new Date(dateStr);
        return isNaN(d.getTime()) ? null : d.getTime();
    }

    // Check for DD/MM/YYYY or DD-MM-YYYY format
    const dmyMatch = dateStr.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (dmyMatch) {
        const day = parseInt(dmyMatch[1], 10);
        const month = parseInt(dmyMatch[2], 10) - 1;
        const year = parseInt(dmyMatch[3], 10);
        const d = new Date(year, month, day);
        return isNaN(d.getTime()) ? null : d.getTime();
    }

    // Check standard ISO / string date
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
        return d.getTime();
    }
    return null;
};

const formatValidDateTime = (dateStr) => {
    if (!dateStr) return null;
    const ts = parseDateToTimestamp(dateStr);
    if (!ts) {
        if (typeof dateStr === 'string' && /\d{4}/.test(dateStr)) {
            return { date: dateStr, time: '', full: dateStr };
        }
        return null;
    }
    const d = new Date(ts);
    const dateFormatted = d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
    const timeFormatted = d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    });
    return { date: dateFormatted, time: timeFormatted, full: `${dateFormatted} ${timeFormatted}` };
};

const AllNotificationsPage = () => {
    const { fetchNotificationsWS, markAsRead } = useAppNotifications();
    const { showNotification } = useNotificationContext();

    const [notifications, setNotifications] = useState([]);
    const [pagination, setPagination] = useState({ count: 0, total_pages: 1, current_page: 1, page_size: 20 });
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [isClient, setIsClient] = useState(false);
    const [authError, setAuthError] = useState(false);
    const [showMarkAllConfirm, setShowMarkAllConfirm] = useState(false);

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

                // Notify WebSocket
                fetchNotificationsWS({
                    action: 'fetch-notifications',
                    page,
                    page_size: pageSize,
                    search: searchFilter.trim(),
                    start_date: startDate || null,
                    end_date: endDate || null,
                    unread_only: unreadOnly,
                    unread_first: unreadFirst,
                });

                const data = await notificationAPI.fetchNotifications(params);
                const results = data.results ?? (Array.isArray(data) ? data : []);
                const totalRecords = typeof data.count === 'number' ? data.count : results.length;
                const totalPages = data.total_pages || Math.max(1, Math.ceil(totalRecords / pageSize));

                setNotifications(results);
                setPagination({
                    count: totalRecords,
                    total_pages: totalPages,
                    current_page: data.current_page || page,
                    page_size: pageSize,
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
        setStartDate('');
        setEndDate('');
        setUnreadOnly(false);
        setUnreadFirst(true);
        setCurrentPage(1);
    };

    const handleRemoveFilter = (key) => {
        if (key === 'start_date') setStartDate('');
        if (key === 'end_date') setEndDate('');
        if (key === 'unread_only') setUnreadOnly(false);
        if (key === 'unread_first') setUnreadFirst(false);
        setCurrentPage(1);
    };

    const appliedFilters = useMemo(() => {
        const filters = [];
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
        return filters;
    }, [startDate, endDate, unreadOnly, unreadFirst]);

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
            setShowMarkAllConfirm(false);
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    }, [notifications, markAsRead]);

    const handleRowActionClick = async (row) => {
        if (!row.read) {
            await handleMarkAsReadLocal([row.id]);
        }
        if (row.notification?.link) {
            if (row.notification.link.includes('download-temp')) {
                await handleDownloadLink(row.notification.link);
            } else {
                window.open(getAbsoluteUrl(row.notification.link), '_blank');
            }
        }
    };

    // Table Columns Configuration
    const columns = useMemo(
        () => [
            {
                key: 'status',
                label: 'Status',
                width: 90,
                align: 'center',
                render: (_, row) =>
                    !row.read ? (
                        <Badge bg="primary" className="rounded-pill px-2 py-1" style={{ fontSize: '11px' }}>
                            Unread
                        </Badge>
                    ) : (
                        <span className="text-muted fs-12 d-inline-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-14" />
                            Read
                        </span>
                    ),
            },
            {
                key: 'type',
                label: 'Type',
                width: 120,
                render: (_, row) => {
                    const config = getNotificationConfig(row.notification?.notification_type, row.notification?.title);
                    return (
                        <Badge
                            bg="light"
                            className="text-uppercase border px-2 py-1 d-inline-flex align-items-center gap-1 fw-medium"
                            style={{ color: config.textColor, borderColor: `${config.textColor}33`, fontSize: '11px' }}
                        >
                            <IconifyIcon icon={config.icon} className="fs-13" />
                            {config.label}
                        </Badge>
                    );
                },
            },
            {
                key: 'title',
                label: 'Notification',
                width: 380,
                render: (_, row) => {
                    const notif = row.notification || {};
                    return (
                        <div className="py-1">
                            <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                                {notif.company_name && (
                                    <span className="badge bg-light text-secondary border fw-medium px-2 py-0" style={{ fontSize: '10px' }}>
                                        {notif.company_name}
                                    </span>
                                )}
                                {notif.link ? (
                                    <a
                                        href={getAbsoluteUrl(notif.link)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleRowActionClick(row);
                                        }}
                                        className={`text-decoration-none ${!row.read ? 'fw-bold text-dark' : 'text-secondary'} d-inline-flex align-items-center gap-1`}
                                        style={{ fontSize: '13.5px' }}
                                    >
                                        {notif.title}
                                        <IconifyIcon icon="ri:arrow-right-up-line" className="fs-13 text-primary" />
                                    </a>
                                ) : (
                                    <span className={`${!row.read ? 'fw-bold text-dark' : 'text-secondary'}`} style={{ fontSize: '13.5px' }}>
                                        {notif.title}
                                    </span>
                                )}
                            </div>
                            {notif.description && (
                                <div className="text-muted text-truncate" style={{ fontSize: '12px', maxWidth: '420px' }}>
                                    {notif.description}
                                </div>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'created_by',
                label: 'Sender',
                width: 140,
                render: (_, row) =>
                    row.notification?.created_by_name ? (
                        <span className="text-secondary fs-12 d-inline-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:user-broken" className="fs-14 text-muted" />
                            {row.notification.created_by_name}
                        </span>
                    ) : (
                        <span className="text-muted fs-12">—</span>
                    ),
            },
            {
                key: 'created_at',
                label: 'Date & Time',
                width: 170,
                render: (_, row) => {
                    const rawDate = getItemDate(row);
                    const formatted = formatValidDateTime(rawDate);
                    const formattedRead = formatValidDateTime(row.read_at);

                    return (
                        <div className="fs-12">
                            {formatted ? (
                                <div>
                                    <div className="text-dark fw-medium d-inline-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:calendar-broken" className="fs-13 text-muted" />
                                        {formatted.date}
                                    </div>
                                    <div className="text-muted fs-11 d-flex align-items-center gap-1 mt-0">
                                        <IconifyIcon icon="solar:clock-circle-broken" className="fs-12 text-muted" />
                                        {formatted.time}
                                    </div>
                                </div>
                            ) : row.time_ago ? (
                                <div className="text-dark d-inline-flex align-items-center gap-1">
                                    <IconifyIcon icon="solar:clock-circle-broken" className="fs-13 text-muted" />
                                    {row.time_ago} ago
                                </div>
                            ) : (
                                <span className="text-muted">—</span>
                            )}
                            {formattedRead && (
                                <div className="text-success fs-10 mt-1 d-flex align-items-center gap-1" title={`Read: ${formattedRead.full}`}>
                                    <IconifyIcon icon="solar:check-read-broken" className="fs-11" />
                                    Read: {formattedRead.date}
                                </div>
                            )}
                        </div>
                    );
                },
            },
        ],
        [],
    );

    // Row Actions Configuration
    const actions = useMemo(
        () => [
            {
                key: 'mark_as_read',
                label: 'Mark as Read',
                icon: 'solar:check-read-broken',
                variant: 'soft-success',
                title: 'Mark as Read',
                visible: (row) => !row.read,
                onClick: (row) => handleMarkAsReadLocal([row.id]),
            },
            {
                key: 'open_link',
                label: 'Open',
                icon: 'solar:link-broken',
                variant: 'soft-primary',
                title: 'Open Link',
                visible: (row) => Boolean(row.notification?.link),
                onClick: (row) => handleRowActionClick(row),
            },
        ],
        [handleMarkAsReadLocal],
    );

    const unreadCount = notifications.filter((n) => !n.read).length;

    const headerActions = notifications.some((n) => !n.read) ? (
        <AppButton variant="primary" size="sm" onClick={() => setShowMarkAllConfirm(true)}>
            <IconifyIcon icon="solar:check-read-broken" className="me-1" />
            Mark All Read
        </AppButton>
    ) : null;

    return (
        <Container fluid className="py-3">
            {/* Filter Section */}
            <NotificationFilters
                startDate={startDate}
                endDate={endDate}
                unreadOnly={unreadOnly}
                unreadFirst={unreadFirst}
                onStartDateChange={(val) => {
                    setStartDate(val);
                    if (val && endDate && val > endDate) {
                        setEndDate('');
                    }
                    setCurrentPage(1);
                }}
                onEndDateChange={(val) => {
                    setEndDate(val);
                    setCurrentPage(1);
                }}
                onUnreadOnlyChange={(val) => {
                    setUnreadOnly(val);
                    setCurrentPage(1);
                }}
                onUnreadFirstChange={(val) => {
                    setUnreadFirst(val);
                    setCurrentPage(1);
                }}
                onResetFilters={handleResetFilters}
                onRefresh={() => fetchNotificationsData(currentPage)}
                onMarkAllRead={() => setShowMarkAllConfirm(true)}
                hasUnread={notifications.some((n) => !n.read)}
                loading={loading}
                appliedFilters={appliedFilters}
                onRemoveFilter={handleRemoveFilter}
            />

            {/* Smart Table Section */}
            <SmartTableSection
                title="All Notifications"
                titleIcon="solar:bell-bing-broken"
                data={notifications}
                columns={columns}
                actions={actions}
                tableLoading={loading}
                headerActions={headerActions}
                pagination={{
                    count: pagination.count,
                    totalRecords: pagination.count,
                    totalPage: pagination.total_pages || 1,
                    totalPages: pagination.total_pages || 1,
                    currentPage: currentPage,
                    previousPage: currentPage > 1,
                    nextPage: currentPage < (pagination.total_pages || 1),
                    pageSize: pageSize,
                }}
                pageSize={pageSize}
                onPageChange={(page) => {
                    setCurrentPage(page);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onPageSizeChange={(size) => {
                    setPageSize(size);
                    setCurrentPage(1);
                }}
                searchText={searchFilter}
                onSearchChange={(text) => {
                    setSearchFilter(text);
                    setCurrentPage(1);
                }}
                searchWidth={340}
                searchPlaceholder="Search by title, description..."
                emptyText={
                    appliedFilters.length > 0
                        ? 'No notifications match your filter criteria.'
                        : unreadOnly
                          ? 'You have no unread notifications.'
                          : 'No notifications available.'
                }
                bordered
                striped
            />

            {/* Confirm Mark All As Read Modal */}
            <Modal show={showMarkAllConfirm} onHide={() => setShowMarkAllConfirm(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="fs-16">Mark All Notifications as Read</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    Are you sure you want to mark all your unread notifications as read?
                </Modal.Body>
                <Modal.Footer>
                    <AppButton variant="secondary" onClick={() => setShowMarkAllConfirm(false)}>
                        Cancel
                    </AppButton>
                    <AppButton variant="primary" onClick={handleMarkAllAsReadLocal}>
                        Confirm Mark All Read
                    </AppButton>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default AllNotificationsPage;
