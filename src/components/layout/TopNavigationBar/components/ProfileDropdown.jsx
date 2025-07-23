// components/ProfileDropdown.jsx (Updated)
'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Dropdown, DropdownHeader, DropdownItem, DropdownMenu, DropdownToggle, Spinner } from 'react-bootstrap';
import { authUtils } from '@/utils/api';
import { useUnifiedUserSimple } from '@/hooks/useUnifiedUserSimple';

const ProfileDropdown = () => {
  const [loggingOut, setLoggingOut] = useState(false);

  const {
    data,
    computed,
    loading,
    displayName,
    profileImageUrl,
    designationTitle
  } = useUnifiedUserSimple();

  const handleLogout = async () => {
    setLoggingOut(true);

    try {
      await authUtils.logout();
    } catch (error) {
      // Even if logout API fails, clear local data and redirect
      authUtils.clearAuthData();
      window.location.href = '/auth/sign-in';
    } finally {
      setLoggingOut(false);
    }
  };

  // Get user display name with fallbacks
  const getUserDisplayName = () => {
    if (loading) return 'Loading...';
    return displayName;
  };

  // Get user designation
  const getUserDesignation = () => {
    return designationTitle;
  };

  // Get profile image
  const getProfileImage = () => {
    return profileImageUrl;
  };

  // Get employee ID
  const getEmployeeId = () => {
    return data?.employee_id;
  };

  return (
    <Dropdown className="topbar-item" drop="down">
      <DropdownToggle
        as={'a'}
        type="button"
        className="topbar-button content-none"
        id="page-header-user-dropdown"
        data-bs-toggle="dropdown"
        aria-haspopup="true"
        aria-expanded="false"
      >
        <span className="d-flex align-items-center">
          {getProfileImage() ? (
            <Image
              className="rounded-circle"
              width={32}
              height={32}
              src={getProfileImage()}
              alt="avatar"
              style={{ objectFit: 'cover' }}
            />
          ) : (
            <div
              className="rounded-circle bg-primary d-flex align-items-center justify-content-center"
              style={{ width: '32px', height: '32px' }}
            >
              <IconifyIcon icon="solar:user-broken" className="text-white" style={{ fontSize: '16px' }} />
            </div>
          )}
        </span>
      </DropdownToggle>

      <DropdownMenu className="dropdown-menu-end">
        <DropdownHeader as={'h6'} className="dropdown-header">
          <div className="d-flex flex-column">
            <span className="fw-semibold">Welcome {getUserDisplayName()}!</span>
            {getUserDesignation() && (
              <small className="text-muted">{getUserDesignation()}</small>
            )}
            {getEmployeeId() && (
              <small className="text-muted">ID: {getEmployeeId()}</small>
            )}
          </div>
        </DropdownHeader>

        <DropdownItem as={Link} href="/profile">
          <IconifyIcon icon="solar:user-circle-broken" className="align-middle me-2 fs-18" />
          <span className="align-middle">My Profile</span>
        </DropdownItem>

        <DropdownItem as={Link} href="/profile/schedules">
          <IconifyIcon icon="solar:calendar-broken" className="align-middle me-2 fs-18" />
          <span className="align-middle">My Schedules</span>
        </DropdownItem>

        <DropdownItem as={Link} href="/settings">
          <IconifyIcon icon="solar:settings-broken" className="align-middle me-2 fs-18" />
          <span className="align-middle">Settings</span>
        </DropdownItem>

        <DropdownItem as={Link} href="/support/faqs">
          <IconifyIcon icon="solar:help-broken" className="align-middle me-2 fs-18" />
          <span className="align-middle">Help & Support</span>
        </DropdownItem>

        <DropdownItem as={Link} href="/auth/change-password">
          <IconifyIcon icon="solar:lock-keyhole-broken" className="align-middle me-2 fs-18" />
          <span className="align-middle">Change Password</span>
        </DropdownItem>

        <div className="dropdown-divider my-1" />

        <DropdownItem
          className="text-danger d-flex align-items-center"
          onClick={handleLogout}
          disabled={loggingOut}
          style={{ cursor: loggingOut ? 'not-allowed' : 'pointer' }}
        >
          {loggingOut ? (
            <>
              <Spinner animation="border" size="sm" className="me-2" />
              <span className="align-middle">Logging out...</span>
            </>
          ) : (
            <>
              <IconifyIcon icon="solar:logout-3-broken" className="align-middle me-2 fs-18" />
              <span className="align-middle">Logout</span>
            </>
          )}
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
};

export default ProfileDropdown;