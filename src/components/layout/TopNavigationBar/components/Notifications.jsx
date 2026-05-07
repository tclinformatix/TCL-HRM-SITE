'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SimplebarReactClient from '@/components/wrappers/SimplebarReactClient';
import Image from 'next/image';
import Link from 'next/link';
import React, { useState, useEffect, useCallback } from 'react';
import { Col, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Row, Spinner } from 'react-bootstrap';
import BaseURL from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { useNotificationContext } from '@/context/useNotificationContext';

const token = secureTokenManager.getToken('access_token');

// API service functions
const notificationAPI = {
  // Get user notifications
  getUserNotifications: async () => {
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

  // Get unread notifications
  getUnreadNotifications: async () => {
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

  // Mark notifications as read
  markAsRead: async (notificationIds, markAll = false) => {
    try {
      const formData = new FormData();

      if (markAll) {
        formData.append('mark_all', 'true');
        formData.append('notification_ids', []); // Empty array but required by backend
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

// Notification type icons and colors
const getNotificationStyle = (type) => {
  const styles = {
    info: { icon: 'ri:information-line', color: 'info' },
    success: { icon: 'ri:check-line', color: 'success' },
    warning: { icon: 'ri:alert-line', color: 'warning' },
    error: { icon: 'ri:error-warning-line', color: 'danger' },
    announcement: { icon: 'ri:megaphone-line', color: 'primary' },
    reminder: { icon: 'ri:time-line', color: 'secondary' },
    alert: { icon: 'ri:alarm-warning-line', color: 'danger' },
    system: { icon: 'ri:settings-3-line', color: 'dark' },
  };
  return styles[type] || styles.info;
};

// Individual notification item component
const NotificationItem = ({ userNotification, onMarkAsRead }) => {
  const { notification, read, time_ago, id } = userNotification;
  const style = getNotificationStyle(notification.notification_type);
  const { showNotification } = useNotificationContext();

  const handleDownloadLink = async (url) => {
    try {
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` },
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

  const handleClick = async (e) => {
    e.preventDefault();

    // Mark as read if unread
    if (!read) {
      try {
        await onMarkAsRead([id]);
      } catch (error) {
        console.error('Failed to mark notification as read:', error);
      }
    }

    if (!notification.link) return;

    // Handle download-temp links with auth headers instead of plain navigation
    if (notification.link.includes('download-temp')) {
      await handleDownloadLink(notification.link);
      return;
    }

    window.open(notification.link, '_blank', 'noopener,noreferrer');
  };

  return (
    <DropdownItem
      className={`py-3 border-bottom text-wrap notification-item ${!read ? 'unread' : 'read'}`}
      onClick={handleClick}
      style={{ cursor: 'pointer' }}
    >
      <div className="d-flex">
        <div className="flex-shrink-0">
          <div className="avatar-sm me-2">
            <span className={`avatar-title bg-soft-${style.color} text-${style.color} fs-16 rounded-circle ${!read ? 'unread-icon' : ''}`}>
              <IconifyIcon icon={style.icon} />
            </span>
          </div>
        </div>
        <div className="flex-grow-1">
          <div className="d-flex justify-content-between align-items-start">
            <div className="flex-grow-1">
              {/* Status badge */}
              <div className="d-flex align-items-center gap-2 mb-1">
                {!read ? (
                  <span className="badge bg-primary text-white px-2 py-1 rounded-pill" style={{ fontSize: '10px' }}>
                    NEW
                  </span>
                ) : (
                  <span className="badge bg-light text-muted px-2 py-1 rounded-pill" style={{ fontSize: '10px' }}>
                    READ
                  </span>
                )}
                {notification.company_name && (
                  <span className="badge bg-light text-dark border" style={{ fontSize: '10px' }}>
                    {notification.company_name}
                  </span>
                )}
              </div>

              {/* Title with enhanced styling */}
              <p className={`mb-1 notification-title ${!read ? 'fw-bold text-dark' : 'fw-normal text-muted'}`}>
                {notification.title}
                {notification.link && (
                  <IconifyIcon icon="ri:external-link-line" className="ms-1" style={{ fontSize: '12px' }} />
                )}
              </p>

              {/* Description */}
              <p className={`mb-1 small text-truncate notification-description ${!read ? 'text-body' : 'text-muted'}`}
                style={{ maxWidth: '250px' }}>
                {notification.description}
              </p>

              {/* Time and read status */}
              <div className="d-flex justify-content-between align-items-center">
                <small className={`${!read ? 'text-primary fw-medium' : 'text-muted'}`}>
                  <IconifyIcon icon="ri:time-line" className="me-1" />
                  {time_ago} ago
                </small>
                {read && (
                  <small className="text-success">
                    <IconifyIcon icon="ri:check-double-line" className="me-1" />
                    Read
                  </small>
                )}
              </div>
            </div>

            {/* Visual indicator */}
            <div className="flex-shrink-0 ms-2 d-flex flex-column align-items-center">
              {!read ? (
                <div className="unread-indicator">
                  <span className="badge bg-primary rounded-pill p-0"
                    style={{ width: '10px', height: '10px' }}></span>
                </div>
              ) : (
                <IconifyIcon icon="ri:check-line" className="text-success" style={{ fontSize: '14px' }} />
              )}
            </div>
          </div>
        </div>
      </div>
    </DropdownItem>
  );
};

// Main notifications component
const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingAsRead, setMarkingAsRead] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const [allData, unreadData] = await Promise.all([
        notificationAPI.getUserNotifications(),
        notificationAPI.getUnreadNotifications()
      ]);

      setNotifications(allData?.results ?? []);
      setTotalCount(allData?.count ?? 0);
      setUnreadCount(unreadData?.count ?? 0);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Mark notifications as read
  const handleMarkAsRead = useCallback(async (notificationIds, markAll = false) => {
    setMarkingAsRead(true);
    try {
      await notificationAPI.markAsRead(notificationIds, markAll);

      // Update local state
      setNotifications(prev =>
        prev.map(notification =>
          (markAll || notificationIds.includes(notification.id))
            ? { ...notification, read: true, read_at: new Date().toISOString() }
            : notification
        )
      );

      if (markAll) {
        setUnreadCount(0);
      } else {
        setUnreadCount(prev => Math.max(0, prev - notificationIds.length));
      }
    } catch (error) {
      console.error('Error marking notifications as read:', error);
    } finally {
      setMarkingAsRead(false);
    }
  }, []);

  // Mark all as read
  const handleMarkAllAsRead = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await handleMarkAsRead([], true);
  }, [handleMarkAsRead]);

  // Load notifications on component mount
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Auto-refresh notifications every 30 seconds
  useEffect(() => {
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Refresh when dropdown opens
  const handleToggle = useCallback((isOpen) => {
    setIsOpen(isOpen);
    if (isOpen) {
      fetchNotifications();
    }
  }, [fetchNotifications]);

  return (
    <Dropdown className="topbar-item" onToggle={handleToggle}>
      <DropdownToggle
        as={'a'}
        type="button"
        className="topbar-button position-relative content-none"
        id="page-header-notifications-dropdown"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <IconifyIcon icon="ri:notification-3-line" className="fs-24 align-middle" />
        {unreadCount > 0 && (
          <span className="position-absolute topbar-badge fs-10 translate-middle badge bg-danger rounded-pill">
            {unreadCount > 99 ? '99+' : unreadCount}
            <span className="visually-hidden">unread messages</span>
          </span>
        )}
      </DropdownToggle>

      <DropdownMenu
        className="py-0 dropdown-lg dropdown-menu-end"
        aria-labelledby="page-header-notifications-dropdown"
      >
        {/* Header */}
        <div className="p-3 border-top-0 border-start-0 border-end-0 border-dashed border bg-light">
          <Row className="align-items-center">
            <Col className='mb-2'>
              <div className="d-flex align-items-center gap-2">
                <h6 className="m-0 fs-16 fw-semibold">
                  Notifications
                  {loading && <Spinner size="sm" className="ms-2" />}
                </h6>
                {totalCount > 0 && (
                  <div className="d-flex gap-1">
                    {unreadCount > 0 && (
                      <span className="badge bg-primary px-2 py-1" style={{ fontSize: '10px' }}>
                        {unreadCount} NEW
                      </span>
                    )}
                    <span className="badge bg-light text-muted px-2 py-1" style={{ fontSize: '10px' }}>
                      {totalCount} TOTAL
                    </span>
                  </div>
                )}
              </div>
            </Col>
            <Col xs={'auto'}>
              {unreadCount > 0 && (
                <Link
                  href="#"
                  className="btn btn-outline-primary btn-sm"
                  onClick={handleMarkAllAsRead}
                  style={{ pointerEvents: markingAsRead ? 'none' : 'auto' }}
                >
                  {markingAsRead ? (
                    <>
                      <Spinner size="sm" className="me-1" />
                      Marking...
                    </>
                  ) : (
                    <>
                      <IconifyIcon icon="ri:check-double-line" className="me-1" />
                      Mark All Read
                    </>
                  )}
                </Link>
              )}
            </Col>
          </Row>
        </div>

        {/* Notifications List */}
        <SimplebarReactClient style={{ maxHeight: 350 }}>
          {loading && notifications.length === 0 ? (
            <div className="text-center py-4">
              <Spinner />
              <p className="mt-2 text-muted">Loading notifications...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-4">
              <IconifyIcon icon="ri:notification-off-line" className="fs-48 text-muted mb-2" />
              <p className="text-muted">No notifications yet</p>
            </div>
          ) : (
            notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                userNotification={notification}
                onMarkAsRead={handleMarkAsRead}
              />
            ))
          )}
        </SimplebarReactClient>

        {/* Footer */}
        {totalCount > 0 && (
          <div className="text-center py-3 border-top">
            <Link href="/notifications" className="btn btn-primary btn-sm">
              View All Notifications
              <IconifyIcon icon="bx:right-arrow-alt" className="ms-1" />
            </Link>
          </div>
        )}
      </DropdownMenu>

      <style jsx>{`
        /* Unread notification styling */
        .notification-item.unread {
          background: linear-gradient(135deg, rgba(var(--bs-primary-rgb), 0.08) 0%, rgba(var(--bs-primary-rgb), 0.03) 100%);
          border-left: 4px solid var(--bs-primary);
          position: relative;
        }

        .notification-item.unread::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, var(--bs-primary), transparent);
        }
        
        /* Read notification styling */
        .notification-item.read {
          background-color: rgba(var(--bs-secondary-rgb), 0.02);
          border-left: 4px solid transparent;
        }
        
        /* Hover effects */
        .notification-item:hover {
          background-color: rgba(var(--bs-primary-rgb), 0.12) !important;
          transform: translateX(2px);
          transition: all 0.2s ease;
        }

        .notification-item.read:hover {
          background-color: rgba(var(--bs-secondary-rgb), 0.08) !important;
        }
        
        /* Icon styling for unread */
        .unread-icon {
          box-shadow: 0 0 0 2px rgba(var(--bs-primary-rgb), 0.2);
          transform: scale(1.05);
        }

        /* Title styling */
        .notification-title {
          line-height: 1.3;
          margin-bottom: 4px !important;
        }

        .notification-item.unread .notification-title {
          color: var(--bs-dark) !important;
        }

        .notification-item.read .notification-title {
          opacity: 0.8;
        }

        /* Description styling */
        .notification-description {
          line-height: 1.4;
        }

        .notification-item.unread .notification-description {
          color: var(--bs-body-color) !important;
        }

        .notification-item.read .notification-description {
          opacity: 0.7;
        }

        /* Unread indicator animation */
        .unread-indicator {
          position: relative;
        }

        .unread-indicator::before {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          width: 16px;
          height: 16px;
          background: rgba(var(--bs-primary-rgb), 0.3);
          border-radius: 50%;
          transform: translate(-50%, -50%);
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0% {
            transform: translate(-50%, -50%) scale(0.8);
            opacity: 1;
          }
          50% {
            transform: translate(-50%, -50%) scale(1.2);
            opacity: 0.5;
          }
          100% {
            transform: translate(-50%, -50%) scale(0.8);
            opacity: 1;
          }
        }
        
        /* Badge positioning */
        .topbar-badge {
          top: -2px;
          right: -2px;
          min-width: 18px;
          height: 18px;
          font-size: 10px;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* Enhanced badge styling */
        .badge {
          font-weight: 500;
          letter-spacing: 0.5px;
        }

        /* Smooth transitions */
        .notification-item * {
          transition: all 0.2s ease;
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .notification-item .notification-title {
            font-size: 14px;
          }
          
          .notification-item .notification-description {
            font-size: 12px;
            max-width: 200px !important;
          }
        }
      `}</style>
    </Dropdown>
  );
};

export default Notifications;