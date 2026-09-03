'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SimplebarReactClient from '@/components/wrappers/SimplebarReactClient';
import Link from 'next/link';
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Spinner } from 'react-bootstrap';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { showToast } from '@/utils/toast';
import { useAppNotifications } from '@/context/AppNotificationContext';
import { getAbsoluteUrl } from '@/utils/url';

const getToken = () => {
    if (typeof window !== 'undefined') {
        return secureTokenManager.getToken('access_token');
    }
    return null;
};

// Notification type icons and colors — refined palette
const getNotificationStyle = (type, title = '') => {
  const lowerTitle = title.toLowerCase();
  let resolvedType = type;

  if (lowerTitle.includes('approved') || lowerTitle.includes('success')) {
    resolvedType = 'success';
  } else if (lowerTitle.includes('rejected') || lowerTitle.includes('denied') || lowerTitle.includes('failed')) {
    resolvedType = 'error';
  } else if (lowerTitle.includes('warning') || lowerTitle.includes('pending')) {
    resolvedType = 'warning';
  }

  const styles = {
    info:         { icon: 'ri:information-line',    bg: '#eff6ff', color: '#3b82f6', ring: 'rgba(59,130,246,0.15)' },
    success:      { icon: 'ri:check-line',          bg: '#f0fdf4', color: '#22c55e', ring: 'rgba(34,197,94,0.15)' },
    warning:      { icon: 'ri:alert-line',          bg: '#fffbeb', color: '#f59e0b', ring: 'rgba(245,158,11,0.15)' },
    error:        { icon: 'ri:close-line',          bg: '#fef2f2', color: '#ef4444', ring: 'rgba(239,68,68,0.15)' },
    announcement: { icon: 'ri:megaphone-line',      bg: '#f5f3ff', color: '#8b5cf6', ring: 'rgba(139,92,246,0.15)' },
    reminder:     { icon: 'ri:time-line',           bg: '#f8fafc', color: '#64748b', ring: 'rgba(100,116,139,0.15)' },
    alert:        { icon: 'ri:alarm-warning-line',  bg: '#fef2f2', color: '#dc2626', ring: 'rgba(220,38,38,0.15)' },
    system:       { icon: 'ri:settings-3-line',     bg: '#f8fafc', color: '#64748b', ring: 'rgba(100,116,139,0.15)' },
  };
  return styles[resolvedType] || styles.info;
};

// Time-ago grouping
const getTimeGroup = (timeAgo) => {
  if (!timeAgo) return 'Earlier';
  const lower = timeAgo.toLowerCase();
  if (lower.includes('just now') || lower.includes('second') || lower.includes('minute')) return 'Just Now';
  if (lower.includes('hour')) return 'Today';
  if (lower.includes('1 day') || lower.includes('yesterday')) return 'Yesterday';
  if (lower.includes('day') || lower.includes('week')) return 'This Week';
  return 'Earlier';
};

// Individual notification item
const NotificationItem = ({ userNotification, onMarkAsRead }) => {
  const { notification, read, time_ago, id } = userNotification;
  const style = getNotificationStyle(notification.notification_type, notification.title);
  const [isHovered, setIsHovered] = useState(false);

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
        showToast(data.detail || 'File not found or already downloaded.', 'error');
      }
    } catch (error) {
      console.error('Failed to download file:', error);
      showToast('An error occurred while downloading the file.', 'error');
    }
  };

  const handleClick = async (e) => {
    e.preventDefault();

    if (!read) {
      try {
        await onMarkAsRead([id]);
      } catch (error) {
        console.error('Failed to mark notification as read:', error);
      }
    }

    if (!notification.link) return;

    if (notification.link.includes('download-temp')) {
      await handleDownloadLink(notification.link);
      return;
    }

    window.location.href = getAbsoluteUrl(notification.link);
  };

  return (
    <div
      className={`ntf-item ${!read ? 'ntf-unread' : 'ntf-read'}`}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role="button"
      tabIndex={0}
    >
      {/* Unread accent strip */}
      {!read && <div className="ntf-accent-strip" style={{ background: style.color }} />}

      <div className="ntf-item-inner">
        {/* Icon */}
        <div
          className="ntf-icon-wrap"
          style={{
            backgroundColor: style.ring || 'rgba(96, 74, 227, 0.15)',
          }}
        >
          <IconifyIcon icon={style.icon} style={{ color: style.color, fontSize: '13px' }} />
        </div>

        {/* Content */}
        <div className="ntf-content">
          {notification.company_name && (
            <span className="ntf-company">{notification.company_name}</span>
          )}
          <div className="ntf-title-row">
            <span className={`ntf-title ${!read ? 'ntf-title-unread' : ''}`}>
              {notification.title}
            </span>
            {notification.link && (
              <IconifyIcon icon="ri:arrow-right-up-line" className="ntf-link-icon" />
            )}
          </div>
          <p className={`ntf-desc ${!read ? 'ntf-desc-unread' : ''}`}>
            {notification.description}
          </p>
          <div className="ntf-meta">
            <IconifyIcon icon="ri:time-line" style={{ fontSize: '11px' }} />
            <span>{time_ago} ago</span>
          </div>
        </div>

        {/* Actions */}
        <div className="ntf-actions">
          {!read && (
            <>
              <span className={`ntf-dot ${isHovered ? 'ntf-dot-hide' : ''}`} style={{ backgroundColor: style.color }} />
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onMarkAsRead([id]);
                }}
                className={`ntf-mark-btn ${isHovered ? 'ntf-mark-btn-show' : ''}`}
                title="Mark as read"
              >
                <IconifyIcon icon="ri:check-line" style={{ fontSize: '12px' }} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// Main notifications component
const Notifications = () => {
  const {
    unreadNotifications,
    unreadCount,
    allNotifications,
    unreadNotificationsData,
    allNotificationsData,
    loading,
    loadingMore,
    loadMore,
    markAsRead,
    fetchUnread,
    fetchAll,
    refreshNotifications
  } = useAppNotifications();

  const [markingAsRead, setMarkingAsRead] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [bellAnimating, setBellAnimating] = useState(false);
  const dropdownRef = useRef(null);

  // Click outside to close dropdown
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  // Animate bell on new notifications
  const prevCountRef = useRef(unreadCount);
  useEffect(() => {
    if (unreadCount > prevCountRef.current) {
      setBellAnimating(true);
      setTimeout(() => setBellAnimating(false), 800);
    }
    prevCountRef.current = unreadCount;
  }, [unreadCount]);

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

  const handleMarkAllAsRead = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await handleMarkAsRead([], true);
  }, [handleMarkAsRead]);

  const toggleDropdown = useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        // Refresh on every open, not just the first one. refreshNotifications
        // re-issues the current view so opening the bell while the /notifications
        // table is filtered does not reset that table to page 1.
        if (allNotifications.length === 0) {
          fetchAll({ page: 1, page_size: 20 });
        } else {
          refreshNotifications();
        }
      }
      return next;
    });
  }, [fetchAll, refreshNotifications, allNotifications.length]);

  const notificationsToShow = activeTab === 'unread'
    ? unreadNotifications
    : allNotifications;

  const currentData = activeTab === 'unread' ? unreadNotificationsData : allNotificationsData;
  const totalCount = allNotificationsData?.count ?? allNotifications.length;
  const totalRecords = currentData?.count ?? (activeTab === 'unread' ? unreadCount : totalCount);
  const hasMore = notificationsToShow.length < totalRecords;

  const handleScroll = useCallback((e) => {
    const target = e.currentTarget || e.target;
    if (!target) return;
    const isNearBottom = target.scrollHeight - target.scrollTop - target.clientHeight <= 120;
    if (isNearBottom && hasMore && !loadingMore) {
      loadMore(activeTab === 'unread');
    }
  }, [hasMore, loadingMore, loadMore, activeTab]);

  // Group notifications by time
  const grouped = {};
  notificationsToShow.forEach((n) => {
    const group = getTimeGroup(n.time_ago);
    if (!grouped[group]) grouped[group] = [];
    grouped[group].push(n);
  });

  const groupOrder = ['Just Now', 'Today', 'Yesterday', 'This Week', 'Earlier'];
  const sortedGroups = groupOrder.filter((g) => grouped[g]);

  return (
    <div className="topbar-item position-relative" ref={dropdownRef}>
      <button
        type="button"
        className={`topbar-button position-relative content-none ${isOpen ? 'active show' : ''}`}
        id="page-header-notifications-dropdown"
        onClick={toggleDropdown}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <span className={`ntf-bell-wrap ${bellAnimating ? 'ntf-bell-ring' : ''}`}>
          <IconifyIcon icon="ri:notification-3-line" className="fs-24 align-middle" />
        </span>
        {unreadCount > 0 && (
          <span className="ntf-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
            <span className="visually-hidden">unread messages</span>
          </span>
        )}
      </button>

      {isOpen && (
        <div className="ntf-custom-menu">
          {/* ─── Header ─── */}
          <div className="ntf-header">
            <div className="ntf-header-left">
              <div className="ntf-header-icon-wrap">
                <IconifyIcon icon="ri:notification-3-fill" style={{ fontSize: '16px' }} />
              </div>
              <div>
                <h6 className="ntf-header-title">Notifications</h6>
                <span className="ntf-header-subtitle">
                  {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                </span>
              </div>
            </div>
            <div className="ntf-header-right">
              {loading && <Spinner size="sm" className="ntf-spinner" />}
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  disabled={markingAsRead}
                  className="ntf-mark-all-btn"
                >
                  {markingAsRead ? (
                    <Spinner size="sm" />
                  ) : (
                    <>
                      <IconifyIcon icon="ri:check-double-line" style={{ fontSize: '14px' }} />
                      <span>Mark all read</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* ─── Tabs ─── */}
          <div className="ntf-tabs">
            <button
              onClick={() => setActiveTab('all')}
              className={`ntf-tab ${activeTab === 'all' ? 'ntf-tab-active' : ''}`}
            >
              <IconifyIcon icon="ri:list-unordered" style={{ fontSize: '14px' }} />
              All
              <span className={`ntf-tab-badge ${activeTab === 'all' ? 'ntf-tab-badge-active' : ''}`}>
                {totalCount}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('unread')}
              className={`ntf-tab ${activeTab === 'unread' ? 'ntf-tab-active' : ''}`}
            >
              <IconifyIcon icon="ri:mail-unread-line" style={{ fontSize: '14px' }} />
              Unread
              {unreadCount > 0 && (
                <span className="ntf-tab-badge ntf-tab-badge-danger">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Animated slider */}
            <div className={`ntf-tab-slider ${activeTab === 'unread' ? 'ntf-tab-slider-right' : ''}`} />
          </div>

          {/* ─── Body ─── */}
          <SimplebarReactClient
            style={{ maxHeight: 380 }}
            className="ntf-body"
            onScroll={handleScroll}
            scrollableNodeProps={{ onScroll: handleScroll }}
          >
            {loading && notificationsToShow.length === 0 ? (
              <div className="ntf-empty">
                <div className="ntf-empty-spinner-ring">
                  <Spinner animation="border" variant="primary" />
                </div>
                <p className="ntf-empty-text">Loading notifications...</p>
              </div>
            ) : notificationsToShow.length === 0 ? (
              <div className="ntf-empty">
                <div className="ntf-empty-icon-wrap">
                  <IconifyIcon
                    icon={activeTab === 'unread' ? 'ri:mail-open-line' : 'ri:notification-off-line'}
                    className="ntf-empty-icon"
                  />
                </div>
                <p className="ntf-empty-title">
                  {activeTab === 'unread' ? 'All caught up!' : 'No notifications yet'}
                </p>
                <p className="ntf-empty-text">
                  {activeTab === 'unread'
                    ? 'You have no unread notifications'
                    : 'Notifications will appear here'}
                </p>
              </div>
            ) : (
              <>
                {sortedGroups.map((group) => (
                  <div key={group} className="ntf-group">
                    <div className="ntf-group-label">{group}</div>
                    {grouped[group].map((notification) => (
                      <NotificationItem
                        key={notification.id}
                        userNotification={notification}
                        onMarkAsRead={handleMarkAsRead}
                      />
                    ))}
                  </div>
                ))}
                {loadingMore && (
                  <div className="d-flex justify-content-center align-items-center py-2 gap-2 text-muted" style={{ fontSize: '12px' }}>
                    <Spinner size="sm" animation="border" variant="primary" />
                    <span>Loading more...</span>
                  </div>
                )}
              </>
            )}
          </SimplebarReactClient>

          {/* ─── Footer ─── */}
          {totalCount > 0 && (
            <div className="ntf-footer">
              <Link href="/notifications" className="ntf-footer-link" onClick={() => setIsOpen(false)}>
                <div className="ntf-footer-content">
                  <span className="ntf-footer-icon">
                    <IconifyIcon icon="solar:bell-bing-bold-duotone" style={{ fontSize: '16px' }} />
                  </span>
                  <span className="ntf-footer-text">View all notifications</span>
                  {totalCount > 0 && (
                    <span className="ntf-footer-count">{totalCount}</span>
                  )}
                </div>
                <span className="ntf-footer-arrow">
                  <IconifyIcon icon="solar:arrow-right-linear" style={{ fontSize: '14px' }} />
                </span>
              </Link>
            </div>
          )}
        </div>
      )}

      <style jsx>{`
        /* ══════════════════════════════════════
           CUSTOM DROPDOWN PANEL
           ══════════════════════════════════════ */
        .ntf-custom-menu {
          position: absolute;
          top: calc(100% + 4px);
          right: 0;
          width: 420px;
          max-width: 95vw;
          background: #ffffff;
          border-radius: 16px;
          overflow: hidden;
          z-index: 1060;
          border: 1px solid rgba(0, 0, 0, 0.08);
          box-shadow:
            0 20px 40px -12px rgba(0, 0, 0, 0.16),
            0 8px 16px -8px rgba(0, 0, 0, 0.08),
            0 0 0 1px rgba(0, 0, 0, 0.04);
          animation: ntfFadeIn 0.15s ease-out;
        }

        @keyframes ntfFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        /* ══════════════════════════════════════
           BELL ICON
           ══════════════════════════════════════ */
        .ntf-bell-wrap {
          display: inline-flex;
          transition: transform 0.2s ease;
        }
        .ntf-bell-ring {
          animation: ntfBellRing 0.8s ease;
        }
        @keyframes ntfBellRing {
          0%, 100% { transform: rotate(0); }
          15% { transform: rotate(14deg); }
          30% { transform: rotate(-12deg); }
          45% { transform: rotate(10deg); }
          60% { transform: rotate(-8deg); }
          75% { transform: rotate(4deg); }
        }

        .ntf-badge {
          position: absolute;
          top: -3px;
          right: -3px;
          min-width: 20px;
          height: 20px;
          font-size: 10px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #ef4444, #dc2626);
          color: #fff;
          border-radius: 10px;
          padding: 0 5px;
          box-shadow: 0 2px 8px rgba(239, 68, 68, 0.4);
          animation: ntfBadgePulse 2s ease-in-out infinite;
        }

        @keyframes ntfBadgePulse {
          0%, 100% { box-shadow: 0 2px 8px rgba(239, 68, 68, 0.4); }
          50% { box-shadow: 0 2px 16px rgba(239, 68, 68, 0.6); }
        }

        /* ══════════════════════════════════════
           HEADER
           ══════════════════════════════════════ */
        .ntf-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px 14px;
          background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
          border-bottom: 1px solid rgba(0, 0, 0, 0.06);
        }

        .ntf-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .ntf-header-icon-wrap {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: linear-gradient(135deg, var(--bs-primary, #604ae3), #7c3aed);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(96, 74, 227, 0.3);
        }

        .ntf-header-title {
          margin: 0;
          font-size: 15px;
          font-weight: 700;
          color: #0f172a;
          letter-spacing: -0.01em;
        }

        .ntf-header-subtitle {
          font-size: 11.5px;
          color: #64748b;
          font-weight: 500;
        }

        .ntf-header-right {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .ntf-spinner {
          color: var(--bs-primary, #604ae3);
        }

        .ntf-mark-all-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 12px;
          font-size: 11.5px;
          font-weight: 600;
          color: var(--bs-primary, #604ae3);
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.08);
          border: none;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
          white-space: nowrap;
        }

        .ntf-mark-all-btn:hover {
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.15);
          transform: translateY(-1px);
        }

        .ntf-mark-all-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        /* ══════════════════════════════════════
           TABS
           ══════════════════════════════════════ */
        .ntf-tabs {
          display: flex;
          gap: 4px;
          padding: 6px 20px;
          position: relative;
          background: #f8fafc;
          border-bottom: 1px solid rgba(0, 0, 0, 0.06);
        }

        .ntf-tab {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 8px 12px;
          font-size: 12.5px;
          font-weight: 600;
          color: #94a3b8;
          background: none;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          position: relative;
          z-index: 1;
          transition: color 0.25s ease;
        }

        .ntf-tab:hover {
          color: #64748b;
        }

        .ntf-tab-active {
          color: var(--bs-primary, #604ae3) !important;
        }

        .ntf-tab-slider {
          position: absolute;
          bottom: 6px;
          left: 20px;
          width: calc(50% - 22px);
          height: calc(100% - 12px);
          background: #fff;
          border-radius: 8px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0,0,0,0.04);
          transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          z-index: 0;
        }

        .ntf-tab-slider-right {
          transform: translateX(calc(100% + 4px));
        }

        .ntf-tab-badge {
          font-size: 10px;
          font-weight: 700;
          padding: 1px 7px;
          border-radius: 10px;
          background: rgba(0, 0, 0, 0.06);
          color: #94a3b8;
          line-height: 1.5;
        }

        .ntf-tab-badge-active {
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.12) !important;
          color: var(--bs-primary, #604ae3) !important;
        }

        .ntf-tab-badge-danger {
          background: linear-gradient(135deg, #ef4444, #dc2626) !important;
          color: #fff !important;
        }

        /* ══════════════════════════════════════
           BODY / SCROLLABLE AREA
           ══════════════════════════════════════ */
        :global(.ntf-body) {
          background: #fff;
        }

        /* ══════════════════════════════════════
           TIME GROUP LABELS
           ══════════════════════════════════════ */
        :global(.ntf-group-label) {
          padding: 8px 20px 4px;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          color: #94a3b8;
        }

        /* ══════════════════════════════════════
           NOTIFICATION ITEM
           ══════════════════════════════════════ */
        :global(.ntf-item) {
          position: relative;
          padding: 0;
          cursor: pointer;
          transition: background 0.2s ease;
          overflow: hidden;
        }

        :global(.ntf-item:not(:last-child)) {
          border-bottom: 1px solid rgba(0, 0, 0, 0.04);
        }

        :global(.ntf-item:hover) {
          background: #f8fafc;
        }

        :global(.ntf-item-inner) {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 20px;
        }

        /* Unread styling */
        :global(.ntf-unread) {
          background: linear-gradient(90deg, rgba(var(--bs-primary-rgb, 96, 74, 227), 0.03) 0%, transparent 100%);
        }

        :global(.ntf-unread:hover) {
          background: linear-gradient(90deg, rgba(var(--bs-primary-rgb, 96, 74, 227), 0.06) 0%, rgba(248, 250, 252, 1) 100%) !important;
        }

        :global(.ntf-accent-strip) {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          border-radius: 0 3px 3px 0;
        }

        /* Icon */
        :global(.ntf-icon-wrap) {
          flex-shrink: 0;
          width: 28px;
          height: 28px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s ease;
        }

        :global(.ntf-item:hover) :global(.ntf-icon-wrap) {
          transform: scale(1.06);
        }

        /* Content */
        :global(.ntf-content) {
          flex: 1;
          min-width: 0;
        }

        :global(.ntf-company) {
          display: inline-block;
          font-size: 9.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #94a3b8;
          margin-bottom: 2px;
        }

        :global(.ntf-title-row) {
          display: flex;
          align-items: center;
          gap: 4px;
          margin-bottom: 2px;
        }

        :global(.ntf-title) {
          font-size: 13px;
          font-weight: 500;
          color: #64748b;
          line-height: 1.35;
        }

        :global(.ntf-title-unread) {
          font-weight: 600;
          color: #0f172a;
        }

        :global(.ntf-link-icon) {
          font-size: 12px;
          color: #94a3b8;
          flex-shrink: 0;
          transition: transform 0.2s ease, color 0.2s ease;
        }

        :global(.ntf-item:hover) :global(.ntf-link-icon) {
          color: var(--bs-primary, #604ae3);
          transform: translate(1px, -1px);
        }

        :global(.ntf-desc) {
          font-size: 12px;
          line-height: 1.45;
          color: #94a3b8;
          margin: 0 0 4px;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        :global(.ntf-desc-unread) {
          color: #64748b;
        }

        :global(.ntf-meta) {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 10.5px;
          color: #b0b8c7;
        }

        /* Actions */
        :global(.ntf-actions) {
          flex-shrink: 0;
          width: 24px;
          height: 24px;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-top: 4px;
        }

        :global(.ntf-dot) {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          transition: opacity 0.2s ease, transform 0.2s ease;
          box-shadow: 0 0 0 3px rgba(96, 74, 227, 0.12);
        }

        :global(.ntf-dot-hide) {
          opacity: 0;
          transform: scale(0.5);
        }

        :global(.ntf-mark-btn) {
          position: absolute;
          inset: 0;
          border: none;
          border-radius: 8px;
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.08);
          color: var(--bs-primary, #604ae3);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          opacity: 0;
          transform: scale(0.8);
          transition: all 0.2s ease;
          padding: 0;
        }

        :global(.ntf-mark-btn-show) {
          opacity: 1;
          transform: scale(1);
        }

        :global(.ntf-mark-btn:hover) {
          background: var(--bs-primary, #604ae3);
          color: #fff;
          box-shadow: 0 2px 8px rgba(96, 74, 227, 0.3);
        }

        /* ══════════════════════════════════════
           EMPTY STATE
           ══════════════════════════════════════ */
        :global(.ntf-empty) {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 24px;
          text-align: center;
        }

        :global(.ntf-empty-icon-wrap) {
          width: 56px;
          height: 56px;
          border-radius: 16px;
          background: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 12px;
        }

        :global(.ntf-empty-icon) {
          font-size: 28px;
          color: #cbd5e1;
        }

        :global(.ntf-empty-spinner-ring) {
          margin-bottom: 12px;
        }

        :global(.ntf-empty-title) {
          font-size: 14px;
          font-weight: 600;
          color: #475569;
          margin: 0 0 4px;
        }

        :global(.ntf-empty-text) {
          font-size: 12.5px;
          color: #94a3b8;
          margin: 0;
        }

        /* ══════════════════════════════════════
           FOOTER
           ══════════════════════════════════════ */
        .ntf-footer {
          padding: 10px 14px 12px;
          background: #ffffff;
          border-top: 1px solid rgba(0, 0, 0, 0.06);
        }

        :global(.ntf-footer-link) {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          padding: 8px 12px;
          border-radius: 10px;
          text-decoration: none;
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.06);
          border: 1px solid rgba(var(--bs-primary-rgb, 96, 74, 227), 0.12);
          transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
        }

        :global(.ntf-footer-link:hover) {
          background: linear-gradient(135deg, var(--bs-primary, #604ae3) 0%, #7c3aed 100%);
          border-color: transparent;
          transform: translateY(-1px);
          box-shadow: 0 4px 14px rgba(var(--bs-primary-rgb, 96, 74, 227), 0.35);
        }

        :global(.ntf-footer-content) {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        :global(.ntf-footer-icon) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--bs-primary, #604ae3);
          transition: color 0.2s ease, transform 0.2s ease;
        }

        :global(.ntf-footer-link:hover) :global(.ntf-footer-icon) {
          color: #ffffff;
          transform: scale(1.1);
        }

        :global(.ntf-footer-text) {
          font-size: 12.5px;
          font-weight: 600;
          color: var(--bs-primary, #604ae3);
          letter-spacing: 0.01em;
          transition: color 0.2s ease;
        }

        :global(.ntf-footer-link:hover) :global(.ntf-footer-text) {
          color: #ffffff;
        }

        :global(.ntf-footer-count) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 1px 7px;
          font-size: 10.5px;
          font-weight: 700;
          border-radius: 10px;
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.12);
          color: var(--bs-primary, #604ae3);
          transition: all 0.2s ease;
        }

        :global(.ntf-footer-link:hover) :global(.ntf-footer-count) {
          background: rgba(255, 255, 255, 0.25);
          color: #ffffff;
        }

        :global(.ntf-footer-arrow) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 22px;
          height: 22px;
          border-radius: 6px;
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.1);
          color: var(--bs-primary, #604ae3);
          transition: all 0.2s ease;
        }

        :global(.ntf-footer-link:hover) :global(.ntf-footer-arrow) {
          background: rgba(255, 255, 255, 0.22);
          color: #ffffff;
          transform: translateX(3px);
        }

        /* ══════════════════════════════════════
           DARK MODE
           ══════════════════════════════════════ */
        :global([data-bs-theme="dark"]) .ntf-custom-menu {
          background: #1a2332;
          border-color: rgba(255, 255, 255, 0.08);
          box-shadow:
            0 25px 50px -12px rgba(0, 0, 0, 0.6),
            0 12px 24px -8px rgba(0, 0, 0, 0.4),
            0 0 0 1px rgba(255, 255, 255, 0.06);
        }

        :global([data-bs-theme="dark"]) .ntf-header {
          background: linear-gradient(135deg, #1e293b 0%, #17202e 100%);
          border-color: rgba(255, 255, 255, 0.07);
        }

        :global([data-bs-theme="dark"]) .ntf-header-title {
          color: #f8fafc;
        }

        :global([data-bs-theme="dark"]) .ntf-header-subtitle {
          color: #94a3b8;
        }

        :global([data-bs-theme="dark"]) .ntf-tabs {
          background: #141b27;
          border-color: rgba(255, 255, 255, 0.07);
        }

        :global([data-bs-theme="dark"]) .ntf-tab {
          color: #94a3b8;
        }

        :global([data-bs-theme="dark"]) .ntf-tab:hover {
          color: #f1f5f9;
        }

        :global([data-bs-theme="dark"]) .ntf-tab-active {
          color: #f8fafc !important;
        }

        :global([data-bs-theme="dark"]) .ntf-tab-slider {
          background: #1e293b;
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
        }

        :global([data-bs-theme="dark"]) .ntf-tab-badge {
          background: rgba(255, 255, 255, 0.1);
          color: #94a3b8;
        }

        :global([data-bs-theme="dark"]) .ntf-tab-badge-active {
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.25) !important;
          color: #c4b5fd !important;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-body) {
          background: #1a2332;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-group-label) {
          color: #94a3b8;
          font-weight: 700;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-item) {
          border-color: rgba(255, 255, 255, 0.05) !important;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-item:hover) {
          background: rgba(255, 255, 255, 0.04) !important;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-unread) {
          background: linear-gradient(90deg, rgba(96, 74, 227, 0.10) 0%, transparent 100%);
        }

        :global([data-bs-theme="dark"]) :global(.ntf-unread:hover) {
          background: linear-gradient(90deg, rgba(96, 74, 227, 0.16) 0%, rgba(30, 41, 59, 0.9) 100%) !important;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-icon-wrap) {
          box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
        }

        :global([data-bs-theme="dark"]) :global(.ntf-company) {
          color: #a5b4fc;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-title-unread) {
          color: #f8fafc;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-title) {
          color: #cbd5e1;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-desc-unread) {
          color: #cbd5e1;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-desc) {
          color: #94a3b8;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-meta) {
          color: #94a3b8;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-link-icon) {
          color: #94a3b8;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-empty-icon-wrap) {
          background: rgba(255, 255, 255, 0.06);
        }

        :global([data-bs-theme="dark"]) :global(.ntf-empty-icon) {
          color: #64748b;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-empty-title) {
          color: #f1f5f9;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-empty-text) {
          color: #94a3b8;
        }

        :global([data-bs-theme="dark"]) .ntf-footer {
          background: #141b27;
          border-color: rgba(255, 255, 255, 0.07);
        }

        :global([data-bs-theme="dark"]) :global(.ntf-footer-link) {
          color: #c4b5fd;
          background: rgba(96, 74, 227, 0.16);
          border: 1px solid rgba(167, 139, 250, 0.25);
        }

        :global([data-bs-theme="dark"]) :global(.ntf-footer-icon) {
          color: #c4b5fd;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-footer-text) {
          color: #c4b5fd;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-footer-count) {
          background: rgba(167, 139, 250, 0.22);
          color: #e0e7ff;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-footer-arrow) {
          background: rgba(167, 139, 250, 0.2);
          color: #c4b5fd;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-footer-link:hover) {
          background: linear-gradient(135deg, #604ae3 0%, #7c3aed 100%);
          color: #ffffff;
          border-color: transparent;
          box-shadow: 0 4px 16px rgba(96, 74, 227, 0.45);
        }

        :global([data-bs-theme="dark"]) :global(.ntf-footer-link:hover) :global(.ntf-footer-icon),
        :global([data-bs-theme="dark"]) :global(.ntf-footer-link:hover) :global(.ntf-footer-text) {
          color: #ffffff;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-footer-link:hover) :global(.ntf-footer-count),
        :global([data-bs-theme="dark"]) :global(.ntf-footer-link:hover) :global(.ntf-footer-arrow) {
          background: rgba(255, 255, 255, 0.25);
          color: #ffffff;
        }

        :global([data-bs-theme="dark"]) .ntf-mark-all-btn {
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.18);
          color: #c4b5fd;
          border: 1px solid rgba(167, 139, 250, 0.25);
        }

        :global([data-bs-theme="dark"]) .ntf-mark-all-btn:hover {
          background: var(--bs-primary, #604ae3);
          color: #ffffff;
        }

        :global([data-bs-theme="dark"]) :global(.ntf-dot) {
          box-shadow: 0 0 0 3px rgba(96, 165, 250, 0.25);
        }

        :global([data-bs-theme="dark"]) :global(.ntf-mark-btn) {
          background: rgba(var(--bs-primary-rgb, 96, 74, 227), 0.2);
          border: 1px solid rgba(167, 139, 250, 0.3);
        }

        :global([data-bs-theme="dark"]) :global(.ntf-mark-btn:hover) {
          background: var(--bs-primary, #604ae3);
          box-shadow: 0 2px 8px rgba(96, 74, 227, 0.4);
        }

        /* ══════════════════════════════════════
           MOBILE
           ══════════════════════════════════════ */
        @media (max-width: 480px) {
          .ntf-custom-menu {
            position: fixed;
            top: 65px;
            left: 10px;
            right: 10px;
            width: auto;
            max-width: calc(100vw - 20px);
            border-radius: 16px;
          }

          :global(.ntf-item-inner) {
            padding: 10px 16px;
          }

          .ntf-header {
            padding: 14px 16px 12px;
          }

          .ntf-tabs {
            padding: 6px 16px;
          }

          :global(.ntf-group-label) {
            padding: 8px 16px 4px;
          }
        }
      `}</style>
    </div>
  );
};

export default Notifications;