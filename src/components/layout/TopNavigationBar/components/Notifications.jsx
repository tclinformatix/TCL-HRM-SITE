'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SimplebarReactClient from '@/components/wrappers/SimplebarReactClient';
import Image from 'next/image';
import Link from 'next/link';
import React, { useState, useEffect, useCallback } from 'react';
import { Col, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Row, Spinner } from 'react-bootstrap';
import BaseURL from '@/components/BaseURL';

const token = localStorage.getItem('access_token');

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

    // Navigate to link if provided
    if (notification.link) {
      window.open(notification.link, '_blank');
    }
  };

  return (
    <DropdownItem
      className={`py-3 border-bottom text-wrap notification-item ${!read ? 'unread' : ''}`}
      onClick={handleClick}
      style={{ cursor: 'pointer' }}
    >
      <div className="d-flex">
        <div className="flex-shrink-0">
          <div className="avatar-sm me-2">
            <span className={`avatar-title bg-soft-${style.color} text-${style.color} fs-16 rounded-circle`}>
              <IconifyIcon icon={style.icon} />
            </span>
          </div>
        </div>
        <div className="flex-grow-1">
          <div className="d-flex justify-content-between align-items-start">
            <div className="flex-grow-1">
              <p className={`mb-1 ${!read ? 'fw-bold' : 'fw-semibold'}`}>
                {notification.title}
              </p>
              <p className="mb-1 text-muted small text-truncate" style={{ maxWidth: '250px' }}>
                {notification.description}
              </p>
              <div className="d-flex justify-content-between align-items-center">
                <small className="text-muted">{time_ago} ago</small>
                {notification.company_name && (
                  <span className="badge bg-light text-dark">{notification.company_name}</span>
                )}
              </div>
            </div>
            {!read && (
              <div className="flex-shrink-0 ms-2">
                <span className="badge bg-primary rounded-pill" style={{ width: '8px', height: '8px', padding: 0 }}></span>
              </div>
            )}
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
  const [loading, setLoading] = useState(false);
  const [markingAsRead, setMarkingAsRead] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const [allNotifications, unreadNotifications] = await Promise.all([
        notificationAPI.getUserNotifications(),
        notificationAPI.getUnreadNotifications()
      ]);

      setNotifications(allNotifications);
      setUnreadCount(unreadNotifications.length);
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
        <div className="p-3 border-top-0 border-start-0 border-end-0 border-dashed border">
          <Row className="align-items-center">
            <Col>
              <h6 className="m-0 fs-16 fw-semibold">
                Notifications
                {loading && <Spinner size="sm" className="ms-2" />}
              </h6>
            </Col>
            <Col xs={'auto'}>
              {unreadCount > 0 && (
                <Link
                  href="#"
                  className="text-dark text-decoration-underline"
                  onClick={handleMarkAllAsRead}
                  style={{ pointerEvents: markingAsRead ? 'none' : 'auto' }}
                >
                  <small>
                    {markingAsRead ? 'Marking...' : 'Mark All Read'}
                  </small>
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
        {notifications.length > 0 && (
          <div className="text-center py-3 border-top">
            <Link href="/notifications" className="btn btn-primary btn-sm">
              View All Notifications
              <IconifyIcon icon="bx:right-arrow-alt" className="ms-1" />
            </Link>
          </div>
        )}
      </DropdownMenu>

      <style jsx>{`
        .notification-item.unread {
          background-color: rgba(var(--bs-primary-rgb), 0.05);
        }
        
        .notification-item:hover {
          background-color: rgba(var(--bs-primary-rgb), 0.1);
        }
        
        .topbar-badge {
          top: -2px;
          right: -2px;
        }
      `}</style>
    </Dropdown>
  );
};

export default Notifications;