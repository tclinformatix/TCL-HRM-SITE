'use client';

import avatar1 from '@/assets/images/users/avatar-1.jpg';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Dropdown, DropdownHeader, DropdownItem, DropdownMenu, DropdownToggle, Spinner } from 'react-bootstrap';
import { authUtils } from '@/utils/api';

const ProfileDropdown = () => {
  const [user, setUser] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    // Get user information from JWT token
    const userData = authUtils.getUserFromToken();
    setUser(userData);
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);

    try {
      await authUtils.logout();
    } catch (error) {
      console.error('Logout error:', error);
      // Even if logout API fails, clear local data and redirect
      authUtils.clearAuthData();
      window.location.href = '/auth/sign-in';
    } finally {
      setLoggingOut(false);
    }
  };

  // Get user display name
  const getUserDisplayName = () => {
    if (!user) return 'User';

    // Try to get name from different possible fields in JWT payload
    return user.username || user.email || user.user_id || 'User';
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
          <Image
            className="rounded-circle"
            width={32}
            src={avatar1}
            alt="avatar"
          />
        </span>
      </DropdownToggle>

      <DropdownMenu className="dropdown-menu-end">
        <DropdownHeader as={'h6'} className="dropdown-header">
          Welcome {getUserDisplayName()}!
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