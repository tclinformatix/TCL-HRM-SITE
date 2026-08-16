'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SimplebarReactClient from '@/components/wrappers/SimplebarReactClient';
import Image from 'next/image';
import Link from 'next/link';
import React, { useState, useEffect, useCallback } from 'react';
import { Col, Dropdown, DropdownItem, DropdownMenu, DropdownToggle, Row, Spinner } from 'react-bootstrap';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { useNotificationContext } from '@/context/useNotificationContext';
import { useAppNotifications } from '@/context/AppNotificationContext';
import { usePathname } from 'next/navigation';
import { getAbsoluteUrl } from '@/utils/url';

const getToken = () => {
    if (typeof window !== 'undefined') {
        return secureTokenManager.getToken('access_token');
    }
    return null;
};

// Notification type icons and colors
const getNotificationStyle = (type, title = '') => {
  const lowerTitle = title.toLowerCase();
  let resolvedType = type;
  
  // Smart category overrides based on keywords
  if (lowerTitle.includes('approved') || lowerTitle.includes('success')) {
    resolvedType = 'success';
  } else if (lowerTitle.includes('rejected') || lowerTitle.includes('denied') || lowerTitle.includes('failed')) {
    resolvedType = 'error';
  } else if (lowerTitle.includes('warning') || lowerTitle.includes('pending')) {
    resolvedType = 'warning';
  }

  const styles = {
    info: { icon: 'ri:information-line', color: 'info' },
    success: { icon: 'ri:check-line', color: 'success' }, // Clean checkmark without circle
    warning: { icon: 'ri:alert-line', color: 'warning' }, // Clean warning symbol without circle
    error: { icon: 'ri:close-line', color: 'danger' }, // Clean X mark without circle
    announcement: { icon: 'ri:megaphone-line', color: 'primary' },
    reminder: { icon: 'ri:time-line', color: 'secondary' },
    alert: { icon: 'ri:alarm-warning-line', color: 'danger' },
    system: { icon: 'ri:settings-3-line', color: 'secondary' },
  };
  return styles[resolvedType] || styles.info;
};

// Individual notification item component
const NotificationItem = ({ userNotification, onMarkAsRead }) => {
  const { notification, read, time_ago, id } = userNotification;
  const style = getNotificationStyle(notification.notification_type, notification.title);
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

    window.location.href = getAbsoluteUrl(notification.link);
  };

  return (
    <DropdownItem
      className={`notification-item ${!read ? 'unread' : 'read'}`}
      onClick={handleClick}
      style={{ cursor: 'pointer' }}
    >
      <div className="d-flex align-items-start">
        <div className="flex-shrink-0" style={{ marginRight: '12px' }}>
          <div 
            className={`avatar-squircle bg-${style.color}-subtle text-${style.color}`}
          >
            <IconifyIcon icon={style.icon} className="fs-15" />
          </div>
        </div>
        
        <div className="flex-grow-1 min-w-0">
          {/* Metadata Row: Company Name */}
          {notification.company_name && (
            <div className="company-tag mb-0.5">{notification.company_name}</div>
          )}

          {/* Title */}
          <h6 className={`notification-title text-wrap mb-0.5 ${!read ? 'fw-semibold' : 'fw-normal text-muted'}`}>
            {notification.title}
            {notification.link && (
              <IconifyIcon icon="ri:external-link-line" className="ms-1 text-muted fs-11" />
            )}
          </h6>

          {/* Description */}
          <p className={`notification-description text-wrap mb-1 ${!read ? 'text-body' : 'text-muted'}`}>
            {notification.description}
          </p>

          {/* Time ago */}
          <div className="d-flex align-items-center gap-1 mt-1 text-muted time-ago-row">
            <IconifyIcon icon="ri:time-line" className="fs-11 text-muted" />
            <span>{time_ago} ago</span>
          </div>
        </div>

        {/* Unread indicator dot & Mark as read hover button */}
        {!read && (
          <div className="flex-shrink-0 ms-2 align-self-center action-container">
            <span className="unread-dot-indicator"></span>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onMarkAsRead([id]);
              }}
              className="mark-read-single-btn"
              title="Mark as read"
            >
              <IconifyIcon icon="ri:check-line" className="fs-11" />
            </button>
          </div>
        )}
      </div>
    </DropdownItem>
  );
};

// Main notifications component
const Notifications = () => {
  const { 
    unreadNotifications, 
    unreadCount, 
    allNotifications,
    loading, 
    markAsRead, 
    fetchUnread,
    fetchAll
  } = useAppNotifications();
  
  const [markingAsRead, setMarkingAsRead] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all' or 'unread'

  // Mark notifications as read
  const handleMarkAsRead = useCallback(async (notificationIds, markAll = false) => {
    setMarkingAsRead(true);
    try {
      await markAsRead(notificationIds, markAll);
    } catch (error) {
      console.error('Error marking notifications as read:', error);
    } finally {
      setMarkingAsRead(false);
    }
  }, [markAsRead]);

  // Mark all as read
  const handleMarkAllAsRead = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await handleMarkAsRead([], true);
  }, [handleMarkAsRead]);

  // Refresh when dropdown opens
  const handleToggle = useCallback((isOpen) => {
    setIsOpen(isOpen);
    if (isOpen) {
      fetchUnread();
      fetchAll();
    }
  }, [fetchUnread, fetchAll]);

  // Tab filter logic
  const notificationsToShow = activeTab === 'unread'
    ? unreadNotifications.slice(0, 8)
    : allNotifications.slice(0, 8);

  const totalCount = allNotifications.length;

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
        <div className="px-3 py-2-5 d-flex align-items-center justify-content-between border-bottom bg-light">
          <div className="d-flex align-items-center gap-2">
            <h6 className="m-0 fs-14 fw-semibold text-dark">
              Notifications
              {loading && <Spinner size="sm" className="ms-2" />}
            </h6>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              disabled={markingAsRead}
              className="btn btn-link text-primary p-0 fs-12 fw-medium text-decoration-none d-flex align-items-center gap-1 mark-all-btn"
              style={{ border: 'none', background: 'none' }}
            >
              {markingAsRead ? (
                <>
                  <Spinner size="sm" className="me-1" />
                  Marking...
                </>
              ) : (
                <>
                  <IconifyIcon icon="ri:check-double-line" className="fs-14" />
                  Mark all read
                </>
              )}
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="px-3 d-flex gap-4 border-bottom bg-light-subtle">
          <button
            onClick={() => setActiveTab('all')}
            className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
          >
            All
            <span className="tab-count">{totalCount}</span>
          </button>
          <button
            onClick={() => setActiveTab('unread')}
            className={`tab-btn ${activeTab === 'unread' ? 'active' : ''}`}
          >
            Unread
            {unreadCount > 0 && <span className="tab-count tab-count-unread">{unreadCount}</span>}
          </button>
        </div>

        {/* Notifications List */}
        <SimplebarReactClient style={{ maxHeight: 350 }}>
          {loading && notificationsToShow.length === 0 ? (
            <div className="text-center py-4">
              <Spinner />
              <p className="mt-2 text-muted fs-13">Loading notifications...</p>
            </div>
          ) : notificationsToShow.length === 0 ? (
            <div className="text-center py-5 px-3">
              <IconifyIcon 
                icon={activeTab === 'unread' ? "ri:mail-open-line" : "ri:notification-off-line"} 
                className="fs-32 text-muted mb-2 opacity-50" 
              />
              <p className="text-muted fs-13 mb-0">
                {activeTab === 'unread' ? "All caught up! No unread notifications" : "No notifications yet"}
              </p>
            </div>
          ) : (
            notificationsToShow.map((notification) => (
              <NotificationItem
                key={notification.id}
                userNotification={notification}
                onMarkAsRead={handleMarkAsRead}
              />
            )))}
        </SimplebarReactClient>

        {/* Footer */}
        {totalCount > 0 && (
          <div className="dropdown-footer border-top">
            <Link href="/notifications" className="dropdown-footer-link">
              View all notifications
              <IconifyIcon icon="ri:arrow-right-line" className="fs-14" />
            </Link>
          </div>
        )}
      </DropdownMenu>

      <style jsx>{`
        /* Dropdown custom styling */
        :global(.dropdown-lg) {
          width: 380px !important;
          max-width: 90vw;
          border: 1px solid var(--bs-border-color-translucent) !important;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.08) !important;
          border-radius: 12px !important;
          overflow: hidden;
        }

        /* Unread notification styling */
        :global(.notification-item.unread) {
          background-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.045) !important;
          border-left: 3.5px solid var(--bs-primary, #604ae3) !important;
        }
        
        /* Read notification styling */
        :global(.notification-item.read) {
          background-color: transparent !important;
        }
        
        /* Hover effects */
        :global(.notification-item:hover) {
          background-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.065) !important;
        }

        /* Prevent standard bootstrap hover background color override */
        :global(.notification-item.dropdown-item:active),
        :global(.notification-item.dropdown-item:focus) {
          background-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.08) !important;
          color: inherit !important;
        }
        
        /* Squircle icons */
        :global(.avatar-squircle) {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s ease-in-out;
        }

        :global(.notification-item:hover) :global(.avatar-squircle) {
          transform: scale(1.06);
        }

        /* Company Tag styling */
        :global(.company-tag) {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          color: var(--bs-secondary-color, #64748b);
          opacity: 0.7;
        }

        /* Title styling */
        :global(.notification-title) {
          font-size: 13px;
          line-height: 1.4;
          margin-bottom: 2px !important;
        }

        :global(.notification-item.unread) :global(.notification-title) {
          color: var(--bs-heading-color, #1e293b) !important;
        }

        :global(.notification-item.read) :global(.notification-title) {
          color: var(--bs-secondary-color, #64748b) !important;
          opacity: 0.75;
        }

        /* Description styling */
        :global(.notification-description) {
          font-size: 12px;
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          margin-bottom: 3px !important;
        }

        /* Action Container and Single Mark Read Button */
        :global(.action-container) {
          position: relative;
          width: 22px;
          height: 22px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        :global(.unread-dot-indicator) {
          width: 7px;
          height: 7px;
          background-color: var(--bs-primary, #604ae3);
          border-radius: 50%;
          display: inline-block;
          box-shadow: 0 0 0 2px rgba(var(--bs-primary-rgb, 96, 74, 227), 0.2);
          transition: opacity 0.15s ease;
          opacity: 1;
        }

        :global(.mark-read-single-btn) {
          position: absolute;
          border: none;
          background-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.08);
          color: var(--bs-primary, #604ae3);
          width: 22px;
          height: 22px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          cursor: pointer;
          transition: all 0.2s ease;
          opacity: 0;
          pointer-events: none;
          box-shadow: 0 2px 4px rgba(0,0,0,0.05);
        }

        :global(.mark-read-single-btn:hover) {
          background-color: var(--bs-primary, #604ae3);
          color: #fff;
          transform: scale(1.08);
        }

        :global(.notification-item:hover) :global(.unread-dot-indicator) {
          opacity: 0;
        }

        :global(.notification-item:hover) :global(.mark-read-single-btn) {
          opacity: 1;
          pointer-events: auto;
        }

        /* Tabs styling */
        .tab-btn {
          border: none;
          background: none;
          padding: 8px 0;
          font-size: 13px;
          font-weight: 600;
          color: #64748b;
          position: relative;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: color 0.2s ease;
        }

        .tab-btn:hover {
          color: var(--bs-primary, #604ae3);
        }

        .tab-btn.active {
          color: var(--bs-primary, #604ae3);
        }

        .tab-btn.active::after {
          content: '';
          position: absolute;
          bottom: -1px;
          left: 0;
          right: 0;
          height: 2px;
          background-color: var(--bs-primary, #604ae3);
          border-radius: 2px;
        }

        .tab-count {
          font-size: 10px;
          font-weight: 600;
          padding: 1px 5.5px;
          border-radius: 10px;
          background-color: rgba(0, 0, 0, 0.06);
          color: #64748b;
        }

        .tab-btn.active .tab-count {
          background-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.12);
          color: var(--bs-primary, #604ae3);
        }

        .tab-count-unread {
          background-color: var(--bs-danger, #bd3535) !important;
          color: white !important;
        }

        /* Dark theme overrides for contrast stability */
        :global([data-bs-theme="dark"]) .tab-btn {
          color: #94a3b8;
        }

        :global([data-bs-theme="dark"]) .tab-btn:hover {
          color: #fff;
        }

        :global([data-bs-theme="dark"]) .tab-btn.active {
          color: #fff;
        }

        :global([data-bs-theme="dark"]) .tab-count {
          background-color: rgba(255, 255, 255, 0.1) !important;
          color: #94a3b8 !important;
        }

        :global([data-bs-theme="dark"]) .tab-btn.active .tab-count {
          background-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.2) !important;
          color: #fff !important;
        }

        /* Dark theme overrides for maximum legibility */
        :global([data-bs-theme="dark"]) :global(.notification-item) {
          border-bottom: 1px solid rgba(255, 255, 255, 0.06) !important;
        }

        :global([data-bs-theme="dark"]) :global(.notification-item.unread) {
          background-color: rgba(96, 165, 250, 0.05) !important; /* Soft bright blue background for unread */
          border-left: 3.5px solid #60a5fa !important;
        }

        :global([data-bs-theme="dark"]) :global(.notification-item:hover) {
          background-color: rgba(96, 165, 250, 0.08) !important;
        }

        :global([data-bs-theme="dark"]) :global(.company-tag) {
          color: #94a3b8 !important; /* Bright slate gray */
          opacity: 0.95;
        }

        :global([data-bs-theme="dark"]) :global(.notification-item.unread) :global(.notification-title) {
          color: #f8fafc !important; /* Near white for unread titles */
        }

        :global([data-bs-theme="dark"]) :global(.notification-item.read) :global(.notification-title) {
          color: #94a3b8 !important; /* Muted slate for read titles */
          opacity: 0.85;
        }

        :global([data-bs-theme="dark"]) :global(.notification-item.unread) :global(.notification-description) {
          color: #cbd5e1 !important; /* Legible description text */
        }

        :global([data-bs-theme="dark"]) :global(.notification-item.read) :global(.notification-description) {
          color: #64748b !important; /* Muted gray description for read items */
          opacity: 0.9;
        }

        :global([data-bs-theme="dark"]) :global(.time-ago-row),
        :global([data-bs-theme="dark"]) :global(.time-ago-row) :global(.text-muted) {
          color: #64748b !important;
        }

        /* Mark all button */
        .mark-all-btn {
          transition: opacity 0.15s ease;
        }
        .mark-all-btn:hover {
          opacity: 0.8;
        }

        /* Footer styling */
        .dropdown-footer {
          background-color: var(--bs-light, #f8f9fa);
          text-align: center;
          transition: background-color 0.2s ease;
        }
        
        .dropdown-footer:hover {
          background-color: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.05);
        }

        .dropdown-footer-link {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 10px 16px;
          font-size: 12.5px;
          font-weight: 500;
          color: var(--bs-primary, #604ae3);
          text-decoration: none;
          transition: gap 0.2s ease;
        }

        .dropdown-footer-link:hover {
          gap: 10px;
          color: var(--bs-primary, #604ae3);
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

        /* Time-ago styling */
        :global(.time-ago-row) {
          font-size: 10px;
        }

        /* Smooth transitions */
        :global(.notification-item) {
          border-left: 3px solid transparent !important;
          border-bottom: 1px solid var(--bs-border-color-translucent) !important;
          padding: 10px 14px !important;
          transition: all 0.2s ease-in-out;
        }

        :global(.notification-item *) {
          transition: all 0.15s ease;
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .notification-title {
            font-size: 12.5px;
          }
          .notification-description {
            font-size: 11.5px;
          }
        }
      `}</style>
    </Dropdown>
  );
};

export default Notifications;