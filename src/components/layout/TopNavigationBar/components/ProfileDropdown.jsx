// components/ProfileDropdown.jsx
'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Dropdown, DropdownHeader, DropdownItem, DropdownMenu, DropdownToggle, Spinner } from 'react-bootstrap';
import { authUtils } from '@/utils/api';
import { useBranding } from '@/context/BrandingContext';

const ProfileDropdown = () => {
  const [loggingOut, setLoggingOut] = useState(false);

  const {
    user,
    loading,
  } = useBranding();

  const handleLogout = async () => {
    setLoggingOut(true);

    try {
      await authUtils.logout();
    } catch (error) {
      console.error('Logout error:', error);
      authUtils.clearAuthData();
      await new Promise(resolve => setTimeout(resolve, 100));
      window.location.href = '/auth/sign-in';
    }
  };

  // Get user display name
  const getUserDisplayName = () => {
    if (loading) return 'Loading...';
    return user?.full_name || 'User';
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
          {user?.profile_photo_url ? (
            <Image
              className="rounded-circle"
              width={32}
              height={32}
              src={user.profile_photo_url}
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

      <DropdownMenu className="dropdown-menu-end shadow-lg border-0 rounded-3 py-0 overflow-hidden" style={{ minWidth: '250px' }}>
        <div className="px-3 py-3 border-bottom border-light bg-light bg-opacity-50">
          <div className="d-flex align-items-center gap-2">
            {user?.profile_photo_url ? (
              <Image
                className="rounded-circle border border-2 border-primary-subtle"
                width={40}
                height={40}
                src={user.profile_photo_url}
                alt="avatar"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <div
                className="rounded-circle bg-primary d-flex align-items-center justify-content-center text-white fw-bold border border-2 border-primary-subtle flex-shrink-0"
                style={{ width: '40px', height: '40px', fontSize: '16px' }}
              >
                {getUserDisplayName().charAt(0).toUpperCase()}
              </div>
            )}
            <div className="d-flex flex-column overflow-hidden ms-1">
              <span className="text-dark fw-bold fs-13 text-truncate" style={{ lineHeight: '1.2' }}>
                {getUserDisplayName()}
              </span>
              {user?.designation && (
                <span className="text-muted fs-11 text-truncate mt-0.5" style={{ lineHeight: '1.1' }}>
                  {user.designation}
                </span>
              )}
              {user?.employee_id && (
                <span className="text-secondary fs-10 text-truncate mt-0.5">
                  ID: {user.employee_id}
                </span>
              )}
            </div>
          </div>
        </div>

        <DropdownItem as={Link} href="/profile" className="d-flex align-items-center py-2 px-3 text-secondary fs-13">
          <IconifyIcon icon="solar:user-circle-broken" className="align-middle me-2 fs-18 text-muted" />
          <span className="align-middle">My Profile</span>
        </DropdownItem>

        <DropdownItem as={Link} href="/settings" className="d-flex align-items-center py-2 px-3 text-secondary fs-13">
          <IconifyIcon icon="solar:settings-broken" className="align-middle me-2 fs-18 text-muted" />
          <span className="align-middle">Settings</span>
        </DropdownItem>

        <DropdownItem as={Link} href="/auth/change-password" className="d-flex align-items-center py-2 px-3 text-secondary fs-13">
          <IconifyIcon icon="solar:lock-keyhole-broken" className="align-middle me-2 fs-18 text-muted" />
          <span className="align-middle">Change Password</span>
        </DropdownItem>

        <DropdownItem
          className="text-danger d-flex align-items-center py-2.5 px-3 fs-13 border-top border-light"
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
              <span className="align-middle fw-medium">Logout</span>
            </>
          )}
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
};

export default ProfileDropdown;