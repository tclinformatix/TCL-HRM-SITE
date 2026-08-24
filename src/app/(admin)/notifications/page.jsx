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
import { useNotificationTableConfig } from './hooks/useNotificationTableConfig';

const getToken = () => {
    if (typeof window !== 'undefined') {
        return secureTokenManager.getToken('access_token');
    }
    return null;
};

const AllNotificationsPage = () => {
    const {
        allNotifications,
        allNotificationsData,
        unreadNotifications,
        unreadNotificationsData,
        unreadCount: totalUnreadCount,
        loading: wsLoading,
        fetchNotificationsWS,
        markAsRead,
    } = useAppNotifications();

    const { showNotification } = useNotificationContext();

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [isClient, setIsClient] = useState(false);
    const [showMarkAllConfirm, setShowMarkAllConfirm] = useState(false);

    // Filter states
    const [searchFilter, setSearchFilter] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [unreadOnly, setUnreadOnly] = useState(false);
    const [unreadFirst, setUnreadFirst] = useState(true);

    useEffect(() => {
        setIsClient(true);
    }, []);

    // WebSocket-driven fetcher
    const fetchNotificationsViaWS = useCallback(
        (page = 1) => {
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
        },
        [pageSize, searchFilter, startDate, endDate, unreadOnly, unreadFirst, fetchNotificationsWS],
    );

    // Trigger WS fetch whenever filters or page change
    useEffect(() => {
        if (!isClient) return;
        fetchNotificationsViaWS(currentPage);
    }, [isClient, currentPage, fetchNotificationsViaWS]);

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

    // Active notifications list & pagination data from WebSocket state
    const notifications = useMemo(() => {
        return unreadOnly ? unreadNotifications : allNotifications;
    }, [unreadOnly, unreadNotifications, allNotifications]);

    const activePaginationData = useMemo(() => {
        return unreadOnly ? unreadNotificationsData : allNotificationsData;
    }, [unreadOnly, unreadNotificationsData, allNotificationsData]);

    const totalRecords = activePaginationData?.count ?? notifications.length;
    const totalPages = activePaginationData?.total_pages || Math.max(1, Math.ceil(totalRecords / pageSize));

    const handleDownloadLink = async (url) => {
        try {
            const token = getToken();
            const fullUrl = url.startsWith('http') ? url : `${BaseURL}${url.startsWith('/') ? '' : '/'}${url}`;
            const response = await fetch(fullUrl, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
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
                document.body.removeChild(a);
                window.URL.revokeObjectURL(objectUrl);
            } else {
                throw new Error('Download failed');
            }
        } catch (error) {
            console.error('Download error:', error);
            showNotification({
                title: 'Download Failed',
                message: 'Failed to download the report file. Please try again.',
                variant: 'danger',
            });
        }
    };

    const handleMarkAsReadLocal = useCallback(
        async (notificationIds = [], markAll = false) => {
            try {
                await markAsRead(notificationIds, markAll);
                showNotification({
                    title: 'Success',
                    message: markAll ? 'All notifications marked as read' : 'Notification marked as read',
                    variant: 'success',
                });
            } catch (error) {
                console.error('Error marking as read:', error);
                showNotification({
                    title: 'Error',
                    message: 'Failed to mark notification as read',
                    variant: 'danger',
                });
            }
        },
        [markAsRead, showNotification],
    );

    const handleMarkAllAsReadClick = useCallback(async () => {
        try {
            await markAsRead([], true);
            showNotification({
                title: 'Success',
                message: 'All notifications marked as read',
                variant: 'success',
            });
            setShowMarkAllConfirm(false);
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    }, [markAsRead, showNotification]);

    const handleRowActionClick = useCallback(
        async (row) => {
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
        },
        [handleMarkAsReadLocal],
    );

    // Columns and row actions from table config hook
    const { columns, actions } = useNotificationTableConfig({
        onMarkAsRead: handleMarkAsReadLocal,
        onRowActionClick: handleRowActionClick,
    });

    const hasUnread = notifications.some((n) => !n.read);

    const headerActions = hasUnread ? (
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
                onRefresh={() => fetchNotificationsViaWS(currentPage)}
                onMarkAllRead={() => setShowMarkAllConfirm(true)}
                hasUnread={hasUnread}
                loading={wsLoading}
                appliedFilters={appliedFilters}
                onRemoveFilter={handleRemoveFilter}
            />

            {/* Smart Table Section */}
            <SmartTableSection
                title="All Notifications"
                titleIcon="solar:bell-bing-bold-duotone"
                titleBadge={
                    totalUnreadCount > 0 ? (
                        <Badge bg="primary" className="rounded-pill px-2.5 py-1 text-white fw-semibold" style={{ fontSize: '11px' }}>
                            {totalUnreadCount} Unread
                        </Badge>
                    ) : null
                }
                data={notifications}
                columns={columns}
                actions={actions}
                tableLoading={wsLoading}
                headerActions={headerActions}
                pagination={{
                    count: totalRecords,
                    totalRecords: totalRecords,
                    totalPage: totalPages,
                    totalPages: totalPages,
                    currentPage: currentPage,
                    previousPage: currentPage > 1,
                    nextPage: currentPage < totalPages,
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
                searchPlaceholder="Search notifications by title, description..."
                searchWidth={340}
                showSerial={true}
                striped={false}
                bordered={true}
                requireCompany={false}
                emptyText="No notifications match your filters."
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
                    <AppButton variant="primary" onClick={handleMarkAllAsReadClick}>
                        Confirm Mark All Read
                    </AppButton>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default AllNotificationsPage;
